import { z } from "zod";
export const dailySalesSchema = z.object({
  currency: z.literal("TRY"),
  timezone: z.literal("UTC"),
  items: z.array(
    z.object({
      date: z.string(),
      orders: z.number().int(),
      grossCents: z.number().int(),
      refundedCents: z.number().int(),
      netCents: z.number().int(),
    }),
  ),
});
export const dailySalesPath = (slug: string, days: number) =>
  `/stores/${encodeURIComponent(slug)}/orders/sales/daily?days=${days}`;
