import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export type IyzicoSettings = {
  apiKey: string;
  secretKey: string;
  baseUrl: string;
};
export type IyzicoResponse = Record<string, unknown>;

/** Raised when iyzico did not give a readable answer; the outcome is unknown. */
export class IyzicoTransportError extends Error {}

/** Kuruş → iyzico decimal string ("12550" → "125.5", "100" → "1"). */
export function iyzicoPrice(cents: number) {
  if (!Number.isSafeInteger(cents) || cents < 0)
    throw new Error("Invalid amount");
  const whole = Math.floor(cents / 100),
    fraction = String(cents % 100)
      .padStart(2, "0")
      .replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : String(whole);
}

/** iyzico price (number or decimal string) → kuruş, or null when it is not an exact kuruş value. */
export function iyzicoCents(value: unknown) {
  const text =
    typeof value === "number" ? value.toFixed(8) : String(value ?? "");
  const match = /^(\d{1,12})(?:\.(\d{1,8}))?$/.exec(text);
  if (!match) return null;
  const fraction = (match[2] ?? "").padEnd(8, "0");
  if (!/^\d{2}0{6}$/.test(fraction)) return null;
  return Number(match[1]) * 100 + Number(fraction.slice(0, 2));
}

/** Response-signature form of a value: trailing decimal zeros are removed. */
function signatureValue(value: unknown) {
  if (typeof value === "number") {
    const cents = iyzicoCents(value);
    return cents === null ? String(value) : iyzicoPrice(cents);
  }
  const text = String(value ?? "");
  return /^\d+\.\d+$/.test(text) ? text.replace(/\.?0+$/, "") : text;
}

export class IyzicoClient {
  constructor(private readonly settings: IyzicoSettings) {}

  /** POST with IYZWSv2 authentication. */
  async post(path: string, body: Record<string, unknown>) {
    const json = JSON.stringify(body),
      random = randomBytes(12).toString("hex"),
      signature = createHmac("sha256", this.settings.secretKey)
        .update(random + path + json)
        .digest("hex"),
      authorization =
        "IYZWSv2 " +
        Buffer.from(
          `apiKey:${this.settings.apiKey}&randomKey:${random}&signature:${signature}`,
        ).toString("base64");
    let content: string;
    try {
      const response = await fetch(this.settings.baseUrl + path, {
        method: "POST",
        headers: {
          Authorization: authorization,
          "x-iyzi-rnd": random,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: json,
        signal: AbortSignal.timeout(20000),
        redirect: "error",
      });
      if (response.status >= 500) throw new Error();
      content = await this.read(response);
    } catch {
      throw new IyzicoTransportError();
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(content);
    } catch {
      throw new IyzicoTransportError();
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
      throw new IyzicoTransportError();
    return parsed as IyzicoResponse;
  }

  /** Verifies iyzico's response signature (HMAC-SHA256 hex over values joined with ':'). */
  verify(response: IyzicoResponse, fields: string[]) {
    const given = response.signature;
    if (typeof given !== "string" || !/^[a-f0-9]{64}$/i.test(given))
      return false;
    const expected = createHmac("sha256", this.settings.secretKey)
      .update(fields.map((field) => signatureValue(response[field])).join(":"))
      .digest();
    return timingSafeEqual(expected, Buffer.from(given.toLowerCase(), "hex"));
  }

  private async read(response: Response) {
    if (!response.body) throw new Error();
    const reader = response.body.getReader(),
      chunks: Buffer[] = [];
    let size = 0;
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.length;
      if (size > 512 * 1024) {
        await reader.cancel();
        throw new Error();
      }
      chunks.push(Buffer.from(part.value));
    }
    return Buffer.concat(chunks).toString("utf8");
  }
}
