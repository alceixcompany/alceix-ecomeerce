"use client";
import { address } from "@/modules/account/contracts";
import { cartSchema } from "@/modules/storefront";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { z } from "zod";
import {
  Card,
  Empty,
  Feedback,
  Field,
  Heading,
  Resource,
} from "../components/ui";
import { useAction, useResource } from "../hooks/use-resource";
import { createCheckout } from "../services/checkout-api";
import { money } from "../utils/commerce";
export function CheckoutScreen({ slug }: { slug: string }) {
  const base = `/public/stores/${encodeURIComponent(slug)}`,
    cart = useResource(`${base}/cart`, cartSchema),
    addresses = useResource("/account/addresses", z.array(address)),
    action = useAction(),
    router = useRouter();
  const [selected, setSelected] = useState("");
  const target = addresses.data?.find((a) => a.id === selected);
  return (
    <div className="cx-page">
      <Heading
        title="Siparişinizi tamamlayın"
        description="Teslimat bilgilerinizi kontrol edin. Son fiyat, stok ve kargo sunucuda doğrulanır."
        actions={
          <Link
            className="cx-button secondary"
            href={`/${encodeURIComponent(slug)}`}
          >
            Mağazaya dön
          </Link>
        }
      />
      <Feedback action={action} />
      <Resource state={cart}>
        {cart.data && cart.data.items.length > 0 ? (
          <div className="cx-split">
            <Card title="Teslimat bilgileri">
              <Resource state={addresses}>
                <Field label="Kayıtlı adres">
                  <select
                    value={selected}
                    onChange={(e) => setSelected(e.target.value)}
                  >
                    <option value="">Yeni adres gir</option>
                    {addresses.data?.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.title} · {a.city}
                      </option>
                    ))}
                  </select>
                </Field>
              </Resource>
              <form
                key={selected}
                onSubmit={async (e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget),
                    input = {
                      cartVersion: cart.data!.version,
                      customer: String(f.get("customer")),
                      phone: String(f.get("phone")),
                      city: String(f.get("city")),
                      address: String(f.get("address")),
                      customerNote: String(f.get("customerNote")),
                    };
                  await action.run(async () => {
                    const order = await createCheckout(slug, {
                      ...input,
                      requestId: action.requestId(JSON.stringify(input)),
                    });
                    router.push(`/hesabim/siparisler/${order.id}`);
                  }, "Sipariş oluşturuldu.");
                }}
              >
                <div className="cx-grid">
                  <Field label="Ad soyad">
                    <input
                      name="customer"
                      required
                      maxLength={100}
                      defaultValue={target?.customer}
                      autoComplete="name"
                    />
                  </Field>
                  <Field label="Telefon">
                    <input
                      name="phone"
                      type="tel"
                      maxLength={30}
                      defaultValue={target?.phone}
                      autoComplete="tel"
                    />
                  </Field>
                </div>
                <Field label="Şehir">
                  <input
                    name="city"
                    required
                    maxLength={120}
                    defaultValue={target?.city}
                    autoComplete="address-level1"
                  />
                </Field>
                <Field label="Açık adres">
                  <textarea
                    name="address"
                    required
                    maxLength={400}
                    defaultValue={target?.address}
                    autoComplete="street-address"
                  />
                </Field>
                <Field label="Sipariş notu (isteğe bağlı)">
                  <textarea name="customerNote" maxLength={500} />
                </Field>
                <p className="cx-note">
                  Siparişi oluşturduktan sonra ödeme sayfasına geçebilirsiniz.
                  Sepet stok ayırmaz; stok sipariş oluşturulurken ayrılır.
                </p>
                <button
                  className="cx-button"
                  disabled={action.busy || !cart.data.valid}
                >
                  {action.busy
                    ? "Sipariş oluşturuluyor…"
                    : "Siparişi oluştur ve ödemeye geç"}
                </button>
              </form>
            </Card>
            <Card title="Sepet özeti">
              {cart.data.items.map((item, i) => (
                <div className="cx-row" key={i}>
                  <div>
                    <strong>{item.name}</strong>
                    <p>{item.quantity} adet</p>
                  </div>
                  {money(item.lineTotalCents)}
                </div>
              ))}
              <div className="cx-row">
                <strong>Ürünler toplamı</strong>
                <strong>{money(cart.data.totalCents)}</strong>
              </div>
              <p className="cx-muted">
                Kargo ve varsa indirim ödeme hazırlığında hesaplanır.
              </p>
              {cart.data.issues.map((issue) => (
                <p className="cx-feedback is-error" role="alert" key={issue}>
                  {issue}
                </p>
              ))}
            </Card>
          </div>
        ) : (
          <Empty>
            Sepetiniz boş. Alışverişe devam etmek için mağazaya dönün.
          </Empty>
        )}
      </Resource>
    </div>
  );
}
