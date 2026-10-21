"use client";
import { Card, Feedback, Field, Heading, Resource } from "../components/ui";
import { useAction, useResource } from "../hooks/use-resource";
import { seller, settingsApi } from "../services/settings-api";
import { policy } from "../types/contracts";
import { amount } from "../utils/commerce";

export function CommerceSettingsScreen({ slug }: { slug: string }) {
  const base = `/stores/${encodeURIComponent(slug)}`,
    checkout = useResource(`${base}/checkout-policy`, policy),
    invoice = useResource(`${base}/invoice-settings`, seller.nullable()),
    action = useAction();
  return (
    <>
      <Heading
        title="Satış ve mali bilgiler"
        description="Kargo ve iade koşulları yeni siparişlere uygulanır. Mevcut siparişlerin şartları korunur."
      />
      <Feedback action={action} />
      <div className="cx-grid">
        <Card title="Kargo ve iade politikası">
          <Resource state={checkout}>
            {checkout.data && (
              <form
                key={checkout.data.version}
                onSubmit={async (e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  if (
                    await action.run(() =>
                      settingsApi.checkout(base, {
                        version: checkout.data!.version,
                        returnDays: Number(f.get("days")),
                        shippingMode: String(f.get("shippingMode")),
                        fixedShippingCents:
                          String(f.get("shipping")) === "0"
                            ? 0
                            : amount(String(f.get("shipping")), true),
                      }),
                    )
                  )
                    checkout.reload();
                }}
              >
                <p>
                  Platform komisyonu:{" "}
                  {checkout.data.commissionBasisPoints === null
                    ? "Tanımlanmamış"
                    : `%${checkout.data.commissionBasisPoints / 100}`}
                </p>
                <Field label="İade süresi (gün)">
                  <input
                    name="days"
                    type="number"
                    min={0}
                    max={365}
                    required
                    defaultValue={checkout.data.returnDays ?? ""}
                  />
                </Field>
                <Field label="Kargo ücretlendirme">
                  <select
                    name="shippingMode"
                    defaultValue={checkout.data.shippingMode}
                  >
                    <option value="unconfigured">Henüz tanımlanmadı</option>
                    <option value="fixed">Sabit ücret</option>
                    <option value="provider">Sağlayıcı teklifi</option>
                  </select>
                </Field>
                <Field label="Sabit kargo ücreti (TL)">
                  <input
                    name="shipping"
                    inputMode="decimal"
                    required
                    defaultValue={String(
                      checkout.data.fixedShippingCents / 100,
                    )}
                  />
                </Field>
                <button className="cx-button" disabled={action.busy}>
                  Politikayı kaydet
                </button>
              </form>
            )}
          </Resource>
        </Card>
        <Card title="Satıcı mali profili">
          <Resource state={invoice}>
            <form
              key={invoice.data?.version || 0}
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                if (
                  await action.run(() =>
                    settingsApi.invoice(base, {
                      version: invoice.data?.version || 0,
                      legalName: String(f.get("legalName")),
                      taxNumber: String(f.get("taxNumber")),
                      taxOffice: String(f.get("taxOffice")),
                      address: String(f.get("address")),
                      vatBasisPoints: amount(String(f.get("vat")), true),
                    }),
                  )
                )
                  invoice.reload();
              }}
            >
              {(
                ["legalName", "taxNumber", "taxOffice", "address"] as const
              ).map((key, i) => (
                <Field
                  label={
                    [
                      "Yasal unvan",
                      "Vergi / kimlik numarası",
                      "Vergi dairesi",
                      "Mali adres",
                    ][i]
                  }
                  key={key}
                >
                  <input
                    name={key}
                    required
                    defaultValue={invoice.data?.[key] || ""}
                    maxLength={key === "address" ? 400 : 150}
                    pattern={key === "taxNumber" ? "[0-9]{10,11}" : undefined}
                  />
                </Field>
              ))}
              <Field label="KDV oranı (%)">
                <input
                  name="vat"
                  type="number"
                  min={0}
                  max={100}
                  step="0.01"
                  required
                  defaultValue={
                    invoice.data ? invoice.data.vatBasisPoints / 100 : undefined
                  }
                />
              </Field>
              <button className="cx-button" disabled={action.busy}>
                Mali profili kaydet
              </button>
            </form>
            <p className="cx-muted">
              Belge üretimi gerçek mali servis bağlantısı gerektirir.
            </p>
          </Resource>
        </Card>
      </div>
    </>
  );
}
