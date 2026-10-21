export function cartKey(productId: string, variant = "") {
  return variant ? `${productId}::${variant}` : productId;
}
export function parseCartKey(key: string) {
  const [productId, ...parts] = key.split("::");
  const variant = parts.join("::");
  return { productId, ...(variant ? { variant } : {}) };
}
