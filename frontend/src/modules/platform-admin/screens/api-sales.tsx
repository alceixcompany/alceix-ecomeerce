"use client";
import { buyerOrder, page } from "@/modules/commerce/contracts";
import { date, money } from "@/modules/commerce/format";
import {
  Card,
  Empty,
  Heading,
  Pagination,
  Resource,
  Search,
  Status,
  useListQuery,
  useResource,
} from "@/modules/commerce/ui";
import { useState } from "react";
import { z } from "zod";
import { usePlatformAccess } from "../components/api-shell";
import { PlatformOrderRefund } from "../components/order-refund";
const platformOrder = buyerOrder.extend({ storeId: z.uuid() });
const sales = z.object({
  paidOrders: z.number(),
  refundedOrders: z.number(),
  paidCents: z.number(),
  refundedCents: z.number(),
  currency: z.literal("TRY"),
});
const daily = z.object({
  items: z.array(
    z.object({
      date: z.string(),
      orders: z.number(),
      grossCents: z.number(),
      refundedCents: z.number(),
      netCents: z.number(),
    }),
  ),
});
export function ApiSales() {
  const query = useListQuery(),
    summary = useResource("/platform/sales", sales),
    orders = useResource(`/platform/orders?${query}`, page(platformOrder)),
    chart = useResource("/platform/sales/daily?days=30", daily);
  const access = usePlatformAccess(),
    [selectedId, setSelectedId] = useState("");
  const selected = orders.data?.items.find((o) => o.id === selectedId);
  return (
    <>
      <Heading
        title="Satışlar ve siparişler"
        description="Satış, cüzdan ve kâr farklı göstergelerdir. Günlük değerler UTC tahsilat tarihine göre hesaplanır."
      />
      <Resource state={summary}>
        <div className="cx-stats">
          <Card title="Tahsil edilen satış">
            <strong>
              {summary.data ? money(summary.data.paidCents) : "—"}
            </strong>
          </Card>
          <Card title="İade edilen satış">
            <strong>
              {summary.data ? money(summary.data.refundedCents) : "—"}
            </strong>
          </Card>
          <Card title="Ödenmiş sipariş">
            <strong>{summary.data?.paidOrders ?? "—"}</strong>
          </Card>
        </div>
      </Resource>
      <Card title="Son 30 gün · UTC">
        <Resource state={chart}>
          <div className="cx-table">
            <table>
              <thead>
                <tr>
                  <th>Tarih</th>
                  <th>Sipariş</th>
                  <th>Tahsilat</th>
                  <th>İade</th>
                  <th>Net satış</th>
                </tr>
              </thead>
              <tbody>
                {chart.data?.items.map((d) => (
                  <tr key={d.date}>
                    <td>{d.date}</td>
                    <td>{d.orders}</td>
                    <td>{money(d.grossCents)}</td>
                    <td>{money(d.refundedCents)}</td>
                    <td>{money(d.netCents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Resource>
      </Card>
      <Search />
      <Card title="Siparişler">
        <Resource state={orders}>
          {orders.data?.items.map((o) => (
            <div className="cx-row" key={o.id}>
              <div>
                <strong>{o.customer}</strong>
                <p>{date(o.createdAt)}</p>
                <p className="cx-wrap">{o.id}</p>
                <Status value={o.payment} /> <Status value={o.shipment} />
              </div>
              <div>
                <strong>{money(o.totalCents)}</strong>
                {access.write && access.pages.includes("finance") && (
                  <p>
                    <button
                      className="cx-button secondary"
                      onClick={() => setSelectedId(o.id)}
                    >
                      İadeyi yönet
                    </button>
                  </p>
                )}
              </div>
            </div>
          ))}
          {!orders.data?.items.length && <Empty />}
          {orders.data && <Pagination {...orders.data} />}
        </Resource>
      </Card>
      {selected && (
        <PlatformOrderRefund
          key={selected.id}
          order={selected}
          onChange={orders.reload}
        />
      )}
    </>
  );
}
