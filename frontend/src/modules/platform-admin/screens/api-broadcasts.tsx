"use client";
import { batch, page } from "@/modules/commerce/contracts";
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
import { useState } from "react";
import { z } from "zod";
import { usePlatformAccess } from "../components/api-shell";
import { operationsApi } from "../services/operations-api";
const recipient = z.object({
  id: z.uuid(),
  name: z.string(),
  recipient: z.string(),
});
export function ApiBroadcasts({ channel }: { channel: "email" | "sms" }) {
  const query = useListQuery(),
    params = useSearchParams(),
    router = useRouter(),
    path = usePathname(),
    resource = useResource(
      `/platform/${channel}-recipients?${query}`,
      page(recipient),
    ),
    action = useAction(),
    access = usePlatformAccess(),
    [selected, setSelected] = useState<string[]>([]),
    id = params.get("batch") || "",
    delivery = useResource(
      z.uuid().safeParse(id).success
        ? `/platform/${channel}-broadcasts/${id}`
        : null,
      batch,
      true,
    );
  return (
    <>
      <Heading
        title={channel === "email" ? "Toplu e-posta" : "Toplu SMS"}
        description="Yalnız doğrulanmış ve ilgili kanala izin vermiş hesaplar listelenir. Gönderim öncesinde izin yeniden kontrol edilir."
      />
      <Feedback action={action} />
      <Search />
      <Card title="Uygun alıcılar">
        <Resource state={resource}>
          {resource.data?.items.map((r) => (
            <label className="cx-check" key={r.id}>
              <input
                type="checkbox"
                disabled={!access.write}
                checked={selected.includes(r.id)}
                onChange={(e) =>
                  setSelected((v) =>
                    e.target.checked
                      ? [...v, r.id]
                      : v.filter((id) => id !== r.id),
                  )
                }
              />
              <span>
                <strong>{r.name}</strong>
                <br />
                {r.recipient}
              </span>
            </label>
          ))}
          {!resource.data?.items.length && (
            <Empty>Bu kanal için uygun alıcı bulunamadı.</Empty>
          )}
          {resource.data && <Pagination {...resource.data} />}
        </Resource>
        <p>{selected.length} alıcı seçildi (sayfalar arasında korunur).</p>
        <button className="cx-button secondary" onClick={() => setSelected([])}>
          Seçimi temizle
        </button>
      </Card>
      <Card title="Gönderim hazırla">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            if (
              !confirm(
                `${selected.length} kişiye gerçek ${channel === "email" ? "e-posta" : "SMS"} gönderimi başlatılsın mı?`,
              )
            )
              return;
            await action.run(async () => {
              const input = {
                subject: String(f.get("subject")),
                message: String(f.get("message")),
                recipients: selected,
                consent: true,
              };
              const r = await operationsApi.broadcast(channel, {
                ...input,
                requestId: action.requestId(JSON.stringify(input)),
              });
              const next = new URLSearchParams(params);
              next.set("batch", r.id);
              router.push(`${path}?${next}`);
            }, "Gönderim kuyruğa alındı.");
          }}
        >
          <Field label="Konu">
            <input name="subject" required maxLength={200} />
          </Field>
          <Field label="Mesaj">
            <textarea name="message" required maxLength={8000} />
          </Field>
          <label className="cx-check">
            <input required type="checkbox" />
            Seçili izinli alıcılara bu içeriğin gönderilmesini onaylıyorum.
          </label>
          <button
            className="cx-button"
            disabled={
              action.busy ||
              !access.write ||
              !selected.length ||
              selected.length > 1000
            }
          >
            Gönderimi başlat
          </button>
        </form>
      </Card>
      {id && (
        <Card title="Gönderim takibi">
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
                {access.write && delivery.data.status !== "cancelled" && (
                  <button
                    className="cx-button danger"
                    disabled={action.busy}
                    onClick={async () => {
                      if (
                        await action.run(
                          () =>
                            operationsApi.cancelBroadcast(
                              channel,
                              id,
                              delivery.data!.version,
                            ),
                          "Yeni gönderimler durduruldu. Daha önce gönderilmiş işler geri alınmaz.",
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
    </>
  );
}
