import { MarketingPage } from "@/components/layout/marketing-page";
import { ApiError } from "@/lib/http";
import { serverApi } from "@/lib/server-http";
import { CheckoutScreen } from "@/modules/commerce";
import { authSchema } from "@/modules/marketing-auth";
import { redirect } from "next/navigation";
import { Suspense } from "react";
export const metadata = {
  title: "Siparişi tamamla | Alceix",
  robots: { index: false, follow: false },
};
export default async function Page({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  try {
    await serverApi("/auth/me", authSchema, true);
  } catch (e) {
    if (e instanceof ApiError && e.status === 401)
      redirect(
        `/giris-yap?${new URLSearchParams({ next: `/${storeSlug}/checkout` })}`,
      );
    throw e;
  }
  return (
    <MarketingPage>
      <Suspense>
        <CheckoutScreen key={storeSlug} slug={storeSlug} />
      </Suspense>
    </MarketingPage>
  );
}
