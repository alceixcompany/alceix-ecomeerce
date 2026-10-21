import { api } from "@/lib/http";
import { productSchema } from "@/modules/customer-admin/commerce";
import { z } from "zod";
export const option = z.object({
  id: z.uuid(),
  name: z.string(),
  sku: z.string(),
  priceCents: z.number().int(),
  stock: z.number().int(),
  reservedStock: z.number().int().optional(),
});
export const product = productSchema.extend({
  options: z.array(option).optional(),
});
export const catalogApi = {
  save: (
    base: string,
    id: string | undefined,
    input: Record<string, unknown>,
  ) =>
    api(`${base}/products${id ? `/${id}` : ""}`, product, {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(input),
    }),
  upload: (base: string, form: FormData) =>
    api(`${base}/media?kind=product`, z.object({ url: z.string() }), {
      method: "POST",
      body: form,
    }),
};
