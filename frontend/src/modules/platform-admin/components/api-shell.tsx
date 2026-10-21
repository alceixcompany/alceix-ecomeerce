"use client";
import { useMobilePanel } from "@/components/hooks/use-mobile-panel";
import "@/modules/commerce/commerce.css";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, type ReactNode } from "react";
export type PlatformAccess = { role: string; pages: string[]; write: boolean };
const Context = createContext<PlatformAccess | null>(null);
export function usePlatformAccess() {
  const access = useContext(Context);
  if (!access) throw new Error("Platform oturumu bulunamadı.");
  return access;
}
export function ApiPlatformShell({
  access,
  children,
}: {
  access: PlatformAccess;
  children: ReactNode;
}) {
  const path = usePathname();
  const { open, mobile, button, setOpen, close } = useMobilePanel();
  const nav = [
    ["", "overview", "space_dashboard", "Genel bakış"],
    ["uyeler", "members", "groups", "Üyeler ve hesaplar"],
    ["magazalar", "members", "storefront", "Mağazalar"],
    ["tedarikciler", "members", "factory", "Tedarikçiler"],
    ["influencerlar", "members", "campaign", "İçerik üreticileri"],
    ["basvurular", "members", "assignment_ind", "Partner başvuruları"],
    ["satislar", "sales", "receipt_long", "Satışlar ve siparişler"],
    ["is-birlikleri", "works", "handshake", "İş birlikleri"],
    ["mesajlar", "messages", "forum", "İletişim talepleri"],
    ["finans", "finance", "account_balance", "Finans ve para çekme"],
    ["operasyonlar", "finance", "settings", "Ticaret ve sağlayıcılar"],
    ["degerlendirmeler", "reviews", "star", "Değerlendirmeler"],
    ["referanslar", "referrals", "confirmation_number", "Referanslar"],
    ["destek", "support", "support_agent", "Destek talepleri"],
    ["canli-destek", "live", "chat", "Canlı destek"],
    ["ekip", "team", "manage_accounts", "Personel ve yetkiler"],
    ["smtp", "smtp", "settings", "E-posta altyapısı"],
    ["eposta", "email", "mail", "Toplu e-posta"],
    ["sms", "sms", "sms", "Toplu SMS"],
    ["islem-gecmisi", "audit", "history", "İşlem geçmişi"],
  ];
  return (
    <Context.Provider value={access}>
      <div
        className="platform-admin cx-shell"
        onKeyDown={(e) => {
          if (e.key === "Escape" && open) close();
        }}
      >
        <aside
          className={`ad-sidebar ${open ? "is-open" : ""}`}
          aria-label="Platform yönetimi"
          inert={mobile && !open}
        >
          <Link className="ad-brand" href="/admin">
            <Image
              src="/marketing/alceix-logo.webp"
              width={72}
              height={26}
              alt="Alceix"
            />
          </Link>
          <div className="ad-store-switch">
            <span className="material-symbols-outlined" aria-hidden="true">
              admin_panel_settings
            </span>
            <div>
              <strong>Alceix yönetimi</strong>
              <small>Platform kontrol merkezi</small>
            </div>
          </div>
          <nav>
            {nav
              .filter(([, permission]) => access.pages.includes(permission))
              .map(([segment, , icon, label]) => (
                <Link
                  key={segment}
                  href={`/admin${segment ? `/${segment}` : ""}`}
                  className={
                    path === `/admin${segment ? `/${segment}` : ""}`
                      ? "is-active"
                      : ""
                  }
                  onClick={close}
                >
                  <span
                    className="material-symbols-outlined"
                    aria-hidden="true"
                  >
                    {icon}
                  </span>
                  {label}
                </Link>
              ))}
          </nav>
          <div className="ad-sidebar-bottom">
            <Link href="/hesabim">Hesabıma dön</Link>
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
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              Menü
            </button>
            <strong>Platform yönetimi</strong>
            <span>
              {access.role === "owner" ? "Ana yönetici" : "Yetkili personel"} ·{" "}
              {access.write ? "İşlem yetkisi açık" : "Görüntüleme"}
            </span>
          </header>
          <main className="cx-shell-main">{children}</main>
        </div>
      </div>
    </Context.Provider>
  );
}
