"use client";
import { MediaImage } from "@/modules/commerce/ui";
import { productPayload } from "@/modules/customer-admin/commerce";
import { useState } from "react";
import { z } from "zod";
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
import { catalogApi, option, product } from "../services/catalog-api";
import { page } from "../types/contracts";
import { amount, money } from "../utils/commerce";

type Option = z.infer<typeof option>;
export function VariantsScreen({
  slug,
  canWrite = true,
}: {
  slug: string;
  canWrite?: boolean;
}) {
  const query = useListQuery(),
    base = `/stores/${encodeURIComponent(slug)}`,
    resource = useResource(`${base}/products?${query}`, page(product)),
    action = useAction();
  const [editing, setEditing] = useState<z.infer<typeof product> | null>(null),
    [open, setOpen] = useState(false),
    [options, setOptions] = useState<Option[]>([]),
    [images, setImages] = useState<string[]>([]);
  return (
    <>
      <Heading
        title="Varyant ve stok yönetimi"
        description="Her varyantın kalıcı kimliği, SKU'su, fiyatı ve kullanılabilir stoğu ayrıdır."
        actions={
          <button
            className="cx-button"
            disabled={!canWrite}
            onClick={() => {
              setEditing(null);
              setOptions([
                {
                  id: crypto.randomUUID(),
                  name: "",
                  sku: "",
                  priceCents: 0,
                  stock: 0,
                },
              ]);
              setImages([]);
              setOpen(true);
            }}
          >
            Varyantlı ürün oluştur
          </button>
        }
      />
      <Feedback action={action} />
      {open && (
        <Card title={editing?.name || "Yeni varyantlı ürün"}>
          <form
            key={editing?.id || "new"}
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              if (
                await action.run(async () => {
                  const payload = editing
                    ? productPayload(editing)
                    : {
                        name: String(f.get("name")),
                        category: String(f.get("category")),
                        description: String(f.get("description")),
                        sku: String(f.get("sku")),
                        barcode: "",
                        currency: "TRY",
                        costCents: 0,
                        model: "own",
                        seoTitle: "",
                        seoDescription: "",
                      };
                  const normalized = options.map((o, index) => ({
                    id: o.id,
                    name: o.name,
                    sku: o.sku,
                    stock: o.stock,
                    priceCents: amount(String(f.get(`variantPrice${index}`))),
                  }));
                  await catalogApi.save(base, editing?.id, {
                    ...payload,
                    options: normalized,
                    variants: normalized.map((o) => o.name),
                    priceCents: Math.min(
                      ...normalized.map((o) => o.priceCents),
                    ),
                    stock: normalized.reduce((s, o) => s + o.stock, 0),
                    images,
                    status: f.get("live") === "on" ? "live" : "draft",
                    ...(editing ? { version: editing.version } : {}),
                  });
                })
              ) {
                setOpen(false);
                resource.reload();
              }
            }}
          >
            <div className="cx-grid">
              <Field label="Ürün adı">
                <input
                  name="name"
                  required
                  maxLength={120}
                  defaultValue={editing?.name}
                  disabled={!!editing}
                />
              </Field>
              <Field label="Kategori">
                <input
                  name="category"
                  required
                  maxLength={40}
                  defaultValue={editing?.category}
                  disabled={!!editing}
                />
              </Field>
              <Field label="Ana SKU">
                <input
                  name="sku"
                  required
                  maxLength={50}
                  defaultValue={editing?.sku}
                  disabled={!!editing}
                />
              </Field>
            </div>
            {!editing && (
              <Field label="Açıklama">
                <textarea name="description" maxLength={2000} />
              </Field>
            )}
            {options.map((o, index) => (
              <section key={o.id} className="cx-card">
                <h3>Varyant {index + 1}</h3>
                <div className="cx-grid">
                  <Field label="Varyant adı">
                    <input
                      required
                      maxLength={40}
                      value={o.name}
                      onChange={(e) =>
                        setOptions((v) =>
                          v.map((x, i) =>
                            i === index ? { ...x, name: e.target.value } : x,
                          ),
                        )
                      }
                    />
                  </Field>
                  <Field label="Varyant SKU">
                    <input
                      required
                      maxLength={50}
                      value={o.sku}
                      disabled={editing?.options?.some((x) => x.id === o.id)}
                      onChange={(e) =>
                        setOptions((v) =>
                          v.map((x, i) =>
                            i === index ? { ...x, sku: e.target.value } : x,
                          ),
                        )
                      }
                    />
                  </Field>
                  <Field label="Fiyat (TL)">
                    <input
                      inputMode="decimal"
                      defaultValue={o.priceCents / 100}
                      required
                      name={`variantPrice${index}`}
                    />
                  </Field>
                  <Field label="Kullanılabilir stok">
                    <input
                      type="number"
                      min={0}
                      max={9999999}
                      required
                      value={o.stock}
                      onChange={(e) =>
                        setOptions((v) =>
                          v.map((x, i) =>
                            i === index
                              ? { ...x, stock: Number(e.target.value) }
                              : x,
                          ),
                        )
                      }
                    />
                  </Field>
                </div>
                <p>Rezerve stok: {o.reservedStock || 0}</p>
                {!editing?.options?.some((x) => x.id === o.id) && (
                  <button
                    className="cx-button danger"
                    type="button"
                    disabled={options.length === 1}
                    onClick={() =>
                      setOptions(options.filter((x) => x.id !== o.id))
                    }
                  >
                    Yeni varyantı kaldır
                  </button>
                )}
              </section>
            ))}
            <button
              className="cx-button secondary"
              type="button"
              disabled={options.length >= 30}
              onClick={() =>
                setOptions([
                  ...options,
                  {
                    id: crypto.randomUUID(),
                    name: "",
                    sku: "",
                    priceCents: 0,
                    stock: 0,
                  },
                ])
              }
            >
              Varyant ekle
            </button>
            <Field label="Ürün görseli">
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

                    const r = await catalogApi.upload(base, form);
                    setImages((v) => [...v, r.url]);
                  });
                }}
              />
            </Field>
            <div className="cx-actions">
              {images.map((url) => (
                <MediaImage
                  key={url}
                  className="cx-avatar"
                  src={url}
                  alt="Ürün görseli"
                />
              ))}
            </div>
            <label className="cx-check">
              <input
                name="live"
                type="checkbox"
                defaultChecked={editing?.status === "live"}
              />
              Satışa aç
            </label>
            <p className="cx-note">
              Geçmiş varyant kimlikleri ve SKU kodları korunur. Satışı durdurmak
              için kullanılabilir stoğu sıfırlayın.
            </p>
            <div className="cx-actions">
              <button className="cx-button" disabled={action.busy || !canWrite}>
                Ürünü ve varyantları kaydet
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
          {resource.data?.items.map((p) => (
            <div className="cx-row" key={p.id}>
              <div>
                <strong>{p.name}</strong>
                <p>
                  {p.options?.length
                    ? `${p.options.length} varyant`
                    : "Toplam ürün stoku modeli"}{" "}
                  · {p.stock} stok · {money(p.priceCents)}
                </p>
              </div>
              {p.options?.length ? (
                <button
                  className="cx-button secondary"
                  disabled={!canWrite}
                  onClick={() => {
                    setEditing(p);
                    setOptions(p.options!);
                    setImages(p.images);
                    setOpen(true);
                  }}
                >
                  Varyantları düzenle
                </button>
              ) : (
                <p className="cx-muted">
                  Eski stok modeli otomatik dönüştürülemez.
                </p>
              )}
            </div>
          ))}
          {!resource.data?.items.length && <Empty />}
          {resource.data && <Pagination {...resource.data} />}
        </Resource>
      </Card>
    </>
  );
}
