import { z } from "zod";
export const version = z.number().int().nonnegative();
export const cents = z.number().int().safe();
export const entity = z.object({ id: z.uuid() });
export const page = <T extends z.ZodType>(item: T) =>
  z
    .object({
      items: z.array(item),
      total: z.number().int(),
      page: z.number().int(),
      pages: z.number().int().optional(),
      pageCount: z.number().int().optional(),
    })
    .transform((v) => ({
      ...v,
      pages: v.pages ?? v.pageCount ?? Math.max(1, Math.ceil(v.total / 20)),
    }));
export const partner = z.object({
  id: z.uuid(),
  slug: z.string(),
  kind: z.enum(["supplier", "influencer"]),
  name: z.string(),
  bio: z.string(),
  city: z.string(),
  category: z.string(),
  logo: z.string(),
  links: z.array(z.object({ platform: z.string(), url: z.string() })),
  portfolio: z.array(
    z.object({
      id: z.uuid(),
      title: z.string(),
      image: z.string(),
      url: z.string(),
    }),
  ),
  status: z.enum(["active", "suspended"]),
  version: version.optional(),
  ownerId: z.uuid().optional(),
});
export type Partner = z.infer<typeof partner>;
export const supplyProduct = z.object({
  id: z.uuid(),
  partnerId: z.uuid(),
  name: z.string(),
  sku: z.string(),
  category: z.string(),
  description: z.string(),
  priceCents: cents,
  stock: version,
  reservedStock: version,
  minimum: version,
  images: z.array(z.string()),
  active: z.boolean(),
  version,
});
export const buyerOrder = z.object({
  id: z.uuid(),
  version,
  createdAt: z.string(),
  expiresAt: z.string(),
  customer: z.string(),
  email: z.string(),
  phone: z.string(),
  address: z.string(),
  city: z.string(),
  customerNote: z.string(),
  items: z.array(
    z.object({
      productId: z.uuid(),
      name: z.string(),
      sku: z.string(),
      variant: z.string(),
      image: z.string(),
      quantity: version,
      unitCents: cents,
    }),
  ),
  discountCents: cents,
  shippingCents: cents,
  totalCents: cents,
  payment: z.enum(["pending", "paid", "refunded"]),
  shipment: z.enum(["preparing", "cancelled", "shipped", "delivered"]),
  reservation: z.enum(["held", "released", "consumed"]),
  carrier: z.string(),
  tracking: z.string(),
  paymentAvailable: z.boolean().optional(),
});
export type BuyerOrder = z.infer<typeof buyerOrder>;
export const payment = z.object({
  id: z.uuid(),
  orderId: z.uuid(),
  status: z.string(),
  amountCents: cents,
  currency: z.literal("TRY"),
  jobStatus: z.string(),
  checkoutUrl: z.string().nullable(),
});
export const refund = z
  .object({ id: z.uuid(), status: z.string(), reason: z.string(), version })
  .passthrough();
export const shipment = z
  .object({
    id: z.uuid(),
    status: z.string(),
    carrier: z.string(),
    tracking: z.string(),
    labelUrl: z.string(),
    version,
  })
  .passthrough();
export const invoice = z
  .object({
    id: z.uuid(),
    status: z.string(),
    documentUrl: z.string().optional(),
    invoiceNumber: z.string().optional(),
  })
  .passthrough();
export const wallet = z.object({
  currency: z.literal("TRY"),
  availableCents: cents,
  pendingCents: cents,
});
export const bank = z.object({
  owner: z.string(),
  maskedIban: z.string(),
  version,
  verifiedAt: z.string(),
});
export const withdrawal = z
  .object({
    id: z.uuid(),
    amountCents: cents,
    status: z.string(),
    version,
    createdAt: z.string(),
    reviewReason: z.string().optional(),
  })
  .passthrough();
export const journal = z.object({
  id: z.uuid(),
  kind: z.string(),
  referenceId: z.string(),
  createdAt: z.string(),
  postings: z.array(z.object({ account: z.string(), deltaCents: cents })),
});
export const integrationJob = z
  .object({
    id: z.uuid(),
    operation: z.string(),
    status: z.string(),
    attempts: version,
    result: z.record(z.string(), z.unknown()).nullable().optional(),
    lastError: z.string().optional(),
  })
  .passthrough();
export const studioJob = z.object({
  id: z.uuid(),
  productId: z.uuid(),
  sourceUrl: z.string(),
  mode: z.string(),
  prompt: z.string(),
  ratio: z.string(),
  cost: version,
  status: z.enum(["queued", "completed", "failed", "cancelled"]),
  outputs: z.array(z.string()),
  version,
  createdAt: z.string(),
});
export const studioBalance = z.object({
  credits: z.object({ available: version, held: version, spent: version }),
  policy: z
    .object({
      costs: z.object({ model: version, scene: version, upscale: version }),
      creditPriceCents: cents,
      version,
    })
    .nullable(),
});
export const review = z
  .object({
    id: z.uuid(),
    rating: z.number(),
    text: z.string(),
    status: z.string(),
    version,
    reply: z.string().optional(),
  })
  .passthrough();

export const publicSupplyProduct = supplyProduct.omit({
  partnerId: true,
  reservedStock: true,
  version: true,
});
export const publicReview = review.omit({ status: true, version: true });

export const batch = z.object({
  id: z.uuid(),
  status: z.string(),
  subject: z.string(),
  channel: z.string(),
  version: z.number().int(),
  counts: z.record(z.string(), z.number()),
});

export const policy = z.object({
  version: z.number().int(),
  commissionBasisPoints: z.number().nullable(),
  returnDays: z.number().nullable(),
  shippingMode: z.enum(["unconfigured", "fixed", "provider"]),
  fixedShippingCents: z.number().int(),
});
