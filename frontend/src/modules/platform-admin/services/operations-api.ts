import { api } from "@/lib/http";
import {
  batch,
  partner,
  policy,
  withdrawal,
} from "@/modules/commerce/contracts";
import { z } from "zod";
export const application = z.object({
  id: z.uuid(),
  type: z.string(),
  status: z.string(),
  ownerId: z.string().optional(),
  version: z.number().optional(),
  payload: z.record(z.string(), z.string()),
  decisionReason: z.string().optional(),
});
export const contact = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.string(),
  topic: z.string(),
  message: z.string(),
  status: z.string(),
  version: z.number().optional(),
  internalNote: z.string().optional(),
});
export const studio = z.object({
  version: z.number(),
  costs: z.object({
    model: z.number(),
    scene: z.number(),
    upscale: z.number(),
  }),
  creditPriceCents: z.number(),
});
export const ticket = z.object({
  id: z.uuid(),
  storeId: z.uuid(),
  scopeKind: z.enum(["store", "partner"]).optional(),
  subject: z.string(),
  status: z.string(),
  priority: z.string(),
  assignedTo: z.string().optional(),
  internalNote: z.string().optional(),
  version: z.number(),
  messages: z.array(
    z.object({
      id: z.uuid(),
      name: z.string(),
      text: z.string(),
      attachments: z.array(z.object({ id: z.uuid(), name: z.string() })),
    }),
  ),
});
export const operationsApi = {
  partnerStatus: (id: string, input: { version?: number; status: string }) =>
    api(`/platform/partners/${id}/status`, partner, {
      method: "PUT",
      body: JSON.stringify(input),
    }),
  accountControl: (
    id: string,
    input: { version: number; status: string; verified: boolean; note: string },
  ) =>
    api(
      `/platform/accounts/${id}/control`,
      z.object({ id: z.uuid(), status: z.string() }),
      { method: "PUT", body: JSON.stringify(input) },
    ),
  staff: (id: string, input: Record<string, unknown>) =>
    api(`/platform/staff/${id}`, z.object({ id: z.uuid(), role: z.string() }), {
      method: "PUT",
      body: JSON.stringify(input),
    }),
  applicationDecision: (
    id: string,
    input: {
      version: number;
      status: string;
      reason: string;
      ownerId?: string;
    },
  ) =>
    api(
      `/platform/applications/${id}/decision`,
      z.object({ application, partner: z.object({ id: z.uuid() }).nullable() }),
      { method: "POST", body: JSON.stringify(input) },
    ),
  withdrawal: (
    id: string,
    input: { version: number; action: string; reason: string },
  ) =>
    api(`/platform/withdrawals/${id}/review`, withdrawal, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  policy: (id: string, input: Record<string, unknown>) =>
    api(`/platform/stores/${id}/commerce-policy`, policy, {
      method: "PUT",
      body: JSON.stringify(input),
    }),
  retry: (id: string) =>
    api(
      `/platform/integration-jobs/${id}/retry`,
      z.object({ id: z.uuid(), status: z.string() }),
      { method: "POST" },
    ),
  reconcile: (id: string) =>
    api(
      `/platform/integration-jobs/${id}/reconcile`,
      z.object({ checked: z.boolean(), events: z.number() }),
      { method: "POST" },
    ),
  studioPolicy: (input: z.infer<typeof studio>) =>
    api("/platform/studio-policy", studio, {
      method: "PUT",
      body: JSON.stringify(input),
    }),
  giftCredits: (
    kind: string,
    id: string,
    input: { requestId: string; credits: number },
  ) =>
    api(
      `/platform/${kind}/${id}/studio-credits`,
      z.object({
        available: z.number().int(),
        held: z.number().int(),
        spent: z.number().int(),
      }),
      { method: "POST", body: JSON.stringify(input) },
    ),
  reviewContact: (
    id: string,
    input: { version: number; status: string; internalNote: string },
  ) =>
    api(`/platform/contacts/${id}/review`, contact, {
      method: "PUT",
      body: JSON.stringify(input),
    }),
  replyContact: (id: string, input: Record<string, unknown>) =>
    api(
      `/platform/contacts/${id}/replies`,
      z.object({ id: z.uuid() }).passthrough(),
      { method: "POST", body: JSON.stringify(input) },
    ),
  broadcast: (channel: string, input: Record<string, unknown>) =>
    api(`/platform/${channel}-broadcasts`, batch.omit({ counts: true }), {
      method: "POST",
      body: JSON.stringify(input),
    }),
  cancelBroadcast: (channel: string, id: string, version: number) =>
    api(
      `/platform/${channel}-broadcasts/${id}/cancel`,
      z.object({ cancelled: z.boolean() }),
      { method: "POST", body: JSON.stringify({ version }) },
    ),
  supportReply: (
    base: string,
    input: { version: number; messageId: string; text: string },
  ) =>
    api(`${base}/replies`, ticket.omit({ storeId: true }), {
      method: "POST",
      body: JSON.stringify(input),
    }),
  supportStatus: (base: string, input: { version: number; status: string }) =>
    api(`${base}/status`, ticket.omit({ storeId: true }), {
      method: "PUT",
      body: JSON.stringify(input),
    }),
  reviewSupport: (base: string, input: Record<string, unknown>) =>
    api(`${base}/review`, ticket, {
      method: "PUT",
      body: JSON.stringify(input),
    }),
};
