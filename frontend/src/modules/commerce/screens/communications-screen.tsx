"use client";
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
import {
  communicationsApi,
  coupon,
  draft,
} from "../services/communications-api";
import { batch, page } from "../types/contracts";

export function CommunicationsScreen({
  slug,
  canWrite = true,
}: {
  slug: string;
  canWrite?: boolean;
}) {
  const base = `/stores/${encodeURIComponent(slug)}`,
    query = useListQuery(),
    params = useSearchParams(),
    router = useRouter(),
    path = usePathname(),
    [kind, setKind] = useState("email"),
    action = useAction();
  const listQuery = new URLSearchParams(query);
  listQuery.delete("q");
  listQuery.set("kind", kind);
  const drafts = useResource(
      `${base}/crm/communications?${listQuery}`,
      page(draft),
    ),
    coupons = useResource(`${base}/coupons?${query}`, page(coupon)),
    selected = params.get("batch") || "",
    delivery = useResource(
      z.uuid().safeParse(selected).success
        ? `${base}/delivery-batches/${selected}`
        : null,
      batch,
      true,
    );
  return (
    <>
      <Heading
        title="İletişim, gönderimler ve kuponlar"
        description="Taslak hazırlama ve gerçek gönderim ayrı işlemlerdir. Gönderim sırasında izinler yeniden kontrol edilir."
      />
      <Feedback action={action} />
      <Card title="İletişim taslağı">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget),
              input = {
                kind,
                subject: String(f.get("subject")),
                message: String(f.get("message")),
                segment: String(f.get("segment")),
              };
            if (
              await action.run(
                () =>
                  communicationsApi.draft(base, {
                    ...input,
                    requestId: action.requestId(JSON.stringify(input)),
                  }),
                "Taslak kaydedildi. Henüz gönderim yapılmadı.",
              )
            )
              drafts.reload();
          }}
        >
          <Field label="Taslak türü">
            <select value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="email">E-posta</option>
              <option value="campaign">Kampanya</option>
            </select>
          </Field>
          <Field label="Konu">
            <input name="subject" required maxLength={200} />
          </Field>
          <Field label="Mesaj">
            <textarea name="message" required maxLength={8000} />
          </Field>
          <Field label="Hedef segment">
            <select name="segment">
              {[
                ["all", "Tüm izinli müşteriler"],
                ["new", "Yeni müşteriler"],
                ["vip", "VIP"],
                ["cart", "Sepeti olanlar"],
                ["inactive", "Hareketsiz müşteriler"],
              ].map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
          <button className="cx-button" disabled={action.busy || !canWrite}>
            Taslağı kaydet
          </button>
        </form>
      </Card>
      <Card title="Kaydedilmiş taslaklar">
        <Resource state={drafts}>
          {drafts.data?.items.map((d) => (
            <section className="cx-card" key={d.id}>
              <h3>{d.subject}</h3>
              <p>{d.message}</p>
              <p>Segment: {d.segment}</p>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (
                    !confirm(
                      "Bu taslakla uygun ve izinli alıcılara gerçek gönderim başlatılsın mı?",
                    )
                  )
                    return;
                  const channel = String(
                    new FormData(e.currentTarget).get("channel"),
                  );
                  await action.run(async () => {
                    const result = await communicationsApi.send(base, d.id, {
                      requestId: action.requestId(
                        `${d.id}:${d.version}:${channel}`,
                      ),
                      version: d.version,
                      channel,
                    });
                    const next = new URLSearchParams(params);
                    next.set("batch", result.id);
                    router.push(`${path}?${next}`);
                  }, "Gönderim kuyruğu oluşturuldu.");
                }}
              >
                <Field label="Gönderim kanalı">
                  <select name="channel">
                    <option value="email">E-posta</option>
                    <option value="sms">SMS</option>
                    <option value="whatsapp">WhatsApp</option>
                  </select>
                </Field>
                <button
                  className="cx-button secondary"
                  disabled={action.busy || !canWrite}
                >
                  Gerçek gönderimi başlat
                </button>
              </form>
            </section>
          ))}
          {!drafts.data?.items.length && <Empty />}
          {drafts.data && <Pagination {...drafts.data} />}
        </Resource>
      </Card>
      {selected && (
        <Card title="Gönderim durumu">
          <Resource state={delivery}>
            {delivery.data && (
              <>
                <h3>{delivery.data.subject}</h3>
                <Status value={delivery.data.status} />
                <div className="cx-grid">
                  {Object.entries(delivery.data.counts).map(
                    ([status, count]) => (
                      <div className="cx-row" key={status}>
                        <Status value={status} />
                        <strong>{count}</strong>
                      </div>
                    ),
                  )}
                </div>
                {["queued", "producing", "enqueued"].includes(
                  delivery.data.status,
                ) && (
                  <button
                    className="cx-button danger"
                    disabled={action.busy || !canWrite}
                    onClick={async () => {
                      if (
                        await action.run(
                          () =>
                            communicationsApi.cancel(
                              base,
                              selected,
                              delivery.data!.version,
                            ),
                          "Yeni gönderimler durduruldu. Dış servise iletilmiş işler için gerçek sonuç beklenir.",
                        )
                      )
                        delivery.reload();
                    }}
                  >
                    Gönderimi durdur
                  </button>
                )}
              </>
            )}
          </Resource>
        </Card>
      )}
      <CouponManager base={base} resource={coupons} canWrite={canWrite} />
    </>
  );
}
function CouponManager({
  base,
  resource,
  canWrite,
}: {
  base: string;
  canWrite: boolean;
  resource: {
    data?: {
      items: z.infer<typeof coupon>[];
      page: number;
      pages: number;
      total: number;
    };
    loading: boolean;
    error: string;
    reload: () => void;
  };
}) {
  const action = useAction(),
    [editing, setEditing] = useState<z.infer<typeof coupon> | null>(null);
  return (
    <Card title="Kupon yönetimi">
      <Feedback action={action} />
      <form
        key={editing?.id || "new"}
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          if (
            await action.run(async () => {
              const input = {
                code: String(f.get("code")),
                kind: String(f.get("kind")),
                amount: Number(f.get("amount")),
                minimumCents: Number(f.get("minimum")),
                limitUses: Number(f.get("uses")),
                expiresAt: new Date(String(f.get("expires"))).toISOString(),
                active: f.get("active") === "on",
                reusableAfterRefund: f.get("reusable") === "on",
                ...(editing ? { version: editing.version } : {}),
              };
              await communicationsApi.coupon(base, editing?.id, input);
            })
          ) {
            setEditing(null);
            resource.reload();
          }
        }}
      >
        <div className="cx-grid">
          <Field label="Kupon kodu">
            <input
              name="code"
              required
              pattern="[A-Za-z0-9-]{3,32}"
              defaultValue={editing?.code}
            />
          </Field>
          <Field label="İndirim türü">
            <select name="kind" defaultValue={editing?.kind || "percent"}>
              <option value="percent">Yüzde</option>
              <option value="fixed">Sabit tutar (kuruş)</option>
            </select>
          </Field>
          <Field label="İndirim değeri (yüzde veya kuruş)">
            <input
              name="amount"
              type="number"
              min={1}
              required
              defaultValue={editing?.amount}
            />
          </Field>
          <Field label="Minimum sepet (kuruş)">
            <input
              name="minimum"
              type="number"
              min={0}
              required
              defaultValue={editing?.minimumCents || 0}
            />
          </Field>
          <Field label="Kullanım sınırı">
            <input
              name="uses"
              type="number"
              min={1}
              max={1000000}
              required
              defaultValue={editing?.limitUses || 1}
            />
          </Field>
          <Field label="Bitiş tarihi ve saati">
            <input
              name="expires"
              type="datetime-local"
              required
              defaultValue={editing ? editing.expiresAt.slice(0, 16) : ""}
            />
          </Field>
        </div>
        <label className="cx-check">
          <input
            name="active"
            type="checkbox"
            defaultChecked={editing?.active ?? true}
          />
          Aktif
        </label>
        <label className="cx-check">
          <input
            name="reusable"
            type="checkbox"
            defaultChecked={editing?.reusableAfterRefund}
          />
          Tam iade sonrasında yeniden kullanılabilir
        </label>
        <button className="cx-button" disabled={action.busy || !canWrite}>
          Kuponu kaydet
        </button>
        {editing && (
          <button
            className="cx-button secondary"
            type="button"
            onClick={() => setEditing(null)}
          >
            Yeni kupon
          </button>
        )}
      </form>
      <Resource state={resource}>
        {resource.data?.items.map((c) => (
          <div className="cx-row" key={c.id}>
            <div>
              <strong>{c.code}</strong>
              <p>
                {c.used} / {c.limitUses} kullanım
              </p>
              <Status value={c.active ? "active" : "closed"} />
            </div>
            {c.kind !== "basis-points" && (
              <button
                className="cx-button secondary"
                onClick={() => setEditing(c)}
              >
                Düzenle
              </button>
            )}
          </div>
        ))}
        {!resource.data?.items.length && <Empty />}
        {resource.data && <Pagination {...resource.data} />}
      </Resource>
    </Card>
  );
}
