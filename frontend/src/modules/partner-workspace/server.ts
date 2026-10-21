import { ApiError } from "@/lib/http";
import { serverApi } from "@/lib/server-http";
import { partner } from "@/modules/commerce/contracts";
import { notFound, redirect } from "next/navigation";
import "server-only";
import { z } from "zod";
export async function getPartnerWorkspace(
  slug: string,
  kind: "supplier" | "influencer",
) {
  try {
    const partners = await serverApi(
      "/account/partners",
      z.array(partner),
      true,
    );
    const current = partners.find((p) => p.slug === slug && p.kind === kind);
    if (!current) notFound();
    const capabilities = await serverApi(
      `/partners/${current.id}/capabilities`,
      z.object({ owner: z.boolean(), capabilities: z.array(z.string()) }),
      true,
    );
    return { partner: current, ...capabilities };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401)
      redirect(
        `/giris-yap?${new URLSearchParams({ next: `/${kind === "supplier" ? "tedarikci" : "influencer"}/${slug}/admin` })}`,
      );
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}
