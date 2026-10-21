import { createServer } from "node:http";
import sharp from "sharp";
export const browserGatewaySecret =
  "browser-gateway-webhook-secret-isolated-tests";
export const browserGatewayToken = "browser-gateway-token-isolated-tests";
// A loopback-only provider contract fixture. Never used by development or production.
export async function browserGateway() {
  const image = await sharp({
    create: { width: 32, height: 32, channels: 3, background: "#1760ee" },
  })
    .png()
    .toBuffer();
  const server = createServer(async (req, res) => {
    if (req.headers.authorization !== `Bearer ${browserGatewayToken}`) {
      res.writeHead(401).end();
      return;
    }
    if (
      req.method === "GET" &&
      /^\/v1\/results\/[a-f0-9-]+\/images\/0$/.test(req.url || "")
    ) {
      res.setHeader("Content-Type", "image/png");
      res.end(image);
      return;
    }
    let content = "";
    for await (const chunk of req) content += String(chunk);
    const raw: unknown = JSON.parse(content || "{}");
    if (!raw || typeof raw !== "object") {
      res.writeHead(422).end();
      return;
    }
    const input = raw as Record<string, unknown>,
      operation = req.url?.slice(4);
    const result =
      operation === "events.pull"
        ? { events: [] }
        : operation === "identity.phone-start"
          ? {
              providerReference: `phone-${input.referenceId}`,
              expiresAt: new Date(Date.now() + 300000).toISOString(),
            }
          : operation === "identity.phone-verify"
            ? { verified: input.code === "123456" }
            : operation?.endsWith(".cancel")
              ? { cancelled: true }
              : operation === "payment.create"
                ? {
                    providerReference: `provider-${input.referenceId}`,
                    checkoutUrl: `https://provider.example/checkout/${input.referenceId}`,
                  }
                : operation === "shipping.create"
                  ? {
                      providerReference: `shipment-${input.referenceId}`,
                      tracking: "BROWSER-TRACK",
                      labelUrl: "https://provider.example/label.pdf",
                    }
                  : operation === "identity.verify"
                    ? {
                        bankReference: `bank-${input.referenceId}`,
                        verified: true,
                        actorId: input.actorId,
                        scopeId: input.scopeId,
                        holderName: input.owner,
                      }
                    : operation === "identity.onboard"
                      ? {
                          providerReference: `identity-${input.referenceId}`,
                          verificationUrl: "https://provider.example/verify",
                        }
                      : operation === "shipping.quote"
                        ? {
                            carrier: "Browser Carrier",
                            amountCents: 1500,
                            expiresAt: new Date(
                              Date.now() + 60000,
                            ).toISOString(),
                          }
                        : {
                            providerReference: `provider-${input.referenceId}`,
                          };
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(result));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string")
    throw new Error("No browser fixture port");
  return {
    url: `http://127.0.0.1:${address.port}`,
    close: () =>
      new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      ),
  };
}
