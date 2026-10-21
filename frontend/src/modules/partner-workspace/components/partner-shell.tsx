"use client";
import { useMobilePanel } from "@/components/hooks/use-mobile-panel";
import "@/modules/commerce/commerce.css";
import type { Partner } from "@/modules/commerce/contracts";
import { MediaImage } from "@/modules/commerce/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, type ReactNode } from "react";
type Workspace = { partner: Partner; owner: boolean; capabilities: string[] };
const Context = createContext<Workspace | null>(null);
export function usePartner() {
  const value = useContext(Context);
  if (!value) throw new Error("Partner çalışma alanı bulunamadı.");
  return value;
}
export function PartnerShell({
  workspace,
  children,
}: {
  workspace: Workspace;
  children: ReactNode;
}) {
  const { open, mobile, button, setOpen, close } = useMobilePanel();
  const path = usePathname();
  const p = workspace.partner,
    base = `/${p.kind === "supplier" ? "tedarikci" : "influencer"}/${encodeURIComponent(p.slug)}/admin`;
  const menu = [
    ["", "dashboard", "Genel bakış", "read"],
    ["urunler", "inventory_2", "Ürün kataloğu", "catalog-read"],
    ["siparisler", "local_shipping", "Tedarik siparişleri", "orders-read"],
    [
      "magazalar",
      "storefront",
      "Mağazalar ve iş birlikleri",
      "collaboration-read",
    ],
    ["mesajlar", "forum", "Mesajlar ve teklifler", "collaboration-read"],
    ["kampanyalar", "campaign", "Kampanyalar", "collaboration-read"],
    ["finans", "account_balance_wallet", "Cüzdan ve finans", "finance-read"],
    ["studyo", "auto_fix_high", "AI stüdyo", "catalog-read"],
    ["profil", "manage_accounts", "Profil ve portföy", "settings-write"],
    ["ekip", "groups", "Ekip yönetimi", "owner"],
    ["destek", "support_agent", "Destek", "support-read"],
    ["degerlendirmeler", "reviews", "Değerlendirmeler", "owner"],
  ].filter(
    ([segment, , , cap]) =>
      workspace.capabilities.includes(cap) &&
      !(p.kind === "supplier" && segment === "kampanyalar") &&
      (p.kind === "supplier" ||
        !["urunler", "siparisler", "studyo"].includes(segment)),
  );
  return (
    <Context.Provider value={workspace}>
      <div
        className={`${p.kind === "supplier" ? "supplier-admin" : "influencer-admin"} cx-shell`}
        onKeyDown={(e) => {
          if (e.key === "Escape" && open) close();
        }}
      >
        <aside
          className={`ad-sidebar ${open ? "is-open" : ""}`}
          aria-label="Partner yönetimi"
          inert={mobile && !open}
        >
          <Link className="ad-brand" href="/">
            <MediaImage
              src="/marketing/alceix-logo.webp"
              width={72}
              height={26}
              alt="Alceix"
            />
          </Link>
          <div className="ad-store-switch">
            <span className="material-symbols-outlined" aria-hidden="true">
              {p.kind === "supplier" ? "inventory" : "campaign"}
            </span>
            <div>
              <strong>{p.name}</strong>
              <small>
                {p.kind === "supplier" ? "Tedarikçi" : "İçerik üreticisi"}{" "}
                çalışma alanı
              </small>
            </div>
          </div>
          <nav>
            {menu.map(([segment, icon, label]) => (
              <Link
                key={segment}
                href={`${base}${segment ? `/${segment}` : ""}`}
                className={
                  path === `${base}${segment ? `/${segment}` : ""}`
                    ? "is-active"
                    : ""
                }
                onClick={close}
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  {icon}
                </span>
                {label}
              </Link>
            ))}
          </nav>
          <div className="ad-sidebar-bottom">
            <Link href="/hesabim">Hesabım ve diğer çalışma alanlarım</Link>
          </div>
        </aside>
        {open && (
          <button
            className="ad-menu-backdrop"
            aria-label="Menüyü kapat"
            onClick={close}
          />
        )}
        <div className="ad-workspace">
          <header className="cx-shell-header">
            <button
              ref={button}
              className="cx-button secondary cx-mobile-toggle"
              onClick={() => setOpen(!open)}
              aria-expanded={open}
            >
              Menü
            </button>
            <strong>{p.name}</strong>
            <nav>
              <Link
                href={`/${p.kind === "supplier" ? "tedarikci" : "influencer"}/${p.slug}`}
              >
                Profili görüntüle
              </Link>
              <Link href="/hesabim/bildirimler">Bildirimler</Link>
            </nav>
          </header>
          <main className="cx-shell-main">{children}</main>
        </div>
      </div>
    </Context.Provider>
  );
}
