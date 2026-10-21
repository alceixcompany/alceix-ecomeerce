"use client";
import { errorMessage } from "@/lib/http";
import Image from "next/image";
import { useEffect, useRef, useState, type RefObject } from "react";
import { addCategory, uploadMedia } from "../services/admin-api";
import type { AdminProduct, ProductDraft } from "../types/product";
import {
  newProductDraft,
  parsePrice,
  productMoney,
  productValidation,
} from "../utils/product";
function Icon({ name }: { name: string }) {
  return (
    <span className="material-symbols-outlined" aria-hidden="true">
      {name}
    </span>
  );
}
export function ProductEditor({
  dialogRef,
  initial,
  categories,
  storeSlug,
  onSave,
}: {
  dialogRef: RefObject<HTMLDialogElement | null>;
  initial?: AdminProduct;
  categories: string[];
  storeSlug: string;
  onSave: (product: AdminProduct) => Promise<string | undefined>;
}) {
  const [draft, setDraft] = useState(() => newProductDraft(initial));
  const [step, setStep] = useState(1);
  const [isCloseConfirm, setIsCloseConfirm] = useState(false);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingImages, setIsLoadingImages] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [extraCategories, setExtraCategories] = useState<string[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    dialogRef.current?.showModal();
  }, [dialogRef]);
  function update<K extends keyof ProductDraft>(
    key: K,
    value: ProductDraft[K],
  ) {
    setDraft((current) => ({ ...current, [key]: value }));
    setError("");
  }
  const price = parsePrice(draft.price) || 0,
    cost = parsePrice(draft.cost) || 0;
  const margin = price ? Math.round(((price - cost) / price) * 100) : 0;
  async function addImages(files: File[]) {
    if (!files.length) return;
    if (files.length + draft.images.length > 6) {
      setError("En fazla 6 görsel ekleyebilirsiniz.");
      return;
    }
    if (
      files.some(
        (file) =>
          !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
          file.size > 15 * 1024 * 1024,
      )
    ) {
      setError("PNG, JPG veya WebP seçin. Her görsel en fazla 15 MB olabilir.");
      return;
    }
    setIsLoadingImages(true);
    setError("");
    try {
      const images: string[] = [];
      for (const file of files)
        images.push((await uploadMedia(storeSlug, file, "product")).url);
      setDraft((current) => ({
        ...current,
        images: [...current.images, ...images].slice(0, 6),
      }));
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setIsLoadingImages(false);
    }
  }
  function requestClose() {
    if (isSaving || isLoadingImages) return;
    if (JSON.stringify(draft) !== JSON.stringify(newProductDraft(initial)))
      setIsCloseConfirm(true);
    else dialogRef.current?.close();
  }
  function next() {
    const issue = productValidation(draft, step);
    if (issue) {
      setError(issue);
      return;
    }
    setStep(step + 1);
    setError("");
  }
  async function save(asDraft: boolean) {
    if (isSaving || isLoadingImages) return;
    if (!draft.name.trim()) {
      setError("Ürün adını yazın.");
      setStep(1);
      return;
    }
    if (!asDraft) {
      for (const index of [1, 2]) {
        const issue = productValidation(draft, index);
        if (issue) {
          setError(issue);
          setStep(index);
          return;
        }
      }
    }
    const id = initial?.id || crypto.randomUUID();
    const product: AdminProduct = {
      ...(initial?.options ? { options: initial.options } : {}),
      id,
      version: initial?.version,
      createdAt: initial?.createdAt || new Date().toISOString(),
      name: draft.name.trim(),
      category: draft.category.trim(),
      description: draft.description.trim(),
      sku: draft.sku.trim() || `ALC-${id.slice(0, 8).toUpperCase()}`,
      barcode: draft.barcode.trim(),
      priceCents: parsePrice(draft.price) || 0,
      costCents: parsePrice(draft.cost) || 0,
      stock: /^\d{1,7}$/.test(draft.stock) ? Number(draft.stock) : 0,
      variants: [
        ...new Set(
          draft.variants
            .split(",")
            .map((value) => value.trim())
            .filter(Boolean),
        ),
      ],
      images: draft.images,
      status: asDraft ? "draft" : draft.status,
      model: draft.model,
      seoTitle: draft.seoTitle.trim() || draft.name.trim(),
      seoDescription:
        draft.seoDescription.trim() || draft.description.trim().slice(0, 160),
    };
    setIsSaving(true);
    try {
      const issue = await onSave(product);
      if (issue) {
        setError(issue);
        return;
      }
      dialogRef.current?.close();
    } finally {
      setIsSaving(false);
    }
  }
  return (
    <dialog
      ref={dialogRef}
      className="ap-editor"
      aria-labelledby="product-editor-title"
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (step < 3) next();
          else save(false);
        }}
      >
        <header className="ap-editor-header">
          <div>
            <h2 id="product-editor-title">
              <Icon name="add_box" />
              {initial ? "Ürünü Düzenle" : "Yeni Ürün Ekle"}
              <span>Ürün kaydı</span>
            </h2>
            <p>Ürününüzü 3 kolay adımda vitrininiz için hazırlayın.</p>
          </div>
          <button
            autoFocus
            type="button"
            aria-label="Ürün penceresini kapat"
            className="ap-close"
            onClick={requestClose}
          >
            <Icon name="close" />
          </button>
        </header>
        <ol className="ap-editor-steps">
          {[
            "Temel Bilgi & Görseller",
            "Fiyat, Stok & Varyantlar",
            "Vitrin & SEO Önizleme",
          ].map((label, index) => (
            <li
              key={label}
              className={
                step === index + 1
                  ? "is-active"
                  : step > index + 1
                    ? "is-complete"
                    : ""
              }
            >
              <span>
                {step > index + 1 ? <Icon name="check" /> : index + 1}
              </span>
              <div>
                <strong>{label}</strong>
                <small>
                  {step === index + 1
                    ? "Aktif aşama"
                    : step > index + 1
                      ? "Tamamlandı"
                      : "Sonraki adım"}
                </small>
              </div>
            </li>
          ))}
        </ol>
        {isCloseConfirm && (
          <div className="ap-close-confirm" role="alert">
            <span>Kaydedilmemiş değişiklikleriniz var.</span>
            <button type="button" onClick={() => setIsCloseConfirm(false)}>
              Düzenlemeye Devam Et
            </button>
            <button type="button" onClick={() => dialogRef.current?.close()}>
              Kaydetmeden Kapat
            </button>
          </div>
        )}
        <div className="ap-editor-body" inert={isSaving || isLoadingImages}>
          <div className="ap-editor-fields">
            {step === 1 ? (
              <>
                <div className="ap-field">
                  <div className="ap-label-row">
                    <label htmlFor="product-name">
                      Ürün Adı <b>*</b>
                    </label>
                    <small>{draft.name.length}/120</small>
                  </div>
                  <input
                    id="product-name"
                    value={draft.name}
                    maxLength={120}
                    placeholder="Örn. Premium Oversize Triko Hırka"
                    onChange={(event) => update("name", event.target.value)}
                  />
                </div>
                <div className="ap-field">
                  <div className="ap-label-row">
                    <label htmlFor="product-category">
                      Kategori Seçimi <b>*</b>
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsCategoryOpen(!isCategoryOpen)}
                    >
                      + Hızlı Kategori Ekle
                    </button>
                  </div>
                  <select
                    id="product-category"
                    value={draft.category}
                    onChange={(event) => update("category", event.target.value)}
                  >
                    {[
                      ...new Set([
                        ...categories,
                        ...extraCategories,
                        draft.category,
                      ]),
                    ].map((category) => (
                      <option key={category}>{category}</option>
                    ))}
                  </select>
                  {isCategoryOpen && (
                    <div className="ap-new-category">
                      <input
                        aria-label="Yeni kategori adı"
                        placeholder="Kategori adı"
                        maxLength={40}
                        value={newCategory}
                        onChange={(event) => setNewCategory(event.target.value)}
                      />
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={async () => {
                          if (newCategory.trim()) {
                            setIsSaving(true);
                            try {
                              const category = await addCategory(
                                storeSlug,
                                newCategory.trim(),
                              );
                              setExtraCategories((current) => [
                                ...current,
                                category.name,
                              ]);
                              update("category", category.name);
                              setNewCategory("");
                              setIsCategoryOpen(false);
                            } catch (error) {
                              setError(errorMessage(error));
                            } finally {
                              setIsSaving(false);
                            }
                          }
                        }}
                      >
                        Ekle
                      </button>
                    </div>
                  )}
                </div>
                <div className="ap-field">
                  <div className="ap-label-row">
                    <label htmlFor="product-description">
                      Kısa Açıklama & Hikâye
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        update(
                          "description",
                          `${draft.name || "Bu ürün"}, gündelik hayatınıza eşlik eden sade tasarımı ve özenle seçilmiş malzemeleriyle koleksiyonumuzda yerini alıyor.`,
                        )
                      }
                    >
                      <Icon name="auto_awesome" />
                      Örnek Açıklama Yaz
                    </button>
                  </div>
                  <textarea
                    id="product-description"
                    rows={4}
                    maxLength={2000}
                    value={draft.description}
                    placeholder="Malzemeyi, kullanım alanını ve ürünün hikâyesini anlatın."
                    onChange={(event) =>
                      update("description", event.target.value)
                    }
                  />
                </div>
                <div className="ap-two-fields">
                  <div className="ap-field">
                    <label htmlFor="product-sku">SKU / Stok Kodu</label>
                    <input
                      id="product-sku"
                      value={draft.sku}
                      maxLength={50}
                      placeholder="Örn. HR-TRK-982"
                      onChange={(event) => update("sku", event.target.value)}
                    />
                  </div>
                  <div className="ap-field">
                    <label htmlFor="product-barcode">EAN / Barkod</label>
                    <input
                      id="product-barcode"
                      inputMode="numeric"
                      value={draft.barcode}
                      maxLength={14}
                      placeholder="8–14 haneli barkod"
                      onChange={(event) =>
                        update("barcode", event.target.value)
                      }
                    />
                  </div>
                </div>
                <fieldset className="ap-model">
                  <legend>Tedarik & Üretim Modeli</legend>
                  {[
                    {
                      value: "own",
                      label: "Kendi Stoğum / Atölye",
                      text: "Fiziksel stok ve envanter takibi",
                      icon: "inventory",
                    },
                    {
                      value: "supplier",
                      label: "Tedarikçi API & B2B",
                      text: "Bağlantı kurulunca stok senkronizasyonu",
                      icon: "hub",
                    },
                  ].map((model) => (
                    <label
                      key={model.value}
                      className={draft.model === model.value ? "is-active" : ""}
                    >
                      <input
                        type="radio"
                        name="product-model"
                        checked={draft.model === model.value}
                        onChange={() =>
                          update("model", model.value as "own" | "supplier")
                        }
                      />
                      <span>
                        <Icon name={model.icon} />
                        <strong>{model.label}</strong>
                        <small>{model.text}</small>
                      </span>
                    </label>
                  ))}
                </fieldset>
              </>
            ) : step === 2 ? (
              <>
                <div className="ap-step-title">
                  <h3>Fiyat ve stok bilgileri</h3>
                  <p>
                    Fiyatları TL olarak girin. Maliyet hesabı kargo, vergi ve
                    komisyonu içermez.
                  </p>
                </div>
                <div className="ap-two-fields">
                  <div className="ap-field">
                    <label htmlFor="product-price">
                      Satış Fiyatı (TL) <b>*</b>
                    </label>
                    <input
                      id="product-price"
                      disabled={!!initial?.options?.length}
                      inputMode="decimal"
                      value={draft.price}
                      placeholder="890,00"
                      onChange={(event) => update("price", event.target.value)}
                    />
                  </div>
                  <div className="ap-field">
                    <label htmlFor="product-cost">Tahmini Maliyet (TL)</label>
                    <input
                      id="product-cost"
                      inputMode="decimal"
                      value={draft.cost}
                      placeholder="280,00"
                      onChange={(event) => update("cost", event.target.value)}
                    />
                  </div>
                </div>
                <div className="ap-field">
                  <label htmlFor="product-stock">
                    Toplam Stok Adedi <b>*</b>
                  </label>
                  <input
                    id="product-stock"
                    disabled={!!initial?.options?.length}
                    inputMode="numeric"
                    value={draft.stock}
                    onChange={(event) => update("stock", event.target.value)}
                  />
                </div>
                <div className="ap-field">
                  <label htmlFor="product-variants">Varyant Seçenekleri</label>
                  <input
                    id="product-variants"
                    disabled={!!initial?.options?.length}
                    value={draft.variants}
                    maxLength={200}
                    placeholder="S, M, L, XL"
                    onChange={(event) => update("variants", event.target.value)}
                  />
                  <small>
                    Seçenekleri virgülle ayırın. Stok adedi tüm ürünün
                    toplamıdır.
                  </small>
                </div>
                <div className="ap-variant-chips">
                  {draft.variants
                    .split(",")
                    .map((value) => value.trim())
                    .filter(Boolean)
                    .map((value, index) => (
                      <span key={`${value}-${index}`}>{value}</span>
                    ))}
                </div>
                <div className="ap-info-note">
                  {initial?.options?.length && (
                    <p>
                      Bu ürünün varyant fiyat ve stoklarını Varyant ve Stok
                      ekranından yönetin. Bu form varyant kimliklerini korur.
                    </p>
                  )}
                  <Icon name="info" />
                  Tedarik modeli kaydedilir. Otomatik tedarikçi bağlantısı henüz
                  kurulmaz.
                </div>
              </>
            ) : (
              <>
                <div className="ap-step-title">
                  <h3>Vitrin & SEO Önizleme</h3>
                  <p>Ürününüzün bilgilerini son kez kontrol edin.</p>
                </div>
                <div className="ap-confirm-product">
                  {draft.images[0] && (
                    <Image
                      src={draft.images[0]}
                      alt={draft.name}
                      width={120}
                      height={120}
                      unoptimized={draft.images[0].startsWith("data:")}
                    />
                  )}
                  <div>
                    <span>{draft.category}</span>
                    <h3>{draft.name}</h3>
                    <strong>{productMoney(price)}</strong>
                    <p>
                      {draft.stock} adet ·{" "}
                      {draft.status === "live" ? "Satışta" : "Taslak"}
                    </p>
                  </div>
                </div>
                <div className="ap-field">
                  <label htmlFor="product-seo-title">
                    Arama Motoru Başlığı
                  </label>
                  <input
                    id="product-seo-title"
                    maxLength={70}
                    value={draft.seoTitle}
                    placeholder={draft.name}
                    onChange={(event) => update("seoTitle", event.target.value)}
                  />
                </div>
                <div className="ap-field">
                  <label htmlFor="product-seo-description">
                    Meta Açıklaması
                  </label>
                  <textarea
                    id="product-seo-description"
                    maxLength={160}
                    rows={3}
                    value={draft.seoDescription}
                    placeholder={draft.description.slice(0, 160)}
                    onChange={(event) =>
                      update("seoDescription", event.target.value)
                    }
                  />
                </div>
                <div className="ap-info-note">
                  <Icon name="science" />
                  Ürün mağazanıza kaydedilir. Satışa açılan ürünler vitrinde
                  görünür.
                </div>
              </>
            )}
          </div>
          <aside className="ap-editor-aside">
            <section className="ap-image-card">
              <div className="ap-label-row">
                <strong>
                  Ürün Görselleri <small>({draft.images.length}/6)</small>
                </strong>
                <small>1200 × 1600 px önerilir</small>
              </div>
              <button
                className="ap-dropzone"
                type="button"
                disabled={isLoadingImages}
                onClick={() => fileInput.current?.click()}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  void addImages(Array.from(event.dataTransfer.files));
                }}
              >
                <Icon name="cloud_upload" />
                <strong>
                  {isLoadingImages
                    ? "Görseller okunuyor…"
                    : "Görselleri sürükleyin veya dosya seçin"}
                </strong>
                <small>PNG, JPG, WebP · En fazla 15 MB / görsel</small>
              </button>
              <input
                ref={fileInput}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                multiple
                className="ap-file-input"
                aria-label="Ürün görsellerini yükle"
                onChange={(event) => {
                  void addImages(Array.from(event.target.files || []));
                  event.target.value = "";
                }}
              />
              <div className="ap-image-grid">
                {draft.images.map((image, index) => (
                  <div key={`${image.slice(-30)}-${index}`}>
                    <button
                      type="button"
                      title="Kapak görseli yap"
                      aria-label={`${index + 1}. görseli kapak yap`}
                      onClick={() =>
                        update("images", [
                          image,
                          ...draft.images.filter(
                            (_, position) => position !== index,
                          ),
                        ])
                      }
                    >
                      <Image
                        src={image}
                        alt={`${draft.name || "Ürün"} görseli ${index + 1}`}
                        width={150}
                        height={180}
                        unoptimized={image.startsWith("data:")}
                      />
                      {index === 0 && <span>Kapak</span>}
                    </button>
                    <button
                      type="button"
                      className="ap-image-remove"
                      aria-label={`${index + 1}. görseli kaldır`}
                      onClick={() =>
                        update(
                          "images",
                          draft.images.filter(
                            (_, position) => position !== index,
                          ),
                        )
                      }
                    >
                      <Icon name="close" />
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                className="ap-sample-images"
                onClick={() =>
                  update("images", [
                    "/dropshipping/cardigan.jpg",
                    "/storefront/gallery/cardigan-alternate.png",
                  ])
                }
              >
                <Icon name="photo_library" />
                Örnek Görselleri Kullan
              </button>
            </section>
            <section className="ap-publish-card">
              <span className="ad-icon-box green">
                <Icon name="storefront" />
              </span>
              <div>
                <strong>Vitrinde Satışa Aç</strong>
                <small>Satış durumunu belirler</small>
              </div>
              <button
                type="button"
                className="as-switch"
                role="switch"
                aria-label="Ürünü demo listede satışa aç"
                aria-checked={draft.status === "live"}
                onClick={() =>
                  update("status", draft.status === "live" ? "draft" : "live")
                }
              >
                <span />
              </button>
            </section>
            <section className="ap-profit-card">
              <div>
                <h3>FİYAT & KAZANÇ ÖNİZLEMESİ</h3>
                <span>%{margin} brüt marj</span>
              </div>
              <div className="ap-profit-numbers">
                <p>
                  Satış Fiyatı<strong>{productMoney(price)}</strong>
                </p>
                <p>
                  Tahmini Maliyet<strong>{productMoney(cost)}</strong>
                </p>
              </div>
              <p className="ap-profit-total">
                Fiyat − Maliyet<strong>{productMoney(price - cost)}</strong>
              </p>
              <small>Vergi, kargo ve komisyon dahil değildir.</small>
            </section>
          </aside>
        </div>
        {error && (
          <p className="ap-editor-error" role="alert">
            {error}
          </p>
        )}
        <footer className="ap-editor-footer">
          <button
            type="button"
            className="ap-secondary"
            disabled={isSaving || isLoadingImages}
            onClick={() => save(true)}
          >
            <Icon name="save" />
            Taslak Olarak Kaydet
          </button>
          <div>
            {step > 1 && (
              <button
                type="button"
                className="ap-secondary"
                onClick={() => {
                  setStep(step - 1);
                  setError("");
                }}
              >
                Geri
              </button>
            )}
            <button type="button" className="ap-cancel" onClick={requestClose}>
              Vazgeç
            </button>
            <button
              type="submit"
              disabled={isSaving || isLoadingImages}
              className="ad-button"
            >
              {step === 1
                ? "Devam Et: Fiyat & Varyantlar"
                : step === 2
                  ? "Devam Et: Vitrin Önizleme"
                  : initial
                    ? "Değişiklikleri Kaydet"
                    : "Ürünü Mağazaya Ekle"}
              <Icon name="arrow_forward" />
            </button>
          </div>
        </footer>
      </form>
    </dialog>
  );
}
