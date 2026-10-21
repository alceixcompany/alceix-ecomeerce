"use client";
import { OrderCommerce, SupportScreen } from "@/modules/commerce";
import { saveStoreCommunicationPreference } from "@/modules/commerce/checkout";
import { buyerOrder, page } from "@/modules/commerce/contracts";
import { date, money } from "@/modules/commerce/format";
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
  useAction,
  useListQuery,
  useResource,
} from "@/modules/commerce/ui";
import Link from "next/link";
import { z } from "zod";
import { accountApi } from "../services/account-api";
const accountOrder = buyerOrder.extend({
  store: z.object({ slug: z.string(), name: z.string() }),
});
export function BuyerOrders() {
  const query = useListQuery(),
    resource = useResource(`/account/orders?${query}`, page(accountOrder));
  return (
    <>
      <Heading
        title="Siparişlerim"
        description="Tüm mağazalardan yaptığınız alışverişleri takip edin."
      />
      <Search />
      <Card>
        <Resource state={resource}>
          {resource.data?.items.map((o) => (
            <div className="cx-row" key={o.id}>
              <div>
                <strong>{o.store.name}</strong>
                <p>
                  {date(o.createdAt)} · {o.items.length} ürün
                </p>
                <div className="cx-actions">
                  <Status value={o.payment} />
                  <Status value={o.shipment} />
                </div>
              </div>
              <div>
                <strong>{money(o.totalCents)}</strong>
                <p>
                  <Link
                    className="cx-link"
                    href={`/hesabim/siparisler/${o.id}`}
                  >
                    Siparişi görüntüle
                  </Link>
                </p>
              </div>
            </div>
          ))}
          {!resource.data?.items.length && (
            <Empty>Henüz siparişiniz bulunmuyor.</Empty>
          )}
          {resource.data && <Pagination {...resource.data} />}
        </Resource>
      </Card>
    </>
  );
}
export function BuyerOrderDetail({ id }: { id: string }) {
  const resource = useResource(
      `/account/orders/${encodeURIComponent(id)}`,
      accountOrder,
      true,
    ),
    action = useAction();
  const order = resource.data;
  return (
    <>
      <Heading
        title="Sipariş ayrıntısı"
        actions={
          <Link className="cx-button secondary" href="/hesabim/siparisler">
            Siparişlerime dön
          </Link>
        }
      />
      <Feedback action={action} />
      <Resource state={resource}>
        {order && (
          <>
            <Card title={order.store.name}>
              <div className="cx-actions">
                <Status value={order.payment} />
                <Status value={order.shipment} />
                <span>{date(order.createdAt)}</span>
              </div>
              {order.items.map((i, index) => (
                <div className="cx-row" key={index}>
                  <div>
                    <strong>{i.name}</strong>
                    <p>
                      {i.variant} · {i.quantity} adet
                    </p>
                  </div>
                  <strong>{money(i.unitCents * i.quantity)}</strong>
                </div>
              ))}
              <div className="cx-row">
                <span>Kargo</span>
                {money(order.shippingCents)}
              </div>
              <div className="cx-row">
                <span>İndirim</span>
                {money(order.discountCents)}
              </div>
              <div className="cx-row">
                <strong>Toplam</strong>
                <strong>{money(order.totalCents)}</strong>
              </div>
              <p>
                {order.customer} · {order.phone}
              </p>
              <p>
                {order.address}, {order.city}
              </p>
              {order.tracking && <p>Kargo takip numarası: {order.tracking}</p>}
              <p className="cx-wrap">Sipariş numarası: {order.id}</p>
            </Card>
            <OrderCommerce
              slug={order.store.slug}
              order={order}
              buyer
              onChange={resource.reload}
            />
            <details>
              <summary className="cx-link">
                Mağazanın pazarlama iletileri
              </summary>
              <Card title="Mağazaya özel iletişim izni">
                <p>
                  Bu tercih yalnızca {order.store.name} mağazasını kapsar. İzin
                  verebilmek için doğrulanmış e-posta ve müşteri kaydı gerekir.
                  Hesap genelindeki kanal tercihlerinizi de profilinizden
                  yönetebilirsiniz.
                </p>
                <div className="cx-actions">
                  <button
                    className="cx-button secondary"
                    disabled={action.busy}
                    onClick={() =>
                      void action.run(
                        () =>
                          saveStoreCommunicationPreference(
                            order.store.slug,
                            true,
                          ),
                        "Bu mağazanın pazarlama iletilerine izin verdiniz.",
                      )
                    }
                  >
                    Bu mağazaya izin ver
                  </button>
                  <button
                    className="cx-button secondary"
                    disabled={action.busy}
                    onClick={() =>
                      void action.run(
                        () =>
                          saveStoreCommunicationPreference(
                            order.store.slug,
                            false,
                          ),
                        "Bu mağazanın pazarlama iletileri durduruldu.",
                      )
                    }
                  >
                    Mağaza iletilerini durdur
                  </button>
                </div>
              </Card>
            </details>
            <details>
              <summary className="cx-link">
                Bu mağazayla destek görüşmesi
              </summary>
              <SupportScreen
                base={`/public/stores/${encodeURIComponent(order.store.slug)}`}
                buyer
              />
            </details>
            {order.payment === "paid" && order.shipment === "delivered" && (
              <Card title="Alışverişinizi değerlendirin">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    await action.run(
                      () =>
                        accountApi.orderReview(order.store.slug, id, {
                          rating: Number(f.get("rating")),
                          text: String(f.get("text")),
                        }),
                      "Değerlendirmeniz incelemeye gönderildi.",
                    );
                  }}
                >
                  <Field label="Puan">
                    <select name="rating">
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>
                          {n} / 5
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Yorumunuz">
                    <textarea name="text" required maxLength={2000} />
                  </Field>
                  <button className="cx-button" disabled={action.busy}>
                    Yorumu gönder
                  </button>
                </form>
              </Card>
            )}
          </>
        )}
      </Resource>
    </>
  );
}
