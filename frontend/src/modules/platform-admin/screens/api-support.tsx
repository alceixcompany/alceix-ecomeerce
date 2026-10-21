"use client";
import { page } from "@/modules/commerce/contracts";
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
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { z } from "zod";
import { usePlatformAccess } from "../components/api-shell";
import { operationsApi, ticket } from "../services/operations-api";

export function ApiSupport() {
  const query = useListQuery(),
    params = useSearchParams(),
    router = useRouter(),
    path = usePathname(),
    resource = useResource(`/platform/support?${query}`, page(ticket), true),
    id = params.get("ticket") || "",
    scope = params.get("scope") || params.get("store") || "",
    kind = params.get("kind") === "partner" ? "partners" : "stores",
    base = `/platform/${kind}/${scope}/support/${id}`,
    detail = useResource(
      z.uuid().safeParse(id).success && z.uuid().safeParse(scope).success
        ? base
        : null,
      ticket,
      true,
    ),
    action = useAction(),
    access = usePlatformAccess();
  return (
    <>
      <Heading
        title="Destek talepleri"
        description="Mağaza ve partner taleplerini gerçek kayıtlarıyla yönetin."
      />
      <Feedback action={action} />
      <Search />
      <Card>
        <Resource state={resource}>
          {resource.data?.items.map((t) => (
            <div className="cx-row" key={t.id}>
              <div>
                <strong>{t.subject}</strong>
                <p>
                  {t.scopeKind === "partner" ? "Partner" : "Mağaza"} ·{" "}
                  {t.priority === "high" ? "Yüksek" : "Normal"} öncelik
                </p>
                <Status value={t.status} />
              </div>
              <button
                className="cx-button secondary"
                onClick={() => {
                  const next = new URLSearchParams(params);
                  next.set("ticket", t.id);
                  next.set("scope", t.storeId);
                  next.set("kind", t.scopeKind || "store");
                  router.push(`${path}?${next}`);
                }}
              >
                Talebi aç
              </button>
            </div>
          ))}
          {!resource.data?.items.length && <Empty />}
          {resource.data && <Pagination {...resource.data} />}
        </Resource>
      </Card>
      {id && (
        <Card title="Talep ayrıntısı">
          <Resource state={detail}>
            {detail.data && (
              <>
                <h3>{detail.data.subject}</h3>
                <div role="log" aria-label="Talep yazışmaları">
                  {detail.data.messages.map((m) => (
                    <article key={m.id} className="cx-message">
                      <strong>{m.name}</strong>
                      <p>{m.text}</p>
                      {m.attachments.map((f) => (
                        <p key={f.id}>
                          <a
                            className="cx-link"
                            href={`/api/v1${base}/attachments/${f.id}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {f.name}
                          </a>
                        </p>
                      ))}
                    </article>
                  ))}
                </div>
                {access.write && (
                  <>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const form = e.currentTarget,
                          text = String(new FormData(form).get("text")),
                          version = detail.data!.version;
                        if (
                          await action.run(() =>
                            operationsApi.supportReply(base, {
                              version,
                              messageId: action.requestId(`${id}:${text}`),
                              text,
                            }),
                          )
                        ) {
                          action.forget(`${id}:${text}`);
                          form.reset();
                          detail.reload();
                          resource.reload();
                        }
                      }}
                    >
                      <Field label="Yanıt">
                        <textarea name="text" required maxLength={4000} />
                      </Field>
                      <button className="cx-button" disabled={action.busy}>
                        Yanıtı gönder
                      </button>
                    </form>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const status = String(
                          new FormData(e.currentTarget).get("status"),
                        );
                        if (
                          await action.run(() =>
                            operationsApi.supportStatus(base, {
                              version: detail.data!.version,
                              status,
                            }),
                          )
                        ) {
                          detail.reload();
                          resource.reload();
                        }
                      }}
                    >
                      <Field label="Talep durumu">
                        <select name="status" defaultValue={detail.data.status}>
                          <option value="open">Açık</option>
                          <option value="waiting">Yanıt bekliyor</option>
                          <option value="resolved">Çözüldü</option>
                        </select>
                      </Field>
                      <button
                        className="cx-button secondary"
                        disabled={action.busy}
                      >
                        Durumu güncelle
                      </button>
                    </form>
                    {kind === "stores" && (
                      <form
                        key={detail.data.version}
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const f = new FormData(e.currentTarget);
                          if (
                            await action.run(() =>
                              operationsApi.reviewSupport(base, {
                                version: detail.data!.version,
                                assignedTo: String(f.get("assignedTo")),
                                internalNote: String(f.get("note")),
                                priority: String(f.get("priority")),
                              }),
                            )
                          )
                            detail.reload();
                        }}
                      >
                        <Field label="Atanacak destek personeli kimliği (boş = atanmamış)">
                          <input
                            name="assignedTo"
                            defaultValue={detail.data.assignedTo}
                            pattern="[a-fA-F0-9-]{36}"
                          />
                        </Field>
                        <Field label="Öncelik">
                          <select
                            name="priority"
                            defaultValue={detail.data.priority}
                          >
                            <option value="normal">Normal</option>
                            <option value="high">Yüksek</option>
                          </select>
                        </Field>
                        <Field label="Dahili not">
                          <textarea
                            name="note"
                            maxLength={2000}
                            defaultValue={detail.data.internalNote}
                          />
                        </Field>
                        <button
                          className="cx-button secondary"
                          disabled={action.busy}
                        >
                          İncelemeyi kaydet
                        </button>
                      </form>
                    )}
                  </>
                )}
              </>
            )}
          </Resource>
        </Card>
      )}
    </>
  );
}
