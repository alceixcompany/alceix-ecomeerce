import { serverApi } from "@/lib/server-http";
import { ApiPlatformShell } from "@/modules/platform-admin/api";
import { requirePlatformAccess } from "@/modules/platform-admin/server";
import { Suspense } from "react";
import { z } from "zod";
export const metadata = {
  title: "Alceix Ana Yönetim",
  robots: { index: false, follow: false },
};
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requirePlatformAccess();
  const result = await serverApi(
    "/auth/platform-access",
    z.object({
      access: z.object({
        role: z.string(),
        pages: z.array(z.string()),
        write: z.boolean(),
      }),
    }),
    true,
  );
  return (
    <ApiPlatformShell access={result.access}>
      <Suspense fallback={<p role="status">Yönetim kayıtları yükleniyor…</p>}>
        {children}
      </Suspense>
    </ApiPlatformShell>
  );
}
