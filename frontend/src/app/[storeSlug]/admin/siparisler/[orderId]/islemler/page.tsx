import { StoreCommerceScreen } from "@/modules/commerce";
import { getAdminStore } from "@/modules/customer-admin/server";
import { notFound } from "next/navigation";
import { z } from "zod";
export default async function Page({
  params,
}: {
  params: Promise<{ storeSlug: string; orderId: string }>;
}) {
  const p = await params;
  if (!z.uuid().safeParse(p.orderId).success) notFound();
  const store = await getAdminStore(p.storeSlug);
  return <StoreCommerceScreen store={store} section="order" id={p.orderId} />;
}
