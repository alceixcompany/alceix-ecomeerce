import { PartnerShell } from "@/modules/partner-workspace";
import { getPartnerWorkspace } from "@/modules/partner-workspace/server";
import { Suspense } from "react";
export const metadata = {
  title: "Partner yönetimi | Alceix",
  robots: { index: false, follow: false },
};
export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ supplierSlug: string }>;
}) {
  const { supplierSlug } = await params;
  const workspace = await getPartnerWorkspace(supplierSlug, "supplier");
  return (
    <PartnerShell key={workspace.partner.id} workspace={workspace}>
      <Suspense fallback={<p role="status">Yükleniyor…</p>}>
        {children}
      </Suspense>
    </PartnerShell>
  );
}
