"use client";
import { Feedback, useAction } from "@/modules/commerce/ui";
import { logout } from "@/modules/marketing-auth";
import Link from "next/link";
import { useRouter } from "next/navigation";
export function AccountNavigation() {
  const router = useRouter(),
    action = useAction();
  return (
    <>
      <nav className="cx-nav" aria-label="Hesabım">
        {[
          ["", "Genel bakış"],
          ["siparisler", "Siparişlerim"],
          ["adresler", "Adreslerim"],
          ["tercihler", "Profil ve izinler"],
          ["bildirimler", "Bildirimler"],
          ["cuzdan", "Cüzdan"],
          ["destek", "Canlı destek"],
          ["degerlendirmeler", "Değerlendirmelerim"],
          ["referanslar", "Referanslarım"],
        ].map(([path, label]) => (
          <Link key={path} href={`/hesabim${path ? `/${path}` : ""}`}>
            {label}
          </Link>
        ))}
        <button
          className="cx-button secondary"
          disabled={action.busy}
          onClick={() =>
            void action.run(async () => {
              await logout();
              router.replace("/giris-yap");
              router.refresh();
            })
          }
        >
          Çıkış yap
        </button>
      </nav>
      <Feedback action={action} />
    </>
  );
}
