"use client";
import { integrationJob, page, policy } from "@/modules/commerce/contracts";
import { amount } from "@/modules/commerce/format";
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
import { operationsApi, studio } from "../services/operations-api";

export function ApiOperations() {
  const params = useSearchParams(),
    router = useRouter(),
    path = usePathname(),
    query = useListQuery(),
    id = params.get("store") || "",
    access = usePlatformAccess(),
    action = useAction(),
    status = useResource(
      "/platform/integrations/status",
      z.object({ configured: z.boolean(), protocol: z.string() }),
    ),
    rules = useResource(
      z.uuid().safeParse(id).success
        ? `/platform/stores/${id}/commerce-policy`
        : null,
      policy,
    ),
    jobs = useResource(
      `/platform/integration-jobs?${query}`,
      page(integrationJob.omit({ result: true, lastError: true })),
      true,
    ),
    credits = useResource(
      access.role === "owner" ? "/platform/studio-policy" : null,
      studio.nullable(),
    );
  return (
    <>
      <Heading
        title="Ticaret ve sağlayıcı operasyonları"
        description="Entegrasyon ayarı, gerçek sağlayıcı kabulü ve işlemin tamamlanması ayrı durumlardır."
      />
      <Feedback action={action} />
      <Card title="Gateway durumu">
        <Resource state={status}>
          <Status value={status.data?.configured ? "active" : "closed"} />
          <p>
            {status.data?.configured
              ? "Gateway yapılandırılmış. Canlı sağlayıcı kabulü bu göstergeyle doğrulanmaz."
              : "Gateway henüz yapılandırılmadı."}
          </p>
          <p>{status.data?.protocol}</p>
        </Resource>
      </Card>
      <Card title="Mağaza ticaret politikası">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const store = String(new FormData(e.currentTarget).get("store"));
            const next = new URLSearchParams(params);
            next.set("store", store);
            router.push(`${path}?${next}`);
          }}
        >
          <Field label="Mağaza kimliği">
            <input
              name="store"
              required
              pattern="[a-fA-F0-9-]{36}"
              defaultValue={id}
              key={id}
            />
          </Field>
          <button className="cx-button secondary">Politikayı getir</button>
        </form>
        {id && (
          <Resource state={rules}>
            {rules.data && (
              <form
                key={`${id}:${rules.data.version}`}
                onSubmit={async (e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  if (
                    await action.run(async () => {
                      const commissionBasisPoints = Number(f.get("commission")),
                        returnDays = Number(f.get("return")),
                        shippingMode = String(f.get("mode")),
                        shipping = String(f.get("shipping"));
                      await operationsApi.policy(id, {
                        version: rules.data!.version,
                        commissionBasisPoints,
                        returnDays,
                        shippingMode,
                        fixedShippingCents:
                          shipping === "0" ? 0 : amount(shipping),
                      });
                    })
                  )
                    rules.reload();
                }}
              >
                <div className="cx-grid">
                  <Field label="Platform komisyonu (basis point, 100 = %1)">
                    <input
                      name="commission"
                      type="number"
                      min={0}
                      max={10000}
                      required
                      defaultValue={rules.data.commissionBasisPoints ?? ""}
                    />
                  </Field>
                  <Field label="İade süresi (gün)">
                    <input
                      name="return"
                      type="number"
                      min={0}
                      max={365}
                      required
                      defaultValue={rules.data.returnDays ?? ""}
                    />
                  </Field>
                  <Field label="Kargo modu">
                    <select name="mode" defaultValue={rules.data.shippingMode}>
                      <option value="unconfigured">Tanımlanmadı</option>
                      <option value="fixed">Sabit</option>
                      <option value="provider">Sağlayıcı</option>
                    </select>
                  </Field>
                  <Field label="Sabit kargo (TL)">
                    <input
                      name="shipping"
                      inputMode="decimal"
                      required
                      defaultValue={String(rules.data.fixedShippingCents / 100)}
                    />
                  </Field>
                </div>
                <button
                  className="cx-button"
                  disabled={action.busy || !access.write}
                >
                  Ticaret politikasını kaydet
                </button>
              </form>
            )}
          </Resource>
        )}
      </Card>
      <Card title="Ticari entegrasyon işleri">
        <Resource state={jobs}>
          {jobs.data?.items.map((j) => (
            <div className="cx-row" key={j.id}>
              <div>
                <strong>{j.operation}</strong>
                <p className="cx-wrap">{j.id}</p>
                <p>Deneme: {j.attempts}</p>
                <Status value={j.status} />
              </div>
              {access.write && (
                <div className="cx-actions">
                  {j.status === "failed" && (
                    <button
                      className="cx-button secondary"
                      disabled={action.busy}
                      onClick={async () => {
                        if (await action.run(() => operationsApi.retry(j.id)))
                          jobs.reload();
                      }}
                    >
                      Yeniden dene
                    </button>
                  )}
                  {["awaiting", "failed", "processing"].includes(j.status) && (
                    <button
                      className="cx-button secondary"
                      disabled={action.busy}
                      onClick={async () => {
                        if (
                          await action.run(
                            () => operationsApi.reconcile(j.id),
                            "Sağlayıcı sonucu kontrol edildi.",
                          )
                        )
                          jobs.reload();
                      }}
                    >
                      Sağlayıcıyla uzlaştır
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
          {!jobs.data?.items.length && <Empty />}
          {jobs.data && <Pagination {...jobs.data} />}
        </Resource>
      </Card>
      {access.role === "owner" && (
        <>
          <Card title="AI kredi politikası">
            <Resource state={credits}>
              <form
                key={credits.data?.version || 0}
                onSubmit={async (e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  if (
                    await action.run(() =>
                      operationsApi.studioPolicy({
                        version: credits.data?.version || 0,
                        costs: {
                          model: Number(f.get("model")),
                          scene: Number(f.get("scene")),
                          upscale: Number(f.get("upscale")),
                        },
                        creditPriceCents: Number(f.get("price")),
                      }),
                    )
                  )
                    credits.reload();
                }}
              >
                <div className="cx-grid">
                  {["model", "scene", "upscale"].map((mode) => (
                    <Field key={mode} label={`${mode} üretim bedeli (kredi)`}>
                      <input
                        required
                        name={mode}
                        type="number"
                        min={1}
                        max={1000}
                        defaultValue={
                          credits.data?.costs[
                            mode as "model" | "scene" | "upscale"
                          ]
                        }
                      />
                    </Field>
                  ))}
                  <Field label="Kredi birim fiyatı (kuruş)">
                    <input
                      required
                      name="price"
                      type="number"
                      min={1}
                      defaultValue={credits.data?.creditPriceCents}
                    />
                  </Field>
                </div>
                <button className="cx-button" disabled={action.busy}>
                  AI politikasını kaydet
                </button>
              </form>
            </Resource>
          </Card>
          <Card title="Denetimli hediye kredi">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget),
                  kind = String(f.get("kind")),
                  scope = String(f.get("scope")),
                  count = Number(f.get("credits"));
                await action.run(
                  () =>
                    operationsApi.giftCredits(kind, scope, {
                      requestId: action.requestId(`${kind}:${scope}:${count}`),
                      credits: count,
                    }),
                  "Hediye kredi kaydedildi.",
                );
              }}
            >
              <Field label="Hedef türü">
                <select name="kind">
                  <option value="stores">Mağaza</option>
                  <option value="partners">Tedarikçi</option>
                </select>
              </Field>
              <Field label="Hedef kimliği">
                <input name="scope" required pattern="[a-fA-F0-9-]{36}" />
              </Field>
              <Field label="Kredi">
                <input
                  name="credits"
                  required
                  type="number"
                  min={1}
                  max={1000000}
                />
              </Field>
              <button className="cx-button secondary" disabled={action.busy}>
                Kredi tanımla
              </button>
            </form>
          </Card>
        </>
      )}
    </>
  );
}
