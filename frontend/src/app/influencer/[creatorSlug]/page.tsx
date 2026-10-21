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
  params: Promise<{ creatorSlug: string }>;
}) {
  const { creatorSlug } = await params;
  try {
    const p = await serverApi(
      `/public/partners/${encodeURIComponent(creatorSlug)}`,
      z.object({ kind: z.string() }),
    );
    if (p.kind !== "influencer") notFound();
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
  return (
    <MarketingPage>
      <Suspense>
        <PartnerPublicScreen slug={creatorSlug} kind="influencer" />
      </Suspense>
    </MarketingPage>
  );
}
