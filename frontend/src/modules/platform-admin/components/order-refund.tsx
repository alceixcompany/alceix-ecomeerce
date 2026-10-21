"use client";
import { refund, type BuyerOrder } from "@/modules/commerce/contracts";
import {
  Card,
  Feedback,
  Field,
  Resource,
  Status,
  useAction,
  useResource,
} from "@/modules/commerce/ui";
import { platformRefundsApi } from "../services/refunds-api";
export function PlatformOrderRefund({
  order,
  onChange,
}: {
  order: BuyerOrder & { storeId: string };
  onChange: () => void;
}) {
  const resource = useResource(
      platformRefundsApi.path(order.storeId, order.id),
      refund.nullable(),
      true,
    ),
    action = useAction();
  return (
    <Card title="Platform iade yönetimi">
      <p className="cx-wrap">Sipariş: {order.id}</p>
      <Feedback action={action} />
      <Resource state={resource}>
        {resource.data ? (
          <>
            <Status value={resource.data.status} />
            <p>{resource.data.reason}</p>
            {["requested", "approved"].includes(resource.data.status) && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  if (!confirm("İade kararı kaydedilsin mi?")) return;
                  if (
                    await action.run(() =>
                      platformRefundsApi.transition(
                        order.storeId,
                        resource.data!.id,
                        {
                          version: resource.data!.version,
                          action: String(f.get("action")),
                          restock: f.get("restock") === "on",
                        },
                      ),
                    )
                  ) {
                    resource.reload();
                    onChange();
                  }
                }}
              >
                <Field label="İade kararı">
                  <select name="action">
                    {resource.data.status === "requested" ? (
                      <>
                        <option value="approve">İade talebini onayla</option>
                        <option value="reject">Talebi reddet</option>
                      </>
                    ) : (
                      <option value="receive">
                        İade ürünleri teslim alındı
                      </option>
                    )}
                  </select>
                </Field>
                {resource.data.status === "approved" && (
                  <label className="cx-check">
                    <input name="restock" type="checkbox" />
                    Teslim alınan ürünleri stoğa ekle
                  </label>
                )}
                <button className="cx-button" disabled={action.busy}>
                  İade kararını kaydet
                </button>
              </form>
            )}
          </>
        ) : order.payment === "paid" && order.shipment === "preparing" ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const reason = String(
                new FormData(e.currentTarget).get("reason"),
              );
              if (!confirm("Bu siparişin tamamı için iade başlatılsın mı?"))
                return;
              if (
                await action.run(
                  () =>
                    platformRefundsApi.refund(order.storeId, order.id, {
                      requestId: action.requestId(reason),
                      version: order.version,
                      reason,
                    }),
                  "İade işlemi başlatıldı. Sağlayıcı sonucu bekleniyor.",
                )
              ) {
                resource.reload();
                onChange();
              }
            }}
          >
            <Field label="İade gerekçesi">
              <textarea name="reason" required maxLength={1000} />
            </Field>
            <button className="cx-button danger" disabled={action.busy}>
              Sevk edilmemiş siparişi iade et
            </button>
          </form>
        ) : (
          <p>Bu siparişte bekleyen iade talebi bulunmuyor.</p>
        )}
      </Resource>
      <p className="cx-note">
        Tam sipariş iadesi desteklenir. Ödeme iadesi doğrulanan sağlayıcı
        sonucuyla tamamlanır.
      </p>
    </Card>
  );
}
