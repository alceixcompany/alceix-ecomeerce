export const money = (value: number) =>
  new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(
    value / 100,
  );
export const date = (value: string) =>
  new Intl.DateTimeFormat("tr-TR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Istanbul",
  }).format(new Date(value));
export function amount(value: string, allowZero = false) {
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(value.trim()))
    throw new Error("Tutarı en fazla iki ondalık basamakla girin.");
  const [whole, fraction = ""] = value.trim().replace(",", ".").split(".");
  const result = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(result) || result < (allowZero ? 0 : 1))
    throw new Error("Geçerli bir tutar girin.");
  return result;
}
export function safeExternalUrl(value: unknown) {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}
export function safeNext(value: string | null) {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    /[\\\u0000-\u0020]/.test(value)
  )
    return "/hesabim";
  try {
    const url = new URL(value, "https://alceix.local");
    if (
      url.origin !== "https://alceix.local" ||
      url.pathname.includes("..") ||
      /%(?:2f|5c|2e)/i.test(value)
    )
      return "/hesabim";
    return url.pathname + url.search + url.hash;
  } catch {
    return "/hesabim";
  }
}
const statuses: Record<string, string> = {
  pending: "Bekliyor",
  paid: "Ödendi",
  refunded: "İade edildi",
  preparing: "Hazırlanıyor",
  cancelled: "İptal edildi",
  shipped: "Kargoda",
  delivered: "Teslim edildi",
  held: "Rezerve",
  released: "Serbest",
  consumed: "Kullanıldı",
  review: "İncelemede",
  failed: "Başarısız",
  rejected: "Reddedildi",
  approved: "Onaylandı",
  requested: "Talep edildi",
  received: "Teslim alındı",
  queued: "Sırada",
  completed: "Tamamlandı",
  awaiting: "Sağlayıcı sonucu bekleniyor",
  processing: "İşleniyor",
  succeeded: "İş tamamlandı",
  waiting: "Yanıt bekliyor",
  sent: "Gönderildi",
  skipped: "Atlandı",
  producing: "Alıcılar hazırlanıyor",
  enqueued: "Gönderim kuyruğunda",
  new: "Yeni başvuru",
  withdrawn: "Geri çekildi",
  submitted: "Teslim incelemesinde",
  qualified: "Hak kazandı",
  registered: "Kayıt oldu",
  issued: "Belge oluşturuldu",
  credited: "İade belgesi oluşturuldu",
  captured: "Tahsil edildi",
  "captured-late": "Geç tahsilat, iade sürecinde",
  "refund-pending": "İade sonucu bekleniyor",
  active: "Aktif",
  suspended: "Askıda",
  open: "Açık",
  closed: "Kapalı",
  accepted: "Kabul edildi",
  invited: "Davet edildi",
};
export const statusLabel = (value: string) => statuses[value] || value;
