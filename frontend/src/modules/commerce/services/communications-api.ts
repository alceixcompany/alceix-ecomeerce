import { api } from "@/lib/http";
import { z } from "zod";
import { batch } from "../types/contracts";
export const draft = z.object({
  id: z.uuid(),
  kind: z.enum(["campaign", "email"]),
  subject: z.string(),
  message: z.string(),
  segment: z.string(),
  version: z.number().int(),
});
export const coupon = z.object({
  id: z.uuid(),
  code: z.string(),
  kind: z.string(),
  amount: z.number().int(),
  minimumCents: z.number().int(),
  limitUses: z.number().int(),
  used: z.number().int(),
  expiresAt: z.string(),
  active: z.boolean(),
  reusableAfterRefund: z.boolean(),
  version: z.number().int(),
});
export const communicationsApi = {
  draft: (
    base: string,
    input: {
      requestId: string;
      kind: string;
      subject: string;
      message: string;
      segment: string;
    },
  ) =>
    api(`${base}/crm/communications`, draft, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  send: (
    base: string,
    id: string,
    input: { requestId: string; version: number; channel: string },
  ) =>
    api(`${base}/communications/${id}/send`, batch.omit({ counts: true }), {
      method: "POST",
      body: JSON.stringify(input),
    }),
  cancel: (base: string, id: string, version: number) =>
    api(
      `${base}/delivery-batches/${id}/cancel`,
      z.object({ cancelled: z.boolean() }),
      { method: "POST", body: JSON.stringify({ version }) },
    ),
  coupon: (
    base: string,
    id: string | undefined,
    input: Omit<z.infer<typeof coupon>, "id" | "used" | "version"> & {
      version?: number;
    },
  ) =>
    api(`${base}/coupons${id ? `/${id}` : ""}`, coupon, {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(input),
    }),
};
