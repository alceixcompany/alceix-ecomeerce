"use client";
import { z } from "zod";
import {
  Card,
  Empty,
  Feedback,
  Pagination,
  Resource,
  Status,
  useListQuery,
} from "../components/ui";
import { useAction, useResource } from "../hooks/use-resource";
import { studioApi } from "../services/studio-api";
import { page } from "../types/contracts";
import { date, money } from "../utils/commerce";
const purchase = z.object({
  id: z.uuid(),
  credits: z.number().int(),
  amountCents: z.number().int(),
  status: z.string(),
  createdAt: z.string(),
});
export function StudioPurchases({
  base,
  canWrite,
}: {
  base: string;
  canWrite: boolean;
}) {
  const query = useListQuery(),
    resource = useResource(
      `${base}/studio/credit-purchases?${query}`,
      page(purchase),
      true,
    ),
    action = useAction();
  return (
    <Card title="Kredi satın alma geçmişim">
      <Feedback action={action} />
      <Resource state={resource}>
        {resource.data?.items.map((p) => (
          <div className="cx-row" key={p.id}>
            <div>
              <strong>
                {p.credits} kredi · {money(p.amountCents)}
              </strong>
              <p>{date(p.createdAt)}</p>
              <Status value={p.status} />
            </div>
            <div className="cx-actions">
              {p.status === "pending" && (
                <a
                  className="cx-button secondary"
                  href={`/ai-kredi-sonucu?purchase=${p.id}`}
                >
                  Ödeme durumunu kontrol et
                </a>
              )}
              {p.status === "paid" && canWrite && (
                <button
                  className="cx-button danger"
                  disabled={action.busy}
                  onClick={async () => {
                    if (
                      !confirm(
                        "Bu kredi paketinin tam iadesi istensin mi? Kullanılmış veya rezerve edilmiş paketler iade edilemez.",
                      )
                    )
                      return;
                    if (
                      await action.run(
                        () => studioApi.refundPurchase(base, p.id),
                        "İade talebi alındı. Sağlayıcı sonucu bekleniyor.",
                      )
                    )
                      resource.reload();
                  }}
                >
                  Kredi paketi iadesi iste
                </button>
              )}
            </div>
          </div>
        ))}
        {!resource.data?.items.length && (
          <Empty>Bu çalışma alanında yaptığınız kredi satın alımı yok.</Empty>
        )}
        {resource.data && <Pagination {...resource.data} />}
      </Resource>
    </Card>
  );
}
