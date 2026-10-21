import { api } from "@/lib/http";
import { z } from "zod";
import { entity, studioJob } from "../types/contracts";
const product = z.object({
  id: z.uuid(),
  name: z.string(),
  images: z.array(z.string()),
  version: z.number().int(),
});
export const studioApi = {
  create: (
    base: string,
    input: {
      requestId: string;
      productId: string;
      sourceUrl: string;
      mode: string;
      ratio: string;
      prompt: string;
    },
  ) =>
    api(`${base}/studio/jobs`, studioJob, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  purchase: (base: string, input: { requestId: string; credits: number }) =>
    api(`${base}/studio/credit-purchases`, entity, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  cancel: (base: string, id: string) =>
    api(
      `${base}/studio/jobs/${id}/cancel`,
      z.object({ cancelled: z.boolean() }),
      { method: "POST" },
    ),
  product: (base: string, id: string) => api(`${base}/products/${id}`, product),
  publish: (
    base: string,
    id: string,
    input: { cover: boolean; productVersion: number },
  ) =>
    api(`${base}/studio/jobs/${id}/publish`, entity, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  refundPurchase: (base: string, id: string) =>
    api(
      `${base}/studio/credit-purchases/${id}/refund`,
      z.object({ id: z.uuid(), status: z.string() }),
      { method: "POST" },
    ),
};
