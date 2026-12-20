import { Inject, Injectable } from "@nestjs/common";
import { createHmac, randomUUID } from "node:crypto";
import { Schema, type Connection, type Model } from "mongoose";
import { CONFIG, type AppConfig } from "../../../config/config";
import { DATABASE } from "../../../infrastructure/database-token";
import { AppError, notFound, unavailable } from "../../../shared/errors";
import type {
  GatewayOperation,
  GatewayPort,
  GatewayRequests,
  GatewayResults,
  PaymentCallbackPort,
} from "../application/gateway.port";
import { HttpGateway } from "./http-gateway";
import {
  IyzicoClient,
  IyzicoTransportError,
  iyzicoCents,
  iyzicoPrice,
  type IyzicoResponse,
} from "./iyzico-client";

/**
 * Adapter-owned bookkeeping: which iyzico token/paymentId belongs to which
 * Alceix job and the single result event derived from iyzico for it.
 */
type IyzicoTransaction = {
  referenceId: string;
  kind: "payment" | "refund";
  state: "sending" | "open" | "uncertain" | "final";
  amountCents: number;
  returnUrl: string;
  token: string;
  pageUrl: string;
  paymentId: string;
  paymentReference: string;
  providerReference: string;
  errorCode: string;
  event: string;
  createdAt: Date;
  updatedAt: Date;
};
const CHECKOUT_INITIALIZE =
    "/payment/iyzipos/checkoutform/initialize/auth/ecom",
  CHECKOUT_RETRIEVE = "/payment/iyzipos/checkoutform/auth/ecom/detail",
  REFUND = "/v2/payment/refund",
  PLACEHOLDER_IDENTITY = "11111111111";

function splitName(full: string) {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  if (parts.length < 2)
    return { name: parts[0] || "Alceix", surname: "Müşteri" };
  return {
    name: parts.slice(0, -1).join(" ").slice(0, 100),
    surname: parts.at(-1)!.slice(0, 100),
  };
}
function phone(value: string) {
  const digits = value.replace(/\D/g, "");
  if (/^90\d{10}$/.test(digits)) return `+${digits}`;
  if (/^0\d{10}$/.test(digits)) return `+9${digits}`;
  if (/^5\d{9}$/.test(digits)) return `+90${digits}`;
  return undefined;
}

@Injectable()
export class IyzicoGateway implements GatewayPort, PaymentCallbackPort {
  private readonly client?: IyzicoClient;
  private readonly records: Model<IyzicoTransaction>;
  constructor(
    @Inject(CONFIG) private readonly config: AppConfig,
    @Inject(DATABASE) db: Connection,
    private readonly bridge: HttpGateway,
  ) {
    if (config.iyzico) this.client = new IyzicoClient(config.iyzico);
    this.records =
      (db.models.IyzicoTransaction as Model<IyzicoTransaction> | undefined) ??
      db.model<IyzicoTransaction>(
        "IyzicoTransaction",
        new Schema<IyzicoTransaction>(
          {
            referenceId: { type: String, unique: true },
            kind: String,
            state: String,
            amountCents: Number,
            returnUrl: String,
            token: { type: String, index: true },
            pageUrl: String,
            paymentId: String,
            paymentReference: String,
            providerReference: String,
            errorCode: String,
            event: String,
            createdAt: Date,
            updatedAt: Date,
          },
          { versionKey: false, collection: "iyzicotransactions" },
        ),
      );
  }

  configured() {
    return !!this.client || this.bridge.configured();
  }

  image(referenceId: string, index: number) {
    return this.bridge.image(referenceId, index);
  }

  async request<K extends GatewayOperation>(
    operation: K,
    input: GatewayRequests[K],
    key: string,
  ): Promise<GatewayResults[K]> {
    if (this.client) {
      if (operation === "payment.create")
        return (await this.createPayment(
          input as GatewayRequests["payment.create"],
        )) as GatewayResults[K];
      if (operation === "payment.refund")
        return (await this.refund(
          input as GatewayRequests["payment.refund"],
        )) as GatewayResults[K];
      if (operation === "events.pull") {
        const referenceId = (input as GatewayRequests["events.pull"])
          .referenceId;
        if (await this.records.exists({ referenceId }))
          return (await this.pull(referenceId)) as GatewayResults[K];
        if (!this.bridge.configured())
          return { events: [] } as unknown as GatewayResults[K];
      }
    }
    return this.bridge.request(operation, input, key);
  }

  /** Called after the shopper's browser returns from the iyzico page. */
  async complete(referenceId: string, token: string) {
    const record = await this.records.findOne({ referenceId }).lean();
    if (!this.client || !record || record.kind !== "payment" || !token)
      throw notFound();
    if (record.token !== token) throw notFound();
    let event = null;
    try {
      event = (await this.pull(referenceId)).events[0] ?? null;
    } catch (error) {
      // The worker re-queries later; the shopper still returns to the result page.
      if (!(error instanceof AppError)) throw error;
    }
    return { returnUrl: record.returnUrl, event };
  }

  private async createPayment(input: GatewayRequests["payment.create"]) {
    const client = this.client!,
      now = new Date();
    if (!input.returnUrl.startsWith(`${this.config.frontendOrigin}/`))
      throw unavailable("Ödeme dönüş adresi geçersiz.");
    await this.records.updateOne(
      { referenceId: input.referenceId },
      {
        $setOnInsert: {
          referenceId: input.referenceId,
          kind: "payment",
          state: "sending",
          amountCents: input.amountCents,
          returnUrl: input.returnUrl,
          token: "",
          pageUrl: "",
          paymentId: "",
          paymentReference: "",
          providerReference: "",
          errorCode: "",
          event: "",
          createdAt: now,
          updatedAt: now,
        },
      },
      { upsert: true },
    );
    const record = (await this.records
      .findOne({ referenceId: input.referenceId })
      .lean())!;
    if (record.kind !== "payment" || record.amountCents !== input.amountCents)
      throw unavailable("Ödeme kaydı farklı içerikle oluşturulmuş.");
    if (record.event)
      throw unavailable("Bu ödeme için iyzico sonucu zaten alındı.");
    // A token that already exists is reused: no second payment page is opened.
    if (record.token && record.pageUrl)
      return { providerReference: record.token, checkoutUrl: record.pageUrl };
    const buyer = input.buyer,
      { name, surname } = splitName(buyer?.name ?? ""),
      city = (buyer?.city || "Istanbul").slice(0, 100),
      address = (buyer?.address || "Türkiye").slice(0, 500),
      price = iyzicoPrice(input.amountCents),
      contact = `${name} ${surname}`.slice(0, 100);
    let response: IyzicoResponse;
    try {
      response = await client.post(CHECKOUT_INITIALIZE, {
        locale: "tr",
        conversationId: input.referenceId,
        price,
        paidPrice: price,
        currency: "TRY",
        basketId: input.referenceId,
        paymentGroup: "PRODUCT",
        callbackUrl: `${this.config.iyzico!.callbackUrl}?reference=${input.referenceId}`,
        enabledInstallments: [1],
        buyer: {
          id: input.referenceId,
          name,
          surname,
          gsmNumber: buyer ? phone(buyer.phone) : undefined,
          email: input.customerEmail,
          identityNumber: PLACEHOLDER_IDENTITY,
          registrationAddress: address,
          ip: buyer?.ip?.replace(/^::ffff:/, "") || "127.0.0.1",
          city,
          country: "Turkey",
        },
        shippingAddress: {
          contactName: contact,
          city,
          country: "Turkey",
          address,
        },
        billingAddress: {
          contactName: contact,
          city,
          country: "Turkey",
          address,
        },
        basketItems: [
          {
            id: input.referenceId,
            name: buyer ? "Sipariş ödemesi" : "Alceix hizmet ödemesi",
            category1: "E-ticaret",
            itemType: buyer ? "PHYSICAL" : "VIRTUAL",
            price,
          },
        ],
      });
    } catch (error) {
      if (error instanceof IyzicoTransportError)
        throw unavailable("iyzico ödeme sayfası şu anda açılamadı.");
      throw error;
    }
    const token = typeof response.token === "string" ? response.token : "",
      pageUrl =
        typeof response.paymentPageUrl === "string"
          ? response.paymentPageUrl
          : "";
    if (
      response.status !== "success" ||
      response.conversationId !== input.referenceId ||
      !token ||
      !pageUrl.startsWith("https://") ||
      !client.verify(response, ["conversationId", "token"])
    ) {
      await this.records.updateOne(
        { referenceId: input.referenceId },
        {
          $set: {
            errorCode: String(response.errorCode ?? "INVALID_RESPONSE").slice(
              0,
              40,
            ),
            updatedAt: new Date(),
          },
        },
      );
      throw unavailable("iyzico ödeme sayfası oluşturulamadı.");
    }
    await this.records.updateOne(
      { referenceId: input.referenceId, event: "" },
      {
        $set: {
          token,
          pageUrl,
          state: "open",
          errorCode: "",
          updatedAt: new Date(),
        },
      },
    );
    return { providerReference: token, checkoutUrl: pageUrl };
  }

  private async refund(input: GatewayRequests["payment.refund"]) {
    const client = this.client!,
      now = new Date();
    const payment = await this.records
      .findOne({ kind: "payment", token: input.paymentReference })
      .lean();
    if (!payment?.paymentId)
      throw unavailable("İade edilecek iyzico ödemesi bulunamadı.");
    if (input.amountCents > payment.amountCents)
      throw unavailable("İade tutarı ödeme tutarını aşıyor.");
    const inserted = await this.records.updateOne(
      { referenceId: input.referenceId },
      {
        $setOnInsert: {
          referenceId: input.referenceId,
          kind: "refund",
          state: "sending",
          amountCents: input.amountCents,
          returnUrl: "",
          token: "",
          pageUrl: "",
          paymentId: payment.paymentId,
          paymentReference: input.paymentReference,
          providerReference: "",
          errorCode: "",
          event: "",
          createdAt: now,
          updatedAt: now,
        },
      },
      { upsert: true },
    );
    if (!inserted.upsertedCount) {
      const existing = (await this.records
        .findOne({ referenceId: input.referenceId })
        .lean())!;
      if (
        existing.kind !== "refund" ||
        existing.paymentReference !== input.paymentReference ||
        existing.amountCents !== input.amountCents
      )
        throw unavailable("İade kaydı farklı içerikle oluşturulmuş.");
      if (existing.state === "final")
        return { providerReference: existing.providerReference };
      // A previous attempt may have reached iyzico. Never send a second refund blindly.
      await this.records.updateOne(
        { referenceId: input.referenceId, state: "sending" },
        { $set: { state: "uncertain", updatedAt: new Date() } },
      );
      throw unavailable(
        "Önceki iade denemesinin sonucu belirsiz; iyzico panelinden kontrol edilmelidir.",
      );
    }
    let response: IyzicoResponse;
    try {
      response = await client.post(REFUND, {
        locale: "tr",
        conversationId: input.referenceId,
        paymentId: payment.paymentId,
        price: iyzicoPrice(input.amountCents),
        currency: "TRY",
        ip: "127.0.0.1",
      });
    } catch (error) {
      if (error instanceof IyzicoTransportError) {
        await this.records.updateOne(
          { referenceId: input.referenceId },
          { $set: { state: "uncertain", updatedAt: new Date() } },
        );
        throw unavailable(
          "iyzico iade yanıtı alınamadı; sonuç panelden kontrol edilmelidir.",
        );
      }
      throw error;
    }
    const providerReference = `iyzico-refund:${payment.paymentId}:${input.referenceId}`;
    let kind: "refund.completed" | "refund.failed";
    if (response.status === "success") {
      if (
        response.conversationId !== input.referenceId ||
        String(response.paymentId) !== payment.paymentId ||
        iyzicoCents(response.price) !== input.amountCents ||
        response.currency !== "TRY" ||
        !client.verify(response, [
          "paymentId",
          "price",
          "currency",
          "conversationId",
        ])
      ) {
        await this.records.updateOne(
          { referenceId: input.referenceId },
          {
            $set: {
              state: "uncertain",
              errorCode: "INVALID_RESPONSE",
              updatedAt: new Date(),
            },
          },
        );
        throw unavailable("iyzico iade yanıtı doğrulanamadı.");
      }
      kind = "refund.completed";
    } else kind = "refund.failed";
    await this.records.updateOne(
      { referenceId: input.referenceId },
      {
        $set: {
          state: "final",
          providerReference,
          errorCode: String(response.errorCode ?? "").slice(0, 40),
          event: this.eventPayload(
            input.referenceId,
            kind,
            input.amountCents,
            providerReference,
          ),
          updatedAt: new Date(),
        },
      },
    );
    return { providerReference };
  }

  /** Returns the signed result event, querying iyzico when no result is stored yet. */
  private async pull(referenceId: string) {
    let record = (await this.records.findOne({ referenceId }).lean())!;
    if (!record.event && record.kind === "payment" && record.token) {
      const outcome = await this.retrieve(record);
      if (outcome) {
        await this.records.updateOne(
          { referenceId, event: "" },
          {
            $set: {
              state: "final",
              paymentId: outcome.paymentId,
              event: this.eventPayload(
                referenceId,
                outcome.kind,
                outcome.amountCents,
                record.token,
              ),
              updatedAt: new Date(),
            },
          },
        );
        record = (await this.records.findOne({ referenceId }).lean())!;
      }
    }
    return { events: record.event ? [this.sign(record.event)] : [] };
  }

  private async retrieve(record: IyzicoTransaction) {
    const client = this.client!;
    let response: IyzicoResponse;
    try {
      response = await client.post(CHECKOUT_RETRIEVE, {
        locale: "tr",
        conversationId: record.referenceId,
        token: record.token,
      });
    } catch (error) {
      if (error instanceof IyzicoTransportError)
        throw unavailable("iyzico ödeme sonucu sorgulanamadı.");
      throw error;
    }
    const status = response.paymentStatus;
    if (
      response.status !== "success" ||
      (status !== "SUCCESS" && status !== "FAILURE")
    )
      return null; // Not paid yet, abandoned or still in progress.
    if (
      response.token !== record.token ||
      response.conversationId !== record.referenceId ||
      response.basketId !== record.referenceId ||
      response.currency !== "TRY" ||
      !client.verify(response, [
        "paymentStatus",
        "paymentId",
        "currency",
        "basketId",
        "conversationId",
        "paidPrice",
        "price",
        "token",
      ])
    )
      throw unavailable("iyzico ödeme sonucu doğrulanamadı.");
    if (status === "FAILURE")
      return {
        kind: "payment.failed" as const,
        amountCents: record.amountCents,
        paymentId: String(response.paymentId ?? ""),
      };
    if (response.fraudStatus !== 1) return null; // Held for iyzico fraud review.
    const paid = iyzicoCents(response.paidPrice);
    if (paid === null) throw unavailable("iyzico tutarı doğrulanamadı.");
    return {
      kind: "payment.captured" as const,
      // A different amount reaches the domain handler, which rejects it for review.
      amountCents: paid,
      paymentId: String(response.paymentId ?? ""),
    };
  }

  private eventPayload(
    referenceId: string,
    kind: string,
    amountCents: number,
    providerReference: string,
  ) {
    return JSON.stringify({
      eventId: randomUUID(),
      referenceId,
      kind,
      amountCents,
      currency: "TRY",
      providerReference,
    });
  }

  private sign(payload: string) {
    const timestamp = String(Math.floor(Date.now() / 1000)),
      signature = createHmac("sha256", this.config.webhookSecret!)
        .update(`${timestamp}.`)
        .update(Buffer.from(payload, "utf8"))
        .digest("hex");
    return { payload, timestamp, signature };
  }
}
