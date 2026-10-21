import { api } from "@/lib/http";
import { chatMessage, link, offer } from "../types/collaboration";
import { entity, review } from "../types/contracts";
export const collaborationApi = {
  requestPartner: (base: string, partnerId: string) =>
    api(`${base}/partners`, link, {
      method: "POST",
      body: JSON.stringify({ partnerId }),
    }),
  requestStore: async (base: string, slug: string) => {
    const target = await api(
      `/public/stores/${encodeURIComponent(slug)}`,
      entity,
    );
    return api(`${base}/stores`, link, {
      method: "POST",
      body: JSON.stringify({ storeId: target.id }),
    });
  },
  transitionLink: (id: string, input: { version: number; action: string }) =>
    api(`/links/${id}/transition`, link, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  message: (id: string, input: { messageId: string; text: string }) =>
    api(`/links/${id}/messages`, chatMessage, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  offer: (
    id: string,
    input: {
      requestId: string;
      title: string;
      brief: string;
      deliverables: string;
      deadline: string;
      kind: string;
      feeCents: number;
    },
  ) =>
    api(`/links/${id}/offers`, offer, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  transitionOffer: (
    id: string,
    input: {
      version: number;
      action: string;
      contentUrl: string;
      report: string;
    },
  ) =>
    api(`/offers/${id}/transition`, offer, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  fund: (id: string, version: number) =>
    api(`/offers/${id}/fund`, offer, {
      method: "POST",
      body: JSON.stringify({ version }),
    }),
  cancelOffer: (id: string, input: { version: number; action: string }) =>
    api(`/offers/${id}/cancellation`, offer, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  review: (id: string, input: { rating: number; text: string }) =>
    api(`/offers/${id}/review`, review, {
      method: "POST",
      body: JSON.stringify(input),
    }),
};
