import { api, ApiError } from "@/lib/http";
import { currentAccount } from "@/modules/marketing-auth";
import { z } from "zod";
export async function submitApplication(
  type: "supplier" | "influencer",
  values: Record<string, string>,
) {
  let signedIn = false;
  try {
    await currentAccount();
    signedIn = true;
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 401)) throw error;
  }
  return api(
    `/applications/${signedIn ? "account/" : ""}${type}`,
    z.object({
      id: z.uuid(),
      status: z.literal("pending"),
      message: z.string(),
    }),
    { method: "POST", body: JSON.stringify(values) },
  );
}
export function formValues(form: HTMLFormElement): Record<string, string> {
  return Object.fromEntries(
    [...new FormData(form).entries()].filter(
      (pair): pair is [string, string] => typeof pair[1] === "string",
    ),
  );
}
