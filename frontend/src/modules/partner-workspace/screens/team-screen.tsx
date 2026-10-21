"use client";
import {
  Card,
  Feedback,
  Field,
  Heading,
  Resource,
  Status,
  useAction,
  useResource,
} from "@/modules/commerce/ui";
import { useState } from "react";
import { z } from "zod";
import { usePartner } from "../components/partner-shell";
import { partnerApi } from "../services/partner-api";
const member = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: z.string(),
  status: z.string(),
  version: z.number(),
});
const roles = [
  ["operations", "Operasyon"],
  ["finance", "Finans görüntüleme"],
  ["support", "Destek"],
  ["viewer", "Görüntüleyici"],
];
export function PartnerTeam() {
  const { partner: p, owner } = usePartner(),
    base = `/partners/${p.id}/team`,
    resource = useResource(
      owner ? base : null,
      z.object({ items: z.array(member) }),
    ),
    action = useAction(),
    [token, setToken] = useState("");
  if (!owner)
    return (
      <Card title="Ekip yönetimi">Bu alan yalnız firma sahibine açıktır.</Card>
    );
  return (
    <>
      <Heading
        title="Ekip yönetimi"
        description="Davetler, roller ve erişim durumları sunucuda saklanır."
      />
      <Feedback action={action} />
      {token && (
        <Card title="Davet bağlantısı">
          <p>
            E-posta gönderilmedi. Bağlantıyı davet ettiğiniz kişiyle paylaşın.
          </p>
          <input
            aria-label="Davet bağlantısı"
            className="cx-wrap"
            readOnly
            value={`${typeof window !== "undefined" ? window.location.origin : ""}/partner-ekip-daveti?token=${token}`}
          />
        </Card>
      )}
      <Card title="Ekip arkadaşı davet et">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            await action.run(async () => {
              const r = await partnerApi.invite(base, {
                email: String(f.get("email")),
                role: String(f.get("role")),
              });
              setToken(r.token);
              resource.reload();
            }, "Davet bağlantısı hazırlandı.");
          }}
        >
          <div className="cx-grid">
            <Field label="E-posta">
              <input name="email" type="email" required maxLength={254} />
            </Field>
            <Field label="Görev">
              <select name="role">
                {roles.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <button className="cx-button" disabled={action.busy}>
            Davet oluştur
          </button>
        </form>
      </Card>
      <Card title="Ekip üyeleri">
        <Resource state={resource}>
          {resource.data?.items.map((m) => (
            <div className="cx-row" key={m.id}>
              <div>
                <strong>{m.name}</strong>
                <p>{m.email}</p>
                <Status value={m.status} />
              </div>
              {m.role === "owner" ? (
                <span>Firma sahibi</span>
              ) : (
                <div className="cx-actions">
                  <select
                    aria-label={`${m.name} görevi`}
                    value={m.role}
                    disabled={action.busy}
                    onChange={(e) =>
                      action.run(async () => {
                        await partnerApi.role(base, m.id, {
                          version: m.version,
                          role: e.target.value,
                        });
                        resource.reload();
                      })
                    }
                  >
                    {roles.map(([v, l]) => (
                      <option key={v} value={v}>
                        {l}
                      </option>
                    ))}
                  </select>
                  {["active", "paused"].includes(m.status) && (
                    <button
                      className="cx-button secondary"
                      disabled={action.busy}
                      onClick={() =>
                        action.run(async () => {
                          await partnerApi.status(base, m.id, {
                            version: m.version,
                            status: m.status === "active" ? "paused" : "active",
                          });
                          resource.reload();
                        })
                      }
                    >
                      {m.status === "active" ? "Duraklat" : "Etkinleştir"}
                    </button>
                  )}
                  {["invited", "expired"].includes(m.status) && (
                    <button
                      className="cx-button secondary"
                      disabled={action.busy}
                      onClick={() =>
                        action.run(async () => {
                          const r = await partnerApi.reissue(
                            base,
                            m.id,
                            m.version,
                          );
                          setToken(r.token);
                          resource.reload();
                        })
                      }
                    >
                      Daveti yenile
                    </button>
                  )}
                  <button
                    className="cx-button danger"
                    disabled={action.busy}
                    onClick={() => {
                      if (confirm("Ekip erişimi kaldırılsın mı?"))
                        void action.run(async () => {
                          await partnerApi.remove(base, m.id, m.version);
                          resource.reload();
                        });
                    }}
                  >
                    Kaldır
                  </button>
                </div>
              )}
            </div>
          ))}
        </Resource>
      </Card>
    </>
  );
}
