import { z } from "zod";
export const link = z.object({
  id: z.uuid(),
  storeId: z.uuid(),
  partnerId: z.uuid(),
  requestedBy: z.enum(["store", "partner"]),
  status: z.enum(["pending", "active", "rejected", "closed"]),
  version: z.number().int(),
  store: z.object({ name: z.string(), slug: z.string() }).optional(),
  partner: z
    .object({ name: z.string(), slug: z.string(), kind: z.string() })
    .optional(),
});
export const chatMessage = z.object({
  id: z.uuid(),
  text: z.string(),
  createdAt: z.string(),
  side: z.string().optional(),
  name: z.string().optional(),
  sender: z.string().optional(),
});
export const offer = z.object({
  id: z.uuid(),
  linkId: z.uuid(),
  title: z.string(),
  brief: z.string(),
  deliverables: z.string(),
  deadline: z.string(),
  kind: z.enum(["paid", "gift"]),
  feeCents: z.number().int(),
  sender: z.enum(["store", "partner"]),
  status: z.string(),
  contentUrl: z.string(),
  report: z.string(),
  funded: z.boolean().optional(),
  cancelRequestedBy: z.string().optional(),
  version: z.number().int(),
});
export const campaign = z.object({
  id: z.uuid(),
  title: z.string(),
  brief: z.string(),
  format: z.string(),
  budgetCents: z.number().int(),
  deadline: z.string(),
  slots: z.number().int(),
  selected: z.number().int(),
  status: z.string(),
  version: z.number().int(),
});
export const campaignApplication = z.object({
  id: z.uuid(),
  campaignId: z.uuid(),
  partnerId: z.uuid(),
  note: z.string(),
  status: z.string(),
  version: z.number().int(),
});
