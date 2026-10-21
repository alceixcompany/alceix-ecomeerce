import { api } from "@/lib/http";
import { z } from "zod";
import { bank, withdrawal } from "../types/contracts";
export function walletApi(
  kind: "store" | "partner" | "account",
  scope: string,
) {
  const base = `/wallet/${kind}/${encodeURIComponent(scope)}`;
  return {
    paths: {
      summary: base,
      bank: `${base}/bank`,
      withdrawals: `${base}/withdrawals`,
      journal: `${base}/journal`,
    },
    verifyBank: (input: {
      requestId: string;
      owner: string;
      iban: string;
      version: number;
    }) =>
      api(`${base}/bank/verify`, bank, {
        method: "POST",
        body: JSON.stringify(input),
      }),
    onboard: (requestId: string) =>
      api(
        `${base}/bank/onboarding`,
        z.object({
          verificationUrl: z.string(),
          providerReference: z.string(),
        }),
        { method: "POST", body: JSON.stringify({ requestId }) },
      ),
    withdraw: (input: { requestId: string; amountCents: number }) =>
      api(`${base}/withdrawals`, withdrawal, {
        method: "POST",
        body: JSON.stringify(input),
      }),
    cancelWithdrawal: (id: string) =>
      api(`/account/withdrawals/${id}/cancel`, withdrawal, { method: "POST" }),
  };
}
