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
import { attachment, supportApi, ticket } from "../services/support-api";
import { page } from "../types/contracts";

export function SupportScreen({
  base,
  buyer = false,
  canWrite = true,
}: {
  base: string;
  buyer?: boolean;
  canWrite?: boolean;
}) {
  const query = useListQuery(),
    params = useSearchParams(),
    router = useRouter(),
    path = usePathname(),
    id = params.get("ticket") || "",
    resource = useResource(`${base}/support?${query}`, page(ticket), true),
    detail = useResource(
      z.uuid().safeParse(id).success ? `${base}/support/${id}` : null,
      ticket,
      true,
    ),
    action = useAction();
  const [files, setFiles] = useState<z.infer<typeof attachment>[]>([]);
  return (
    <>
      <Heading
        title={buyer ? "Mağaza desteği" : "Destek talepleri"}
        description="Talepler, yanıtlar ve ekler hesabınıza bağlı olarak kaydedilir."
      />
      <Feedback action={action} />
      {canWrite && (
        <Card title="Yeni destek talebi">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              await action.run(async () => {
                const r = await supportApi.create(base, {
                  category: String(f.get("category")),
                  subject: String(f.get("subject")),
                  text: String(f.get("text")),
                  ...(!buyer
                    ? { priority: "normal", channel: "platform" }
                    : {}),
                });
                const next = new URLSearchParams(params);
                next.set("ticket", r.id);
                router.push(`${path}?${next}`);
                resource.reload();
              });
            }}
          >
            <div className="cx-grid">
              <Field label="Konu">
                <input name="subject" required maxLength={150} />
              </Field>
              <Field label="Kategori">
                <input name="category" required maxLength={80} />
              </Field>
            </div>
            <Field label="Mesajınız">
              <textarea name="text" required maxLength={4000} />
            </Field>
            <button className="cx-button" disabled={action.busy}>
              Talep oluştur
            </button>
          </form>
        </Card>
      )}
      <Search />
      <Card title="Taleplerim">
        <Resource state={resource}>
          {resource.data?.items.map((t) => (
            <div className="cx-row" key={t.id}>
              <div>
                <strong>{t.subject}</strong>
                <p>{t.category}</p>
                <Status value={t.status} />
              </div>
              <button
                className="cx-button secondary"
                onClick={() => {
                  const next = new URLSearchParams(params);
                  next.set("ticket", t.id);
                  router.push(`${path}?${next}`);
                }}
              >
                Görüntüle
              </button>
            </div>
          ))}
          {!resource.data?.items.length && <Empty />}
          {resource.data && <Pagination {...resource.data} />}
        </Resource>
      </Card>
      {id && (
        <Card title={detail.data?.subject || "Talep ayrıntısı"}>
          <Resource state={detail}>
            {detail.data?.messages.map((m) => (
              <article className="cx-message" key={m.id}>
                <strong>{m.name}</strong>
                <p>{m.text}</p>
                {m.attachments.map((file) => (
                  <p key={file.id}>
                    <a
                      className="cx-link"
                      href={`${"/api/v1"}${base}/support/${buyer ? id + "/" : ""}attachments/${file.id}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {file.name}
                    </a>
                  </p>
                ))}
              </article>
            ))}
            {detail.data && canWrite && (
              <form
                key={id}
                onSubmit={async (e) => {
                  e.preventDefault();
                  const form = e.currentTarget,
                    text = String(new FormData(form).get("text")),
                    payload = {
                      version: detail.data!.version,
                      text,
                      attachments: files.map((f) => f.id),
                    };
                  if (
                    await action.run(() =>
                      supportApi.reply(base, id, {
                        ...payload,
                        messageId: action.requestId(
                          JSON.stringify({
                            id,
                            text,
                            attachments: payload.attachments,
                          }),
                        ),
                      }),
                    )
                  ) {
                    action.forget(
                      JSON.stringify({
                        id,
                        text,
                        attachments: payload.attachments,
                      }),
                    );
                    form.reset();
                    setFiles([]);
                    detail.reload();
                    resource.reload();
                  }
                }}
              >
                <Field label="Yanıtınız">
                  <textarea
                    name="text"
                    required={!files.length}
                    maxLength={4000}
                  />
                </Field>
                <Field label="Dosya eki (en fazla 3, dosya başına 2 MB)">
                  <input
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp,.pdf,.txt"
                    disabled={action.busy || files.length >= 3}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      void action.run(async () => {
                        if (file.size > 2 * 1024 * 1024)
                          throw new Error("Dosya en fazla 2 MB olabilir.");
                        const form = new FormData();
                        form.append("file", file);
                        const r = await supportApi.upload(base, form);
                        setFiles((v) => [...v, r]);
                      });
                    }}
                  />
                </Field>
                {files.map((f) => (
                  <div className="cx-row" key={f.id}>
                    {f.name}
                    <button
                      type="button"
                      onClick={() =>
                        setFiles(files.filter((x) => x.id !== f.id))
                      }
                    >
                      Kaldır
                    </button>
                  </div>
                ))}
                <div className="cx-actions">
                  <button className="cx-button" disabled={action.busy}>
                    Yanıtı gönder
                  </button>
                  {!buyer && (
                    <button
                      className="cx-button secondary"
                      type="button"
                      disabled={action.busy}
                      onClick={async () => {
                        if (
                          await action.run(() =>
                            supportApi.status(base, id, {
                              version: detail.data!.version,
                              status:
                                detail.data!.status === "resolved"
                                  ? "open"
                                  : "resolved",
                            }),
                          )
                        ) {
                          detail.reload();
                          resource.reload();
                        }
                      }}
                    >
                      {detail.data.status === "resolved"
                        ? "Yeniden aç"
                        : "Çözüldü işaretle"}
                    </button>
                  )}
                </div>
              </form>
            )}
          </Resource>
        </Card>
      )}
    </>
  );
}
