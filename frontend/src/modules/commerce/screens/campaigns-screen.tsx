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
  Search,
  Status,
  useListQuery,
} from "../components/ui";
import { useAction, useResource } from "../hooks/use-resource";
import { campaignsApi } from "../services/campaigns-api";
import { campaign, campaignApplication } from "../types/collaboration";
import { page } from "../types/contracts";
import { amount, money } from "../utils/commerce";
export function CampaignsScreen({
  slug,
  partnerId,
  canWrite = true,
}: {
  slug?: string;
  partnerId?: string;
  canWrite?: boolean;
}) {
  const query = useListQuery(),
    params = useSearchParams(),
    router = useRouter(),
    path = usePathname(),
    base = slug ? `/stores/${encodeURIComponent(slug)}` : "",
    resource = useResource(
      slug ? `${base}/campaigns?${query}` : `/public/campaigns?${query}`,
      page(campaign),
    ),
    own = useResource(
      partnerId
        ? `/partners/${partnerId}/campaign-applications?${query}`
        : null,
      page(campaignApplication),
    ),
    action = useAction();
  const selected = params.get("campaign") || "",
    applications = useResource(
      slug && z.uuid().safeParse(selected).success
        ? `${base}/campaigns/${selected}/applications?${query}`
        : null,
      page(campaignApplication),
    );
  return (
    <>
      <Heading
        title="Kampanyalar ve başvurular"
        description="Kontenjan ve başvurular gerçek kayıtlar üzerinden takip edilir. Seçim tek başına ücretli sözleşme oluşturmaz."
      />
      <Feedback action={action} />
      <Search />
      {slug && canWrite && (
        <Card title="Kampanya oluştur">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              if (
                await action.run(async () => {
                  await campaignsApi.create(base, {
                    title: String(f.get("title")),
                    brief: String(f.get("brief")),
                    format: String(f.get("format")),
                    budgetCents: amount(String(f.get("budget"))),
                    deadline: String(f.get("deadline")),
                    slots: Number(f.get("slots")),
                  });
                })
              )
                resource.reload();
            }}
          >
            <div className="cx-grid">
              <Field label="Kampanya başlığı">
                <input name="title" required maxLength={150} />
              </Field>
              <Field label="İçerik formatı">
                <input name="format" required maxLength={80} />
              </Field>
              <Field label="Bütçe (TL)">
                <input name="budget" required inputMode="decimal" />
              </Field>
              <Field label="Son tarih">
                <input name="deadline" type="date" required />
              </Field>
              <Field label="Kontenjan">
                <input
                  name="slots"
                  type="number"
                  min={1}
                  max={1000}
                  defaultValue={1}
                  required
                />
              </Field>
            </div>
            <Field label="Kampanya açıklaması">
              <textarea name="brief" required maxLength={2000} />
            </Field>
            <button className="cx-button" disabled={action.busy}>
              Kampanyayı aç
            </button>
          </form>
        </Card>
      )}
      <Card title="Kampanya listesi">
        <Resource state={resource}>
          {resource.data?.items.map((c) => (
            <section className="cx-card" key={c.id}>
              <h3>{c.title}</h3>
              <Status value={c.status} />
              <p>{c.brief}</p>
              <p>
                {c.format} · {money(c.budgetCents)} · {c.deadline} ·{" "}
                {c.selected}/{c.slots} seçilen kişi
              </p>
              {slug ? (
                <div className="cx-actions">
                  <button
                    className="cx-button secondary"
                    onClick={() => {
                      const next = new URLSearchParams(params);
                      next.set("campaign", c.id);
                      router.push(`${path}?${next}`);
                    }}
                  >
                    Başvuruları incele
                  </button>
                  {c.status === "open" && canWrite && (
                    <button
                      className="cx-button danger"
                      disabled={action.busy}
                      onClick={async () => {
                        if (
                          confirm("Kampanya kapatılsın mı?") &&
                          (await action.run(() =>
                            campaignsApi.close(base, c.id, c.version),
                          ))
                        )
                          resource.reload();
                      }}
                    >
                      Kampanyayı kapat
                    </button>
                  )}
                </div>
              ) : (
                partnerId &&
                canWrite && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const note = String(
                        new FormData(e.currentTarget).get("note"),
                      );
                      if (
                        await action.run(
                          () => campaignsApi.apply(c.id, { partnerId, note }),
                          "Başvurunuz kaydedildi.",
                        )
                      )
                        own.reload();
                    }}
                  >
                    <Field label="Başvuru notunuz">
                      <textarea name="note" maxLength={1000} />
                    </Field>
                    <button
                      className="cx-button"
                      disabled={action.busy || c.status !== "open"}
                    >
                      Başvur
                    </button>
                  </form>
                )
              )}
            </section>
          ))}
          {!resource.data?.items.length && <Empty />}
          {resource.data && <Pagination {...resource.data} />}
        </Resource>
      </Card>
      {slug && selected && (
        <Card title="Kampanya başvuruları">
          <Resource state={applications}>
            {applications.data?.items.map((a) => (
              <div className="cx-row" key={a.id}>
                <div>
                  <p className="cx-wrap">Partner: {a.partnerId}</p>
                  <p>{a.note}</p>
                  <Status value={a.status} />
                </div>
                {canWrite && a.status === "new" && (
                  <div className="cx-actions">
                    {["accepted", "rejected"].map((status) => (
                      <button
                        className="cx-button secondary"
                        key={status}
                        disabled={action.busy}
                        onClick={async () => {
                          if (
                            await action.run(() =>
                              campaignsApi.decide(base, a.id, {
                                version: a.version,
                                status,
                              }),
                            )
                          )
                            applications.reload();
                        }}
                      >
                        {status === "accepted" ? "Seç" : "Reddet"}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {!applications.data?.items.length && <Empty />}
            {applications.data && <Pagination {...applications.data} />}
          </Resource>
        </Card>
      )}
      {partnerId && (
        <Card title="Başvurularım">
          <Resource state={own}>
            {own.data?.items.map((a) => (
              <div className="cx-row" key={a.id}>
                <div>
                  <p>
                    {resource.data?.items.find((c) => c.id === a.campaignId)
                      ?.title || "Kampanya başvurusu"}
                  </p>
                  <p>{a.note}</p>
                  <Status value={a.status} />
                </div>
                {canWrite && ["new", "accepted"].includes(a.status) && (
                  <button
                    className="cx-button danger"
                    disabled={action.busy}
                    onClick={async () => {
                      if (
                        await action.run(() =>
                          campaignsApi.withdraw(partnerId!, a.id, a.version),
                        )
                      )
                        own.reload();
                    }}
                  >
                    Başvuruyu geri çek
                  </button>
                )}
              </div>
            ))}
            {!own.data?.items.length && <Empty />}
            {own.data && <Pagination {...own.data} />}
          </Resource>
        </Card>
      )}
    </>
  );
}
