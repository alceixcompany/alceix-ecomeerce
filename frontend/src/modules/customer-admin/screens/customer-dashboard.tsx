"use client";
import { storeRoutes } from "@/config/store-routes";
import { money } from "@/modules/commerce/format";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { AdminShell } from "../components/admin-shell";
import { SalesChart } from "../components/sales-chart";
import "../customer-admin.css";
import { operations, type OperationId } from "../mocks/dashboard";
import type { AdminStore, DashboardSummary } from "../types/store";
function Icon({ name }: { name: string }) {
  return (
    <span className="material-symbols-outlined" aria-hidden="true">
      {name}
    </span>
  );
}
export function CustomerDashboard({
  store,
  summary,
}: {
  store: AdminStore;
  summary: DashboardSummary;
}) {
  const router = useRouter();
  const [selected] = useState<OperationId>("profile");
  const [notice, setNotice] = useState("");
  const storeName = store.name;
  const dialog = useRef<HTMLDialogElement>(null);
  const selectedOperation = operations.find((item) => item.id === selected)!;
  function open(id: OperationId) {
    const destinations = {
      profile: storeRoutes.settings(store.slug),
      studio: storeRoutes.studio(store.slug),
      finance: storeRoutes.finance(store.slug),
      orders: storeRoutes.orders(store.slug),
      supplier: storeRoutes.suppliers(store.slug),
      support: storeRoutes.support(store.slug),
    };
    router.push(destinations[id]);
  }
  function close() {
    dialog.current?.close();
  }
  const stats = [
    {
      label: "Kullanılabilir bakiye",
      value: summary.finance ? money(summary.finance.availableCents) : "—",
      icon: "account_balance_wallet",
      badge: "Gerçek cüzdan",
      tone: "green",
      note: "Muhasebe hareketlerinden türetilir",
      action: "Finans Detayları",
      id: "finance" as const,
    },
    {
      label: "Aktif siparişler",
      value: String(summary.orders.pending),
      icon: "local_shipping",
      badge: "Ödeme bekliyor",
      tone: "blue",
      note: `${summary.orders.total} toplam sipariş · ${summary.orders.cancelled} iptal`,
      action: "Siparişleri Gör",
      id: "orders" as const,
    },
    {
      label: "Ürün & envanter",
      value: `${summary.inventory.live} Aktif Ürün`,
      icon: "checkroom",
      badge: `${summary.inventory.critical} kritik stok`,
      tone: "red",
      note: `${summary.inventory.all} toplam ürün · ${summary.inventory.categories} kategori`,
      action: "+ Hızlı Ürün Ekle",
      id: "studio" as const,
    },
    {
      label: "Müşteri portföyü",
      value: String(summary.customers.total),
      icon: "groups",
      badge: "CRM kayıtları",
      tone: "green",
      note: "Mağazanıza kayıtlı müşteri profilleri",
      action: "Müşterileri Gör",
      id: "support" as const,
    },
  ];
  const progress = Math.round(
    ([
      summary.setup.profile,
      summary.setup.products,
      summary.setup.salesOpen,
    ].filter(Boolean).length /
      3) *
      100,
  );
  return (
    <AdminShell
      store={store}
      storeName={storeName}
      active="dashboard"
      onOperation={open}
      onNotice={setNotice}
      overlay={
        <dialog
          ref={dialog}
          className="ad-dialog"
          aria-labelledby="admin-dialog-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <div className="ad-dialog-heading">
            <span className="ad-icon-box blue">
              <Icon name={selectedOperation.icon} />
            </span>
            <button autoFocus aria-label="Pencereyi kapat" onClick={close}>
              <Icon name="close" />
            </button>
          </div>
          <h2 id="admin-dialog-title">{selectedOperation.title}</h2>
          <p>{selectedOperation.description}</p>
          <span className="ad-demo-note">
            Bu operasyon modülü henüz etkin değildir.
          </span>
          <>
            <div className="ad-dialog-list">
              {[
                ["Hizmet durumu", "Henüz etkin değil"],
                [
                  "Sonraki adım",
                  "İlgili servis ve yönetim ekranı geliştirilecek",
                ],
              ].map(([label, value]) => (
                <div key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
            <button className="ad-button" onClick={close}>
              Genel Bakışa Dön <Icon name="arrow_forward" />
            </button>
          </>
        </dialog>
      }
    >
      {/* Dashboard overview */}
      <section className="ad-card ad-store-heading">
        <div className="ad-store-identity">
          <span className="ad-store-avatar">
            {store.initials}
            <i>
              <Icon name="check" />
            </i>
          </span>
          <div>
            <div className="ad-store-title">
              <h1>{storeName}</h1>
              <span className="ad-pill blue">Mağaza</span>
              <span className="ad-pill green">
                {store.isOpen && store.mode === "normal"
                  ? "Açık · satışta"
                  : "Satış kapalı"}
              </span>
            </div>
            <div className="ad-store-links">
              <span>alceix.com/{store.slug}</span>
              <Link href={storeRoutes.storefront(store.storefrontSlug)}>
                Vitrini Aç <Icon name="open_in_new" />
              </Link>
            </div>
          </div>
        </div>
        <div className="ad-heading-actions">
          <button className="ad-button" onClick={() => open("studio")}>
            <Icon name="add_circle" />
            Yeni İşlem Başlat
          </button>
          <button
            className="ad-button light"
            onClick={() =>
              document
                .getElementById("admin-sales")
                ?.scrollIntoView({ behavior: "smooth" })
            }
          >
            <Icon name="monitoring" />
            Günlük Rapor
          </button>
        </div>
      </section>
      <section className="ad-card ad-wizard">
        <div className="ad-section-heading">
          <div>
            <h2>
              <Icon name="rocket_launch" />
              Mağaza Büyüme & Operasyon Sihirbazı
            </h2>
            <p>
              Mağaza profilinizi ve ürünlerinizi tamamlayarak satışa hazırlanın.
            </p>
          </div>
          <div className="ad-wizard-progress-label">
            <span>
              Tamamlanma düzeyi<strong>%{progress} temel kurulum</strong>
            </span>
            <button className="ad-button" onClick={() => open("supplier")}>
              Adımı İncele <Icon name="arrow_forward" />
            </button>
          </div>
        </div>
        <div
          className="ad-progress"
          role="progressbar"
          aria-label="Mağaza kurulum ilerlemesi"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <span style={{ width: `${progress}%` }} />
        </div>
        <div className="ad-steps">
          {[
            {
              title: "Mağaza Profili",
              text: "Mağaza kimliği ve iletişim bilgileri",
              status: summary.setup.profile ? "Tamamlandı" : "Eksik",
              id: "profile" as const,
            },
            {
              title: "Ödeme & Cüzdan",
              text: "Banka ve hakediş işlemlerini inceleyin",
              status: "Bekliyor",
              id: "finance" as const,
            },
            {
              title: "Ürün & Varyant",
              text: `${summary.inventory.all} ürün, ${summary.inventory.critical} kritik stok`,
              status: summary.setup.products ? "Hazır" : "Eksik",
              id: "studio" as const,
            },
            {
              title: "Tedarikçi & Kargo",
              text: "API ve gönderi ayarları",
              status: "Sırada",
              id: "supplier" as const,
            },
            {
              title: "İlk Kampanya",
              text: "Müşterilerinize ulaşın",
              status: "Bekliyor",
              id: "support" as const,
            },
          ].map((step, index) => (
            <button
              key={step.title}
              className={`ad-step ${step.status === "Tamamlandı" || step.status === "Hazır" ? "complete" : "pending"}`}
              onClick={() => open(step.id)}
            >
              <div>
                <span className="ad-step-number">
                  {step.status === "Tamamlandı" || step.status === "Hazır" ? (
                    <Icon name="check" />
                  ) : (
                    index + 1
                  )}
                </span>
                <small>{step.status}</small>
              </div>
              <strong>
                {index + 1}. {step.title}
              </strong>
              <p>{step.text}</p>
            </button>
          ))}
        </div>
      </section>
      <div id="admin-sales">
        <SalesChart slug={store.slug} />
      </div>
      <section className="ad-stats" aria-label="Mağaza özeti">
        {stats.map((stat) => (
          <article className="ad-card ad-stat" key={stat.id}>
            <div className="ad-stat-top">
              <span className={`ad-icon-box ${stat.tone}`}>
                <Icon name={stat.icon} />
              </span>
              <span className={`ad-pill ${stat.tone}`}>{stat.badge}</span>
            </div>
            <span className="ad-stat-label">{stat.label}</span>
            <strong className="ad-stat-value">{stat.value}</strong>
            <p>{stat.note}</p>
            <button
              className="ad-card-action"
              onClick={() =>
                stat.label === "Müşteri portföyü"
                  ? router.push(storeRoutes.customers(store.slug))
                  : open(stat.id)
              }
            >
              {stat.action}
              <Icon name="chevron_right" />
            </button>
          </article>
        ))}
      </section>
      <section className="ad-operations">
        <div className="ad-section-heading">
          <div>
            <h2>Odaklı Operasyon Merkezleri</h2>
            <p>İhtiyacınız olan tüm araçlar, aynı çalışma alanında.</p>
          </div>
          <span>6 yönetim modülü</span>
        </div>
        <div className="ad-operation-grid">
          {operations.map((operation) => (
            <article className="ad-card ad-operation" key={operation.id}>
              <div className="ad-operation-top">
                <span className="ad-icon-box blue">
                  <Icon name={operation.icon} />
                </span>
                <span className={`ad-pill ${operation.tone}`}>
                  {operation.id === "support"
                    ? "Talep yönetimi hazır"
                    : operation.status}
                </span>
              </div>
              <h3>{operation.title}</h3>
              <p>{operation.description}</p>
              <button
                className="ad-card-action"
                onClick={() => open(operation.id)}
              >
                {operation.action}
                <Icon name="open_in_new" />
              </button>
            </article>
          ))}
        </div>
      </section>
      <section className="ad-help">
        <span className="ad-icon-box solid">
          <Icon name="lightbulb" />
        </span>
        <div>
          <h2>İlk satıştan büyümeye, her adımda yanınızdayız.</h2>
          <p>
            Mağazanızı yönetin, müşterilerinizi tanıyın ve bir sonraki adımınızı
            planlayın.
          </p>
        </div>
        <button onClick={() => open("support")}>
          Yardım Al <Icon name="arrow_forward" />
        </button>
      </section>
      <footer className="ad-footer">
        <span>© Alceix · Mağaza yönetimi</span>
        <span>Mağaza yönetim paneli</span>
      </footer>
      {notice && (
        <div role="status" className="ad-notice">
          <Icon name="info" />
          <span>{notice}</span>
          <button aria-label="Bildirimi kapat" onClick={() => setNotice("")}>
            <Icon name="close" />
          </button>
        </div>
      )}
    </AdminShell>
  );
}
