"use client";
import { storeRoutes } from "@/config/store-routes";
import { errorMessage } from "@/lib/http";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AdminShell } from "../components/admin-shell";
import {
  OrderIcon as Icon,
  useOrderActions,
} from "../components/order-actions";
import { useOrderWorkspace } from "../hooks/order-workspace";
import type { AdminStore } from "../mocks/dashboard";
import "../orders.css";
import {
  orderSubtotal,
  orderTotal,
  paymentLabels,
  shipmentLabels,
} from "../utils/order";
import { productMoney as money } from "../utils/product";
export function OrderDetailScreen({
  store,
  orderId,
}: {
  store: AdminStore;
  orderId: string;
}) {
  const { orders, updateOrder, ready, pending, error, refresh } =
    useOrderWorkspace();
  const order = orders.find((order) => order.id === orderId);
  const [notice, setNotice] = useState("");
  const [note, setNote] = useState(order?.internalNote || "");
  const [noteDirty, setNoteDirty] = useState(false);
  useEffect(() => {
    if (!noteDirty) setNote(order?.internalNote || "");
  }, [order?.internalNote, noteDirty]);
  const { open, overlay } = useOrderActions(setNotice);
  if (!ready || !order)
    return (
      <AdminShell store={store} active="orders" onNotice={setNotice}>
        <p role={error ? "alert" : "status"}>
          {error || "Sipariş yükleniyor…"}
        </p>
        {error && <button onClick={refresh}>Yeniden Dene</button>}
      </AdminShell>
    );
  const stage =
    order.shipment === "delivered" ? 3 : order.shipment === "shipped" ? 2 : 1;
  return (
    <AdminShell
      store={store}
      active="orders"
      onNotice={setNotice}
      overlay={overlay}
    >
      <header className="ao-detail-heading">
        <div>
          <div>
            <Link href={storeRoutes.orders(store.slug)}>
              <Icon name="arrow_back" />
              Siparişler
            </Link>
            <h1>Sipariş #{order.id}</h1>
            <span
              className={`ao-status ${order.payment === "paid" ? "delivered" : "preparing"}`}
            >
              {paymentLabels[order.payment]}
            </span>
            <span className={`ao-status ${order.shipment}`}>
              {shipmentLabels[order.shipment]}
            </span>
          </div>
          <p>
            <Icon name="schedule" />
            {new Intl.DateTimeFormat("tr-TR", {
              dateStyle: "medium",
              timeStyle: "short",
              timeZone: "Europe/Istanbul",
            }).format(new Date(order.createdAt))}{" "}
            · {order.items.length} kalem /{" "}
            {order.items.reduce((sum, line) => sum + line.quantity, 0)} adet
          </p>
        </div>
        <div className="ao-detail-buttons">
          <Link
            className="ad-button"
            href={`/${store.slug}/admin/siparisler/${order.id}/islemler`}
          >
            Ödeme, kargo ve iade işlemleri
          </Link>
          <button
            className="ao-secondary"
            onClick={() => open("invoice", [order.id])}
          >
            <Icon name="receipt_long" />
            Fatura Görüntüle
          </button>
          <button
            className="ao-secondary"
            onClick={() => open("label", [order.id])}
          >
            <Icon name="print" />
            Barkod Bas (PDF)
          </button>
          <button
            className="ad-button"
            disabled={
              order.shipment === "delivered" || order.shipment === "cancelled"
            }
            onClick={() => open("advance", [order.id])}
          >
            <Icon name="check_circle" />
            {order.shipment === "shipped" ? "Teslimatı Tamamla" : "Kargoya Ver"}
          </button>
        </div>
      </header>
      <div className="ao-detail-layout">
        <div className="ao-detail-main">
          <section className="ad-card ao-detail-card">
            <div className="ao-section-title">
              <h2>
                <Icon name="shopping_bag" />
                Sipariş Edilen Ürünler
              </h2>
              <small>
                {order.items.length} kalem /{" "}
                {order.items.reduce((sum, line) => sum + line.quantity, 0)} adet
              </small>
            </div>
            {order.items.map((line) => (
              <div
                className="ao-detail-product"
                key={`${line.sku}:${line.variant}`}
              >
                <Image
                  src={
                    line.image.startsWith("/")
                      ? line.image
                      : `/dropshipping/${line.image}.jpg`
                  }
                  width={66}
                  height={70}
                  alt={line.name}
                />
                <div>
                  <h3>{line.name}</h3>
                  <p>
                    {line.variant} · SKU: {line.sku}
                  </p>
                  <small>
                    {money(line.unitCents)} × {line.quantity} adet
                  </small>
                </div>
                <strong>{money(line.unitCents * line.quantity)}</strong>
              </div>
            ))}
          </section>
          <section className="ad-card ao-detail-card">
            <div className="ao-section-title">
              <h2>
                <Icon name="local_shipping" />
                Kargo & Gönderim
              </h2>
              <span className="ad-pill blue">{order.carrier}</span>
            </div>
            <div className="ao-shipment-box">
              <div>
                <small>TAKİP NUMARASI</small>
                <strong>{order.tracking || "Henüz oluşturulmadı"}</strong>
                {order.tracking && (
                  <button
                    className="ao-icon-button"
                    aria-label="Takip kodunu kopyala"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(order.tracking);
                        setNotice("Demo takip kodu kopyalandı.");
                      } catch {
                        setNotice("Takip kodu kopyalanamadı.");
                      }
                    }}
                  >
                    <Icon name="content_copy" />
                  </button>
                )}
                <p>Gönderi entegrasyonu bekleniyor</p>
              </div>
              <button
                className="ao-secondary"
                onClick={() => open("label", [order.id])}
              >
                <Icon name="print" />
                Etiket Yazdır
              </button>
            </div>
            {order.shipment === "cancelled" ? (
              <p className="ao-error">
                Sipariş iptal edildi. Aktif gönderi bulunmuyor.
              </p>
            ) : (
              <>
                <ol className="ao-horizontal-timeline">
                  {[
                    "Sipariş Alındı",
                    "Paketleniyor / Hazırlanıyor",
                    "Kargoya Verildi",
                    "Teslim Edildi",
                  ].map((label, index) => (
                    <li key={label} className={index <= stage ? "is-done" : ""}>
                      {label}
                    </li>
                  ))}
                </ol>
                <div
                  className="ao-shipment-progress"
                  role="progressbar"
                  aria-label="Sipariş ilerlemesi"
                  aria-valuenow={Math.round((stage + 1) * 25)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <span style={{ width: `${(stage + 1) * 25}%` }} />
                </div>
                <button
                  className="ao-text-button"
                  onClick={() => open("tracking", [order.id])}
                >
                  Gönderi Takibini Aç <Icon name="arrow_forward" />
                </button>
              </>
            )}
          </section>
          <section className="ad-card ao-detail-card">
            <div className="ao-section-title">
              <h2>
                <Icon name="payments" />
                Ödeme & Fatura Özeti
              </h2>
              <button
                className="ao-text-button"
                onClick={() => open("invoice", [order.id])}
              >
                <Icon name="download" />
                PDF Önizleme
              </button>
            </div>
            <dl className="ao-payment-summary">
              <div>
                <dt>Ara Toplam</dt>
                <dd>{money(orderSubtotal(order))}</dd>
              </div>
              <div>
                <dt>İndirim</dt>
                <dd className="ao-green">−{money(order.discountCents)}</dd>
              </div>
              <div>
                <dt>Kargo Ücreti ({order.carrier})</dt>
                <dd>
                  {order.shippingCents
                    ? money(order.shippingCents)
                    : "Henüz hesaplanmadı"}
                </dd>
              </div>
              <div className="ao-total">
                <dt>Genel Toplam</dt>
                <dd>{money(orderTotal(order))}</dd>
              </div>
            </dl>
            <div className="ao-payment-note">
              <span>{paymentLabels[order.payment]}</span>
              <span>Gerçek sipariş · Mali belge kesilmedi</span>
            </div>
          </section>
          {order.request && (
            <section className="ad-card ao-detail-card">
              <div className="ao-section-title">
                <h2>
                  <Icon name="assignment_return" />
                  İade & Değişim
                </h2>
                <span className="ao-status request">
                  {order.request.status === "pending"
                    ? "İnceleme Bekliyor"
                    : order.request.status === "approved"
                      ? "Onaylandı"
                      : "Reddedildi"}
                </span>
              </div>
              <p>{order.request.reason}</p>
              <button
                className="ad-button"
                onClick={() => open("request", [order.id])}
              >
                Talebi İncele
              </button>
            </section>
          )}
        </div>
        <aside className="ao-detail-aside">
          <section className="ad-card ao-detail-card">
            <div className="ao-section-title">
              <h2>
                <Icon name="person" />
                Müşteri
              </h2>
              <span className="ad-pill amber">Sipariş alıcısı</span>
            </div>
            <button
              className="ao-customer-button"
              onClick={() => open("customer", [order.id])}
            >
              <span className="ao-customer-avatar">
                {order.customer
                  .split(" ")
                  .map((part) => part[0])
                  .slice(0, 2)
                  .join("")}
              </span>
              <span>
                <strong>{order.customer}</strong>
                <small>{order.email}</small>
                <small>{order.phone}</small>
              </span>
              <Icon name="open_in_new" />
            </button>
          </section>
          <section className="ad-card ao-detail-card">
            <div className="ao-section-title">
              <h2>
                <Icon name="location_on" />
                Teslimat & Adres
              </h2>
              <button
                className="ao-text-button"
                disabled={order.shipment !== "preparing"}
                onClick={() => open("address", [order.id])}
              >
                Düzenle
              </button>
            </div>
            <small className="ao-address-label">TESLİMAT ADRESİ</small>
            <div className="ao-address">
              {order.address}
              <strong>{order.city} / Türkiye</strong>
            </div>
            <small className="ao-address-label">FATURA BİLGİLERİ</small>
            <div className="ao-address">
              Bireysel / Aynı Adres
              <p>Gerçek vergi veya kimlik bilgisi tutulmaz.</p>
            </div>
            {order.shipment !== "preparing" && (
              <small className="ao-muted">
                Gönderi başladıktan sonra adres düzenlenemez.
              </small>
            )}
          </section>
          <section className="ad-card ao-detail-card">
            <div className="ao-section-title">
              <h2>
                <Icon name="chat" />
                Müşteri Notu
              </h2>
            </div>
            <blockquote>
              {order.customerNote || "Müşteri notu bulunmuyor."}
            </blockquote>
            <form
              inert={pending}
              onSubmit={async (event) => {
                event.preventDefault();
                try {
                  await updateOrder(order.id, (current) => ({
                    ...current,
                    internalNote: note.trim(),
                  }));
                  setNoteDirty(false);
                  setNotice("Dahili not kaydedildi.");
                } catch (error) {
                  setNotice(errorMessage(error));
                }
              }}
            >
              <label htmlFor="order-internal-note">Dahili Mağaza Notu</label>
              <textarea
                id="order-internal-note"
                disabled={order.shipment !== "preparing"}
                maxLength={500}
                value={note}
                onChange={(event) => {
                  setNote(event.target.value);
                  setNoteDirty(true);
                }}
                placeholder="Paketleme ekibi için not…"
              />
              <button
                className="ao-secondary"
                type="submit"
                disabled={order.shipment !== "preparing"}
              >
                Notu Kaydet
              </button>
            </form>
          </section>
          <section className="ad-card ao-detail-card ao-danger-zone">
            <h2>Sipariş İşlemleri</h2>
            <p>İptal işlemi yalnızca hazırlanan siparişlerde kullanılabilir.</p>
            <button
              className="ao-danger"
              disabled={order.shipment !== "preparing"}
              onClick={() => open("cancel", [order.id])}
            >
              Siparişi İptal Et
            </button>
          </section>
        </aside>
      </div>
      <p className="ao-demo-footer">
        Sipariş ve notlar sunucuda saklanır. Ödeme bekleyen rezervasyon 30
        dakika geçerlidir. Ödeme, kargo ve iade işlemleri bölümünden güncel
        durumu takip edebilirsiniz.
      </p>
      {notice && (
        <div className="ad-notice" role="status">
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
