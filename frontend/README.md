# Alceix frontend

Next.js App Router, React ve TypeScript. Mevcut panel/vitrin tasarımını kullanan gerçek MongoDB backend bağlantıları vardır. Güncel kapsam, rota/API eşlemesi ve kalan sınırlar: [21 Ekim teslim raporu](../docs/releases/2026-10-21.md).

## Çalışma alanları

- `/{storeSlug}`: public katalog, varyant seçimi, sunucu sepeti; `/{storeSlug}/checkout`: oturumlu sipariş oluşturma.
- `/{storeSlug}/admin`: mağaza yetkilerine göre katalog/varyant, sipariş/ödeme/kargo/iade/fatura, CRM, iletişim/kupon, B2B tedarik, iş birliği/kampanya, finans, AI stüdyo, ekip, destek ve vitrin tasarımı.
- `/hesabim`: mağazalar/partnerler, kendi başvuruları, siparişler, adresler, profil/izin/doğrulama, bildirim, cüzdan, yorum ve referanslar.
- `/tedarikci`, `/influencer` ve `/{tedarikci|influencer}/{slug}`: gerçek public dizin/profil.
- `/tedarikci/{supplierSlug}/admin`, `/influencer/{creatorSlug}/admin`: gerçek partner sahipliği/üyeliği ile kendi paneli. URL'deki slug veya platform admin rolü partner sahipliği sağlamaz.
- `/admin`: sunucuda atanmış platform sayfa/yazma yetkileri; başvuru/üye/personel, satış/finans, destek, moderasyon, toplu iletişim ve operasyonlar.

Yeni ekranlar `account`, `commerce`, `partner-directory`, `partner-workspace` ve `platform-admin` modüllerindedir. Mutasyonlar özellik servisleri üzerinden HTTP ve Zod doğrulaması kullanır. Salt okunur ekranlar yetkiyi backend'den alır; menü gizlemek tek güvenlik kontrolü değildir. Eski demo modülleri/testleri tarihsel kaynak olarak depoda bulunur; güncel partner ve platform rotaları bunları kullanmaz.

Listelerde URL tabanlı arama/sayfalama, veri durumlarında skeleton/boş/hata/tekrar deneme, süreçlerde sürüm ve kararlı istek kimlikleri bulunur. Ödeme/kredi/para çekme sonuçları doğrulanan backend durumundan gelir. Görseller mevcut backend WebP medya akışını kullanır. Dış sağlayıcı hesabı ve gerçek vendor adaptörleri ayrıca gerekir; test fixture'ı canlı entegrasyon değildir.

## Kurulum

Önce MongoDB replica set ve backend'i başlatın: [backend kurulumu](../backend/README.md). Frontend içinde:

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Backend varsayılan `http://127.0.0.1:4000`, frontend `http://localhost:3000`. Tarayıcı API istekleri `/api/v1` üzerinden aynı origin proxy'sini kullanır. Gizli anahtarlar frontend ortamına konmaz. Kendi hesabınızla `/kayit-ol` üzerinden başlayın; partner için hesap başvurusu/onay gerekir.

## Doğrulama

```bash
npm run lint
npx tsc --noEmit
node --test $(rg --files src -g '*.test.mjs')
npm run test:e2e
npm run build
```

Playwright ayrı portlarda production Next.js, Nest, geçici Mongo replica set ve yalnız loopback provider fixture'ını başlatır. Gerçek yerel `.env`, demo DB ve sağlayıcı hesapları kullanılmaz. Testler bittikten sonra normal `npm run build`, E2E'nin API adresini `.next` içinde bırakmamak için yeniden çalıştırılır. Test çıktıları Git dışındadır.

Geliştirme rehberi: [AGENTS.md](AGENTS.md). API envanteri: [backend/docs/api-route-inventory.md](../backend/docs/api-route-inventory.md). Harici entegrasyon sözleşmesi: [gateway v1](../backend/docs/integration-gateway-v1.md).
