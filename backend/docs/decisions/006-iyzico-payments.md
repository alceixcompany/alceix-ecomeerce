# 006 — iyzico kart ödemeleri

Tarih: 2026-12-20.

## Karar

Kart ödemesi ve iadesi için iyzico Checkout Form doğrudan backend içinde, `GatewayPort`'un yeni implementasyonu `IyzicoGateway` ile bağlanır (005 kararındaki "aynı portun yeni implementasyonu" seçeneği). `IYZICO_*` ayarları varken `payment.create`, `payment.refund` ve bu işlerin `events.pull` sorguları iyzico'ya gider; kargo, fatura, SMS, payout, KYC ve AI işlemleri `COMMERCE_GATEWAY_URL` bridge'i yapılandırılmışsa ona devredilir, yoksa "yapılandırılmadı" hatası verir.

## Akış

1. `payment.create` → `/payment/iyzipos/checkoutform/initialize/auth/ecom` (conversationId = basketId = ödeme UUID, tek çekim, TRY). Yanıt imzası (`conversationId:token`) doğrulanır; token `providerReference`, `paymentPageUrl` `checkoutUrl` olur. Aynı iş tekrar edilirse aynı token döner, ikinci sayfa açılmaz.
2. Alıcı iyzico sayfasından `POST /api/v1/integrations/iyzico/callback?reference=<ödeme UUID>` ile döner. Gönderilen form güvenilmez: token kayıtlı token ile eşleşmeli, sonuç `/payment/iyzipos/checkoutform/auth/ecom/detail` ile sunucudan sorgulanır ve yanıt imzası (`paymentStatus:paymentId:currency:basketId:conversationId:paidPrice:price:token`) doğrulanır. Tarayıcı 303 ile `/odeme-sonucu` sayfasına döner.
3. `SUCCESS` + `fraudStatus=1` → `payment.captured`, `FAILURE` → `payment.failed`. Fraud incelemesi veya tamamlanmamış ödeme sonuç üretmez. Olay bir kez üretilir, `COMMERCE_WEBHOOK_SECRET` ile imzalanır ve mevcut domain handler'ına verilir; callback kaçarsa worker aynı event ID ile `events.pull` üzerinden uygular.
4. `payment.refund` → `/v2/payment/refund` (paymentId, tam tutar). Gönderimden önce kayıt `sending` olarak yazılır; yanıt alınamazsa veya önceki deneme belirsizse iade ikinci kez **gönderilmez**, iş belirsiz kalır ve iyzico panelinden kontrol gerekir.

## Sınırlar

- iyzico TCKN ister; checkout'ta TCKN toplanmadığı için iyzico'nun kabul ettiği `11111111111` gönderilir. Fatura/mevzuat gereği TCKN toplanacaksa ayrı ürün kararıdır.
- Taksit kapalıdır (`enabledInstallments=[1]`), böylece `paidPrice = price` ve tutar kontrolü kuruş kuruş yapılır.
- Kayıtlar `iyzicotransactions` koleksiyonundadır ve yalnız bu adaptöre aittir.
- Canlıya geçiş: iyzico üye işyeri başvurusu onaylanmalı, canlı anahtarlar ve `IYZICO_BASE_URL=https://api.iyzipay.com` girilmeli, sandbox kartlarıyla uçtan uca deneme yapılmalıdır.
