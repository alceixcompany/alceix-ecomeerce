import { StoreCommerceScreen } from "@/modules/commerce";
import { getAdminStore } from "@/modules/customer-admin/server";
export const metadata = {
  title: "Mağaza yönetimi | Alceix",
  robots: { index: false, follow: false },
};
export default async function Page({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const store = await getAdminStore(storeSlug);
  return (
    <StoreCommerceScreen
      key={store.id}
      store={store}
      section="communications"
    />
  );
}
