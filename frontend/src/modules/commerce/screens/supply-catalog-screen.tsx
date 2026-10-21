"use client";
import { MediaImage } from "@/modules/commerce/ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { z } from "zod";
import { supplyApi } from "../services/supply-api";
import { page, partner, publicSupplyProduct } from "../types/contracts";

import {
  Card,
  Empty,
  Feedback,
  Field,
  Heading,
  Pagination,
  Resource,
  Search,
  useListQuery,
} from "../components/ui";
import { useAction, useResource } from "../hooks/use-resource";
import { amount, money } from "../utils/commerce";
export function SupplyCatalogScreen({
  slug,
  partnerId,
  productId,
  canImport = true,
  canPurchase = true,
}: {
  slug: string;
  partnerId: string;
  productId?: string;
  canImport?: boolean;
  canPurchase?: boolean;
}) {
  const query = useListQuery(),
    base = `/stores/${encodeURIComponent(slug)}`,
    profile = useResource(`/public/partners/id/${partnerId}`, partner),
    catalog = useResource(
      productId
        ? `/public/partners/id/${partnerId}/products/${productId}`
        : `/public/partners/id/${partnerId}/products?${query}`,
      productId
        ? publicSupplyProduct.transform((item) => ({
            items: [item],
            page: 1,
            pages: 1,
            total: 1,
          }))
        : page(publicSupplyProduct),
    ),
    action = useAction(),
    router = useRouter();
  const [selected, setSelected] = useState<z.infer<
    typeof publicSupplyProduct
  > | null>(null);
  return (
    <>
      <Heading
        title={profile.data?.name || "Tedarikçi kataloğu"}
        description="Katalog aktarımı taslak ürün oluşturur; fiziksel tedarik stoğu mağaza stoğuna eklenmez."
      />
      <Feedback action={action} />
      <Search />
      <Resource state={profile}>
        <p>{profile.data?.bio}</p>
      </Resource>
      <Resource state={catalog}>
        <div className="cx-grid">
          {catalog.data?.items
            .filter((p) => !productId || p.id === productId)
            .map((p) => (
              <Card title={p.name} key={p.id}>
                {p.images[0] && (
                  <MediaImage
                    className="cx-photo"
                    src={p.images[0]}
                    alt={p.name}
                    loading="lazy"
                  />
                )}
                <p>{p.description}</p>
                <strong>{money(p.priceCents)}</strong>
                <p>
                  Minimum {p.minimum} adet · Stok {p.stock}
                </p>
                <div className="cx-actions">
                  <button className="cx-button" onClick={() => setSelected(p)}>
                    Satın al / kataloğa aktar
                  </button>
                  <Link className="cx-link" href={`/${slug}/admin/mesajlar`}>
                    İş bağlantılarım
                  </Link>
                </div>
              </Card>
            ))}
        </div>
        {!catalog.data?.items.length && <Empty />}
        {catalog.data && <Pagination {...catalog.data} />}
      </Resource>
      {selected && (
        <Card title={`${selected.name} · İşlem oluştur`}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget),
                mode = String(f.get("mode"));
              await action.run(async () => {
                if (mode === "import") {
                  const priceCents = amount(String(f.get("retailPrice")));
                  await supplyApi.importProduct(base, {
                    requestId: action.requestId(
                      `import:${selected.id}:${priceCents}`,
                    ),
                    partnerId,
                    productId: selected.id,
                    priceCents,
                  });
                  router.push(`/${slug}/admin/urunler`);
                } else {
                  const quantity = Number(f.get("quantity")),
                    maxTotalCents = amount(String(f.get("maximum"))),
                    input = {
                      partnerId,
                      productId: selected.id,
                      quantity,
                      maxTotalCents,
                      customer: String(f.get("customer")),
                      phone: String(f.get("phone")),
                      address: String(f.get("address")),
                      city: String(f.get("city")),
                    };
                  if (
                    !confirm(
                      `En fazla ${money(maxTotalCents)} tutarında tedarik siparişini bakiyenizden fonlamayı onaylıyor musunuz?`,
                    )
                  )
                    return;
                  await supplyApi.purchase(base, {
                    ...input,
                    requestId: action.requestId(JSON.stringify(input)),
                  });
                  router.push(`/${slug}/admin/tedarik-siparisleri`);
                }
              }, "İşlem kaydedildi.");
            }}
          >
            <Field label="İşlem">
              <select name="mode" defaultValue={canPurchase ? "buy" : "import"}>
                <option value="buy" disabled={!canPurchase}>
                  Tedarikçiden satın al
                </option>
                <option value="import" disabled={!canImport}>
                  Mağaza kataloğuna taslak aktar
                </option>
              </select>
            </Field>
            <div className="cx-grid">
              <Field label="Adet (satın alma)">
                <input
                  name="quantity"
                  type="number"
                  min={selected.minimum}
                  max={9999}
                  defaultValue={selected.minimum}
                />
              </Field>
              <Field label="Onayladığınız en yüksek toplam (TL)">
                <input
                  name="maximum"
                  inputMode="decimal"
                  defaultValue={String(
                    (selected.minimum * selected.priceCents) / 100,
                  )}
                />
              </Field>
              <Field label="Mağaza satış fiyatı (TL, katalog aktarımı)">
                <input
                  name="retailPrice"
                  inputMode="decimal"
                  defaultValue={String(selected.priceCents / 100)}
                />
              </Field>
              <Field label="Teslim alacak kişi">
                <input name="customer" maxLength={100} />
              </Field>
              <Field label="Telefon">
                <input name="phone" maxLength={30} />
              </Field>
              <Field label="Şehir">
                <input name="city" maxLength={120} />
              </Field>
            </div>
            <Field label="Teslimat adresi">
              <textarea name="address" maxLength={400} />
            </Field>
            <p className="cx-note">
              Aktif tedarikçi bağlantısı ve satın alma için yeterli
              kullanılabilir bakiye gerekir. Aktarım stok oluşturmaz.
            </p>
            <div className="cx-actions">
              <button
                className="cx-button"
                disabled={action.busy || (!canImport && !canPurchase)}
              >
                İşlemi onayla
              </button>
              <button
                className="cx-button secondary"
                type="button"
                onClick={() => setSelected(null)}
              >
                Vazgeç
              </button>
            </div>
          </form>
        </Card>
      )}
    </>
  );
}
