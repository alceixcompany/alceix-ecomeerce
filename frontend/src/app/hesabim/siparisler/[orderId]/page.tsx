import { BuyerOrderDetail } from "@/modules/account";
import { notFound } from "next/navigation";
import { z } from "zod";
export default async function Page({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  if (!z.uuid().safeParse(orderId).success) notFound();
  return <BuyerOrderDetail id={orderId} />;
}
