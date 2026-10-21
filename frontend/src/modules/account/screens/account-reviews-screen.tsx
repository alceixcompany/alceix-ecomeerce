"use client";
import { page, review } from "@/modules/commerce/contracts";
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
  useAction,
  useListQuery,
  useResource,
} from "@/modules/commerce/ui";
import { accountApi } from "../services/account-api";
export function AccountReviewsScreen() {
  const query = useListQuery(),
    resource = useResource(`/account/reviews?${query}`, page(review)),
    action = useAction();
  return (
    <>
      <Heading
        title="Değerlendirmelerim"
        description="Gönderdiğiniz yorumları düzenleyebilirsiniz. Güncellenen yorumlar yeniden moderasyona girer."
      />
      <Feedback action={action} />
      <Search />
      <Resource state={resource}>
        {resource.data?.items.map((r) => (
          <Card key={r.id} title={`${r.rating} / 5`}>
            <Status value={r.status} />
            <form
              key={r.version}
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                if (
                  await action.run(() =>
                    accountApi.editReview(r.id, {
                      version: r.version,
                      rating: Number(f.get("rating")),
                      text: String(f.get("text")),
                    }),
                  )
                )
                  resource.reload();
              }}
            >
              <Field label="Puan">
                <select name="rating" defaultValue={r.rating}>
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Yorum">
                <textarea
                  name="text"
                  required
                  maxLength={2000}
                  defaultValue={r.text}
                />
              </Field>
              <button className="cx-button secondary" disabled={action.busy}>
                Yorumu güncelle
              </button>
            </form>
            {r.reply && <p>İşletme yanıtı: {r.reply}</p>}
          </Card>
        ))}
        {!resource.data?.items.length && (
          <Empty>Henüz değerlendirme göndermediniz.</Empty>
        )}
        {resource.data && <Pagination {...resource.data} />}
      </Resource>
    </>
  );
}
