import { api } from "@/lib/http";
import { review } from "../types/contracts";

export const reviewsApi = {
  moderate: (
    id: string,
    input: { version: number; status: string; reason: string },
  ) =>
    api(`/platform/reviews/${id}/status`, review, {
      method: "PUT",
      body: JSON.stringify(input),
    }),
  reply: (id: string, input: { version: number; text: string }) =>
    api(`/reviews/${id}/reply`, review, {
      method: "POST",
      body: JSON.stringify(input),
    }),
};
