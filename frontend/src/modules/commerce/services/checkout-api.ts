import { api } from "@/lib/http";
import { z } from "zod";
import { buyerOrder } from "../types/contracts";
export function createCheckout(
  slug: string,
  input: {
    requestId: string;
    cartVersion: number;
    customer: string;
    phone: string;
    city: string;
    address: string;
    customerNote: string;
  },
) {
  return api(
    `/public/stores/${encodeURIComponent(slug)}/checkout`,
    buyerOrder,
    { method: "POST", body: JSON.stringify(input) },
  );
}

export function saveStoreCommunicationPreference(
  slug: string,
  active: boolean,
) {
  return api(
    `/public/stores/${encodeURIComponent(slug)}/communication-preferences`,
    z.object({ active: z.boolean() }),
    { method: "PUT", body: JSON.stringify({ active }) },
  );
}
