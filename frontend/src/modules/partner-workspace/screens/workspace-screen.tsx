"use client";
import {
  CampaignsScreen,
  CollaborationScreen,
  ReviewsScreen,
  StudioScreen,
  SupportScreen,
  WalletScreen,
  WholesaleScreen,
} from "@/modules/commerce";
import { Card, Heading } from "@/modules/commerce/ui";
import Link from "next/link";
import { usePartner } from "../components/partner-shell";
import { PartnerProducts } from "./products-screen";
import { PartnerProfile } from "./profile-screen";
import { PartnerTeam } from "./team-screen";
export type PartnerSection =
  | "overview"
  | "products"
  | "orders"
  | "collaboration"
  | "campaigns"
  | "wallet"
  | "studio"
  | "profile"
  | "team"
  | "support"
  | "reviews"
  | "integrations"
  | "shipments";
export function WorkspaceScreen({
  section,
  orderId,
}: {
  section: PartnerSection;
  orderId?: string;
}) {
  const { partner: p, capabilities, owner } = usePartner(),
    base = `/partners/${p.id}`;
  const required: Record<PartnerSection, string> = {
    overview: "read",
    products: "catalog-read",
    orders: "orders-read",
    collaboration: "collaboration-read",
    campaigns: "collaboration-read",
    wallet: "finance-read",
    studio: "catalog-read",
    profile: "settings-write",
    team: "owner",
    support: "support-read",
    reviews: "owner",
    integrations: "read",
    shipments: "collaboration-read",
  };
  if (!capabilities.includes(required[section]))
    return (
      <Card title="Bu bölüme erişiminiz yok">
        İşlem için firma sahibinizden uygun ekip görevi isteyin.
      </Card>
    );
  switch (section) {
    case "products":
      return <PartnerProducts />;
    case "orders":
      return (
        <WholesaleScreen
          base={base}
          side="partner"
          canWrite={capabilities.includes("orders-write")}
          orderId={orderId}
        />
      );
    case "collaboration":
      return (
        <CollaborationScreen
          base={base}
          side="partner"
          canWrite={capabilities.includes("collaboration-write")}
        />
      );
    case "campaigns":
      if (p.kind !== "influencer")
        return (
          <Card title="Kampanyalar">
            Bu bölüm içerik üreticisi çalışma alanlarına açıktır.
          </Card>
        );
      return (
        <CampaignsScreen
          partnerId={p.id}
          canWrite={capabilities.includes("collaboration-write")}
        />
      );
    case "wallet":
      return <WalletScreen kind="partner" scope={p.id} canWrite={owner} />;
    case "studio":
      return (
        <StudioScreen
          base={base}
          canWrite={capabilities.includes("studio-write")}
        />
      );
    case "profile":
      return <PartnerProfile />;
    case "team":
      return <PartnerTeam />;
    case "support":
      return (
        <SupportScreen
          base={base}
          canWrite={capabilities.includes("support-write")}
        />
      );
    case "reviews":
      return <ReviewsScreen base={base} />;
    case "integrations":
      return (
        <>
          <Heading title="Entegrasyonlar" />
          <Card title="Tedarik bağlantıları">
            <p>
              Katalog, B2B siparişleri ve stüdyo bu panelde gerçek kayıtlara
              bağlıdır. Harici ERP, XML, API senkronizasyonu için henüz bir
              sağlayıcı bağlantısı bulunmuyor.
            </p>
            <p>Sağlayıcı bilgileri ve gizli anahtarlar bu formda toplanmaz.</p>
          </Card>
        </>
      );
    case "shipments":
      return (
        <>
          <Heading title="Numune ve kargo" />
          <Card title="İş birliği teslimatı">
            <p>
              İçerik teslimleri teklifler üzerinden takip edilir. Ürün numunesi
              kargosunu otomatik başlatan bir backend akışı henüz bulunmuyor.
            </p>
            <Link
              className="cx-link"
              href={`/${p.kind === "supplier" ? "tedarikci" : "influencer"}/${p.slug}/admin/mesajlar`}
            >
              İş birliği mesajlarına git
            </Link>
          </Card>
        </>
      );
    default:
      return (
        <>
          <Heading
            title={p.name}
            description={
              p.kind === "supplier"
                ? "Tedarikçi çalışma alanınız"
                : "İçerik üreticisi çalışma alanınız"
            }
          />
          <div className="cx-grid">
            <Card title="Çalışma alanınız">
              <p>
                Profil, iş birliği ve işlemlerinizi soldaki menüden
                yönetebilirsiniz. Gösterilen kayıtlar hesabınızın yetkilerine
                göre sunucudan alınır.
              </p>
              <p>Çalışma alanı: {owner ? "Firma sahibi" : "Ekip üyesi"}</p>
            </Card>
            <Card title="Halka açık profil">
              <p>
                {p.bio ||
                  "Profil açıklamanızı ekleyerek iş ortaklarına kendinizi tanıtın."}
              </p>
              <Link
                className="cx-button secondary"
                href={`/${p.kind === "supplier" ? "tedarikci" : "influencer"}/${p.slug}`}
              >
                Profili görüntüle
              </Link>
            </Card>
          </div>
        </>
      );
  }
}
