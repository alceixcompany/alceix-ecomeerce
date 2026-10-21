import { api } from "@/lib/http";
import { campaign, campaignApplication } from "../types/collaboration";
export const campaignsApi = {
  create: (
    base: string,
    input: {
      title: string;
      brief: string;
      format: string;
      budgetCents: number;
      deadline: string;
      slots: number;
    },
  ) =>
    api(`${base}/campaigns`, campaign, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  close: (base: string, id: string, version: number) =>
    api(`${base}/campaigns/${id}/close`, campaign, {
      method: "POST",
      body: JSON.stringify({ version }),
    }),
  apply: (id: string, input: { partnerId: string; note: string }) =>
    api(`/campaigns/${id}/applications`, campaignApplication, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  decide: (
    base: string,
    id: string,
    input: { version: number; status: string },
  ) =>
    api(`${base}/campaign-applications/${id}/decision`, campaignApplication, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  withdraw: (partnerId: string, id: string, version: number) =>
    api(
      `/partners/${partnerId}/campaign-applications/${id}/withdraw`,
      campaignApplication,
      { method: "POST", body: JSON.stringify({ version }) },
    ),
};
