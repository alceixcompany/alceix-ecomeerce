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
  Status,
  useAction,
  useListQuery,
  useResource,
} from "@/modules/commerce/ui";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { z } from "zod";
import { usePlatformAccess } from "../components/api-shell";
import { contact, operationsApi } from "../services/operations-api";

export function ApiMessages({ contactId }: { contactId?: string }) {
  const query = new URLSearchParams(useListQuery());
  query.delete("q");
  const params = useSearchParams(),
    router = useRouter(),
    path = usePathname(),
    id = contactId || params.get("contact") || "",
    list = useResource(`/platform/contacts?${query}`, page(contact)),
    detail = useResource(
      z.uuid().safeParse(id).success ? `/platform/contacts/${id}` : null,
      contact,
    ),
    action = useAction(),
    access = usePlatformAccess();
  return (
    <>
      <Heading
        title="İletişim talepleri"
        description="Web formundan gelen talepleri inceleyin ve gerçek yanıt gönderimi başlatın."
      />
      <Feedback action={action} />
      <Card>
        <Resource state={list}>
          {list.data?.items.map((c) => (
            <div className="cx-row" key={c.id}>
              <div>
                <strong>{c.name}</strong>
                <p>
                  {c.email} · {c.topic}
                </p>
                <Status value={c.status} />
              </div>
              <button
                className="cx-button secondary"
                onClick={() => {
                  const next = new URLSearchParams(params);
                  next.set("contact", c.id);
                  router.push(`${path}?${next}`);
                }}
              >
                Talebi aç
              </button>
            </div>
          ))}
          {!list.data?.items.length && <Empty />}
          {list.data && <Pagination {...list.data} />}
        </Resource>
      </Card>
      {id && (
        <Card title="İletişim ayrıntısı">
          <Resource state={detail}>
            {detail.data && (
              <>
                <h3>{detail.data.name}</h3>
                <p>{detail.data.message}</p>
                {access.write && (
                  <>
                    <form
                      key={detail.data.version || 0}
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const f = new FormData(e.currentTarget);
                        if (
                          await action.run(() =>
                            operationsApi.reviewContact(id, {
                              version: detail.data!.version || 0,
                              status: String(f.get("status")),
                              internalNote: String(f.get("note")),
                            }),
                          )
                        ) {
                          detail.reload();
                          list.reload();
                        }
                      }}
                    >
                      <Field label="İnceleme durumu">
                        <select name="status" defaultValue={detail.data.status}>
                          <option value="pending">Bekliyor</option>
                          <option value="review">İncelemede</option>
                          <option value="resolved">Çözüldü</option>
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
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const f = new FormData(e.currentTarget),
                          input = {
                            version: detail.data!.version || 0,
                            subject: String(f.get("subject")),
                            message: String(f.get("message")),
                          };
                        if (
                          await action.run(
                            () =>
                              operationsApi.replyContact(id, {
                                ...input,
                                requestId: action.requestId(
                                  JSON.stringify(input),
                                ),
                              }),
                            "Yanıt gönderim kuyruğuna alındı.",
                          )
                        )
                          detail.reload();
                      }}
                    >
                      <Field label="Yanıt konusu">
                        <input name="subject" required maxLength={200} />
                      </Field>
                      <Field label="Yanıt mesajı">
                        <textarea name="message" required maxLength={4000} />
                      </Field>
                      <button className="cx-button" disabled={action.busy}>
                        Yanıt gönderimini başlat
                      </button>
                    </form>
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
