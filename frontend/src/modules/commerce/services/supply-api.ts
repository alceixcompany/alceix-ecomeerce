import { api } from "@/lib/http";
import { z } from "zod";
export const wholesale = z.object({
  id: z.uuid(),
  partnerId: z.uuid(),
  name: z.string(),
  sku: z.string(),
  quantity: z.number().int(),
  totalCents: z.number().int(),
  unitCents: z.number().int(),
  status: z.string(),
  shipmentId: z.string(),
  tracking: z.string(),
  customer: z.string(),
  address: z.string(),
  city: z.string(),
  phone: z.string(),
  settled: z.boolean(),
  version: z.number().int(),
  createdAt: z.string(),
});
export const supplyApi = {
  cancel: (base: string, id: string, version: number) =>
    api(`${base}/wholesale-orders/${id}/cancel`, wholesale, {
      method: "POST",
      body: JSON.stringify({ version }),
    }),
  shipment: (
    base: string,
    id: string,
    input: { requestId: string; carrier: string },
  ) =>
    api(`${base}/wholesale-orders/${id}/shipment`, wholesale, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  importProduct: (
    base: string,
    input: {
      requestId: string;
      partnerId: string;
      productId: string;
      priceCents: number;
    },
  ) =>
    api(`${base}/supply-imports`, z.object({ id: z.uuid() }), {
      method: "POST",
      body: JSON.stringify(input),
    }),
  purchase: (
    base: string,
    input: {
      requestId: string;
      partnerId: string;
      productId: string;
      quantity: number;
      maxTotalCents: number;
      customer: string;
      phone: string;
      address: string;
      city: string;
    },
  ) =>
    api(`${base}/wholesale-orders`, wholesale, {
      method: "POST",
      body: JSON.stringify(input),
    }),
};
