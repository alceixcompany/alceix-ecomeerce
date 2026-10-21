"use client";
import {
  Card,
  Empty,
  Feedback,
  Field,
  Heading,
  Pagination,
  Resource,
  Search,
  Status,
  useListQuery,
} from "../components/ui";
import { useAction, useResource } from "../hooks/use-resource";
import { reviewsApi } from "../services/reviews-api";
import { page, review } from "../types/contracts";
export function ReviewsScreen({
  base,
  platform = false,
  canReply = true,
  canModerate = true,
}: {
  base: string;
  platform?: boolean;
  canReply?: boolean;
  canModerate?: boolean;
}) {
  const query = useListQuery(),
    resource = useResource(`${base}/reviews?${query}`, page(review)),
    action = useAction();
  return (
    <>
      <Heading
        title="Yorumlar ve değerlendirmeler"
        description="Değerlendirmeler tamamlanmış sipariş ve iş birliklerine dayanır."
      />
      <Feedback action={action} />
      <Search />
      <Card>
        <Resource state={resource}>
          {resource.data?.items.map((r) => (
            <section className="cx-card" key={r.id}>
              <strong>{r.rating} / 5</strong>
              <Status value={r.status} />
              <p>{r.text}</p>
              {r.reply && <p>İşletme yanıtı: {r.reply}</p>}
              {platform && canModerate ? (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    if (
                      await action.run(() =>
                        reviewsApi.moderate(r.id, {
                          version: r.version,
                          status: String(f.get("status")),
                          reason: String(f.get("reason")),
                        }),
                      )
                    )
                      resource.reload();
                  }}
                >
                  <Field label="Moderasyon kararı">
                    <select name="status">
                      <option value="approved">Onayla</option>
                      <option value="rejected">Reddet</option>
                    </select>
                  </Field>
                  <Field label="Karar gerekçesi">
                    <input name="reason" required maxLength={1000} />
                  </Field>
                  <button
                    className="cx-button secondary"
                    disabled={action.busy}
                  >
                    Kararı kaydet
                  </button>
                </form>
              ) : (
                canReply && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const text = String(
                        new FormData(e.currentTarget).get("text"),
                      );
                      if (
                        await action.run(() =>
                          reviewsApi.reply(r.id, { version: r.version, text }),
                        )
                      )
                        resource.reload();
                    }}
                  >
                    <Field label="İşletme yanıtı">
                      <textarea
                        name="text"
                        required
                        maxLength={2000}
                        defaultValue={r.reply}
                      />
                    </Field>
                    <button
                      className="cx-button secondary"
                      disabled={action.busy}
                    >
                      Yanıtı kaydet
                    </button>
                  </form>
                )
              )}
            </section>
          ))}
          {!resource.data?.items.length && <Empty />}
          {resource.data && <Pagination {...resource.data} />}
        </Resource>
      </Card>
    </>
  );
}
