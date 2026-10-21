import { MarketingPage } from "@/components/layout/marketing-page";
import { ApiError } from "@/lib/http";
import { serverApi } from "@/lib/server-http";
import { PartnerPublicScreen } from "@/modules/partner-directory";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
export default async function Page({
  params,
}: {
  params: Promise<{ supplierSlug: string }>;
}) {
  const { supplierSlug } = await params;
  try {
    const p = await serverApi(
      `/public/partners/${encodeURIComponent(supplierSlug)}`,
      z.object({ kind: z.string() }),
    );
    if (p.kind !== "supplier") notFound();
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
  return (
    <MarketingPage>
      <Suspense>
        <PartnerPublicScreen slug={supplierSlug} kind="supplier" />
      </Suspense>
    </MarketingPage>
  );
}
