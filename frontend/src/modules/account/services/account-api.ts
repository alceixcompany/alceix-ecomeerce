import { z } from "zod";
export const address = z.object({
  id: z.uuid(),
  title: z.string(),
  customer: z.string(),
  phone: z.string(),
  city: z.string(),
  address: z.string(),
  isDefault: z.boolean(),
  version: z.number().int(),
});
export const preferences = z.object({
  email: z.boolean(),
  sms: z.boolean(),
  version: z.number().int(),
  emailVerified: z.boolean(),
  phoneVerified: z.boolean(),
});
export const application = z.object({
  id: z.uuid(),
  type: z.string(),
  status: z.string(),
  decisionReason: z.string().optional(),
  payload: z.record(z.string(), z.string()),
});
export const notification = z.object({
  id: z.uuid(),
  title: z.string(),
  text: z.string(),
  url: z.string(),
  read: z.boolean(),
  createdAt: z.string(),
});

import { api, messageSchema } from "@/lib/http";
import { entity, review } from "@/modules/commerce/contracts";
export const accountApi = {
  saveAddress: (
    id: string | undefined,
    input: Omit<z.infer<typeof address>, "id" | "version"> & {
      version?: number;
    },
  ) =>
    api(`/account/addresses${id ? `/${id}` : ""}`, address, {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(input),
    }),
  removeAddress: (id: string, version: number) =>
    api(`/account/addresses/${id}`, z.object({ removed: z.boolean() }), {
      method: "DELETE",
      body: JSON.stringify({ version }),
    }),
  createStore: (input: { name: string; requestId: string }) =>
    api("/account/stores", z.object({ slug: z.string() }), {
      method: "POST",
      body: JSON.stringify(input),
    }),
  apply: (
    kind: string,
    input:
      | { companyName: string; category: string; contact: string }
      | { name: string; category: string; profile: string; followers: string },
  ) =>
    api(`/applications/account/${kind}`, entity, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  verifyEmail: () =>
    api("/auth/email-verification", messageSchema, { method: "POST" }),
  phoneChallenge: (requestId: string) =>
    api(
      "/account/phone-verification",
      z.object({ id: z.uuid(), status: z.string() }),
      { method: "POST", body: JSON.stringify({ requestId }) },
    ),
  verifyPhone: (input: {
    challengeId: string;
    requestId: string;
    code: string;
  }) =>
    api(
      "/account/phone-verification/verify",
      z.object({ verified: z.boolean() }),
      { method: "POST", body: JSON.stringify(input) },
    ),
  savePreferences: (input: { version: number; email: boolean; sms: boolean }) =>
    api("/account/communication-preferences", preferences, {
      method: "PUT",
      body: JSON.stringify(input),
    }),
  markRead: (id: string) =>
    api(`/account/notifications/${id}/read`, z.object({ read: z.boolean() }), {
      method: "PUT",
    }),
  editReview: (
    id: string,
    input: { version: number; rating: number; text: string },
  ) =>
    api(`/account/reviews/${id}`, review, {
      method: "PUT",
      body: JSON.stringify(input),
    }),
  orderReview: (
    slug: string,
    id: string,
    input: { rating: number; text: string },
  ) =>
    api(
      `/public/stores/${encodeURIComponent(slug)}/orders/${id}/review`,
      entity,
      { method: "POST", body: JSON.stringify(input) },
    ),
  retryJob: (id: string) =>
    api(
      `/account/integration-jobs/${id}/retry`,
      z.object({ id: z.uuid(), status: z.string() }),
      { method: "POST" },
    ),
  completeToken: (
    mode: "email" | "unsubscribe" | "invitation",
    token: string,
  ) =>
    api(
      mode === "email"
        ? "/auth/verify-email"
        : mode === "unsubscribe"
          ? "/communications/unsubscribe"
          : "/account/partner-team-invitations/accept",
      z.union([
        messageSchema,
        z.object({ partnerId: z.uuid(), message: z.string() }),
      ]),
      { method: "POST", body: JSON.stringify({ token }) },
    ),
};
