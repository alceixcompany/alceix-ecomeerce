"use client";
import { page, supplyProduct } from "@/modules/commerce/contracts";
import { amount, money } from "@/modules/commerce/format";
import {
  Card,
  Empty,
  Feedback,
  Field,
  Heading,
  MediaImage,
  Pagination,
  Resource,
  Search,
  Status,
  useAction,
  useListQuery,
  useResource,
} from "@/modules/commerce/ui";
import { useState } from "react";
import { z } from "zod";
import { usePartner } from "../components/partner-shell";
import { partnerApi } from "../services/partner-api";
export function PartnerProducts() {
  const { partner, capabilities } = usePartner(),
    query = useListQuery(),
    base = `/partners/${partner.id}/products`,
    resource = useResource(`${base}?${query}`, page(supplyProduct)),
    action = useAction();
  const [editing, setEditing] = useState<z.infer<typeof supplyProduct> | null>(
      null,
    ),
    [open, setOpen] = useState(false),
    [images, setImages] = useState<string[]>([]);
  return (
    <>
      <Heading
        title="Tedarik ürün kataloğu"
        description="Stok ve minimum adetler mağaza stoklarından ayrı yönetilir."
        actions={
          capabilities.includes("catalog-write") && (
            <button
              className="cx-button"
              onClick={() => {
                setEditing(null);
                setImages([]);
                setOpen(true);
              }}
            >
              Ürün ekle
            </button>
          )
        }
      />
      <Feedback action={action} />
      {open && (
        <Card title={editing ? "Ürünü düzenle" : "Yeni tedarik ürünü"}>
          <form
            key={editing?.id || "new"}
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              if (
                await action.run(async () => {
                  const input = {
                    name: String(f.get("name")),
                    sku: String(f.get("sku")),
                    category: String(f.get("category")),
                    description: String(f.get("description")),
                    priceCents: amount(String(f.get("price"))),
                    stock: Number(f.get("stock")),
                    minimum: Number(f.get("minimum")),
                    images,
                    active: f.get("active") === "on",
                    ...(editing ? { version: editing.version } : {}),
                  };
                  await partnerApi.saveProduct(base, editing?.id, input);
                })
              ) {
                setOpen(false);
                resource.reload();
              }
            }}
          >
            <div className="cx-grid">
              {[
                ["name", "Ürün adı"],
                ["sku", "SKU"],
                ["category", "Kategori"],
              ].map(([key, label]) => (
                <Field label={label} key={key}>
                  <input
                    name={key}
                    required={key !== "category"}
                    maxLength={key === "name" ? 150 : 60}
                    defaultValue={editing?.[key as "name" | "sku" | "category"]}
                  />
                </Field>
              ))}
              <Field label="Birim fiyat (TL)">
                <input
                  name="price"
                  inputMode="decimal"
                  required
                  defaultValue={editing ? String(editing.priceCents / 100) : ""}
                />
              </Field>
              <Field label="Kullanılabilir stok">
                <input
                  name="stock"
                  type="number"
                  min={0}
                  max={9999999}
                  required
                  defaultValue={editing?.stock || 0}
                />
              </Field>
              <Field label="Minimum sipariş adedi">
                <input
                  name="minimum"
                  type="number"
                  min={1}
                  max={9999}
                  required
                  defaultValue={editing?.minimum || 1}
                />
              </Field>
            </div>
            <Field label="Ürün açıklaması">
              <textarea
                name="description"
                maxLength={2000}
                defaultValue={editing?.description}
              />
            </Field>
            <Field label="Görsel yükle (en fazla 6)">
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                disabled={action.busy || images.length >= 6}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  void action.run(async () => {
                    if (file.size > 15 * 1024 * 1024)
                      throw new Error("Görsel en fazla 15 MB olabilir.");
                    const form = new FormData();
                    form.append("file", file);
                    const r = await partnerApi.upload(
                      partner.id,
                      "product",
                      form,
                    );
                    setImages((current) => [...current, r.url].slice(0, 6));
                  });
                }}
              />
            </Field>
            <div className="cx-actions">
              {images.map((url, i) => (
                <div key={url}>
                  <MediaImage
                    className="cx-avatar"
                    src={url}
                    alt={`Ürün görseli ${i + 1}`}
                  />
                  <button
                    type="button"
                    onClick={() => setImages(images.filter((x) => x !== url))}
                  >
                    Kaldır
                  </button>
                </div>
              ))}
            </div>
            <label className="cx-check">
              <input
                name="active"
                type="checkbox"
                defaultChecked={editing?.active}
              />
              Public katalogda yayınla
            </label>
            <div className="cx-actions">
              <button className="cx-button" disabled={action.busy}>
                Kaydet
              </button>
              <button
                className="cx-button secondary"
                type="button"
                onClick={() => setOpen(false)}
              >
                Vazgeç
              </button>
            </div>
          </form>
        </Card>
      )}
      <Search />
      <Card>
        <Resource state={resource}>
          <div className="cx-table">
            <table>
              <thead>
                <tr>
                  <th>Ürün</th>
                  <th>Fiyat</th>
                  <th>Stok / rezerve</th>
                  <th>Minimum</th>
                  <th>Durum</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {resource.data?.items.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.name}</strong>
                      <p>{p.sku}</p>
                    </td>
                    <td>{money(p.priceCents)}</td>
                    <td>
                      {p.stock} / {p.reservedStock}
                    </td>
                    <td>{p.minimum}</td>
                    <td>
                      <Status value={p.active ? "active" : "closed"} />
                    </td>
                    <td>
                      {capabilities.includes("catalog-write") && (
                        <button
                          className="cx-button secondary"
                          onClick={() => {
                            setEditing(p);
                            setImages(p.images);
                            setOpen(true);
                          }}
                        >
                          Düzenle
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!resource.data?.items.length && <Empty />}
          {resource.data && <Pagination {...resource.data} />}
        </Resource>
      </Card>
    </>
  );
}
