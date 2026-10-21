import { api } from "@/lib/http";
import { z } from "zod";

export const code = z.object({
  id: z.uuid(),
  ownerId: z.uuid(),
  code: z.string(),
  title: z.string(),
  kind: z.string(),
  rewardBps: z.number(),
  discountBps: z.number(),
  discountStoreId: z.string(),
  discountUses: z.number(),
  startsOn: z.string(),
  endsOn: z.string(),
  active: z.boolean(),
  qualification: z.literal("merchant-first-settled-sale"),
  version: z.number(),
});
export const conversion = z.object({
  id: z.uuid(),
  codeId: z.uuid(),
  status: z.string(),
  commissionBaseCents: z.number(),
  rewardCents: z.number(),
  createdAt: z.string(),
});
export const referralsApi = {
  save: (
    base: string,
    id: string | undefined,
    input: Record<string, unknown>,
  ) =>
    api(`${base}/referral-codes${id ? `/${id}` : ""}`, code, {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(input),
    }),
};
