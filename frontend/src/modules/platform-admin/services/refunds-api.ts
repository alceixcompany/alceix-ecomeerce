import { api } from "@/lib/http";
import { refund } from "@/modules/commerce/contracts";
export const platformRefundsApi = {
  path: (storeId: string, orderId: string) =>
    `/platform/stores/${encodeURIComponent(storeId)}/orders/${encodeURIComponent(orderId)}/return`,
  refund: (
    storeId: string,
    orderId: string,
    input: { requestId: string; version: number; reason: string },
  ) =>
    api(
      `/platform/stores/${storeId}/orders/${orderId}/refund-unshipped`,
      refund,
      { method: "POST", body: JSON.stringify(input) },
    ),
  transition: (
    storeId: string,
    id: string,
    input: { version: number; action: string; restock: boolean },
  ) =>
    api(`/platform/stores/${storeId}/returns/${id}/transition`, refund, {
      method: "POST",
      body: JSON.stringify(input),
    }),
};
