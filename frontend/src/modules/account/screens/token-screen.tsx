"use client";
import { integrationJob } from "@/modules/commerce/contracts";
import { safeExternalUrl } from "@/modules/commerce/format";
import {
  Card,
  Feedback,
  Heading,
  Resource,
  Status,
  useAction,
  useResource,
} from "@/modules/commerce/ui";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { z } from "zod";
import { accountApi } from "../services/account-api";
export type TokenMode =
  "email" | "unsubscribe" | "invitation" | "payment" | "credits" | "bank";
const titles: Record<TokenMode, string> = {
  email: "E-posta doğrulama",
  unsubscribe: "İletişim tercihleriniz",
  invitation: "Partner ekibine katılın",
  payment: "Ödeme işleminiz",
  credits: "AI kredi satın alma işleminiz",
  bank: "Banka hesabı doğrulama",
};
export function TokenScreen({ mode }: { mode: TokenMode }) {
  const query = useSearchParams(),
    action = useAction(),
    router = useRouter();
  const token = query.get("token") || "",
    id =
      query.get(
        mode === "payment"
          ? "payment"
          : mode === "credits"
            ? "purchase"
            : "reference",
      ) || "";
  const isJob = ["payment", "credits"].includes(mode),
    valid = z.uuid().safeParse(id).success,
    resource = useResource(
      isJob && valid ? `/account/integration-jobs/${id}` : null,
      integrationJob,
      true,
    );
  return (
    <div className="cx-page">
      <Heading
        title={titles[mode]}
        description={
          isJob
            ? "Güncel durum sunucudan kontrol edilir. Bu sayfanın açılması işlemi tamamlamaz."
            : undefined
        }
      />
      <Card>
        <Feedback action={action} />
        {isJob ? (
          valid ? (
            <Resource state={resource}>
              {resource.data && (
                <>
                  <Status value={resource.data.status} />
                  <p>
                    İşlem sonucu sağlayıcı tarafından doğrulanır. Ödeme ve kredi
                    bakiyenizi ilgili sipariş veya stüdyo ekranından kontrol
                    edin.
                  </p>
                  {safeExternalUrl(resource.data.result?.checkoutUrl) && (
                    <a
                      className="cx-button"
                      href={safeExternalUrl(resource.data.result?.checkoutUrl)!}
                    >
                      Ödeme sayfasına geç
                    </a>
                  )}
                  {resource.data.status === "failed" && (
                    <button
                      className="cx-button secondary"
                      disabled={action.busy}
                      onClick={async () => {
                        if (await action.run(() => accountApi.retryJob(id)))
                          resource.reload();
                      }}
                    >
                      İşlemi yeniden dene
                    </button>
                  )}
                </>
              )}
            </Resource>
          ) : (
            <p role="alert">Geçerli bir işlem kimliği bulunamadı.</p>
          )
        ) : mode === "bank" ? (
          <>
            <p>
              Banka doğrulamasının güncel sonucunu ilgili cüzdan ekranından
              kontrol edin. Yönlendirme tek başına banka sahipliğini doğrulamaz.
            </p>
            <Link className="cx-button" href="/hesabim/cuzdan">
              Hesap cüzdanı
            </Link>
          </>
        ) : /^[a-f0-9]{64}$/.test(token) ? (
          <>
            <p>
              {mode === "email"
                ? "Bu bağlantıyla e-posta adresinizi doğrulayabilirsiniz."
                : mode === "invitation"
                  ? "Davetin gönderildiği e-posta hesabıyla giriş yapmış olmanız gerekir."
                  : "Bu bağlantıyla ilgili mağazadan pazarlama iletisi almayı durdurabilirsiniz."}
            </p>
            <button
              className="cx-button"
              disabled={action.busy}
              onClick={async () => {
                if (
                  mode !== "email" &&
                  mode !== "unsubscribe" &&
                  mode !== "invitation"
                )
                  return;
                if (
                  await action.run(
                    () => accountApi.completeToken(mode, token),
                    mode === "invitation"
                      ? "Davet kabul edildi."
                      : "Tercihiniz kaydedildi.",
                  )
                ) {
                  if (mode === "invitation") router.push("/hesabim");
                }
              }}
            >
              {mode === "email"
                ? "E-postamı doğrula"
                : mode === "invitation"
                  ? "Daveti kabul et"
                  : "Pazarlama iletilerini durdur"}
            </button>
            {mode === "invitation" && (
              <p>
                <Link
                  className="cx-link"
                  href={`/giris-yap?${new URLSearchParams({ next: `/partner-ekip-daveti?token=${token}` })}`}
                >
                  Başka hesapla giriş yap
                </Link>
              </p>
            )}
          </>
        ) : (
          <p role="alert">
            Bağlantı eksik veya geçersiz. Yeni bağlantı isteyin.
          </p>
        )}
        <p>
          <Link className="cx-link" href="/hesabim">
            Hesabıma git
          </Link>
        </p>
      </Card>
    </div>
  );
}
