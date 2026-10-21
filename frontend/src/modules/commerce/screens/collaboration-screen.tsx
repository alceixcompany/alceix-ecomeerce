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
  Search,
  Status,
  useListQuery,
} from "../components/ui";
import { useAction, useResource } from "../hooks/use-resource";
import { collaborationApi } from "../services/collaboration-api";
import { chatMessage, link, offer } from "../types/collaboration";
import { page, partner } from "../types/contracts";
import { amount, date, money, safeExternalUrl } from "../utils/commerce";
export function CollaborationScreen({
  base,
  side,
  canWrite = true,
  kind,
}: {
  base: string;
  side: "store" | "partner";
  canWrite?: boolean;
  kind?: "supplier" | "influencer";
}) {
  const query = useListQuery(),
    params = useSearchParams(),
    router = useRouter(),
    pathname = usePathname(),
    resource = useResource(
      `${base}/${side === "store" ? "partners" : "stores"}?${query}`,
      page(link),
      true,
    ),
    directory = useResource(
      side === "store"
        ? `/public/partners?kind=${kind || "supplier"}&${query}`
        : null,
      page(partner),
    ),
    action = useAction();
  const selected = params.get("thread") || params.get("link") || "";
  const [storeId, setStoreId] = useState("");
  const selectedLink = useResource(
    z.uuid().safeParse(selected).success ? `/links/${selected}` : null,
    z.object({ link, side: z.string() }),
    true,
  );
  return (
    <>
      <Heading
        title={
          side === "store"
            ? kind === "influencer"
              ? "İçerik üreticileri ve iş birlikleri"
              : "Tedarikçiler ve iş birlikleri"
            : "Mağazalar ve iş birlikleri"
        }
        description="Bağlantı isteği, mesajlar ve ticari teklifler aynı kayıt üzerinden yürür."
      />
      <Feedback action={action} />
      <Search />
      {side === "store" && (
        <Card title="İş ortaklarını keşfedin">
          <Resource state={directory}>
            <div className="cx-grid">
              {directory.data?.items.map((p) => (
                <div className="cx-card" key={p.id}>
                  <strong>{p.name}</strong>
                  <p>
                    {p.category} · {p.city}
                  </p>
                  <p>{p.bio}</p>
                  <div className="cx-actions">
                    <a
                      className="cx-link"
                      href={`/${p.kind === "supplier" ? "tedarikci" : "influencer"}/${p.slug}`}
                    >
                      Public profil
                    </a>
                    {p.kind === "supplier" && (
                      <a
                        className="cx-link"
                        href={`${base.replace("/stores/", "/")}/admin/tedarik/${p.id}`}
                      >
                        Tedarik kataloğu
                      </a>
                    )}
                    {canWrite && (
                      <button
                        className="cx-button secondary"
                        disabled={action.busy}
                        onClick={async () => {
                          if (
                            await action.run(
                              () => collaborationApi.requestPartner(base, p.id),
                              "Bağlantı isteği gönderildi.",
                            )
                          )
                            resource.reload();
                        }}
                      >
                        Bağlantı iste
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            {!directory.data?.items.length && <Empty />}
            {directory.data && <Pagination {...directory.data} />}
          </Resource>
        </Card>
      )}
      {side === "partner" && canWrite && (
        <Card title="Mağazaya bağlantı iste">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void action.run(async () => {
                await collaborationApi.requestStore(base, storeId);
                resource.reload();
              });
            }}
          >
            <Field label="Mağaza adresi">
              <input
                value={storeId}
                onChange={(e) => setStoreId(e.target.value)}
                required
                pattern="[a-z0-9-]+"
              />
            </Field>
            <button className="cx-button" disabled={action.busy}>
              İstek gönder
            </button>
          </form>
        </Card>
      )}
      <Card title="Bağlantılarım">
        <Resource state={resource}>
          {resource.data?.items.map((l) => (
            <div className="cx-row" key={l.id}>
              <div>
                <strong>
                  {side === "store" ? l.partner?.name : l.store?.name}
                </strong>
                <p>
                  {side === "store"
                    ? l.partner?.kind === "supplier"
                      ? "Tedarikçi"
                      : "İçerik üreticisi"
                    : "Mağaza"}
                </p>
                <Status value={l.status} />
              </div>
              <div className="cx-actions">
                <button
                  className="cx-button secondary"
                  onClick={() => {
                    const next = new URLSearchParams(params);
                    next.set("thread", l.id);
                    router.push(`${pathname}?${next}`);
                  }}
                >
                  Mesajlar ve teklifler
                </button>
                {canWrite &&
                  (l.status === "pending" && l.requestedBy !== side
                    ? ["accept", "reject"]
                    : l.status === "active"
                      ? ["close"]
                      : ["closed", "rejected"].includes(l.status)
                        ? ["reopen"]
                        : []
                  ).map((command) => (
                    <button
                      className={`cx-button ${command === "reject" || command === "close" ? "danger" : "secondary"}`}
                      key={command}
                      disabled={action.busy}
                      onClick={async () => {
                        if (
                          command === "close" &&
                          !confirm("Bu bağlantı kapatılsın mı?")
                        )
                          return;
                        if (
                          await action.run(() =>
                            collaborationApi.transitionLink(l.id, {
                              version: l.version,
                              action: command,
                            }),
                          )
                        )
                          resource.reload();
                      }}
                    >
                      {
                        (
                          {
                            accept: "Kabul et",
                            reject: "Reddet",
                            close: "Bağlantıyı kapat",
                            reopen: "Yeniden istek gönder",
                          } as Record<string, string>
                        )[command]
                      }
                    </button>
                  ))}
              </div>
            </div>
          ))}
          {!resource.data?.items.length && (
            <Empty>Henüz iş bağlantısı yok.</Empty>
          )}
          {resource.data && <Pagination {...resource.data} />}
        </Resource>
      </Card>
      {selected && z.uuid().safeParse(selected).success && (
        <LinkConversation
          key={selected}
          id={selected}
          side={side}
          canWrite={canWrite && selectedLink.data?.link.status === "active"}
        />
      )}
    </>
  );
}
function LinkConversation({
  id,
  side,
  canWrite,
}: {
  id: string;
  side: "store" | "partner";
  canWrite: boolean;
}) {
  const query = useListQuery(),
    messages = useResource(
      `/links/${id}/messages?${query}`,
      page(chatMessage),
      true,
    ),
    offers = useResource(`/links/${id}/offers?${query}`, page(offer), true),
    action = useAction();
  return (
    <>
      <Card title="Mesajlar">
        <Feedback action={action} />
        <Resource state={messages}>
          <div className="cx-messages">
            {messages.data?.items.map((m) => (
              <article className="cx-message" key={m.id}>
                <strong>{m.side === "store" ? "Mağaza" : "Partner"}</strong>
                <small> · {date(m.createdAt)}</small>
                <p>{m.text}</p>
              </article>
            ))}
          </div>
          {!messages.data?.items.length && <Empty />}
          {messages.data && <Pagination {...messages.data} />}
        </Resource>
        {canWrite && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget,
                text = String(new FormData(form).get("text"));
              if (
                await action.run(() =>
                  collaborationApi.message(id, {
                    messageId: action.requestId(`message:${text}`),
                    text,
                  }),
                )
              ) {
                form.reset();
                action.forget(`message:${text}`);
                messages.reload();
              }
            }}
          >
            <Field label="Mesajınız">
              <textarea name="text" required maxLength={4000} />
            </Field>
            <button className="cx-button" disabled={action.busy}>
              Mesajı gönder
            </button>
          </form>
        )}
      </Card>
      <Card title="Ticari teklifler">
        <Resource state={offers}>
          {offers.data?.items.map((o) => (
            <OfferCard
              key={o.id}
              current={o}
              side={side}
              canWrite={canWrite}
              reload={offers.reload}
            />
          ))}
          {!offers.data?.items.length && <Empty />}
          {offers.data && <Pagination {...offers.data} />}
        </Resource>
        {canWrite && (
          <details>
            <summary className="cx-link">Yeni teklif oluştur</summary>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget,
                  f = new FormData(form);
                if (
                  await action.run(async () => {
                    const kind = String(f.get("kind"));
                    const payload = {
                      title: String(f.get("title")),
                      brief: String(f.get("brief")),
                      deliverables: String(f.get("deliverables")),
                      deadline: String(f.get("deadline")),
                      kind,
                      feeCents:
                        kind === "paid" ? amount(String(f.get("fee"))) : 0,
                    };
                    await collaborationApi.offer(id, {
                      ...payload,
                      requestId: action.requestId(JSON.stringify(payload)),
                    });
                  })
                ) {
                  form.reset();
                  offers.reload();
                }
              }}
            >
              <Field label="Teklif başlığı">
                <input required name="title" maxLength={150} />
              </Field>
              <Field label="İşin açıklaması">
                <textarea required name="brief" maxLength={2000} />
              </Field>
              <Field label="Beklenen teslimler">
                <textarea required name="deliverables" maxLength={1000} />
              </Field>
              <div className="cx-grid">
                <Field label="Son tarih">
                  <input required name="deadline" type="date" />
                </Field>
                <Field label="Teklif türü">
                  <select name="kind">
                    <option value="paid">Ücretli</option>
                    <option value="gift">Hediye</option>
                  </select>
                </Field>
                <Field label="Ücretli iş bedeli (TL)">
                  <input name="fee" inputMode="decimal" />
                </Field>
              </div>
              <button className="cx-button" disabled={action.busy}>
                Teklif gönder
              </button>
            </form>
          </details>
        )}
      </Card>
    </>
  );
}
function OfferCard({
  current: o,
  side,
  canWrite,
  reload,
}: {
  current: z.infer<typeof offer>;
  side: "store" | "partner";
  canWrite: boolean;
  reload: () => void;
}) {
  const action = useAction(),
    [url, setUrl] = useState(""),
    [report, setReport] = useState("");
  const commands = o.cancelRequestedBy
    ? []
    : o.status === "pending"
      ? o.sender === side
        ? ["withdraw"]
        : ["accept", "reject"]
      : o.status === "active" && side === "partner"
        ? ["submit"]
        : o.status === "submitted" && side === "store"
          ? ["complete", "revision"]
          : [];
  return (
    <section className="cx-card">
      <h3>{o.title}</h3>
      <Status value={o.status} />
      <p>{o.brief}</p>
      <p>{o.deliverables}</p>
      <p>
        Son tarih: {o.deadline} ·{" "}
        {o.kind === "paid" ? money(o.feeCents) : "Hediye iş birliği"}
        {o.kind === "paid" && ` · ${o.funded ? "Fonlandı" : "Fon bekliyor"}`}
      </p>
      {safeExternalUrl(o.contentUrl) && (
        <a
          className="cx-link"
          href={safeExternalUrl(o.contentUrl)!}
          target="_blank"
          rel="noreferrer"
        >
          Teslim edilen içerik
        </a>
      )}
      <p>{o.report}</p>
      <Feedback action={action} />
      {canWrite && o.status === "completed" && (
        <details>
          <summary className="cx-link">İş birliğini değerlendir</summary>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget,
                f = new FormData(form);
              if (
                await action.run(
                  () =>
                    collaborationApi.review(o.id, {
                      rating: Number(f.get("rating")),
                      text: String(f.get("text")),
                    }),
                  "Değerlendirme incelemeye gönderildi.",
                )
              )
                form.reset();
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
            <Field label="İş birliği yorumunuz">
              <textarea name="text" required maxLength={2000} />
            </Field>
            <button className="cx-button secondary" disabled={action.busy}>
              Değerlendirmeyi gönder
            </button>
          </form>
        </details>
      )}
      {canWrite && (
        <>
          {commands.includes("submit") && (
            <>
              <Field label="İçerik bağlantısı">
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://…"
                />
              </Field>
              <Field label="Teslim raporu">
                <textarea
                  maxLength={2000}
                  value={report}
                  onChange={(e) => setReport(e.target.value)}
                />
              </Field>
            </>
          )}
          <div className="cx-actions">
            {commands.map((command) => (
              <button
                className="cx-button secondary"
                disabled={action.busy}
                key={command}
                onClick={async () => {
                  if (
                    await action.run(() =>
                      collaborationApi.transitionOffer(o.id, {
                        version: o.version,
                        action: command,
                        contentUrl: url,
                        report,
                      }),
                    )
                  )
                    reload();
                }}
              >
                {
                  (
                    {
                      accept: "Kabul et",
                      reject: "Reddet",
                      withdraw: "Geri çek",
                      submit: "İçeriği teslim et",
                      complete: "Tamamlandı onayı",
                      revision: "Revizyon iste",
                    } as Record<string, string>
                  )[command]
                }
              </button>
            ))}
            {side === "store" &&
              o.kind === "paid" &&
              o.status === "active" &&
              !o.funded &&
              !o.cancelRequestedBy && (
                <button
                  className="cx-button"
                  disabled={action.busy}
                  onClick={() => {
                    if (
                      confirm(
                        `${money(o.feeCents)} tutarındaki iş kullanılabilir bakiyenizden fonlansın mı?`,
                      )
                    )
                      void action.run(async () => {
                        await collaborationApi.fund(o.id, o.version);
                        reload();
                      });
                  }}
                >
                  İşi bakiyeden fonla
                </button>
              )}
            {o.cancelRequestedBy && o.cancelRequestedBy !== side && (
              <button
                className="cx-button secondary"
                disabled={action.busy}
                onClick={() =>
                  void action.run(async () => {
                    await collaborationApi.cancelOffer(o.id, {
                      version: o.version,
                      action: "reject",
                    });
                    reload();
                  })
                }
              >
                İptal isteğini reddet
              </button>
            )}
            {["active", "submitted"].includes(o.status) &&
              (!o.cancelRequestedBy || o.cancelRequestedBy !== side) && (
                <button
                  className="cx-button danger"
                  disabled={action.busy}
                  onClick={() => {
                    if (
                      confirm(
                        "İş birliği iptal süreci başlatılsın / karşı tarafın isteği onaylansın mı?",
                      )
                    )
                      void action.run(async () => {
                        await collaborationApi.cancelOffer(o.id, {
                          version: o.version,
                          action:
                            o.cancelRequestedBy && o.cancelRequestedBy !== side
                              ? "approve"
                              : "request",
                        });
                        reload();
                      });
                  }}
                >
                  İptal{" "}
                  {o.cancelRequestedBy ? "isteğini onayla" : "isteği gönder"}
                </button>
              )}
          </div>
        </>
      )}
    </section>
  );
}
