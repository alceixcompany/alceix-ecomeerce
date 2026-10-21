import { MarketingPage } from "@/components/layout/marketing-page";
import { ApiError } from "@/lib/http";
import { serverApi } from "@/lib/server-http";
import { AccountNavigation } from "@/modules/account";
import "@/modules/commerce/commerce.css";
import { authSchema } from "@/modules/marketing-auth";
import { redirect } from "next/navigation";
import { Suspense } from "react";
export const metadata = {
  title: "Hesabım | Alceix",
  robots: { index: false, follow: false },
};
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  try {
    await serverApi("/auth/me", authSchema, true);
  } catch (e) {
    if (e instanceof ApiError && e.status === 401)
      redirect("/giris-yap?next=%2Fhesabim");
    throw e;
  }
  return (
    <MarketingPage>
      <div className="cx-page">
        <AccountNavigation />
        <Suspense fallback={<p role="status">Yükleniyor…</p>}>
          {children}
        </Suspense>
      </div>
    </MarketingPage>
  );
}
