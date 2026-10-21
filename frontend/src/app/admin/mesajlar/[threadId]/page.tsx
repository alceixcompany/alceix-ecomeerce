import { ApiPlatformScreen } from "@/modules/platform-admin/api";
import { notFound } from "next/navigation";
import { z } from "zod";
export default async function Page({
  params,
}: {
  params: Promise<{ threadId: string }>;
}) {
  const { threadId } = await params;
  if (!z.uuid().safeParse(threadId).success) notFound();
  return <ApiPlatformScreen section="messages" id={threadId} />;
}
