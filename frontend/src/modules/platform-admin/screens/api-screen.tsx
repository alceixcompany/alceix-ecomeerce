"use client";
import {
  LiveSupportScreen,
  ReferralsScreen,
  ReviewsScreen,
} from "@/modules/commerce";
import {
  Card,
  Heading,
  Resource,
  Status,
  useResource,
} from "@/modules/commerce/ui";
import Link from "next/link";
import { z } from "zod";
import { usePlatformAccess } from "../components/api-shell";
import { ApiApplications } from "./api-applications";
import { ApiAudit } from "./api-audit";
import { ApiBroadcasts } from "./api-broadcasts";
import { ApiFinance } from "./api-finance";
import { ApiMembers, ApiStaff } from "./api-members";
import { ApiMessages } from "./api-messages";
import { ApiOperations } from "./api-operations";
import { ApiSales } from "./api-sales";
import { ApiSupport } from "./api-support";
export type PlatformSection =
  | "overview"
  | "accounts"
  | "stores"
  | "supplier"
  | "influencer"
  | "applications"
  | "finance"
  | "sales"
  | "operations"
  | "messages"
  | "email"
  | "sms"
  | "support"
  | "live"
  | "referrals"
  | "audit"
  | "staff"
  | "reviews"
  | "works"
  | "smtp";
const permissions: Record<PlatformSection, string> = {
  overview: "overview",
  accounts: "members",
  stores: "members",
  supplier: "members",
  influencer: "members",
  applications: "members",
  finance: "finance",
  sales: "sales",
  operations: "finance",
  messages: "messages",
  email: "email",
  sms: "sms",
  support: "support",
  live: "live",
  referrals: "referrals",
  audit: "audit",
  staff: "team",
  reviews: "reviews",
  works: "works",
  smtp: "smtp",
};
export function ApiPlatformScreen({
  section,
  id,
}: {
  section: PlatformSection;
  id?: string;
}) {
  const access = usePlatformAccess();
  if (!access.pages.includes(permissions[section]))
    return (
      <Card title="Bu sayfaya erişiminiz yok">
        Hesabınıza tanımlanmış yetkileri kontrol edin.
      </Card>
    );
  switch (section) {
    case "accounts":
      return <ApiMembers />;
    case "stores":
      return <ApiMembers kind="stores" />;
    case "supplier":
      return <ApiMembers kind="supplier" />;
    case "influencer":
      return <ApiMembers kind="influencer" />;
    case "applications":
      return <ApiApplications />;
    case "finance":
      return <ApiFinance />;
    case "sales":
      return <ApiSales />;
    case "operations":
      return <ApiOperations />;
    case "messages":
      return <ApiMessages contactId={id} />;
    case "email":
      return <ApiBroadcasts channel="email" />;
    case "sms":
      return <ApiBroadcasts channel="sms" />;
    case "support":
      return <ApiSupport />;
    case "live":
      return <LiveSupportScreen platform canWrite={access.write} />;
    case "referrals":
      return <ReferralsScreen canWrite={access.write} />;
    case "audit":
      return <ApiAudit />;
    case "staff":
      return <ApiStaff />;
    case "reviews":
      return (
        <ReviewsScreen
          base="/platform"
          platform
          canReply={false}
          canModerate={access.write}
        />
      );
    case "smtp":
      return <SmtpStatus />;
    case "works":
      return (
        <>
          <Heading title="Platform iş birlikleri" />
          <Card title="İş birliği kapsamı">
            <p>
              Mağaza ve partnerler bağlantı, teklif ve içerik teslimlerini kendi
              yetkili panellerinden yönetir. Platform genelinde tüm ticari
              teklifleri listeleyen bir API bu sürümde bulunmuyor.
            </p>
            <p>
              Gerçek işlem kayıtlarına yetkiniz varsa{" "}
              <Link className="cx-link" href="/admin/islem-gecmisi">
                işlem geçmişinden
              </Link>{" "}
              ulaşabilirsiniz.
            </p>
          </Card>
        </>
      );
    default:
      return (
        <>
          <Heading
            title="Platform genel bakışı"
            description="Hesabınıza tanımlı yönetim alanlarına erişin."
          />
          <div className="cx-grid">
            {[
              [
                "members",
                "Üyeler ve başvurular",
                "/admin/basvurular",
                "Partner kayıtlarını inceleyin ve onay süreçlerini yönetin.",
              ],
              [
                "sales",
                "Satış ve siparişler",
                "/admin/satislar",
                "Tahsilat, iade ve günlük satışları inceleyin.",
              ],
              [
                "finance",
                "Finans ve işlemler",
                "/admin/finans",
                "Para çekme incelemelerini ve muhasebe hareketlerini yönetin.",
              ],
              [
                "support",
                "Destek talepleri",
                "/admin/destek",
                "Mağaza ve partner taleplerini yanıtlayın.",
              ],
            ]
              .filter(([p]) => access.pages.includes(p))
              .map(([, title, url, description]) => (
                <Card title={title} key={url}>
                  <p>{description}</p>
                  <Link className="cx-button secondary" href={url}>
                    Bölüme git
                  </Link>
                </Card>
              ))}
          </div>
        </>
      );
  }
}
function SmtpStatus() {
  const resource = useResource(
    "/platform/smtp-status",
    z.object({
      configured: z.boolean(),
      transactional: z.boolean(),
      marketingGatewayConfigured: z.boolean(),
    }),
  );
  return (
    <>
      <Heading title="E-posta altyapısı" />
      <Card title="Sunucu yapılandırması">
        <Resource state={resource}>
          <Status value={resource.data?.configured ? "active" : "closed"} />
          <p>
            Şifre ve e-posta doğrulama iletileri:{" "}
            {resource.data?.transactional
              ? "SMTP ayarı mevcut"
              : "SMTP ayarı eksik"}
          </p>
          <p>
            Pazarlama gateway ayarı:{" "}
            {resource.data?.marketingGatewayConfigured ? "Mevcut" : "Eksik"}
          </p>
          <p>
            Bu durum bağlantı veya teslimat testi değildir. SMTP parolası ve
            diğer gizli anahtarlar dağıtım ortamında yönetilir.
          </p>
        </Resource>
      </Card>
    </>
  );
}
