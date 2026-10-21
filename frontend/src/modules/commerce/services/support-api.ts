import { api } from "@/lib/http";
import { z } from "zod";
export const attachment = z.object({
  id: z.uuid(),
  name: z.string(),
  mime: z.string(),
  size: z.number(),
});
export const ticket = z.object({
  id: z.uuid(),
  subject: z.string(),
  category: z.string(),
  status: z.string(),
  priority: z.string(),
  version: z.number().int(),
  messages: z.array(
    z.object({
      id: z.uuid(),
      text: z.string(),
      name: z.string(),
      createdAt: z.string(),
      attachments: z.array(attachment),
    }),
  ),
});
export const supportApi = {
  create: (
    base: string,
    input: {
      subject: string;
      category: string;
      text: string;
      priority?: string;
      channel?: string;
    },
  ) =>
    api(`${base}/support`, ticket, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  reply: (
    base: string,
    id: string,
    input: {
      version: number;
      text: string;
      messageId: string;
      attachments: string[];
    },
  ) =>
    api(`${base}/support/${id}/replies`, ticket, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  upload: (base: string, form: FormData) =>
    api(`${base}/support/attachments`, attachment, {
      method: "POST",
      body: form,
    }),
  status: (
    base: string,
    id: string,
    input: { version: number; status: string },
  ) =>
    api(`${base}/support/${id}/status`, ticket, {
      method: "PUT",
      body: JSON.stringify(input),
    }),
};
