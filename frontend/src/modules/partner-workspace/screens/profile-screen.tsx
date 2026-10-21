"use client";
import { partner } from "@/modules/commerce/contracts";
import {
  Card,
  Feedback,
  Field,
  Heading,
  MediaImage,
  Resource,
  useAction,
  useResource,
} from "@/modules/commerce/ui";
import { useState } from "react";
import { usePartner } from "../components/partner-shell";
import { partnerApi } from "../services/partner-api";
export function PartnerProfile() {
  const { partner: p, capabilities } = usePartner(),
    resource = useResource(`/partners/${p.id}`, partner),
    action = useAction();
  const [logo, setLogo] = useState(""),
    [portfolio, setPortfolio] = useState<
      { id: string; title: string; image: string; url: string }[] | null
    >(null);
  return (
    <>
      <Heading
        title="Profil ve portföy"
        description="Halka açık profilinizdeki bilgileri güncelleyin."
      />
      <Feedback action={action} />
      <Resource state={resource}>
        {resource.data && (
          <Card>
            <form
              key={resource.data.version}
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget),
                  current = resource.data!;
                const links = String(f.get("links"))
                  .split("\n")
                  .filter(Boolean)
                  .map((line) => {
                    const [platform, ...url] = line.split("|");
                    return {
                      platform: platform.trim(),
                      url: url.join("|").trim(),
                    };
                  });
                if (
                  await action.run(() =>
                    partnerApi.profile(p.id, {
                      version: current.version,
                      name: String(f.get("name")),
                      bio: String(f.get("bio")),
                      city: String(f.get("city")),
                      category: String(f.get("category")),
                      logo: logo || current.logo,
                      links,
                      portfolio: portfolio ?? current.portfolio,
                    }),
                  )
                ) {
                  resource.reload();
                }
              }}
            >
              <div className="cx-grid">
                <Field label="Firma / profil adı">
                  <input
                    required
                    name="name"
                    minLength={2}
                    maxLength={150}
                    defaultValue={resource.data.name}
                  />
                </Field>
                <Field label="Kategori">
                  <input
                    name="category"
                    maxLength={80}
                    defaultValue={resource.data.category}
                  />
                </Field>
              </div>
              <Field label="Şehir">
                <input
                  name="city"
                  maxLength={100}
                  defaultValue={resource.data.city}
                />
              </Field>
              <Field label="Profil açıklaması">
                <textarea
                  name="bio"
                  maxLength={1000}
                  defaultValue={resource.data.bio}
                />
              </Field>
              <Field label="Sosyal bağlantılar (her satırda platform | https://adres)">
                <textarea
                  name="links"
                  defaultValue={resource.data.links
                    .map((l) => `${l.platform} | ${l.url}`)
                    .join("\n")}
                />
              </Field>
              <Field label="Logo yükle">
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={action.busy}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    void action.run(async () => {
                      if (file.size > 4 * 1024 * 1024)
                        throw new Error("Logo en fazla 4 MB olabilir.");
                      const form = new FormData();
                      form.append("file", file);
                      const result = await partnerApi.upload(
                        p.id,
                        "logo",
                        form,
                      );
                      setLogo(result.url);
                    });
                  }}
                />
              </Field>
              {(logo || resource.data.logo) && (
                <MediaImage
                  className="cx-avatar"
                  src={logo || resource.data.logo}
                  alt="Profil logosu"
                />
              )}
              <h3>Portföy</h3>
              {(portfolio ?? resource.data.portfolio).map((item, index) => (
                <div className="cx-card" key={item.id}>
                  <Field label="İçerik başlığı">
                    <input
                      required
                      maxLength={100}
                      value={item.title}
                      onChange={(e) =>
                        setPortfolio(
                          (portfolio ?? resource.data!.portfolio).map((x, i) =>
                            i === index ? { ...x, title: e.target.value } : x,
                          ),
                        )
                      }
                    />
                  </Field>
                  <Field label="İçerik bağlantısı">
                    <input
                      type="url"
                      pattern="https://.*"
                      value={item.url}
                      onChange={(e) =>
                        setPortfolio(
                          (portfolio ?? resource.data!.portfolio).map((x, i) =>
                            i === index ? { ...x, url: e.target.value } : x,
                          ),
                        )
                      }
                    />
                  </Field>
                  {item.image && (
                    <MediaImage
                      className="cx-photo"
                      src={item.image}
                      alt={item.title}
                    />
                  )}
                  <Field label="Portföy görseli">
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={action.busy}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        void action.run(async () => {
                          if (file.size > 15 * 1024 * 1024)
                            throw new Error("Görsel en fazla 15 MB olabilir.");
                          const form = new FormData();
                          form.append("file", file);
                          const result = await partnerApi.upload(
                            p.id,
                            "product",
                            form,
                          );
                          setPortfolio(
                            (portfolio ?? resource.data!.portfolio).map(
                              (x, i) =>
                                i === index ? { ...x, image: result.url } : x,
                            ),
                          );
                        });
                      }}
                    />
                  </Field>
                  <button
                    type="button"
                    className="cx-button danger"
                    onClick={() =>
                      setPortfolio(
                        (portfolio ?? resource.data!.portfolio).filter(
                          (x) => x.id !== item.id,
                        ),
                      )
                    }
                  >
                    Portföyden kaldır
                  </button>
                </div>
              ))}
              <div className="cx-actions">
                <button
                  className="cx-button secondary"
                  type="button"
                  onClick={() =>
                    setPortfolio([
                      ...(portfolio ?? resource.data!.portfolio),
                      {
                        id: crypto.randomUUID(),
                        title: "",
                        image: "",
                        url: "",
                      },
                    ])
                  }
                  disabled={(portfolio ?? resource.data.portfolio).length >= 30}
                >
                  Portföy içeriği ekle
                </button>
                <button
                  className="cx-button"
                  disabled={
                    action.busy || !capabilities.includes("settings-write")
                  }
                >
                  Profili kaydet
                </button>
              </div>
            </form>
          </Card>
        )}
      </Resource>
    </>
  );
}
