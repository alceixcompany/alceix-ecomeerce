"use client";

import { ProgressiveImage as Image } from "@/components/catalog/progressive-image";
import "@/modules/commerce/commerce.css";
import { useState } from "react";
import type { StoreProduct } from "../data/stores";
const money = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  minimumFractionDigits: 2,
});
export function ProductDetail({
  product,
  storeName,
  onAdd,
  canPurchase,
}: {
  canPurchase?: boolean;
  product: StoreProduct;
  storeName: string;
  onAdd: (quantity: number, variant?: string) => void;
}) {
  const [quantity, setQuantity] = useState(1);
  const [variant, setVariant] = useState("");
  const selected = product.options?.find((o) => o.id === variant);
  const price = selected ? selected.priceCents / 100 : product.price;
  const [zoom, setZoom] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const images = product.images.length
    ? product.images
    : [{ src: product.image, alt: product.name }];
  function selectImage(index: number) {
    setActiveImage((index + images.length) % images.length);
    setZoom(false);
  }

  return (
    <div className="sf-detail-layout">
      <div
        className="sf-detail-gallery"
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") {
            event.preventDefault();
            selectImage(activeImage + 1);
          }
          if (event.key === "ArrowLeft") {
            event.preventDefault();
            selectImage(activeImage - 1);
          }
        }}
      >
        <button
          className={`sf-detail-photo${zoom ? " is-zoomed" : ""}`}
          type="button"
          aria-label={zoom ? "Ürün görselini küçült" : "Ürün görselini büyüt"}
          aria-pressed={zoom}
          onClick={() => setZoom(!zoom)}
        >
          <Image
            src={images[activeImage].src}
            alt={`${product.name}: ${images[activeImage].alt}`}
            width={800}
            height={1000}
            sizes="(min-width: 768px) 450px, 90vw"
          />
          <span>
            <span className="material-symbols-outlined" aria-hidden="true">
              {zoom ? "zoom_out" : "zoom_in"}
            </span>
            {zoom ? "Küçült" : "Yakından bak"}
          </span>
        </button>
        <div className="sf-gallery-controls">
          <button
            type="button"
            aria-label="Önceki ürün görseli"
            onClick={() => selectImage(activeImage - 1)}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              chevron_left
            </span>
          </button>
          <span aria-live="polite">
            {activeImage + 1} / {images.length}
          </span>
          <button
            type="button"
            aria-label="Sonraki ürün görseli"
            onClick={() => selectImage(activeImage + 1)}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              chevron_right
            </span>
          </button>
        </div>
        <div
          className="sf-gallery-thumbnails"
          role="group"
          aria-label="Ürün görselleri"
        >
          {images.map((image, index) => (
            <button
              key={image.src}
              type="button"
              aria-label={`${index + 1}. ürün görselini göster`}
              aria-pressed={index === activeImage}
              onClick={() => selectImage(index)}
            >
              <Image
                src={image.src}
                alt={image.alt}
                width={80}
                height={80}
                sizes="64px"
              />
            </button>
          ))}
        </div>
        <p>Görseli büyütmek için üzerine dokunun.</p>
      </div>
      <div className="sf-detail-body">
        <div className="sf-detail-store">
          <span className="material-symbols-outlined" aria-hidden="true">
            storefront
          </span>
          {storeName} seçkisi
        </div>
        <span className="sf-product-category">{product.category}</span>
        <h3>{product.name}</h3>
        <p className="sf-detail-description">{product.description}</p>
        <strong className="sf-detail-price">{money.format(price)}</strong>
        <span className="sf-detail-price-note">
          Fiyat ve stok sepete eklerken doğrulanır.
        </span>
        {product.variants?.length ? (
          <label className="cx-field">
            Varyant
            <select
              required
              value={variant}
              onChange={(e) => setVariant(e.target.value)}
            >
              <option value="">Seçin</option>
              {product.options?.length
                ? product.options.map((o) => (
                    <option key={o.id} value={o.id} disabled={o.stock === 0}>
                      {o.name} · {money.format(o.priceCents / 100)} ·{" "}
                      {o.stock === 0 ? "Tükendi" : `${o.stock} stok`}
                    </option>
                  ))
                : product.variants.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
            </select>
          </label>
        ) : null}
        <div className="sf-detail-buy">
          <div>
            <label htmlFor="detail-quantity">Adet</label>
            <div className="sf-detail-quantity">
              <button
                type="button"
                disabled={quantity === 1}
                aria-label="Ürün adedini azalt"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
              >
                −
              </button>
              <input
                id="detail-quantity"
                type="number"
                min={1}
                max={99}
                value={quantity}
                onChange={(event) =>
                  setQuantity(
                    Math.min(99, Math.max(1, Number(event.target.value) || 1)),
                  )
                }
              />
              <button
                type="button"
                disabled={quantity === 99}
                aria-label="Ürün adedini artır"
                onClick={() => setQuantity(Math.min(99, quantity + 1))}
              >
                +
              </button>
            </div>
          </div>
          <button
            className="sf-button"
            type="button"
            disabled={
              !canPurchase ||
              product.stock === 0 ||
              (!!product.variants?.length && !variant) ||
              selected?.stock === 0
            }
            onClick={() => onAdd(quantity, variant)}
          >
            Sepete Ekle{" "}
            <span className="material-symbols-outlined" aria-hidden="true">
              add_shopping_cart
            </span>
          </button>
        </div>
        <div className="sf-detail-subtotal">
          <span>{quantity} adet için ürünler toplamı</span>
          <strong>{money.format(price * quantity)}</strong>
        </div>
        <details className="sf-detail-info" open>
          <summary>
            Ürün bilgileri
            <span className="material-symbols-outlined" aria-hidden="true">
              expand_more
            </span>
          </summary>
          <dl>
            <div>
              <dt>Kategori</dt>
              <dd>{product.category}</dd>
            </div>
            <div>
              <dt>Ürün kodu</dt>
              <dd>{product.id.toUpperCase()}</dd>
            </div>
            <div>
              <dt>Mağaza</dt>
              <dd>{storeName}</dd>
            </div>
          </dl>
        </details>
        <details className="sf-detail-info">
          <summary>
            Teslimat ve iade
            <span className="material-symbols-outlined" aria-hidden="true">
              expand_more
            </span>
          </summary>
          <p>
            Teslimat ücreti ve geçerli sipariş koşulları ödeme hazırlığında
            doğrulanır.
          </p>
        </details>
        <p className="sf-detail-demo">
          <span className="material-symbols-outlined" aria-hidden="true">
            info
          </span>
          Sepet stok ayırmaz. Stok ve fiyat sipariş oluşturulurken sunucuda
          doğrulanır.
        </p>
      </div>
    </div>
  );
}
