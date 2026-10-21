import { api } from "@/lib/http";
import { authSchema } from "@/modules/marketing-auth";
import { z } from "zod";
import { chatMessage } from "../types/collaboration";
export const session = z.object({
  id: z.uuid(),
  subject: z.string(),
  name: z.string(),
  status: z.string(),
  version: z.number().int(),
  assignedTo: z.string(),
});
export const liveSupportApi = {
  create: (
    base: string,
    input: {
      requestId: string;
      subject: string;
      source: string;
      sourceId: string;
    },
  ) => api(base, session, { method: "POST", body: JSON.stringify(input) }),
  claim: async (base: string, id: string, version: number) =>
    api(`${base}/${id}/assignment`, session, {
      method: "PUT",
      body: JSON.stringify({
        version,
        assignedTo: (await api("/auth/me", authSchema)).user.id,
      }),
    }),
  message: (
    base: string,
    id: string,
    input: { messageId: string; text: string },
  ) =>
    api(`${base}/${id}/messages`, chatMessage, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  close: (base: string, id: string, version: number) =>
    api(`${base}/${id}/close`, session, {
      method: "POST",
      body: JSON.stringify({ version }),
    }),
};
