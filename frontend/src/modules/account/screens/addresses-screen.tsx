"use client";
import {
  Card,
  Empty,
  Feedback,
  Field,
  Heading,
  Resource,
  useAction,
  useResource,
} from "@/modules/commerce/ui";
import { useState } from "react";
import { z } from "zod";
import { accountApi, address } from "../services/account-api";
export function AddressesScreen() {
  const resource = useResource("/account/addresses", z.array(address)),
    action = useAction();
  const [editing, setEditing] = useState<z.infer<typeof address> | null>(null),
    [open, setOpen] = useState(false);
  return (
    <>
      <Heading
        title="Adres defterim"
        description="Teslimat bilgilerinizi kaydedin ve checkout sırasında seçin."
        actions={
          <button
            className="cx-button"
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
          >
            Adres ekle
          </button>
        }
      />
      <Feedback action={action} />
      {open && (
        <Card title={editing ? "Adresi düzenle" : "Yeni adres"}>
          <form
            key={editing?.id || "new"}
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const input = {
                title: String(f.get("title")),
                customer: String(f.get("customer")),
                phone: String(f.get("phone")),
                city: String(f.get("city")),
                address: String(f.get("address")),
                isDefault: f.get("isDefault") === "on",
                ...(editing ? { version: editing.version } : {}),
              };
              const ok = await action.run(() =>
                accountApi.saveAddress(editing?.id, input),
              );
              if (ok) {
                setOpen(false);
                resource.reload();
              }
            }}
          >
            <div className="cx-grid">
              {(["title", "customer", "phone", "city"] as const).map(
                (key, i) => (
                  <Field
                    key={key}
                    label={["Adres başlığı", "Ad soyad", "Telefon", "Şehir"][i]}
                  >
                    <input
                      name={key}
                      defaultValue={editing?.[key] || ""}
                      required={key !== "phone"}
                      maxLength={key === "phone" ? 30 : 100}
                    />
                  </Field>
                ),
              )}
            </div>
            <Field label="Açık adres">
              <textarea
                name="address"
                defaultValue={editing?.address || ""}
                required
                maxLength={400}
              />
            </Field>
            <label className="cx-check">
              <input
                type="checkbox"
                name="isDefault"
                defaultChecked={editing?.isDefault}
              />
              Varsayılan adresim
            </label>
            <div className="cx-actions">
              <button className="cx-button" disabled={action.busy}>
                Kaydet
              </button>
              <button
                className="cx-button secondary"
                type="button"
                onClick={() => setOpen(false)}
              >
                Vazgeç
              </button>
            </div>
          </form>
        </Card>
      )}
      <Resource state={resource}>
        <div className="cx-grid">
          {resource.data?.map((a) => (
            <Card
              key={a.id}
              title={a.title + (a.isDefault ? " · Varsayılan" : "")}
            >
              <strong>{a.customer}</strong>
              <p>
                {a.address}, {a.city}
              </p>
              <p>{a.phone}</p>
              <div className="cx-actions">
                <button
                  className="cx-button secondary"
                  onClick={() => {
                    setEditing(a);
                    setOpen(true);
                  }}
                >
                  Düzenle
                </button>
                <button
                  className="cx-button danger"
                  disabled={action.busy}
                  onClick={async () => {
                    if (!confirm("Bu adresi silmek istiyor musunuz?")) return;
                    if (
                      await action.run(() =>
                        accountApi.removeAddress(a.id, a.version),
                      )
                    )
                      resource.reload();
                  }}
                >
                  Sil
                </button>
              </div>
            </Card>
          ))}
        </div>
        {!resource.data?.length && <Empty>Kayıtlı adresiniz yok.</Empty>}
      </Resource>
    </>
  );
}
