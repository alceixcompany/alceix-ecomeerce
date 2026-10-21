import { api, messageSchema } from "@/lib/http";
import { partner, supplyProduct } from "@/modules/commerce/contracts";
import { z } from "zod";

export const partnerApi = {
  profile: (
    id: string,
    input: Omit<
      z.infer<typeof partner>,
      "id" | "slug" | "kind" | "status" | "ownerId"
    >,
  ) =>
    api(`/partners/${id}/profile`, partner, {
      method: "PUT",
      body: JSON.stringify(input),
    }),
  upload: (id: string, kind: "logo" | "product", form: FormData) =>
    api(`/partners/${id}/media?kind=${kind}`, z.object({ url: z.string() }), {
      method: "POST",
      body: form,
    }),
  saveProduct: (
    base: string,
    id: string | undefined,
    input: Record<string, unknown>,
  ) =>
    api(`${base}${id ? `/${id}` : ""}`, supplyProduct, {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(input),
    }),
  invite: (base: string, input: { email: string; role: string }) =>
    api(`${base}/invitations`, z.object({ token: z.string() }), {
      method: "POST",
      body: JSON.stringify(input),
    }),
  role: (base: string, id: string, input: { version: number; role: string }) =>
    api(`${base}/${id}/role`, messageSchema, {
      method: "PUT",
      body: JSON.stringify(input),
    }),
  status: (
    base: string,
    id: string,
    input: { version: number; status: string },
  ) =>
    api(`${base}/${id}/status`, messageSchema, {
      method: "PUT",
      body: JSON.stringify(input),
    }),
  reissue: (base: string, id: string, version: number) =>
    api(`${base}/${id}/reissue`, z.object({ token: z.string() }), {
      method: "POST",
      body: JSON.stringify({ version }),
    }),
  remove: (base: string, id: string, version: number) =>
    api(`${base}/${id}`, messageSchema, {
      method: "DELETE",
      body: JSON.stringify({ version }),
    }),
};
