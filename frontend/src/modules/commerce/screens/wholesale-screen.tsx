"use client";
import { useState } from "react";
import {
  Card,
  Empty,
  Feedback,
  Field,
  Heading,
  Pagination,
  Resource,
  Search,
  Status,
  useListQuery,
} from "../components/ui";
import { useAction, useResource } from "../hooks/use-resource";
import { supplyApi, wholesale } from "../services/supply-api";
import { page } from "../types/contracts";
import { date, money } from "../utils/commerce";

export function WholesaleScreen({
  base,
  side,
  canWrite = true,
  orderId,
}: {
  base: string;
  side: "store" | "partner";
  canWrite?: boolean;
  orderId?: string;
}) {
  const query = useListQuery(),
    resource = useResource(
      `${base}/wholesale-orders${orderId ? `/${encodeURIComponent(orderId)}` : `?${query}`}`,
      orderId
        ? wholesale.transform((item) => ({
            items: [item],
            page: 1,
            pages: 1,
            total: 1,
          }))
        : page(wholesale),
      true,
    ),
    action = useAction(),
    [selected, setSelected] = useState("");
  return (
    <>
      <Heading
        title="Tedarik siparişleri"
        description="B2B stok rezervasyonu, teslimat ve hakediş durumlarını takip edin."
      />
      <Feedback action={action} />
      {!orderId && <Search />}
      <Card>
        <Resource state={resource}>
          {resource.data?.items.map((o) => (
            <section key={o.id} className="cx-card">
              <div className="cx-row">
                <div>
                  <h3>{o.name}</h3>
                  <p>
                    {o.sku} · {o.quantity} adet · {date(o.createdAt)}
                  </p>
                  <Status value={o.status} />
                </div>
                <strong>{money(o.totalCents)}</strong>
              </div>
              <p>
                {o.customer} · {o.phone}
              </p>
              <p>
                {o.address}, {o.city}
              </p>
              <p>
                Takip: {o.tracking || "Henüz yok"} · Hakediş:{" "}
                {o.settled ? "Serbest bırakıldı" : "Bekliyor"}
              </p>
              {canWrite && o.status === "preparing" && (
                <div className="cx-actions">
                  {side === "partner" && !o.shipmentId && (
                    <button
                      className="cx-button"
                      onClick={() => setSelected(o.id)}
                    >
                      Kargo oluştur
                    </button>
                  )}
                  <button
                    className="cx-button danger"
                    disabled={action.busy}
                    onClick={async () => {
                      if (
                        confirm("Tedarik siparişi iptal edilsin mi?") &&
                        (await action.run(() =>
                          supplyApi.cancel(base, o.id, o.version),
                        ))
                      )
                        resource.reload();
                    }}
                  >
                    İptal et
                  </button>
                </div>
              )}
              {selected === o.id && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const carrier = String(
                      new FormData(e.currentTarget).get("carrier"),
                    );
                    if (
                      await action.run(
                        () =>
                          supplyApi.shipment(base, o.id, {
                            requestId: action.requestId(
                              `ship:${o.id}:${carrier}`,
                            ),
                            carrier,
                          }),
                        "Gönderi talebi alındı.",
                      )
                    ) {
                      setSelected("");
                      resource.reload();
                    }
                  }}
                >
                  <Field label="Taşıyıcı">
                    <input name="carrier" required maxLength={80} />
                  </Field>
                  <button className="cx-button" disabled={action.busy}>
                    Gönderiyi başlat
                  </button>
                </form>
              )}
            </section>
          ))}
          {!resource.data?.items.length && <Empty />}
          {resource.data && !orderId && <Pagination {...resource.data} />}
        </Resource>
      </Card>
    </>
  );
}
