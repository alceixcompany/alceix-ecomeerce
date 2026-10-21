"use client";
import type { AdminStore } from "@/modules/customer-admin/commerce";
import { AdminShell } from "@/modules/customer-admin/commerce";
import Link from "next/link";
import { Card, Heading, Resource } from "../components/ui";
import { useAction, useResource } from "../hooks/use-resource";
import { buyerOrder } from "../types/contracts";
import { CampaignsScreen } from "./campaigns-screen";
import { CollaborationScreen } from "./collaboration-screen";
import { CommerceSettingsScreen } from "./commerce-settings-screen";
import { CommunicationsScreen } from "./communications-screen";
import { OrderCommerce } from "./order-commerce";
import { ReviewsScreen } from "./reviews-screen";
import { StudioScreen } from "./studio-screen";
import { SupplyCatalogScreen } from "./supply-catalog-screen";
import { VariantsScreen } from "./variants-screen";
import { WalletScreen } from "./wallet-screen";
import { WholesaleScreen } from "./wholesale-screen";
export type StoreSection =
  | "wallet"
  | "studio"
  | "suppliers"
  | "influencer"
  | "messages"
  | "campaigns"
  | "wholesale"
  | "reviews"
  | "settings"
  | "supply-catalog"
  | "order"
  | "communications"
  | "variants";
export function StoreCommerceScreen({
  store,
  section,
  id,
  productId,
}: {
  store: AdminStore;
  section: StoreSection;
  id?: string;
  productId?: string;
}) {
  const base = `/stores/${encodeURIComponent(store.slug)}`,
    action = useAction();
  const permissions = store.permissions || [],
    owner = store.isOwner === true;
  const required: Record<StoreSection, string> = {
    wallet: "owner",
    studio: "catalog-read",
    suppliers: "collaboration-read",
    influencer: "collaboration-read",
    messages: "collaboration-read",
    campaigns: "collaboration-read",
    wholesale: "orders-read",
    reviews: "read",
    settings: "owner",
    "supply-catalog": "collaboration-read",
    order: "orders-read",
    communications: "crm-read",
    variants: "catalog-read",
  };
  const active = (
    {
      wallet: "finance",
      studio: "studio",
      suppliers: "suppliers",
      influencer: "influencer",
      messages: "messages",
      campaigns: "campaigns",
      wholesale: "suppliers",
      reviews: "reviews",
      settings: "settings",
      "supply-catalog": "suppliers",
      order: "orders",
      communications: "customers",
      variants: "products",
    } as const
  )[section];
  return (
    <AdminShell store={store} active={active} onNotice={() => {}}>
      <div className="cx-store-content">
        <nav className="cx-nav" aria-label="Ticari işlemler">
          <Link href={`/${store.slug}/admin/tedarik-siparisleri`}>
            Tedarik siparişleri
          </Link>
          <Link href={`/${store.slug}/admin/ticaret-ayarlari`}>
            Satış ve mali bilgiler
          </Link>
          <Link href={`/${store.slug}/admin/iletisim`}>
            İletişim ve gönderimler
          </Link>
          <Link href={`/${store.slug}/admin/varyantlar`}>Varyant ve stok</Link>
          <Link href="/hesabim">Hesabım</Link>
        </nav>
        {!permissions.includes(required[section]) ? (
          <Card title="Bu bölüme erişiminiz yok">
            İşlem için mağaza sahibinden uygun ekip yetkisi isteyin.
          </Card>
        ) : section === "wallet" ? (
          <WalletScreen kind="store" scope={store.slug} />
        ) : section === "studio" ? (
          <StudioScreen
            base={base}
            canWrite={permissions.includes("catalog-write")}
          />
        ) : section === "campaigns" ? (
          <CampaignsScreen
            slug={store.slug}
            canWrite={permissions.includes("collaboration-write")}
          />
        ) : section === "wholesale" ? (
          <WholesaleScreen base={base} side="store" canWrite={owner} />
        ) : section === "reviews" ? (
          <ReviewsScreen base={base} canReply={owner} />
        ) : section === "settings" ? (
          <CommerceSettingsScreen slug={store.slug} />
        ) : section === "supply-catalog" && id ? (
          <SupplyCatalogScreen
            slug={store.slug}
            partnerId={id}
            productId={productId}
            canImport={permissions.includes("catalog-write")}
            canPurchase={owner}
          />
        ) : section === "order" && id ? (
          <MerchantOrderCommerce
            slug={store.slug}
            id={id}
            canWrite={permissions.includes("orders-write")}
          />
        ) : section === "communications" ? (
          <CommunicationsScreen
            slug={store.slug}
            canWrite={permissions.includes("crm-write")}
          />
        ) : section === "variants" ? (
          <VariantsScreen
            slug={store.slug}
            canWrite={permissions.includes("catalog-write")}
          />
        ) : (
          <CollaborationScreen
            base={base}
            side="store"
            canWrite={permissions.includes("collaboration-write")}
            kind={section === "influencer" ? "influencer" : "supplier"}
          />
        )}
        <span role="status">{action.message}</span>
      </div>
    </AdminShell>
  );
}
function MerchantOrderCommerce({
  slug,
  id,
  canWrite,
}: {
  slug: string;
  id: string;
  canWrite: boolean;
}) {
  const order = useResource(
    `/stores/${encodeURIComponent(slug)}/orders/${id}`,
    buyerOrder,
    true,
  );
  return (
    <>
      <Heading
        title="Sipariş işlemleri"
        actions={
          <Link
            className="cx-button secondary"
            href={`/${slug}/admin/siparisler/${id}`}
          >
            Sipariş ayrıntısı
          </Link>
        }
      />
      <Resource state={order}>
        {order.data && (
          <OrderCommerce
            canWrite={canWrite}
            slug={slug}
            order={order.data}
            onChange={order.reload}
          />
        )}
      </Resource>
    </>
  );
}
