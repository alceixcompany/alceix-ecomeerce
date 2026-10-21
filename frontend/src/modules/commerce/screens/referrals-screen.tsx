"use client";
import { page } from "@/modules/commerce/contracts";
import { money } from "@/modules/commerce/format";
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
import { useState } from "react";
import { z } from "zod";
import { code, conversion, referralsApi } from "../services/referrals-api";

export function ReferralsScreen({
  account = false,
  canWrite = false,
}: {
  account?: boolean;
  canWrite?: boolean;
}) {
  const query = useListQuery(),
    base = account ? "/account" : "/platform",
    codes = useResource(`${base}/referral-codes?${query}`, page(code)),
    conversions = useResource(
      `${base}/referral-conversions?${query}`,
      page(conversion),
    ),
    action = useAction(),
    [editing, setEditing] = useState<z.infer<typeof code> | null>(null);
  return (
    <>
      <Heading
        title="Referanslar ve dönüşümler"
        description="Ödül ilk gerçek olgunlaşmış mağaza satışı üzerinden hesaplanır; yalnız kayıt olmak ödeme hakkı oluşturmaz."
      />
      <Feedback action={action} />
      <Search />
      {canWrite && (
        <Card
          title={editing ? "Kodu düzenle" : "Referans / kampanya kodu oluştur"}
        >
          <form
            key={editing?.id || "new"}
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget),
                input = {
                  ownerId: String(f.get("ownerId")),
                  code: String(f.get("code")).trim().toUpperCase(),
                  title: String(f.get("title")),
                  kind: String(f.get("kind")),
                  rewardBps: Number(f.get("reward")),
                  discountBps: Number(f.get("discount")),
                  discountStoreId: String(f.get("store")),
                  discountUses: Number(f.get("uses")),
                  startsOn: String(f.get("start")),
                  endsOn: String(f.get("end")),
                  active: f.get("active") === "on",
                  qualification: "merchant-first-settled-sale",
                };
              if (
                await action.run(() =>
                  referralsApi.save(base, editing?.id, {
                    ...input,
                    ...(editing
                      ? { version: editing.version }
                      : {
                          requestId: action.requestId(JSON.stringify(input)),
                        }),
                  }),
                )
              ) {
                setEditing(null);
                codes.reload();
              }
            }}
          >
            <div className="cx-grid">
              <Field label="Kod sahibinin hesap kimliği">
                <input
                  name="ownerId"
                  required
                  pattern="[a-fA-F0-9-]{36}"
                  defaultValue={editing?.ownerId}
                />
              </Field>
              <Field label="Kod">
                <input
                  name="code"
                  required
                  pattern="[A-Za-z0-9-]{3,32}"
                  defaultValue={editing?.code}
                />
              </Field>
              <Field label="Başlık">
                <input
                  name="title"
                  required
                  maxLength={150}
                  defaultValue={editing?.title}
                />
              </Field>
              <Field label="Tür">
                <select name="kind" defaultValue={editing?.kind || "referral"}>
                  <option value="referral">Referans</option>
                  <option value="campaign">Kampanya (ödül oranı 0)</option>
                </select>
              </Field>
              <Field label="Ödül oranı (basis point, 100 = %1)">
                <input
                  name="reward"
                  type="number"
                  min={0}
                  max={10000}
                  required
                  defaultValue={editing?.rewardBps || 0}
                />
              </Field>
              <Field label="İndirim oranı (basis point)">
                <input
                  name="discount"
                  type="number"
                  min={0}
                  max={5000}
                  required
                  defaultValue={editing?.discountBps || 0}
                />
              </Field>
              <Field label="İndirim mağazası kimliği (indirim varsa)">
                <input
                  name="store"
                  pattern="[a-fA-F0-9-]{36}"
                  defaultValue={editing?.discountStoreId}
                />
              </Field>
              <Field label="İndirim kullanım sınırı">
                <input
                  name="uses"
                  type="number"
                  min={0}
                  max={1000000}
                  required
                  defaultValue={editing?.discountUses || 0}
                />
              </Field>
              <Field label="Başlangıç">
                <input
                  name="start"
                  type="date"
                  required
                  defaultValue={editing?.startsOn}
                />
              </Field>
              <Field label="Bitiş">
                <input
                  name="end"
                  type="date"
                  required
                  defaultValue={editing?.endsOn}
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
            <button className="cx-button" disabled={action.busy}>
              Kodu kaydet
            </button>
            {editing && (
              <button
                type="button"
                className="cx-button secondary"
                onClick={() => setEditing(null)}
              >
                Yeni kod
              </button>
            )}
          </form>
        </Card>
      )}
      <Card title="Kodlar">
        <Resource state={codes}>
          {codes.data?.items.map((c) => (
            <div className="cx-row" key={c.id}>
              <div>
                <strong>
                  {c.code} · {c.title}
                </strong>
                <p>
                  Ödül: %{c.rewardBps / 100} · İndirim: %{c.discountBps / 100}
                </p>
                <Status value={c.active ? "active" : "closed"} />
                {account && (
                  <p>
                    <a
                      className="cx-link"
                      href={`/kayit-ol?ref=${encodeURIComponent(c.code)}`}
                    >
                      Referans bağlantısı
                    </a>
                  </p>
                )}
              </div>
              {canWrite && (
                <button
                  className="cx-button secondary"
                  onClick={() => setEditing(c)}
                >
                  Düzenle
                </button>
              )}
            </div>
          ))}
          {!codes.data?.items.length && <Empty />}
          {codes.data && <Pagination {...codes.data} />}
        </Resource>
      </Card>
      <Card title="Dönüşümler">
        <Resource state={conversions}>
          {conversions.data?.items.map((c) => (
            <div className="cx-row" key={c.id}>
              <div>
                <strong>
                  {codes.data?.items.find((x) => x.id === c.codeId)?.code ||
                    "Referans dönüşümü"}
                </strong>
                <p>Komisyon tabanı: {money(c.commissionBaseCents)}</p>
                <Status value={c.status} />
              </div>
              <strong>Ödül: {money(c.rewardCents)}</strong>
            </div>
          ))}
          {!conversions.data?.items.length && <Empty />}
          {conversions.data && <Pagination {...conversions.data} />}
        </Resource>
      </Card>
    </>
  );
}
