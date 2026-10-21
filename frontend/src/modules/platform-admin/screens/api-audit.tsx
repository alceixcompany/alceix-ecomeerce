"use client";
import { page } from "@/modules/commerce/contracts";
import { date } from "@/modules/commerce/format";
import {
  Card,
  Empty,
  Heading,
  Pagination,
  Resource,
  Search,
  useListQuery,
  useResource,
} from "@/modules/commerce/ui";
import { z } from "zod";
const entry = z.object({
  id: z.uuid(),
  actorId: z.string(),
  scopeId: z.string(),
  action: z.string(),
  subjectId: z.string(),
  createdAt: z.string(),
});
export function ApiAudit() {
  const query = useListQuery(),
    resource = useResource(`/platform/audit?${query}`, page(entry));
  return (
    <>
      <Heading
        title="Yönetim işlem geçmişi"
        description="Sistem tarafından kaydedilen işlemler. Bu ekrandan geçmiş düzenlenemez."
      />
      <Search />
      <Card>
        <Resource state={resource}>
          <div className="cx-table">
            <table>
              <thead>
                <tr>
                  <th>Tarih</th>
                  <th>İşlem</th>
                  <th>Aktör</th>
                  <th>Kapsam</th>
                  <th>Kaynak</th>
                </tr>
              </thead>
              <tbody>
                {resource.data?.items.map((e) => (
                  <tr key={e.id}>
                    <td>{date(e.createdAt)}</td>
                    <td>{e.action}</td>
                    <td className="cx-wrap">{e.actorId}</td>
                    <td className="cx-wrap">{e.scopeId}</td>
                    <td className="cx-wrap">{e.subjectId}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!resource.data?.items.length && <Empty />}
          {resource.data && <Pagination {...resource.data} />}
        </Resource>
      </Card>
    </>
  );
}
