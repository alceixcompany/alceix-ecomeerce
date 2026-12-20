# Alceix e-commerce

- `frontend/`: Next.js App Router + React + TypeScript. Mevcut tasarım korunarak gerçek API bağlantıları eklendi.
- `backend/`: NestJS + TypeScript, MongoDB/Mongoose. Modüler monolit; mağaza kapsamı, transaction ve runtime doğrulama.

Kurulum ve test komutları: [backend/README.md](backend/README.md).
21 Ekim: hesabım/checkout, mağaza ticaret ekranları, gerçek tedarikçi ve içerik üreticisi panelleri, public dizinler ve platform yönetimi backend'e bağlandı. Yetkiler, sayfalama, doğrulama ve sağlayıcı süreçleri gerçek API durumunu kullanır.

Yapılanlar, ekran/API eşlemesi, testler ve kalan iş sınırları: [21 Ekim teslim raporu](docs/releases/2026-10-21.md). [API envanteri](backend/docs/api-route-inventory.md), [entegrasyon sözleşmesi](backend/docs/integration-gateway-v1.md).

Backend'in önceki kapsamı: [13 Ekim raporu](backend/docs/implementation-review-2026-10-13.md).

Önceki geliştirmeler tarihsel olarak [8 Ekim](backend/docs/implementation-review-2026-10-08.md) ve [9 Ekim](backend/docs/implementation-review-2026-10-09.md) raporlarındadır.

Kalıcı yerel örnek veriler ve canlı tarayıcı denemesi: [backend/docs/live-demo.md](backend/docs/live-demo.md).
iyzico kart ödemeleri (Checkout Form, iade, imzalı sonuç): [006 kararı](backend/docs/decisions/006-iyzico-payments.md); anahtarlar `backend/.env.example` içinde.

Mimari kararlar: [backend/docs/decisions/001-backend-foundation.md](backend/docs/decisions/001-backend-foundation.md).

Geliştirme kuralları: [frontend/AGENTS.md](frontend/AGENTS.md), [backend/AGENTS.md](backend/AGENTS.md).

Önce MongoDB replica set ve backend'i başlatın; sonra `frontend/` içinde `npm ci`, `.env.example` → `.env.local`, `npm run dev`. Backend 4000, frontend http://localhost:3000. Yeni veritabanında `/kayit-ol` ile kendi mağazanızı oluşturun.

GitHub teslim kapsamı ve yeniden çalıştırılan kontroller: [21 Ekim teslim notu](docs/releases/2026-10-21.md).

Türkiye odaklı Türkçe yatırımcı sunumu (PowerPoint ve PDF): [docs/investor](docs/investor/README.md).
