import { MarketingPage } from "@/components/layout/marketing-page";
import { DirectoryScreen } from "@/modules/partner-directory";
import { Suspense } from "react";
export const metadata = { title: "İş ortakları | Alceix" };
export default function Page() {
  return (
    <MarketingPage>
      <Suspense>
        <DirectoryScreen kind="influencer" />
      </Suspense>
    </MarketingPage>
  );
}
