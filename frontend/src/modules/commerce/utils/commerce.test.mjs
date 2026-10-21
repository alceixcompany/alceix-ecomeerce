import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";
const read = async (name) =>
  import(
    "data:text/javascript;base64," +
      Buffer.from(
        ts.transpileModule(
          fs.readFileSync(new URL(name, import.meta.url), "utf8"),
          {
            compilerOptions: {
              module: ts.ModuleKind.ESNext,
              target: ts.ScriptTarget.ES2022,
            },
          },
        ).outputText,
      ).toString("base64")
  );
const { amount, safeExternalUrl, safeNext } = await read("./commerce.ts");
const { cartKey, parseCartKey } = await read(
  "../../storefront/utils/cart-key.ts",
);
test("money input converts exact decimals to safe integer cents and rejects ambiguous or unsafe values", () => {
  assert.equal(amount("123,45"), 12345);
  assert.equal(amount("0.01"), 1);
  assert.equal(amount("10.1"), 1010);
  for (const value of [
    "-1",
    "0",
    "1.234",
    "1e3",
    "1,000.00",
    "Infinity",
    "900719925474099.99",
    "",
  ])
    assert.throws(() => amount(value));
});
test("post login return paths keep internal checkout and invitation links and reject open redirects", () => {
  for (const value of [
    "/hesabim/siparisler/123",
    "/luma/checkout",
    "/partner-ekip-daveti?token=abc",
    "/tedarikci/firma/admin",
  ])
    assert.equal(safeNext(value), value);
  for (const value of [
    null,
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/%2f%2fevil.example",
    "/\nevil",
  ])
    assert.equal(safeNext(value), "/hesabim");
});
test("only HTTPS provider and document links can navigate off site", () => {
  assert.equal(
    safeExternalUrl("https://provider.example/pay/1"),
    "https://provider.example/pay/1",
  );
  for (const value of [
    null,
    "javascript:alert(1)",
    "data:text/html,test",
    "http://provider.example",
    "//provider.example",
    "/relative",
  ])
    assert.equal(safeExternalUrl(value), null);
});
test("cart keys isolate two variants and preserve UUIDs and legacy labels in write payloads", () => {
  const product = "e85e4248-43f1-4b54-bc26-7568803e3953",
    a = cartKey(product, "M"),
    b = cartKey(product, "L");
  assert.notEqual(a, b);
  assert.deepEqual(parseCartKey(a), { productId: product, variant: "M" });
  assert.deepEqual(parseCartKey(cartKey(product)), { productId: product });
  assert.deepEqual(parseCartKey(cartKey(product, "M::Navy")), {
    productId: product,
    variant: "M::Navy",
  });
});
