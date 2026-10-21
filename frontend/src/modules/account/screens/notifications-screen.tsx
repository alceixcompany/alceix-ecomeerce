"use client";
import { page } from "@/modules/commerce/contracts";
import { date, safeNext } from "@/modules/commerce/format";
import {
  Card,
  Empty,
  Feedback,
  Heading,
  Pagination,
  Resource,
  useAction,
  useListQuery,
  useResource,
} from "@/modules/commerce/ui";
import Link from "next/link";
import { accountApi, notification } from "../services/account-api";
export function NotificationsScreen() {
  const query = useListQuery(),
    resource = useResource(
      `/account/notifications?${query}`,
      page(notification),
    ),
    action = useAction();
  return (
    <>
      <Heading title="Bildirimlerim" />
      <Feedback action={action} />
      <Card>
        <Resource state={resource}>
          {resource.data?.items.map((n) => (
            <div className="cx-row" key={n.id}>
              <div>
                <strong>{n.title}</strong>
                <p>{n.text}</p>
                <small>{date(n.createdAt)}</small>
              </div>
              <div className="cx-actions">
                <Link className="cx-link" href={safeNext(n.url)}>
                  Görüntüle
                </Link>
                {!n.read && (
                  <button
                    className="cx-button secondary"
                    disabled={action.busy}
                    onClick={async () => {
                      if (await action.run(() => accountApi.markRead(n.id)))
                        resource.reload();
                    }}
                  >
                    Okundu işaretle
                  </button>
                )}
              </div>
            </div>
          ))}
          {!resource.data?.items.length && <Empty />}
          {resource.data && <Pagination {...resource.data} />}
        </Resource>
      </Card>
    </>
  );
}
