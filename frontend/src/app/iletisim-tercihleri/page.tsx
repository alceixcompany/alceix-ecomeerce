import { MarketingPage } from "@/components/layout/marketing-page";
import { TokenScreen } from "@/modules/account";
import { Suspense } from "react";
export const metadata = {
  title: "İşlem sonucu | Alceix",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
export default function Page() {
  return (
    <MarketingPage>
      <Suspense fallback={<p role="status">Yükleniyor…</p>}>
        <TokenScreen mode="unsubscribe" />
      </Suspense>
    </MarketingPage>
  );
}
