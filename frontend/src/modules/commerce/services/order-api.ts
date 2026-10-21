import { api } from "@/lib/http";
import {
  buyerOrder,
  invoice,
  payment,
  refund,
  shipment,
} from "../types/contracts";
export function orderApi(slug: string, buyer: boolean) {
  const base = `/${buyer ? "public/" : ""}stores/${encodeURIComponent(slug)}`;
  const order = (id: string) => `${base}/orders/${encodeURIComponent(id)}`;
  return {
    paths: {
      payment: (id: string) => `${order(id)}/payment`,
      returns: (id: string) => `${order(id)}/return`,
      invoice: (id: string) => `${order(id)}/invoice`,
      shipment: (id: string) => `${order(id)}/shipment`,
    },
    startPayment: (
      id: string,
      input: { requestId: string; couponCode: string },
    ) =>
      api(`${order(id)}/payment`, payment, {
        method: "POST",
        body: JSON.stringify(input),
      }),
    requestInvoice: (id: string, requestId: string) =>
      api(`${order(id)}/invoice`, invoice, {
        method: "POST",
        body: JSON.stringify({ requestId }),
      }),
    requestShipment: (
      id: string,
      input: { requestId: string; carrier: string },
    ) =>
      api(`${order(id)}/shipment`, shipment, {
        method: "POST",
        body: JSON.stringify(input),
      }),
    transitionReturn: (
      id: string,
      input: { version: number; action: string; restock: boolean },
    ) =>
      api(`${base}/returns/${id}/transition`, refund, {
        method: "POST",
        body: JSON.stringify(input),
      }),
    cancel: (id: string, version: number) =>
      api(`${order(id)}/cancel`, buyerOrder, {
        method: "POST",
        body: JSON.stringify({ version }),
      }),
    requestReturn: (
      id: string,
      input: { requestId: string; reason: string; version?: number },
    ) =>
      api(`${order(id)}/${buyer ? "return" : "refund-unshipped"}`, refund, {
        method: "POST",
        body: JSON.stringify(input),
      }),
  };
}
