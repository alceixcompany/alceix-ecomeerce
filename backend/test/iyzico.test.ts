import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { createServer, type IncomingMessage } from "node:http";
import type { AddressInfo } from "node:net";
import type { Connection } from "mongoose";
import { loadConfig } from "../src/config/config";
import {
  iyzicoCents,
  iyzicoPrice,
} from "../src/modules/integrations/infrastructure/iyzico-client";
import { IyzicoGateway } from "../src/modules/integrations/infrastructure/iyzico-gateway";
import { HttpGateway } from "../src/modules/integrations/infrastructure/http-gateway";
import { IntegrationsService } from "../src/modules/integrations/application/integrations.service";
import { providerEventSchema } from "../src/modules/commerce/application/provider-event.schema";

const apiKey = "sandbox-test-api-key",
  secretKey = "sandbox-test-secret-key",
  webhookSecret = "w".repeat(40);
const sign = (values: string[]) =>
  createHmac("sha256", secretKey).update(values.join(":")).digest("hex");

/** Minimal in-memory stand-in for the adapter's single Mongo collection. */
function fakeConnection() {
  const rows: Record<string, unknown>[] = [];
  const matches = (row: Record<string, unknown>, filter: object) =>
    Object.entries(filter).every(([key, value]) => row[key] === value);
  const model = {
    findOne: (filter: object) => ({
      lean: async () => {
        const row = rows.find((candidate) => matches(candidate, filter));
        return row ? { ...row } : null;
      },
    }),
    exists: async (filter: object) =>
      rows.some((row) => matches(row, filter)) ? { _id: 1 } : null,
    updateOne: async (
      filter: Record<string, unknown>,
      update: {
        $set?: Record<string, unknown>;
        $setOnInsert?: Record<string, unknown>;
      },
      options?: { upsert?: boolean },
    ) => {
      const row = rows.find((candidate) => matches(candidate, filter));
      if (row) {
        Object.assign(row, update.$set ?? {});
        return { upsertedCount: 0, modifiedCount: 1 };
      }
      if (options?.upsert) {
        rows.push({ ...filter, ...update.$setOnInsert, ...update.$set });
        return { upsertedCount: 1, modifiedCount: 0 };
      }
      return { upsertedCount: 0, modifiedCount: 0 };
    },
  };
  return {
    rows,
    connection: {
      models: { IyzicoTransaction: model },
    } as unknown as Connection,
  };
}

async function fakeIyzico(paymentStatus: "SUCCESS" | "FAILURE" | "") {
  const calls: { path: string; body: Record<string, unknown> }[] = [];
  const server = createServer(async (req: IncomingMessage, res) => {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw) as Record<string, unknown>,
      path = req.url ?? "";
    calls.push({ path, body });
    // Check the IYZWSv2 header exactly as iyzico would.
    const header = String(req.headers.authorization ?? "");
    const decoded = Buffer.from(header.replace("IYZWSv2 ", ""), "base64")
      .toString()
      .split("&");
    const random = decoded[1]?.replace("randomKey:", "") ?? "";
    const expected = createHmac("sha256", secretKey)
      .update(random + path + raw)
      .digest("hex");
    if (
      decoded[0] !== `apiKey:${apiKey}` ||
      decoded[2] !== `signature:${expected}`
    ) {
      res.end(JSON.stringify({ status: "failure", errorCode: "1001" }));
      return;
    }
    let response: Record<string, unknown>;
    if (path.endsWith("/initialize/auth/ecom")) {
      response = {
        status: "success",
        conversationId: body.conversationId,
        token: "tok-1",
        paymentPageUrl: "https://sandbox-cpp.iyzipay.com?token=tok-1",
        signature: sign([String(body.conversationId), "tok-1"]),
      };
    } else if (path.endsWith("/checkoutform/auth/ecom/detail")) {
      response = paymentStatus
        ? {
            status: "success",
            paymentStatus,
            paymentId: "777",
            fraudStatus: 1,
            currency: "TRY",
            basketId: body.conversationId,
            conversationId: body.conversationId,
            price: 125.5,
            paidPrice: 125.5,
            token: body.token,
            signature: sign([
              paymentStatus,
              "777",
              "TRY",
              String(body.conversationId),
              String(body.conversationId),
              "125.5",
              "125.5",
              String(body.token),
            ]),
          }
        : { status: "success", token: body.token };
    } else {
      response = {
        status: "success",
        paymentId: "777",
        price: 125.5,
        currency: "TRY",
        conversationId: body.conversationId,
        signature: sign(["777", "125.5", "TRY", String(body.conversationId)]),
      };
    }
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify(response));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = (server.address() as AddressInfo).port;
  return { calls, server, url: `http://127.0.0.1:${port}` };
}

function setup(url: string) {
  const config = loadConfig({
    MONGODB_URI: "mongodb://localhost/test",
    NODE_ENV: "test",
    IYZICO_API_KEY: apiKey,
    IYZICO_SECRET_KEY: secretKey,
    IYZICO_BASE_URL: url,
    PUBLIC_API_ORIGIN: "http://localhost:4000",
    COMMERCE_WEBHOOK_SECRET: webhookSecret,
  });
  const db = fakeConnection();
  const gateway = new IyzicoGateway(
    config,
    db.connection,
    new HttpGateway(config),
  );
  const integrations = new IntegrationsService(gateway, config, gateway);
  return { gateway, integrations, rows: db.rows };
}

const paymentInput = (referenceId: string) => ({
  referenceId,
  amountCents: 12550,
  currency: "TRY" as const,
  customerEmail: "alici@example.com",
  returnUrl: `http://localhost:3000/odeme-sonucu?payment=${referenceId}`,
  buyer: {
    name: "Ayşe Yılmaz",
    phone: "0532 000 00 00",
    city: "İstanbul",
    address: "Mecidiyeköy",
    ip: "::ffff:85.34.78.112",
  },
});

test("iyzico prices convert exactly between kuruş and decimal strings", () => {
  assert.equal(iyzicoPrice(12550), "125.5");
  assert.equal(iyzicoPrice(100), "1");
  assert.equal(iyzicoPrice(7), "0.07");
  assert.equal(iyzicoCents(125.5), 12550);
  assert.equal(iyzicoCents("1.00000000"), 100);
  assert.equal(iyzicoCents("1.005"), null);
});

test("iyzico config is all-or-nothing and only official hosts in production", () => {
  const base = { MONGODB_URI: "mongodb://localhost/test" };
  assert.throws(() => loadConfig({ ...base, IYZICO_API_KEY: apiKey }));
  assert.throws(() =>
    loadConfig({
      ...base,
      IYZICO_API_KEY: apiKey,
      IYZICO_SECRET_KEY: secretKey,
      PUBLIC_API_ORIGIN: "http://localhost:4000",
    }),
  );
  assert.throws(() =>
    loadConfig({
      ...base,
      NODE_ENV: "production",
      FRONTEND_ORIGIN: "https://alceix.com",
      IYZICO_API_KEY: apiKey,
      IYZICO_SECRET_KEY: secretKey,
      IYZICO_BASE_URL: "https://evil.example.com",
      PUBLIC_API_ORIGIN: "https://api.alceix.com",
      COMMERCE_WEBHOOK_SECRET: webhookSecret,
    }),
  );
  const ok = loadConfig({
    ...base,
    IYZICO_API_KEY: apiKey,
    IYZICO_SECRET_KEY: secretKey,
    PUBLIC_API_ORIGIN: "http://localhost:4000",
    COMMERCE_WEBHOOK_SECRET: webhookSecret,
  });
  assert.equal(ok.iyzico?.baseUrl, "https://sandbox-api.iyzipay.com");
  assert.equal(ok.gateway, undefined);
});

test("successful iyzico checkout yields one signed payment.captured event", async () => {
  const fake = await fakeIyzico("SUCCESS");
  try {
    const { gateway, integrations } = setup(fake.url),
      referenceId = randomUUID();
    assert(gateway.configured());
    const created = await gateway.request(
      "payment.create",
      paymentInput(referenceId),
      referenceId,
    );
    assert.equal(created.providerReference, "tok-1");
    assert.match(created.checkoutUrl, /^https:\/\//);
    const init = fake.calls[0].body as {
      price: string;
      buyer: { ip: string; gsmNumber: string };
      enabledInstallments: number[];
    };
    assert.equal(init.price, "125.5");
    assert.equal(init.buyer.ip, "85.34.78.112");
    assert.equal(init.buyer.gsmNumber, "+905320000000");
    assert.deepEqual(init.enabledInstallments, [1]);
    // A retried job reuses the same page instead of opening a second one.
    await gateway.request(
      "payment.create",
      paymentInput(referenceId),
      referenceId,
    );
    assert.equal(
      fake.calls.filter((call) => call.path.endsWith("/initialize/auth/ecom"))
        .length,
      1,
    );
    await assert.rejects(gateway.complete(referenceId, "wrong-token"));
    const back = await gateway.complete(referenceId, "tok-1");
    assert.equal(back.returnUrl, paymentInput(referenceId).returnUrl);
    assert(back.event);
    integrations.verify(
      Buffer.from(back.event.payload),
      back.event.timestamp,
      back.event.signature,
    );
    const event = providerEventSchema.parse(JSON.parse(back.event.payload));
    assert.equal(event.kind, "payment.captured");
    assert.equal(event.amountCents, 12550);
    assert.equal(event.providerReference, "tok-1");
    // Worker reconciliation returns the very same event id (no double capture).
    const pulled = await gateway.request("events.pull", { referenceId }, "x");
    assert.equal(JSON.parse(pulled.events[0].payload).eventId, event.eventId);

    const refundId = randomUUID();
    const refund = await gateway.request(
      "payment.refund",
      {
        referenceId: refundId,
        paymentReference: "tok-1",
        amountCents: 12550,
        currency: "TRY",
      },
      refundId,
    );
    assert.match(refund.providerReference, /^iyzico-refund:777:/);
    const refundCall = fake.calls.find(
      (call) => call.path === "/v2/payment/refund",
    );
    assert.equal(refundCall?.body.paymentId, "777");
    const refundEvents = await gateway.request(
      "events.pull",
      { referenceId: refundId },
      "y",
    );
    assert.equal(
      JSON.parse(refundEvents.events[0].payload).kind,
      "refund.completed",
    );
    // Same refund id again does not reach iyzico a second time.
    await gateway.request(
      "payment.refund",
      {
        referenceId: refundId,
        paymentReference: "tok-1",
        amountCents: 12550,
        currency: "TRY",
      },
      refundId,
    );
    assert.equal(
      fake.calls.filter((call) => call.path === "/v2/payment/refund").length,
      1,
    );
  } finally {
    fake.server.close();
  }
});

test("failed and unfinished iyzico payments are reported conservatively", async () => {
  const failed = await fakeIyzico("FAILURE");
  try {
    const { gateway } = setup(failed.url),
      referenceId = randomUUID();
    await gateway.request(
      "payment.create",
      paymentInput(referenceId),
      referenceId,
    );
    const result = await gateway.request("events.pull", { referenceId }, "z");
    assert.equal(JSON.parse(result.events[0].payload).kind, "payment.failed");
  } finally {
    failed.server.close();
  }
  const open = await fakeIyzico("");
  try {
    const { gateway } = setup(open.url),
      referenceId = randomUUID();
    await gateway.request(
      "payment.create",
      paymentInput(referenceId),
      referenceId,
    );
    const result = await gateway.request("events.pull", { referenceId }, "z");
    assert.deepEqual(result.events, []);
    // Unknown references and non-payment operations never invent a result.
    assert.deepEqual(
      (await gateway.request("events.pull", { referenceId: randomUUID() }, "q"))
        .events,
      [],
    );
    await assert.rejects(
      gateway.request(
        "notification.send",
        {
          referenceId: randomUUID(),
          channel: "sms",
          recipient: "+905320000000",
          subject: "",
          message: "x",
          unsubscribeUrl: "http://localhost:3000",
        },
        "n",
      ),
    );
  } finally {
    open.server.close();
  }
});
