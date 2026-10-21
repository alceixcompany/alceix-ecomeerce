"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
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
import { liveSupportApi, session } from "../services/live-support-api";
import { chatMessage } from "../types/collaboration";
import { page } from "../types/contracts";

export function LiveSupportScreen({
  platform = false,
  source = "buyer",
  sourceId = "",
  canWrite = true,
}: {
  platform?: boolean;
  source?: "buyer" | "store" | "supplier" | "creator";
  sourceId?: string;
  canWrite?: boolean;
}) {
  const params = useSearchParams(),
    router = useRouter(),
    path = usePathname(),
    query = useListQuery(),
    base = platform ? "/platform/live-support" : "/account/live-support",
    selected = params.get("conversation") || "",
    list = useResource(`${base}?${query}`, page(session), true),
    current = useResource(
      z.uuid().safeParse(selected).success ? `${base}/${selected}` : null,
      session,
      true,
    ),
    messages = useResource(
      z.uuid().safeParse(selected).success
        ? `${base}/${selected}/messages?${query}`
        : null,
      page(chatMessage),
      true,
    ),
    action = useAction();
  return (
    <>
      <Heading
        title="Canlı destek"
        description="Destek görüşmelerinizin güncel durumu düzenli olarak yenilenir."
      />
      <Feedback action={action} />
      {!platform && (
        <Card title="Yeni görüşme başlat">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const subject = String(
                new FormData(e.currentTarget).get("subject"),
              );
              await action.run(async () => {
                const r = await liveSupportApi.create(base, {
                  requestId: action.requestId(subject),
                  subject,
                  source,
                  sourceId,
                });
                const next = new URLSearchParams(params);
                next.set("conversation", r.id);
                router.push(`${path}?${next}`);
                list.reload();
              });
            }}
          >
            <Field label="Görüşme konusu">
              <input name="subject" required maxLength={200} />
            </Field>
            <button className="cx-button" disabled={action.busy}>
              Görüşme başlat
            </button>
          </form>
        </Card>
      )}
      <div className="cx-grid">
        <Card title="Görüşmeler">
          <Resource state={list}>
            {list.data?.items.map((s) => (
              <div className="cx-row" key={s.id}>
                <div>
                  <strong>{s.subject}</strong>
                  <p>{s.name}</p>
                  <Status value={s.status} />
                </div>
                <button
                  className="cx-button secondary"
                  onClick={() => {
                    const next = new URLSearchParams(params);
                    next.set("conversation", s.id);
                    router.push(`${path}?${next}`);
                  }}
                >
                  Aç
                </button>
              </div>
            ))}
            {!list.data?.items.length && <Empty />}
            {list.data && <Pagination {...list.data} />}
          </Resource>
        </Card>
        {selected && (
          <Card title={current.data?.subject || "Görüşme"}>
            <Resource state={current}>
              {platform &&
                canWrite &&
                current.data &&
                current.data.status !== "closed" && (
                  <button
                    className="cx-button secondary"
                    disabled={action.busy}
                    onClick={() =>
                      action.run(async () => {
                        await liveSupportApi.claim(
                          base,
                          selected,
                          current.data!.version,
                        );
                        current.reload();
                      })
                    }
                  >
                    Görüşmeyi üstlen
                  </button>
                )}
              <Resource state={messages}>
                <div className="cx-messages">
                  {messages.data?.items.map((m) => (
                    <article className="cx-message" key={m.id}>
                      <strong>{m.name || m.sender}</strong>
                      <p>{m.text}</p>
                    </article>
                  ))}
                </div>
                {messages.data && <Pagination {...messages.data} />}
              </Resource>
              {canWrite && current.data && current.data.status !== "closed" && (
                <>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const form = e.currentTarget,
                        text = String(new FormData(form).get("text"));
                      if (
                        await action.run(() =>
                          liveSupportApi.message(base, selected, {
                            messageId: action.requestId(text),
                            text,
                          }),
                        )
                      ) {
                        form.reset();
                        action.forget(text);
                        messages.reload();
                        current.reload();
                      }
                    }}
                  >
                    <Field label="Mesajınız">
                      <textarea name="text" required maxLength={4000} />
                    </Field>
                    <button className="cx-button" disabled={action.busy}>
                      Gönder
                    </button>
                  </form>
                  <button
                    className="cx-button secondary"
                    disabled={action.busy}
                    onClick={async () => {
                      if (
                        await action.run(() =>
                          liveSupportApi.close(
                            base,
                            selected,
                            current.data!.version,
                          ),
                        )
                      ) {
                        current.reload();
                        list.reload();
                      }
                    }}
                  >
                    Görüşmeyi kapat
                  </button>
                </>
              )}
            </Resource>
          </Card>
        )}
      </div>
    </>
  );
}
