"use client";
import { MediaImage } from "@/modules/commerce/ui";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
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
  Status,
  useListQuery,
} from "../components/ui";
import { useAction, useResource } from "../hooks/use-resource";
import { studioApi } from "../services/studio-api";
import { page, studioBalance, studioJob } from "../types/contracts";
import { money } from "../utils/commerce";
import { StudioPurchases } from "./studio-purchases";
const studioProduct = z.object({
  id: z.uuid(),
  name: z.string(),
  images: z.array(z.string()),
  version: z.number().int(),
});
const products = page(studioProduct);
export function StudioScreen({
  base,
  canWrite = true,
}: {
  base: string;
  canWrite?: boolean;
}) {
  const params = useSearchParams(),
    router = useRouter(),
    pathname = usePathname();
  const catalogQuery = new URLSearchParams({
    limit: "20",
    page: String(Math.max(1, Number(params.get("productPage")) || 1)),
    q: (params.get("productSearch") || "").slice(0, 120),
  });
  function changeCatalog(
    pageNumber: number,
    search = params.get("productSearch") || "",
  ) {
    const next = new URLSearchParams(params);
    next.set("productPage", String(pageNumber));
    next.set("productSearch", search);
    router.push(`${pathname}?${next}`);
  }
  const query = useListQuery(),
    balance = useResource(`${base}/studio`, studioBalance, true),
    jobs = useResource(`${base}/studio/jobs?${query}`, page(studioJob), true),
    catalog = useResource(`${base}/products?${catalogQuery}`, products),
    action = useAction();
  const [selected, setSelected] = useState("");
  const selectedProduct = useResource(
    selected ? `${base}/products/${selected}` : null,
    studioProduct,
  );
  const product = selectedProduct.data;
  return (
    <>
      <Heading
        title="AI görsel stüdyosu"
        description="Katalog görsellerinizden yeni üretimler hazırlayın. Sonuçlar gerçek sağlayıcı işi tamamlandığında görünür."
      />
      <Feedback action={action} />
      <div className="cx-grid">
        <Card title="Görsel üret">
          <form
            className="cx-toolbar"
            onSubmit={(e) => {
              e.preventDefault();
              changeCatalog(
                1,
                String(new FormData(e.currentTarget).get("search")),
              );
            }}
          >
            <Field label="Katalogda ürün ara">
              <input
                name="search"
                defaultValue={params.get("productSearch") || ""}
                maxLength={120}
              />
            </Field>
            <button className="cx-button secondary">Ara</button>
          </form>
          <Resource state={catalog}>
            <div className="cx-actions">
              <span>
                {catalog.data?.total || 0} ürün · Sayfa{" "}
                {catalog.data?.page || 1}
              </span>
              {catalog.data && catalog.data.page > 1 && (
                <button
                  className="cx-button secondary"
                  onClick={() => changeCatalog(catalog.data!.page - 1)}
                >
                  Önceki ürünler
                </button>
              )}
              {catalog.data && catalog.data.page < catalog.data.pages && (
                <button
                  className="cx-button secondary"
                  onClick={() => changeCatalog(catalog.data!.page + 1)}
                >
                  Sonraki ürünler
                </button>
              )}
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                const input = {
                  productId: selected,
                  sourceUrl: String(f.get("source")),
                  mode: String(f.get("mode")),
                  ratio: String(f.get("ratio")),
                  prompt: String(f.get("prompt")),
                };
                if (
                  await action.run(
                    () =>
                      studioApi.create(base, {
                        ...input,
                        requestId: action.requestId(JSON.stringify(input)),
                      }),
                    "Üretim kuyruğa alındı.",
                  )
                ) {
                  action.forget(JSON.stringify(input));
                  jobs.reload();
                  balance.reload();
                }
              }}
            >
              <Field label="Ürün">
                <select
                  required
                  value={selected}
                  onChange={(e) => setSelected(e.target.value)}
                >
                  <option value="">Ürün seçin</option>
                  {product &&
                    !catalog.data?.items.some((p) => p.id === product.id) && (
                      <option value={product.id}>{product.name}</option>
                    )}
                  {catalog.data?.items.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Kaynak görsel">
                <select name="source" key={selected} required>
                  {product?.images.map((url, i) => (
                    <option key={url} value={url}>
                      Görsel {i + 1}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="cx-grid">
                <Field label="Üretim türü">
                  <select name="mode">
                    <option value="model">Model</option>
                    <option value="scene">Sahne</option>
                    <option value="upscale">Çözünürlük</option>
                  </select>
                </Field>
                <Field label="Görsel oranı">
                  <select name="ratio">
                    <option>1:1</option>
                    <option>4:5</option>
                    <option>16:9</option>
                  </select>
                </Field>
              </div>
              <Field label="Görsel açıklaması">
                <textarea name="prompt" maxLength={1000} />
              </Field>
              <button
                className="cx-button"
                disabled={action.busy || !canWrite || !product?.images.length}
              >
                Üretimi başlat
              </button>
            </form>
          </Resource>
        </Card>
        <Card title="Kredi bakiyesi">
          <Resource state={balance}>
            <strong>{balance.data?.credits.available ?? "—"} kredi</strong>
            {balance.data?.policy ? (
              <>
                <p>
                  Model: {balance.data.policy.costs.model} · Sahne:{" "}
                  {balance.data.policy.costs.scene} · Çözünürlük:{" "}
                  {balance.data.policy.costs.upscale} kredi
                </p>
                <p>1 kredi: {money(balance.data.policy.creditPriceCents)}</p>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const credits = Number(
                      new FormData(e.currentTarget).get("credits"),
                    );
                    await action.run(async () => {
                      const purchase = await studioApi.purchase(base, {
                        requestId: action.requestId(`credits:${credits}`),
                        credits,
                      });
                      window.location.assign(
                        `/ai-kredi-sonucu?purchase=${purchase.id}`,
                      );
                    });
                  }}
                >
                  <Field label="Satın alınacak kredi">
                    <input
                      name="credits"
                      type="number"
                      min={1}
                      max={1000000}
                      required
                      defaultValue={100}
                    />
                  </Field>
                  <button
                    className="cx-button secondary"
                    disabled={action.busy || !canWrite}
                  >
                    Kredi satın al
                  </button>
                </form>
              </>
            ) : (
              <p>Platform kredi politikası henüz tanımlanmadı.</p>
            )}
          </Resource>
        </Card>
      </div>
      <StudioPurchases base={base} canWrite={canWrite} />
      <Card title="Üretim geçmişi">
        <Resource state={jobs}>
          <div className="cx-grid">
            {jobs.data?.items.map((job) => (
              <section className="cx-card" key={job.id}>
                <h3>
                  {catalog.data?.items.find((p) => p.id === job.productId)
                    ?.name || "Ürün görseli"}
                </h3>
                <Status value={job.status} />
                <p>
                  {job.mode} · {job.ratio} · {job.cost} kredi
                </p>
                {job.outputs.map((url) => (
                  <div key={url}>
                    <MediaImage
                      className="cx-photo"
                      src={url}
                      alt="AI üretim sonucu"
                      loading="lazy"
                    />
                    <a
                      className="cx-link"
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Görseli aç
                    </a>
                  </div>
                ))}
                {job.status === "queued" && canWrite && (
                  <button
                    className="cx-button danger"
                    disabled={action.busy}
                    onClick={async () => {
                      if (
                        await action.run(() => studioApi.cancel(base, job.id))
                      ) {
                        jobs.reload();
                        balance.reload();
                      }
                    }}
                  >
                    Üretimi iptal et
                  </button>
                )}
                {job.status === "completed" && canWrite && (
                  <button
                    className="cx-button secondary"
                    disabled={action.busy}
                    onClick={() =>
                      action.run(async () => {
                        const target = await studioApi.product(
                          base,
                          job.productId,
                        );
                        await studioApi.publish(base, job.id, {
                          cover: true,
                          productVersion: target.version,
                        });
                        catalog.reload();
                      }, "Görsel ürünün kapak görseli olarak kaydedildi.")
                    }
                  >
                    Ürünün kapak görseli yap
                  </button>
                )}
              </section>
            ))}
          </div>
          {!jobs.data?.items.length && <Empty>Henüz üretim yok.</Empty>}
          {jobs.data && <Pagination {...jobs.data} />}
        </Resource>
      </Card>
    </>
  );
}
