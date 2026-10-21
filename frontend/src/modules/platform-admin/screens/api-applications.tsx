"use client";
import { page } from "@/modules/commerce/contracts";
import {
  Card,
  Empty,
  Feedback,
  Field,
  Heading,
  Pagination,
  Resource,
  Status,
  useAction,
  useListQuery,
  useResource,
} from "@/modules/commerce/ui";
import { usePlatformAccess } from "../components/api-shell";
import { application, operationsApi } from "../services/operations-api";

export function ApiApplications() {
  const params = new URLSearchParams(useListQuery());
  params.delete("q");
  const resource = useResource(
      `/platform/applications?${params}`,
      page(application),
    ),
    action = useAction(),
    access = usePlatformAccess();
  return (
    <>
      <Heading
        title="Partner başvuruları"
        description="Onay, hesaba bağlı gerçek partner profili oluşturur. Başvuru platform yetkisi vermez."
      />
      <Feedback action={action} />
      <Resource state={resource}>
        {resource.data?.items.map((a) => (
          <Card
            key={a.id}
            title={
              a.payload.companyName || a.payload.name || "Partner başvurusu"
            }
          >
            <Status value={a.status} />
            <p>{a.type === "supplier" ? "Tedarikçi" : "İçerik üreticisi"}</p>
            <dl>
              {Object.entries(a.payload).map(([key, value]) => (
                <div className="cx-row" key={key}>
                  <dt>
                    {(
                      {
                        companyName: "Firma adı",
                        name: "Ad",
                        contactName: "İletişim kişisi",
                        phone: "Telefon",
                        email: "E-posta",
                        contact: "İletişim",
                        category: "Kategori",
                        profile: "Sosyal profil",
                        followers: "Takipçiler",
                        skuCount: "SKU sayısı",
                        dailyCapacity: "Günlük kapasite",
                        monthlyCapacity: "Aylık kapasite",
                        integration: "Entegrasyon",
                        platform: "Platform",
                        partnershipType: "İş birliği türü",
                      } as Record<string, string>
                    )[key] || key}
                  </dt>
                  <dd className="cx-wrap">{value}</dd>
                </div>
              ))}
            </dl>
            {a.decisionReason && <p>Karar gerekçesi: {a.decisionReason}</p>}
            {access.write && a.status === "pending" && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget),
                    ownerId = String(f.get("ownerId") || "");
                  if (
                    await action.run(
                      () =>
                        operationsApi.applicationDecision(a.id, {
                          version: a.version || 0,
                          status: String(f.get("status")),
                          reason: String(f.get("reason")),
                          ...(!a.ownerId && ownerId ? { ownerId } : {}),
                        }),
                      "Başvuru kararı kaydedildi.",
                    )
                  )
                    resource.reload();
                }}
              >
                <Field label="Karar">
                  <select name="status">
                    <option value="approved">Onayla</option>
                    <option value="rejected">Reddet</option>
                  </select>
                </Field>
                {!a.ownerId && (
                  <Field label="Onay için atanacak hesap kimliği">
                    <input
                      name="ownerId"
                      pattern="[a-fA-F0-9-]{36}"
                      placeholder="Üyeler ekranından doğrulanmış hesap kimliği"
                    />
                  </Field>
                )}
                <Field label="Karar gerekçesi">
                  <textarea name="reason" required maxLength={1000} />
                </Field>
                <button className="cx-button" disabled={action.busy}>
                  Kararı kaydet
                </button>
              </form>
            )}
          </Card>
        ))}
        {!resource.data?.items.length && <Empty />}
        {resource.data && <Pagination {...resource.data} />}
      </Resource>
    </>
  );
}
