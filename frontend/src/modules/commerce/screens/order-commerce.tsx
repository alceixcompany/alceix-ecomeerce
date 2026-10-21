"use client";
import { useState } from "react";
import { Card, Feedback, Field, Resource, Status } from "../components/ui";
import { useAction, useResource } from "../hooks/use-resource";
import { orderApi } from "../services/order-api";
import {
  invoice,
  payment,
  refund,
  shipment,
  type BuyerOrder,
} from "../types/contracts";
import { money, safeExternalUrl } from "../utils/commerce";
export function OrderCommerce({
  slug,
  order,
  buyer = false,
  canWrite = true,
  onChange,
}: {
  slug: string;
  order: BuyerOrder;
  buyer?: boolean;
  canWrite?: boolean;
  onChange: () => void;
}) {
  const client = orderApi(slug, buyer);
  const pay = useResource(
      client.paths.payment(order.id),
      payment.nullable(),
      true,
    ),
    returns = useResource(
      client.paths.returns(order.id),
      refund.nullable(),
      true,
    ),
    bill = useResource(
      client.paths.invoice(order.id),
      invoice.nullable(),
      true,
    ),
    shipping = useResource(
      buyer ? null : client.paths.shipment(order.id),
      shipment.nullable(),
      true,
    );
  const action = useAction(),
    [coupon, setCoupon] = useState("");
  const checkout = safeExternalUrl(pay.data?.checkoutUrl),
    document = safeExternalUrl(bill.data?.documentUrl);
  return (
    <>
      <Feedback action={action} />
      <div className="cx-grid">
        <Card title="Ödeme">
          <Resource state={pay}>
            {pay.data ? (
              <>
                <Status value={pay.data.status} />
                <p>Ödeme tutarı: {money(pay.data.amountCents)}</p>
                <p className="cx-muted">Ödeme işlemi: {pay.data.jobStatus}</p>
                {checkout && canWrite && order.payment === "pending" && (
                  <a className="cx-button" href={checkout} rel="noreferrer">
                    Güvenli ödemeye geç
                  </a>
                )}
              </>
            ) : (
              <p>Henüz ödeme başlatılmadı.</p>
            )}
            {canWrite &&
              order.payment === "pending" &&
              order.shipment === "preparing" &&
              order.reservation === "held" &&
              !pay.data && (
                <>
                  <Field label="İndirim kodu (isteğe bağlı)">
                    <input
                      maxLength={32}
                      value={coupon}
                      onChange={(e) => setCoupon(e.target.value)}
                    />
                  </Field>
                  <button
                    className="cx-button"
                    disabled={action.busy}
                    onClick={async () => {
                      if (
                        await action.run(
                          () =>
                            client.startPayment(order.id, {
                              requestId: action.requestId(`payment:${coupon}`),
                              couponCode: coupon.trim().toUpperCase(),
                            }),
                          "Ödeme hazırlığı başladı. Sağlayıcı bağlantısı hazırlanıyor.",
                        )
                      ) {
                        pay.reload();
                        onChange();
                      }
                    }}
                  >
                    Ödemeyi başlat
                  </button>
                </>
              )}
            <p className="cx-muted">
              Başarılı ödeme yalnızca doğrulanan sağlayıcı sonucuyla görünür.
            </p>
          </Resource>
        </Card>
        <Card title="Fatura">
          <Resource state={bill}>
            {bill.data ? (
              <>
                <Status value={bill.data.status} />
                {document && (
                  <p>
                    <a
                      className="cx-link"
                      href={document}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Faturayı görüntüle
                    </a>
                  </p>
                )}
              </>
            ) : (
              <p>Fatura henüz hazırlanmadı.</p>
            )}
            {!buyer && canWrite && order.payment === "paid" && !bill.data && (
              <button
                className="cx-button secondary"
                disabled={action.busy}
                onClick={async () => {
                  if (
                    await action.run(
                      () =>
                        client.requestInvoice(
                          order.id,
                          action.requestId("invoice"),
                        ),
                      "Fatura talebi alındı.",
                    )
                  )
                    bill.reload();
                }}
              >
                Fatura oluştur
              </button>
            )}
          </Resource>
        </Card>
      </div>
      {!buyer && canWrite && (
        <Card title="Kargo işlemleri">
          <Resource state={shipping}>
            {shipping.data ? (
              <>
                <Status value={shipping.data.status} />
                <p>
                  {shipping.data.carrier} ·{" "}
                  {shipping.data.tracking || "Takip numarası bekleniyor"}
                </p>
                {safeExternalUrl(shipping.data.labelUrl) && (
                  <a
                    className="cx-link"
                    href={safeExternalUrl(shipping.data.labelUrl)!}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Kargo etiketini görüntüle
                  </a>
                )}
              </>
            ) : order.payment === "paid" && order.shipment === "preparing" ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const carrier = String(
                    new FormData(e.currentTarget).get("carrier"),
                  );
                  if (
                    await action.run(
                      () =>
                        client.requestShipment(order.id, {
                          requestId: action.requestId(`ship:${carrier}`),
                          carrier,
                        }),
                      "Kargo talebi alındı.",
                    )
                  )
                    shipping.reload();
                }}
              >
                <Field label="Taşıyıcı">
                  <input name="carrier" required maxLength={80} />
                </Field>
                <button className="cx-button" disabled={action.busy}>
                  Gönderi oluştur
                </button>
              </form>
            ) : (
              <p>
                Ödenmiş ve hazırlanan siparişler için gönderi
                oluşturabilirsiniz.
              </p>
            )}
          </Resource>
        </Card>
      )}
      <Card title="İptal ve iade">
        <Resource state={returns}>
          {returns.data ? (
            <>
              <Status value={returns.data.status} />
              <p>{returns.data.reason}</p>
              {!buyer && canWrite && (
                <div className="cx-actions">
                  {(returns.data.status === "requested"
                    ? ["approve", "reject"]
                    : returns.data.status === "approved"
                      ? ["receive"]
                      : []
                  ).map((command) => (
                    <button
                      className="cx-button secondary"
                      key={command}
                      disabled={action.busy}
                      onClick={async () => {
                        const restock =
                          command === "receive" &&
                          confirm("İade ürünleri yeniden stoğa eklensin mi?");
                        if (
                          await action.run(() =>
                            client.transitionReturn(returns.data!.id, {
                              version: returns.data!.version,
                              action: command,
                              restock,
                            }),
                          )
                        ) {
                          returns.reload();
                          onChange();
                        }
                      }}
                    >
                      {
                        (
                          {
                            approve: "İadeyi onayla",
                            reject: "İadeyi reddet",
                            receive: "Ürünü teslim al",
                          } as Record<string, string>
                        )[command]
                      }
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              {canWrite &&
                order.payment === "pending" &&
                order.shipment === "preparing" && (
                  <button
                    className="cx-button danger"
                    disabled={action.busy}
                    onClick={async () => {
                      if (!confirm("Siparişi iptal etmek istiyor musunuz?"))
                        return;
                      if (
                        await action.run(() =>
                          client.cancel(order.id, order.version),
                        )
                      ) {
                        onChange();
                        returns.reload();
                      }
                    }}
                  >
                    Siparişi iptal et
                  </button>
                )}
              {((buyer &&
                canWrite &&
                order.payment === "paid" &&
                order.shipment === "delivered") ||
                (!buyer &&
                  canWrite &&
                  order.payment === "paid" &&
                  order.shipment === "preparing")) && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const reason = String(
                      new FormData(e.currentTarget).get("reason"),
                    );
                    if (
                      await action.run(
                        () =>
                          client.requestReturn(order.id, {
                            requestId: action.requestId(`refund:${reason}`),
                            reason,
                            ...(!buyer ? { version: order.version } : {}),
                          }),
                        "İade talebi alındı.",
                      )
                    ) {
                      returns.reload();
                      onChange();
                    }
                  }}
                >
                  <Field label="İade gerekçesi">
                    <textarea name="reason" required maxLength={1000} />
                  </Field>
                  <button className="cx-button danger" disabled={action.busy}>
                    {buyer
                      ? "Tam sipariş iadesi talep et"
                      : "Gönderilmemiş siparişi iptal / iade et"}
                  </button>
                </form>
              )}
            </>
          )}
        </Resource>
        <p className="cx-muted">
          İade ödemesi sağlayıcı onayıyla tamamlanır. Bu sürüm tam sipariş
          iadesini destekler.
        </p>
      </Card>
    </>
  );
}
