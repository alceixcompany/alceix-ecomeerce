import { redirect } from "next/navigation";
export default async function Page({
  params,
}: {
  params: Promise<{ creatorSlug: string }>;
}) {
  const { creatorSlug } = await params;
  redirect(`/influencer/${encodeURIComponent(creatorSlug)}/admin/mesajlar`);
}
