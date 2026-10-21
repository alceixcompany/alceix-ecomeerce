import { api } from "@/lib/http";
import { z } from "zod";
import { policy } from "../types/contracts";
export const seller = z.object({
  version: z.number().int(),
  legalName: z.string(),
  taxNumber: z.string(),
  taxOffice: z.string(),
  address: z.string(),
  vatBasisPoints: z.number().int(),
});
export const settingsApi = {
  checkout: (
    base: string,
    input: {
      version: number;
      returnDays: number;
      shippingMode: string;
      fixedShippingCents: number;
    },
  ) =>
    api(`${base}/checkout-policy`, policy, {
      method: "PUT",
      body: JSON.stringify(input),
    }),
  invoice: (base: string, input: z.infer<typeof seller>) =>
    api(`${base}/invoice-settings`, seller, {
      method: "PUT",
      body: JSON.stringify(input),
    }),
};
