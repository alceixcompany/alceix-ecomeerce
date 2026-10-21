"use client";
import { page, partner } from "@/modules/commerce/contracts";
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
import { useState } from "react";
import { z } from "zod";
import { usePlatformAccess } from "../components/api-shell";
import { operationsApi } from "../services/operations-api";
const account = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.string(),
  emailVerified: z.boolean(),
  staffVersion: z.number(),
  staffStatus: z.string().nullable(),
  access: z
    .object({
      role: z.string(),
      pages: z.array(z.string()),
      write: z.boolean(),
    })
    .nullable(),
  control: z.object({
    status: z.string(),
    verified: z.boolean(),
    note: z.string(),
    version: z.number(),
  }),
});
const store = z.object({
  id: z.uuid(),
  name: z.string(),
  slug: z.string(),
  isOpen: z.boolean(),
  mode: z.string(),
});
export function ApiMembers({
  kind = "accounts",
}: {
  kind?: "accounts" | "stores" | "supplier" | "influencer";
}) {
  const query = useListQuery(),
    action = useAction(),
    access = usePlatformAccess();
  const accounts = useResource(
      kind === "accounts" ? `/platform/accounts?${query}` : null,
      page(account),
    ),
    stores = useResource(
      kind === "stores" ? `/platform/stores?${query}` : null,
      page(store),
    ),
    partners = useResource(
      ["supplier", "influencer"].includes(kind)
        ? `/platform/partners?kind=${kind}&${query}`
        : null,
      page(partner),
    ),
    [selected, setSelected] = useState<z.infer<typeof account> | null>(null);
  return (
    <>
      <Heading
        title={
          kind === "accounts"
            ? "Üyeler ve hesaplar"
            : kind === "stores"
              ? "Mağazalar"
              : kind === "supplier"
                ? "Tedarikçiler"
                : "İçerik üreticileri"
        }
      />
      <Feedback action={action} />
      <Search />
      {kind === "accounts" ? (
        <Card>
          <Resource state={accounts}>
            {accounts.data?.items.map((a) => (
              <div className="cx-row" key={a.id}>
                <div>
                  <strong>{a.name}</strong>
                  <p>{a.email}</p>
                  <Status value={a.control.status} />
                  <p>
                    {a.control.verified
                      ? "Platform incelemesi doğrulandı"
                      : "Platform incelemesi doğrulanmadı"}{" "}
                    · E-posta: {a.emailVerified ? "doğrulandı" : "doğrulanmadı"}
                  </p>
                </div>
                {access.write && a.access?.role !== "owner" && (
                  <button
                    className="cx-button secondary"
                    onClick={() => setSelected(a)}
                  >
                    Hesabı incele
                  </button>
                )}
              </div>
            ))}
            {!accounts.data?.items.length && <Empty />}
            {accounts.data && <Pagination {...accounts.data} />}
          </Resource>
        </Card>
      ) : kind === "stores" ? (
        <Card>
          <Resource state={stores}>
            {stores.data?.items.map((s) => (
              <div className="cx-row" key={s.id}>
                <div>
                  <strong>{s.name}</strong>
                  <p>
                    /{s.slug} · {s.isOpen ? "Açık" : "Kapalı"} · {s.mode}
                  </p>
                </div>
                <div className="cx-actions">
                  <Link className="cx-link" href={`/${s.slug}`}>
                    Vitrin
                  </Link>
                  <Link
                    className="cx-button secondary"
                    href={`/admin/operasyonlar?${new URLSearchParams({ store: s.id })}`}
                  >
                    Ticari politika
                  </Link>
                </div>
              </div>
            ))}
            {!stores.data?.items.length && <Empty />}
            {stores.data && <Pagination {...stores.data} />}
          </Resource>
        </Card>
      ) : (
        <Card>
          <Resource state={partners}>
            {partners.data?.items.map((p) => (
              <div className="cx-row" key={p.id}>
                <div>
                  <strong>{p.name}</strong>
                  <p>
                    {p.category} · {p.city}
                  </p>
                  <Status value={p.status} />
                </div>
                <div className="cx-actions">
                  <Link
                    className="cx-link"
                    href={`/${p.kind === "supplier" ? "tedarikci" : "influencer"}/${p.slug}`}
                  >
                    Profil
                  </Link>
                  {access.write && (
                    <button
                      className="cx-button secondary"
                      disabled={action.busy}
                      onClick={async () => {
                        if (
                          await action.run(() =>
                            operationsApi.partnerStatus(p.id, {
                              version: p.version,
                              status:
                                p.status === "active" ? "suspended" : "active",
                            }),
                          )
                        )
                          partners.reload();
                      }}
                    >
                      {p.status === "active" ? "Askıya al" : "Etkinleştir"}
                    </button>
                  )}
                </div>
              </div>
            ))}
            {!partners.data?.items.length && <Empty />}
            {partners.data && <Pagination {...partners.data} />}
          </Resource>
        </Card>
      )}
      {selected && (
        <Card title={`${selected.name} · Hesap kontrolü`}>
          <form
            key={selected.id}
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              if (
                await action.run(() =>
                  operationsApi.accountControl(selected.id, {
                    version: selected.control.version,
                    status: String(f.get("status")),
                    verified: f.get("verified") === "on",
                    note: String(f.get("note")),
                  }),
                )
              ) {
                setSelected(null);
                accounts.reload();
              }
            }}
          >
            <Field label="Hesap durumu">
              <select name="status" defaultValue={selected.control.status}>
                <option value="active">Aktif</option>
                <option value="review">İncelemede</option>
                <option value="paused">Askıda</option>
              </select>
            </Field>
            <Field label="İnceleme notu">
              <textarea
                name="note"
                maxLength={2000}
                defaultValue={selected.control.note}
              />
            </Field>
            <label className="cx-check">
              <input
                type="checkbox"
                name="verified"
                defaultChecked={selected.control.verified}
              />
              Platform incelemesi tamamlandı
            </label>
            <p className="cx-note">
              Hesabı askıya almak oturumları kapatır ve sahibinin mağaza/partner
              yayınlarını durdurur.
            </p>
            <div className="cx-actions">
              <button className="cx-button" disabled={action.busy}>
                Kontrolü kaydet
              </button>
              <button
                type="button"
                className="cx-button secondary"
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
export function ApiStaff() {
  const access = usePlatformAccess(),
    query = useListQuery(),
    resource = useResource(`/platform/staff?${query}`, page(account)),
    all = useResource(
      access.role === "owner" ? `/platform/accounts?${query}` : null,
      page(account),
    ),
    action = useAction();
  const pages = [
    "overview",
    "members",
    "sales",
    "works",
    "messages",
    "audit",
    "team",
    "smtp",
    "sms",
    "email",
    "support",
    "live",
    "finance",
    "reviews",
    "referrals",
  ];
  const [selected, setSelected] = useState<z.infer<typeof account> | null>(
    null,
  );
  return (
    <>
      <Heading
        title="Personel ve yetkiler"
        description="Yetkiler gerçek hesaplara atanır. Kök yönetici rolü bu ekrandan oluşturulmaz."
      />
      <Feedback action={action} />
      <Search />
      <Card>
        <Resource state={resource}>
          {resource.data?.items.map((a) => (
            <div className="cx-row" key={a.id}>
              <div>
                <strong>{a.name}</strong>
                <p>
                  {a.email} · {a.access?.role}
                </p>
                <Status value={a.staffStatus || "paused"} />
              </div>
              {access.role === "owner" && a.access?.role !== "owner" && (
                <button
                  className="cx-button secondary"
                  onClick={() => setSelected(a)}
                >
                  Yetkileri düzenle
                </button>
              )}
            </div>
          ))}
          {resource.data && <Pagination {...resource.data} />}
        </Resource>
      </Card>
      {access.role === "owner" && (
        <Card title="Hesaba personel yetkisi ata">
          <Resource state={all}>
            {all.data?.items
              .filter((a) => a.access?.role !== "owner")
              .map((a) => (
                <div key={a.id} className="cx-row">
                  <span>
                    {a.name} · {a.email}
                  </span>
                  <button
                    className="cx-button secondary"
                    onClick={() => setSelected(a)}
                  >
                    Seç
                  </button>
                </div>
              ))}
            {all.data && <Pagination {...all.data} />}
          </Resource>
        </Card>
      )}
      {selected && (
        <Card title={`${selected.name} · Personel yetkileri`}>
          <form
            key={selected.id}
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              if (
                await action.run(() =>
                  operationsApi.staff(selected.id, {
                    version: selected.staffVersion,
                    role: String(f.get("role")),
                    pages: f.getAll("pages").map(String),
                    write: f.get("write") === "on",
                    status: String(f.get("status")),
                  }),
                )
              ) {
                setSelected(null);
                resource.reload();
                all.reload();
              }
            }}
          >
            <Field label="Görev">
              <select
                name="role"
                defaultValue={selected.access?.role || "custom"}
              >
                {[
                  "operations",
                  "support",
                  "finance",
                  "marketing",
                  "custom",
                ].map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </Field>
            <Field label="Erişim durumu">
              <select
                name="status"
                defaultValue={selected.staffStatus || "active"}
              >
                <option value="active">Aktif</option>
                <option value="paused">Duraklatılmış</option>
              </select>
            </Field>
            <div className="cx-grid">
              {pages.map((p) => (
                <label className="cx-check" key={p}>
                  <input
                    name="pages"
                    value={p}
                    type="checkbox"
                    defaultChecked={selected.access?.pages.includes(p)}
                  />
                  {p}
                </label>
              ))}
            </div>
            <label className="cx-check">
              <input
                name="write"
                type="checkbox"
                defaultChecked={selected.access?.write}
              />
              İzinli alanlarda yazma yetkisi
            </label>
            <button className="cx-button" disabled={action.busy}>
              Yetkileri kaydet
            </button>
          </form>
        </Card>
      )}
    </>
  );
}
