"use client";
import {
  Card,
  Feedback,
  Field,
  Heading,
  Resource,
  useAction,
  useResource,
} from "@/modules/commerce/ui";
import { profileSchema, saveProfile } from "@/modules/customer-admin/commerce";
import { useState } from "react";
import { accountApi, preferences } from "../services/account-api";
export function PreferencesScreen() {
  const resource = useResource(
      "/account/communication-preferences",
      preferences,
    ),
    profile = useResource("/auth/profile", profileSchema),
    action = useAction();
  const [challenge, setChallenge] = useState("");
  return (
    <>
      <Heading
        title="Profil ve iletişim tercihleri"
        description="Doğrulama bilgilerinizi ve pazarlama izinlerinizi yönetin."
      />
      <Feedback action={action} />
      <div className="cx-grid">
        <Card title="Hesap bilgilerim">
          <Resource state={profile}>
            {profile.data && (
              <form
                key={profile.data.version}
                onSubmit={async (e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  const p = profile.data!;
                  if (
                    await action.run(() =>
                      saveProfile(
                        {
                          ...p,
                          name: String(f.get("name")),
                          phone: String(f.get("phone")),
                          city: String(f.get("city")),
                          bio: String(f.get("bio")),
                        },
                        p.version,
                      ),
                    )
                  ) {
                    profile.reload();
                    resource.reload();
                  }
                }}
              >
                {(["name", "phone", "city", "bio"] as const).map((key, i) => (
                  <Field
                    key={key}
                    label={["Ad soyad", "Telefon", "Şehir", "Hakkımda"][i]}
                  >
                    <input
                      name={key}
                      defaultValue={profile.data?.[key]}
                      maxLength={
                        key === "bio" ? 500 : key === "phone" ? 30 : 80
                      }
                      required={key === "name"}
                    />
                  </Field>
                ))}
                <button className="cx-button" disabled={action.busy}>
                  Profili kaydet
                </button>
              </form>
            )}
          </Resource>
        </Card>
        <Card title="Doğrulama ve izinler">
          <Resource state={resource}>
            {resource.data && (
              <>
                <p>
                  E-posta:{" "}
                  {resource.data.emailVerified ? "Doğrulandı" : "Doğrulanmadı"}{" "}
                  · Telefon:{" "}
                  {resource.data.phoneVerified ? "Doğrulandı" : "Doğrulanmadı"}
                </p>
                <div className="cx-actions">
                  <button
                    className="cx-button secondary"
                    disabled={action.busy || resource.data.emailVerified}
                    onClick={() =>
                      action.run(
                        () => accountApi.verifyEmail(),
                        "Doğrulama bağlantısı gönderildi.",
                      )
                    }
                  >
                    E-posta doğrulama gönder
                  </button>
                  <button
                    className="cx-button secondary"
                    disabled={action.busy || resource.data.phoneVerified}
                    onClick={() =>
                      action.run(async () => {
                        const r = await accountApi.phoneChallenge(
                          action.requestId("phone"),
                        );
                        setChallenge(r.id);
                      }, "Kod gönderim talebi alındı.")
                    }
                  >
                    Telefon kodu gönder
                  </button>
                </div>
                {challenge && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const code = String(
                        new FormData(e.currentTarget).get("code"),
                      );
                      if (
                        await action.run(() =>
                          accountApi.verifyPhone({
                            challengeId: challenge,
                            requestId: action.requestId(code),
                            code,
                          }),
                        )
                      ) {
                        setChallenge("");
                        resource.reload();
                      }
                    }}
                  >
                    <Field label="6 haneli doğrulama kodu">
                      <input
                        name="code"
                        inputMode="numeric"
                        pattern="[0-9]{6}"
                        maxLength={6}
                        required
                        autoComplete="one-time-code"
                      />
                    </Field>
                    <button className="cx-button" disabled={action.busy}>
                      Telefonu doğrula
                    </button>
                  </form>
                )}
                <form
                  key={resource.data.version}
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    if (
                      await action.run(() =>
                        accountApi.savePreferences({
                          version: resource.data!.version,
                          email: f.get("email") === "on",
                          sms: f.get("sms") === "on",
                        }),
                      )
                    )
                      resource.reload();
                  }}
                >
                  <label className="cx-check">
                    <input
                      name="email"
                      type="checkbox"
                      disabled={!resource.data.emailVerified}
                      defaultChecked={resource.data.email}
                    />
                    E-posta üzerinden pazarlama iletileri almak istiyorum.
                  </label>
                  <label className="cx-check">
                    <input
                      name="sms"
                      type="checkbox"
                      disabled={!resource.data.phoneVerified}
                      defaultChecked={resource.data.sms}
                    />
                    Telefon numaram üzerinden SMS ve WhatsApp pazarlama
                    iletileri almak istiyorum.
                  </label>
                  <p className="cx-muted">
                    İzinleri dilediğiniz zaman kaldırabilirsiniz. İşlemsel
                    bildirimler pazarlama izninden ayrıdır.
                  </p>
                  <button className="cx-button" disabled={action.busy}>
                    Tercihleri kaydet
                  </button>
                </form>
              </>
            )}
          </Resource>
        </Card>
      </div>
    </>
  );
}
