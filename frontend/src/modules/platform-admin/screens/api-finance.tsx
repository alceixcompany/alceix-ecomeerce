"use client";
import { journal, page, withdrawal } from "@/modules/commerce/contracts";
import { date, money } from "@/modules/commerce/format";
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
import { operationsApi } from "../services/operations-api";
export function ApiFinance() {
  const query = useListQuery(),
    resource = useResource(
      `/platform/withdrawals?${query}`,
      page(withdrawal),
      true,
    ),
    ledger = useResource(`/platform/finance/journal?${query}`, page(journal)),
    action = useAction(),
    access = usePlatformAccess();
  return (
    <>
      <Heading
        title="Finans ve para çekme incelemeleri"
        description="Onay yalnız sağlayıcı aktarım işini başlatır. Ödendi durumu doğrulanmış sağlayıcı sonucundan gelir."
      />
      <Feedback action={action} />
      <Card title="Para çekme talepleri">
        <Resource state={resource}>
          {resource.data?.items.map((w) => (
            <section className="cx-card" key={w.id}>
              <div className="cx-row">
                <div>
                  <strong>{money(w.amountCents)}</strong>
                  <p>{date(w.createdAt)}</p>
                  <p className="cx-wrap">İşlem: {w.id}</p>
                </div>
                <Status value={w.status} />
              </div>
              <p>{w.reviewReason}</p>
              {w.status === "review" && access.write && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    if (
                      await action.run(() =>
                        operationsApi.withdrawal(w.id, {
                          version: w.version,
                          action: String(f.get("action")),
                          reason: String(f.get("reason")),
                        }),
                      )
                    )
                      resource.reload();
                  }}
                >
                  <Field label="İnceleme kararı">
                    <select name="action">
                      <option value="approve">Aktarımı onayla</option>
                      <option value="reject">
                        Reddet ve rezervasyonu bırak
                      </option>
                    </select>
                  </Field>
                  <Field label="Karar gerekçesi">
                    <textarea name="reason" required maxLength={1000} />
                  </Field>
                  <button className="cx-button" disabled={action.busy}>
                    İncelemeyi tamamla
                  </button>
                </form>
              )}
            </section>
          ))}
          {!resource.data?.items.length && <Empty />}
          {resource.data && <Pagination {...resource.data} />}
        </Resource>
      </Card>
      <Card title="Platform muhasebe hareketleri">
        <Resource state={ledger}>
          {ledger.data?.items.map((j) => (
            <div className="cx-row" key={j.id}>
              <div>
                <strong>{j.kind}</strong>
                <p>{date(j.createdAt)}</p>
              </div>
              <div>
                {j.postings.map((p, i) => (
                  <p key={i}>
                    {p.account}: {money(p.deltaCents)}
                  </p>
                ))}
              </div>
            </div>
          ))}
          {!ledger.data?.items.length && <Empty />}
          {ledger.data && <Pagination {...ledger.data} />}
        </Resource>
      </Card>
    </>
  );
}
