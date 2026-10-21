"use client";
import { partner } from "@/modules/commerce/contracts";
import {
  Card,
  Empty,
  Feedback,
  Field,
  Heading,
  Resource,
  Status,
  useAction,
  useResource,
} from "@/modules/commerce/ui";
import { authSchema } from "@/modules/marketing-auth";
import Link from "next/link";
import { z } from "zod";
import { accountApi, application } from "../services/account-api";
export function AccountHome() {
  const me = useResource("/auth/me", authSchema),
    partners = useResource("/account/partners", z.array(partner)),
    applications = useResource(
      "/account/partner-applications",
      z.array(application),
    );
  const action = useAction();
  return (
    <>
      <Heading
        title="Hesabım"
        description="Mağazalarınız, iş ortaklıklarınız ve alışverişleriniz tek yerde."
      />
      <Feedback action={action} />
      <div className="cx-grid">
        <Card title="Mağazalarım">
          <Resource state={me}>
            {me.data?.stores.map((s) => (
              <div className="cx-row" key={s.id}>
                <strong>{s.name}</strong>
                <Link
                  className="cx-button secondary"
                  href={`/${encodeURIComponent(s.slug)}/admin`}
                >
                  Panele git
                </Link>
              </div>
            ))}
            {!me.data?.stores.length && <Empty>Henüz mağazanız yok.</Empty>}
          </Resource>
          <details>
            <summary className="cx-link">Yeni mağaza aç</summary>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const name = String(new FormData(e.currentTarget).get("name"));
                await action.run(async () => {
                  await accountApi.createStore({
                    name,
                    requestId: action.requestId(name),
                  });
                  me.reload();
                });
              }}
            >
              <Field label="Mağaza adı">
                <input name="name" required minLength={2} maxLength={60} />
              </Field>
              <button className="cx-button" disabled={action.busy}>
                Mağazayı oluştur
              </button>
            </form>
          </details>
        </Card>
        <Card title="Partner çalışma alanlarım">
          <Resource state={partners}>
            {partners.data?.map((p) => (
              <div className="cx-row" key={p.id}>
                <div>
                  <strong>{p.name}</strong>
                  <p>
                    {p.kind === "supplier" ? "Tedarikçi" : "İçerik üreticisi"}
                  </p>
                  <Status value={p.status} />
                </div>
                <Link
                  className="cx-button secondary"
                  href={`/${p.kind === "supplier" ? "tedarikci" : "influencer"}/${encodeURIComponent(p.slug)}/admin`}
                >
                  Panele git
                </Link>
              </div>
            ))}
            {!partners.data?.length && (
              <Empty>Onaylı partner kaydınız veya ekip üyeliğiniz yok.</Empty>
            )}
          </Resource>
        </Card>
      </div>
      <Card title="Başvurularım">
        <Resource state={applications}>
          {applications.data?.map((a) => (
            <div className="cx-row" key={a.id}>
              <div>
                <strong>
                  {a.payload.companyName || a.payload.name || a.type}
                </strong>
                <p>{a.decisionReason}</p>
              </div>
              <Status value={a.status} />
            </div>
          ))}
          {!applications.data?.length && (
            <Empty>Henüz başvuru yapmadınız.</Empty>
          )}
        </Resource>
        <PartnerApplication />
      </Card>
    </>
  );
}
function PartnerApplication() {
  const action = useAction();
  return (
    <details>
      <summary className="cx-link">
        Tedarikçi veya içerik üreticisi başvurusu
      </summary>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget),
            kind = String(f.get("kind")),
            name = String(f.get("name")),
            category = String(f.get("category")),
            contact = String(f.get("contact"));
          const payload =
            kind === "supplier"
              ? { companyName: name, category, contact }
              : {
                  name,
                  category,
                  profile: String(f.get("profile")),
                  followers: String(f.get("followers")),
                };
          await action.run(
            () => accountApi.apply(kind, payload),
            "Başvurunuz alındı. Durumu sayfayı yenileyerek takip edebilirsiniz.",
          );
        }}
      >
        <div className="cx-grid">
          <Field label="Başvuru türü">
            <select name="kind">
              <option value="supplier">Tedarikçi</option>
              <option value="influencer">İçerik üreticisi</option>
            </select>
          </Field>
          <Field label="Firma / profil adı">
            <input name="name" required minLength={2} maxLength={100} />
          </Field>
          <Field label="Kategori">
            <input name="category" required maxLength={80} />
          </Field>
          <Field label="İletişim (tedarikçi)">
            <input name="contact" minLength={5} maxLength={254} />
          </Field>
          <Field label="Sosyal profil (içerik üreticisi)">
            <input name="profile" maxLength={300} />
          </Field>
          <Field label="Takipçi bilgisi (içerik üreticisi)">
            <input name="followers" maxLength={80} />
          </Field>
        </div>
        <p className="cx-muted">
          Başvuru bu hesabınıza bağlanır. Onay sonrasında partner paneli açılır.
        </p>
        <button className="cx-button" disabled={action.busy}>
          Başvuruyu gönder
        </button>
        <Feedback action={action} />
      </form>
    </details>
  );
}
