"use client";
import { money } from "@/modules/commerce/format";
import { Resource, useResource } from "@/modules/commerce/ui";
import { useState } from "react";
import { dailySalesPath, dailySalesSchema } from "../services/sales-api";
export function SalesChart({ slug }: { slug: string }) {
  const [period, setPeriod] = useState<"week" | "month">("week");
  const [selectedIndex, setActiveIndex] = useState(0);
  const resource = useResource(
    dailySalesPath(slug, period === "week" ? 7 : 30),
    dailySalesSchema,
  );
  const rows = resource.data?.items || [];
  const net = rows.reduce((sum, row) => sum + row.netCents, 0),
    orders = rows.reduce((sum, row) => sum + row.orders, 0);
  const series = {
    labels: rows.map((row) => row.date.slice(5)),
    values: rows.map((row) => row.netCents / 100),
    total: money(net),
    orders: String(orders),
    average: orders ? money(Math.round(net / orders)) : "—",
  };
  const activeIndex = Math.min(selectedIndex, Math.max(0, rows.length - 1));
  const ceiling = Math.max(1, ...series.values.map(Math.abs));
  if (!rows.length)
    return (
      <section className="ad-card ad-chart">
        <h2>Satışların genel görünümü</h2>
        <Resource state={resource}>
          <p>Bu dönem için satış bulunmuyor.</p>
        </Resource>
      </section>
    );
  const points = series.values.map((value, index) => ({
    x: 60 + (index * 840) / Math.max(1, series.values.length - 1),
    y: 113 - (value / ceiling) * 85,
  }));
  const line = points.reduce((path, point, index) => {
    if (!index) return `M ${point.x} ${point.y}`;
    const previous = points[index - 1];
    const middle = (previous.x + point.x) / 2;
    return `${path} C ${middle} ${previous.y}, ${middle} ${point.y}, ${point.x} ${point.y}`;
  }, "");
  const selected = points[activeIndex];
  const tooltipX = Math.min(790, Math.max(60, selected.x - 65));
  const tooltipY = Math.max(4, selected.y - 58);
  return (
    <section className="ad-card ad-chart" aria-label="Satış çizelgesi">
      <div className="ad-section-heading">
        <div>
          <span className="ad-eyebrow">MAĞAZANIZIN PERFORMANSI</span>
          <h2>Satışların genel görünümü</h2>
          <p>Gelirinizin gelişimini tek bakışta takip edin.</p>
        </div>
        <div className="ad-period" role="group" aria-label="Çizelge dönemi">
          <button
            aria-pressed={period === "week"}
            onClick={() => setPeriod("week")}
          >
            Son 7 gün
          </button>
          <button
            aria-pressed={period === "month"}
            onClick={() => setPeriod("month")}
          >
            Son 30 gün
          </button>
        </div>
      </div>
      <div className="ad-chart-summary">
        <strong>{series.total}</strong>
        <span className="ad-pill green">UTC günlük net satış</span>
        <small>
          Doğrulanmış tahsilatlar ve bu siparişlerin güncel iadeleri
        </small>
      </div>
      <div className="ad-chart-scroll">
        <svg
          viewBox="0 0 960 245"
          role="img"
          aria-label={`${period === "week" ? "Haftalık" : "Aylık"} satış grafiği. Toplam ${series.total}.`}
        >
          <defs>
            <linearGradient
              id="admin-sales-gradient"
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop offset="0%" stopColor="#1261ef" stopOpacity=".17" />
              <stop offset="100%" stopColor="#1261ef" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0, 1, 2, 3].map((index) => (
            <g key={index}>
              <line
                x1="60"
                x2="900"
                y1={28 + index * 56.7}
                y2={28 + index * 56.7}
                stroke="#e8edf5"
                strokeDasharray="5 7"
              />
              <text x="0" y={32 + index * 56.7} fill="#8a97ab" fontSize="11">
                {Math.round((ceiling * (1 - (index * 2) / 3)) / 1000)} bin ₺
              </text>
            </g>
          ))}
          <path
            d={`${line} L 900 113 L 60 113 Z`}
            fill="url(#admin-sales-gradient)"
          />
          <path d={line} fill="none" stroke="#1261ef" strokeWidth="3" />
          <line
            x1={selected.x}
            x2={selected.x}
            y1={selected.y}
            y2="113"
            stroke="#1261ef"
            strokeDasharray="3 4"
          />
          <g aria-hidden="true">
            <rect
              x={tooltipX}
              y={tooltipY}
              width="130"
              height="44"
              rx="7"
              fill="white"
              stroke="#e1e9f6"
            />
            <text
              x={tooltipX + 12}
              y={tooltipY + 16}
              fill="#8190a7"
              fontSize="10"
            >
              {series.labels[activeIndex]} · Satış geliri
            </text>
            <text
              x={tooltipX + 12}
              y={tooltipY + 33}
              fill="#1261ef"
              fontSize="12"
              fontWeight="700"
            >
              {money(rows[activeIndex].netCents)}
            </text>
          </g>
          <circle
            cx={selected.x}
            cy={selected.y}
            r="7"
            fill="#1261ef"
            stroke="white"
            strokeWidth="3"
          />
          {points.map((point, index) => (
            <g key={series.labels[index]}>
              <text
                x={point.x}
                y="228"
                textAnchor="middle"
                fill="#7d8ca1"
                fontSize="12"
              >
                {series.labels[index]}
              </text>
              <rect
                x={point.x - 45}
                y="15"
                width="90"
                height="190"
                fill="transparent"
                onPointerEnter={() => setActiveIndex(index)}
                onClick={() => setActiveIndex(index)}
              />
            </g>
          ))}
        </svg>
      </div>
      <div
        className="ad-chart-days"
        role="group"
        aria-label="Grafikte gün seçin"
      >
        {series.labels.map((label, index) => (
          <button
            key={label}
            aria-pressed={activeIndex === index}
            onFocus={() => setActiveIndex(index)}
            onClick={() => setActiveIndex(index)}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="ad-chart-selected" aria-live="polite">
        <span className="ad-chart-dot" />
        {series.labels[activeIndex]}{" "}
        <strong>{money(rows[activeIndex].netCents)}</strong> satış geliri
      </p>
      <div className="ad-chart-metrics">
        {[
          ["Toplam sipariş", series.orders],
          ["Ortalama sepet", series.average],
          ["Yeni müşteriler", "—"],
          ["Tekrar alışveriş", "—"],
        ].map(([label, value]) => (
          <div key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}
