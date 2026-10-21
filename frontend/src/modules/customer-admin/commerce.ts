// Client-safe adapters and shell exposed to commerce screens.
export { AdminShell } from "./components/admin-shell";
export { profileSchema, saveProfile } from "./services/account-api";
export { productPayload, productSchema } from "./services/admin-api";
export type { AdminStore } from "./types/store";
