import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from "@playwright/test";
import { createHmac, randomUUID } from "node:crypto";
const origin = "http://localhost:3010",
  headers = { Origin: origin };
const password = "FrontendPages2026!";
async function register(client: APIRequestContext, store = false) {
  const response = await client.post("/api/v1/auth/register", {
    headers,
    data: {
      name: "Frontend QA",
      email: `pages-${randomUUID()}@example.test`,
      password,
      ...(store ? { store: "Frontend QA Store" } : {}),
    },
  });
  expect(response.ok()).toBeTruthy();
  return response.json();
}
async function admin(client: APIRequestContext) {
  expect(
    (
      await client.post("/api/v1/auth/login", {
        headers,
        data: {
          email: "e2e-platform-staff@example.test",
          password: "E2ePlatform2026!",
        },
      })
    ).ok(),
  ).toBeTruthy();
}
async function openStore(client: APIRequestContext, slug: string) {
  const settings = await (await client.get(`/api/v1/stores/${slug}`)).json();
  const { id, ...values } = settings;
  expect(
    (
      await client.put(`/api/v1/stores/${slug}/settings`, {
        headers,
        data: { ...values, isOpen: true },
      })
    ).ok(),
  ).toBeTruthy();
  return id as string;
}
async function ready(page: Page) {
  await expect(page.locator(".cx-skeleton")).toHaveCount(0);
  await expect(
    page
      .locator("main")
      .getByText("Sunucudan beklenmeyen bir yanıt alındı.", { exact: true }),
  ).toHaveCount(0);
}
async function screenshot(page: Page, path: string) {
  await page.evaluate(() => window.scrollTo(0,0));
  await page.screenshot({ path, fullPage: true, animations: "disabled" });
}
test("account addresses, phone verification and explicit marketing consent persist without a store", async ({
  page,
}, info) => {
  await register(page.request);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/hesabim/adresler");
  await page.getByRole("button", { name: "Adres ekle", exact: true }).click();
  await page.getByLabel("Adres başlığı").fill("Ev");
  await page.getByLabel("Ad soyad", { exact: true }).fill("Alıcı Test");
  await page.getByLabel("Telefon", { exact: true }).fill("+905551234567");
  await page.getByLabel("Şehir", { exact: true }).fill("İzmir");
  await page
    .getByLabel("Açık adres", { exact: true })
    .fill("Test Sokak No: 20");
  await page.getByText("Varsayılan adresim", { exact: true }).click();
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Ev · Varsayılan" }),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByText("Test Sokak No: 20, İzmir")).toBeVisible();
  await page.goto("/hesabim/tercihler");
  await ready(page);
  await page.getByLabel("Telefon", { exact: true }).fill("+905551234567");
  await page
    .getByRole("button", { name: "Profili kaydet", exact: true })
    .click();
  await expect(
    page.getByRole("status").filter({ hasText: "İşlem kaydedildi" }),
  ).toBeVisible();
  const challengeResponse = page.waitForResponse(
    (r) =>
      r.url().endsWith("/api/v1/account/phone-verification") &&
      r.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Telefon kodu gönder" }).click();
  const challenge = (await (await challengeResponse).json()).id;
  await expect
    .poll(async () => {
      const r = await page.request.get(
        `/api/v1/account/integration-jobs/${challenge}`,
      );
      return (await r.json()).result?.providerReference;
    })
    .toMatch(/^phone-/);

  await page.getByLabel("6 haneli doğrulama kodu").fill("123456");
  await page
    .getByRole("button", { name: "Telefonu doğrula", exact: true })
    .click();
  await expect(page.getByText(/Telefon: Doğrulandı/)).toBeVisible();
  await page.getByLabel("Telefon numaram üzerinden SMS").check();
  await page.getByRole("button", { name: "Tercihleri kaydet" }).click();
  await page.reload();
  await expect(page.getByLabel("Telefon numaram üzerinden SMS")).toBeChecked();
  await expect(page.getByLabel("E-posta üzerinden pazarlama")).toBeDisabled();
  await page.setViewportSize({ width: 390, height: 844 });
  await screenshot(page, info.outputPath("account-preferences-mobile.png"));
  expect(errors).toEqual([]);
});
test("variant storefront checkout creates one buyer order; payment stays pending until signed evidence", async ({
  page,
  playwright,
}, info) => {
  const owner = await register(page.request, true),
    slug = owner.stores[0].slug,
    storeId = await openStore(page.request, slug),
    variantId = randomUUID();
  const result = await page.request.post(`/api/v1/stores/${slug}/products`, {
    headers,
    data: {
      name: "Varyantlı Ceket",
      category: "Giyim",
      description: "Test ürünü",
      sku: randomUUID(),
      barcode: "",
      priceCents: 15000,
      costCents: 5000,
      currency: "TRY",
      stock: 4,
      variants: ["M"],
      options: [
        {
          id: variantId,
          name: "M",
          sku: randomUUID(),
          priceCents: 15000,
          stock: 4,
        },
      ],
      images: ["/dropshipping/cardigan.jpg"],
      status: "live",
      model: "own",
      seoTitle: "",
      seoDescription: "",
    },
  });
  expect(result.ok()).toBeTruthy();
  const root = await playwright.request.newContext({ baseURL: origin });
  await admin(root);
  expect(
    (
      await root.put(`/api/v1/platform/stores/${storeId}/commerce-policy`, {
        headers,
        data: {
          version: 0,
          commissionBasisPoints: 150,
          returnDays: 0,
          shippingMode: "fixed",
          fixedShippingCents: 1000,
        },
      })
    ).ok(),
  ).toBeTruthy();
  await page.context().clearCookies();
  await register(page.request);
  await page.goto(`/${slug}`);
  await page
    .getByRole("button", { name: /sepete ekle/i })
    .first()
    .click();
  await page
    .getByRole("combobox", { name: "Varyant", exact: true })
    .selectOption(variantId);
  await page
    .locator("dialog[open]")
    .getByRole("button", { name: "Sepete Ekle", exact: false })
    .click();
  await page
    .locator("dialog[open]")
    .getByRole("button", { name: "Pencereyi kapat", exact: false })
    .click()
    .catch(async () => page.keyboard.press("Escape"));
  await page.getByRole("button", { name: /Sepeti aç/ }).click();
  await page
    .getByRole("link", { name: "Siparişi tamamla", exact: true })
    .click();
  await page.getByLabel("Ad soyad", { exact: true }).fill("Sipariş Alıcısı");
  await page.getByLabel("Şehir", { exact: true }).fill("İstanbul");
  await page.getByLabel("Açık adres", { exact: true }).fill("Alıcı adresi 10");
  await page
    .getByRole("button", { name: "Siparişi oluştur ve ödemeye geç" })
    .click();
  await expect(page).toHaveURL(/hesabim\/siparisler\/[a-f0-9-]+$/);
  await ready(page);
  await expect(
    page.getByText("Varyantlı Ceket", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Ödemeyi başlat", exact: true })
    .click();
  await expect(
    page.getByRole("link", { name: "Güvenli ödemeye geç" }),
  ).toHaveAttribute("href", /https:\/\/provider.example\/checkout\//, {
    timeout: 20000,
  });
  const orderId = page.url().split("/").pop()!;
  const payment = await (
    await page.request.get(
      `/api/v1/public/stores/${slug}/orders/${orderId}/payment`,
    )
  ).json();
  expect(payment.status).toBe("pending");
  const event = {
      eventId: randomUUID(),
      referenceId: payment.id,
      kind: "payment.captured",
      amountCents: payment.amountCents,
      currency: "TRY",
      tracking: "",
      carrier: "",
      labelUrl: "",
      providerReference: `provider-${payment.id}`,
    },
    payload = JSON.stringify(event),
    timestamp = String(Math.floor(Date.now() / 1000)),
    signature = createHmac(
      "sha256",
      "browser-gateway-webhook-secret-isolated-tests",
    )
      .update(`${timestamp}.${payload}`)
      .digest("hex");
  const confirmed = await page.request.post("/api/v1/integrations/events", {
    headers: {
      "Content-Type": "application/json",
      "x-alceix-timestamp": timestamp,
      "x-alceix-signature": signature,
    },
    data: payload,
  });
  expect(confirmed.ok(), await confirmed.text()).toBeTruthy();
  await expect(
    page.locator(".cx-status").filter({ hasText: "Ödendi" }).first(),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.locator(".cx-status").filter({ hasText: "Ödendi" }).first(),
  ).toBeVisible();
  expect(
    (await (await page.request.get("/api/v1/account/orders")).json()).total,
  ).toBe(1);
  await screenshot(page, info.outputPath("buyer-order-desktop.png"));
  await root.dispose();
});
test("approved supplier uses owned workspace and a viewer invitation never grants owner actions", async ({
  page,
  playwright,
}, info) => {
  const account = await register(page.request);
  const submitted = await page.request.post(
    "/api/v1/applications/account/supplier",
    {
      headers,
      data: {
        companyName: "API Bağlı Tedarikçi",
        category: "Giyim",
        contact: "qa@example.test",
      },
    },
  );
  expect(submitted.ok()).toBeTruthy();
  const root = await playwright.request.newContext({ baseURL: origin });
  await admin(root);
  const approved = await root.post(
    `/api/v1/platform/applications/${(await submitted.json()).id}/decision`,
    {
      headers,
      data: { version: 0, status: "approved", reason: "E2E incelemesi" },
    },
  );
  expect(approved.ok()).toBeTruthy();
  const partner = (await approved.json()).partner;
  await page.goto(`/tedarikci/${partner.slug}/admin/urunler`);
  await ready(page);
  await page.getByRole("button", { name: "Ürün ekle", exact: true }).click();
  await page.getByLabel("Ürün adı", { exact: true }).fill("Tedarik Test Ürünü");
  await page.getByLabel("SKU", { exact: true }).fill("SUP-QA-01");
  await page.getByLabel("Kategori", { exact: true }).fill("Giyim");
  await page.getByLabel("Birim fiyat (TL)").fill("99,90");
  await page.getByLabel("Kullanılabilir stok").fill("20");
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(
    page.getByText("Tedarik Test Ürünü", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByText("Tedarik Test Ürünü", { exact: true }),
  ).toBeVisible();
  for (const segment of [
    "finans",
    "profil",
    "ekip",
    "destek",
    "studyo",
    "magazalar",
    "degerlendirmeler",
  ]) {
    await page.goto(`/tedarikci/${partner.slug}/admin/${segment}`);
    await ready(page);
    await expect(page.locator("main [role=alert]")).toHaveCount(0);
  }
  const viewer = await playwright.request.newContext({ baseURL: origin });
  const member = await register(viewer);
  const invite = await page.request.post(
    `/api/v1/partners/${partner.id}/team/invitations`,
    { headers, data: { email: member.user.email, role: "viewer" } },
  );
  const token = (await invite.json()).token;
  expect(
    (
      await viewer.post("/api/v1/account/partner-team-invitations/accept", {
        headers,
        data: { token },
      })
    ).ok(),
  ).toBeTruthy();
  const memberRead = await viewer.get(
    `/api/v1/partners/${partner.id}/capabilities`,
  );
  expect((await memberRead.json()).owner).toBe(false);
  expect(
    (
      await viewer.post(`/api/v1/wallet/partner/${partner.id}/withdrawals`, {
        headers,
        data: { requestId: randomUUID(), amountCents: 1 },
      })
    ).status(),
  ).toBe(404);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/tedarikci/${partner.slug}/admin/finans`);
  await ready(page);
  await page.getByRole("button", { name: "Menü", exact: true }).click();
  await expect(page.getByRole("link", { name: "Ürün kataloğu" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("aside[aria-label='Partner yönetimi']")).toHaveAttribute("inert", "");
  await expect(page.getByRole("button", {name:"Menü",exact:true})).toBeFocused();
  await screenshot(page, info.outputPath("supplier-wallet-mobile.png"));
  expect(account.user.id).toBe(partner.ownerId);
  await root.dispose();
  await viewer.dispose();
});
test("all connected merchant and platform sections load real empty states without response contract errors", async ({
  page,
}, info) => {
  const created = await register(page.request, true),
    slug = created.stores[0].slug;
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const segment of [
    "finans",
    "studyo",
    "tedarik",
    "influencer",
    "mesajlar",
    "kampanyalar",
    "degerlendirmeler",
    "ticaret-ayarlari",
    "tedarik-siparisleri",
    "iletisim",
    "varyantlar",
  ]) {
    await page.goto(`/${slug}/admin/${segment}`);
    await ready(page);
    await expect(page.locator("main [role=alert]"), segment).toHaveCount(0);
  }
  await admin(page.request);
  for (const segment of [
    "",
    "uyeler",
    "magazalar",
    "tedarikciler",
    "influencerlar",
    "basvurular",
    "finans",
    "satislar",
    "operasyonlar",
    "mesajlar",
    "eposta",
    "sms",
    "destek",
    "canli-destek",
    "referanslar",
    "islem-gecmisi",
    "ekip",
    "degerlendirmeler",
    "smtp",
  ]) {
    await page.goto(`/admin${segment ? `/${segment}` : ""}`);
    await ready(page);
    await expect(page.locator("main [role=alert]"), segment).toHaveCount(0);
  }
  await page.goto("/admin/basvurular");
  await screenshot(page, info.outputPath("platform-applications-desktop.png"));
  expect(errors).toEqual([]);
});

test("merchant variant editor uploads media, preserves SKU identity and serves selected variant prices", async ({
  page,
}, info) => {
  const account = await register(page.request, true),
    slug = account.stores[0].slug;
  await openStore(page.request, slug);
  await page.goto(`/${slug}/admin/varyantlar`);
  await page.getByRole("button", { name: "Varyantlı ürün oluştur" }).click();
  await page.getByLabel("Ürün adı", { exact: true }).fill("Editörden Varyant");
  await page.getByLabel("Kategori", { exact: true }).fill("Giyim");
  await page.getByLabel("Ana SKU", { exact: true }).fill("EDITOR-BASE");
  await page.getByLabel("Varyant adı", { exact: true }).fill("Mavi M");
  await page.getByLabel("Varyant SKU", { exact: true }).fill("EDITOR-BLUE-M");
  await page.getByLabel("Fiyat (TL)", { exact: true }).fill("129,90");
  await page.getByLabel("Kullanılabilir stok", { exact: true }).fill("7");
  const uploaded = page.waitForResponse(
    (response) =>
      response.url().includes(`/stores/${slug}/media?kind=product`) &&
      response.request().method() === "POST",
  );
  await page
    .getByLabel("Ürün görseli", { exact: true })
    .setInputFiles("public/storefront/gallery/cardigan-alternate.png");
  expect((await uploaded).ok()).toBeTruthy();
  await expect(
    page.getByAltText("Ürün görseli", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Ürünü ve varyantları kaydet" }),
  ).toBeEnabled();
  await page.getByText("Satışa aç", { exact: true }).click();
  await page
    .getByRole("button", { name: "Ürünü ve varyantları kaydet" })
    .click();
  await expect(
    page.getByText("Editörden Varyant", { exact: true }),
  ).toBeVisible();
  const product = (
    await (await page.request.get(`/api/v1/stores/${slug}/products`)).json()
  ).items[0];
  expect(product.options[0].priceCents).toBe(12990);
  expect(product.images[0]).toMatch(/^\/api\/v1\/media\//);
  await page.getByRole("button", { name: "Varyantları düzenle" }).click();
  await expect(page.getByLabel("Varyant SKU", { exact: true })).toBeDisabled();
  await page.getByLabel("Kullanılabilir stok", { exact: true }).fill("5");
  await page
    .getByRole("button", { name: "Ürünü ve varyantları kaydet" })
    .click();
  await expect(page.getByText(/1 varyant · 5 stok/)).toBeVisible();
  await page.goto(`/${slug}`);
  await page
    .getByRole("button", { name: "Editörden Varyant sepete ekle", exact: true })
    .click();
  await page
    .getByRole("combobox", { name: "Varyant", exact: true })
    .selectOption(product.options[0].id);
  await expect(page.locator("dialog[open] .sf-detail-price")).toContainText(
    "129,90",
  );
  await screenshot(page, info.outputPath("variant-storefront.png"));
});
test("merchant studio shows real credit reservations and only publishes a verified retained output", async ({
  page,
  playwright,
}, info) => {
  const account = await register(page.request, true),
    slug = account.stores[0].slug,
    storeId = await openStore(page.request, slug),
    root = await playwright.request.newContext({ baseURL: origin });
  await admin(root);
  const current = await (
    await root.get("/api/v1/platform/studio-policy")
  )
    .json()
    .catch(() => null);
  expect(
    (
      await root.put("/api/v1/platform/studio-policy", {
        headers,
        data: {
          version: current?.version || 0,
          costs: { model: 2, scene: 2, upscale: 1 },
          creditPriceCents: 100,
        },
      })
    ).ok(),
  ).toBeTruthy();
  expect(
    (
      await root.post(`/api/v1/platform/stores/${storeId}/studio-credits`, {
        headers,
        data: { requestId: randomUUID(), credits: 10 },
      })
    ).ok(),
  ).toBeTruthy();
  const response = await page.request.post(`/api/v1/stores/${slug}/products`, {
    headers,
    data: {
      name: "Stüdyo Ürünü",
      category: "Giyim",
      description: "",
      sku: randomUUID(),
      barcode: "",
      priceCents: 10000,
      costCents: 0,
      currency: "TRY",
      stock: 3,
      variants: [],
      images: ["/dropshipping/cardigan.jpg"],
      status: "live",
      model: "own",
      seoTitle: "",
      seoDescription: "",
    },
  });
  expect(response.ok()).toBeTruthy();
  const product = await response.json();
  await page.goto(`/${slug}/admin/studyo`);
  await ready(page);
  await page
    .getByRole("combobox", { name: "Ürün", exact: true })
    .selectOption(product.id);
  await page
    .getByRole("button", { name: "Üretimi başlat", exact: true })
    .click();
  await expect
    .poll(
      async () =>
        (
          await (
            await page.request.get(`/api/v1/stores/${slug}/studio/jobs`)
          ).json()
        ).total,
    )
    .toBe(1);
  const job = (
    await (await page.request.get(`/api/v1/stores/${slug}/studio/jobs`)).json()
  ).items[0];
  await expect
    .poll(
      async () =>
        (
          await (
            await page.request.get(`/api/v1/account/integration-jobs/${job.id}`)
          ).json()
        ).status,
    )
    .toBe("awaiting");
  const event = {
      eventId: randomUUID(),
      referenceId: job.id,
      kind: "ai.completed",
      amountCents: 0,
      currency: "TRY",
      tracking: "",
      carrier: "",
      labelUrl: "",
      outputCount: 1,
      providerReference: `provider-${job.id}`,
    },
    payload = JSON.stringify(event),
    timestamp = String(Math.floor(Date.now() / 1000)),
    signature = createHmac(
      "sha256",
      "browser-gateway-webhook-secret-isolated-tests",
    )
      .update(`${timestamp}.${payload}`)
      .digest("hex");
  const result = await page.request.post("/api/v1/integrations/events", {
    headers: {
      "Content-Type": "application/json",
      "x-alceix-timestamp": timestamp,
      "x-alceix-signature": signature,
    },
    data: payload,
  });
  expect(result.ok(), await result.text()).toBeTruthy();
  await expect(
    page.getByRole("button", { name: "Ürünün kapak görseli yap" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Ürünün kapak görseli yap" }).click();
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: "kapak görseli olarak kaydedildi" }),
  ).toBeVisible();
  const saved = await (
    await page.request.get(`/api/v1/stores/${slug}/products/${product.id}`)
  ).json();
  expect(saved.images[0]).toMatch(/^\/api\/v1\/media\//);
  const balance = await (
    await page.request.get(`/api/v1/stores/${slug}/studio`)
  ).json();
  expect(balance.credits.available).toBe(8);
  expect(balance.credits.spent).toBe(2);
  await screenshot(page, info.outputPath("connected-studio-output.png"));
  await root.dispose();
});
test("merchant and creator exchange a real offer, deliver it and submit a moderated review", async ({
  page,
  browser,
  playwright,
}) => {
  const owner = await register(page.request, true),
    slug = owner.stores[0].slug;
  const creatorContext = await browser.newContext(),
    creator = await creatorContext.newPage(),
    root = await playwright.request.newContext({ baseURL: origin });
  try {
    await register(creator.request);
    await admin(root);
    const application = await creator.request.post(
      `${origin}/api/v1/applications/account/influencer`,
      {
        headers,
        data: {
          name: "İçerik QA",
          category: "Moda",
          profile: "https://example.com/qa",
          followers: "1000",
        },
      },
    );
    expect(application.ok()).toBeTruthy();
    const approved = await root.post(
      `/api/v1/platform/applications/${(await application.json()).id}/decision`,
      {
        headers,
        data: { version: 0, status: "approved", reason: "Tarayıcı iş akışı" },
      },
    );
    expect(approved.ok()).toBeTruthy();
    const partner = (await approved.json()).partner;
    const connection = await page.request.post(
      `/api/v1/stores/${slug}/partners`,
      { headers, data: { partnerId: partner.id } },
    );
    expect(connection.ok()).toBeTruthy();
    const link = await connection.json();
    await creator.goto(
      `${origin}/influencer/${partner.slug}/admin/magazalar?link=${link.id}`,
    );
    await creator
      .getByRole("button", { name: "Kabul et", exact: true })
      .click();
    await expect(
      creator.getByRole("button", { name: "Bağlantıyı kapat", exact: true }),
    ).toBeVisible();
    await page.goto(`/${slug}/admin/influencer?link=${link.id}`);
    await page
      .getByLabel("Mesajınız", { exact: true })
      .fill("Hediye iş birliği için merhaba.");
    await page
      .getByRole("button", { name: "Mesajı gönder", exact: true })
      .click();
    await expect(
      page.getByText("Hediye iş birliği için merhaba.", { exact: true }),
    ).toBeVisible();
    await page.getByText("Yeni teklif oluştur", { exact: true }).click();
    await page
      .getByLabel("Teklif başlığı", { exact: true })
      .fill("Yeni koleksiyon içeriği");
    await page
      .getByLabel("İşin açıklaması", { exact: true })
      .fill("Ürünü deneyimleyip içerik hazırlayın.");
    await page
      .getByLabel("Beklenen teslimler", { exact: true })
      .fill("Bir kısa video");
    const deadline = new Date(Date.now() + 86400000 * 7)
      .toISOString()
      .slice(0, 10);
    await page.getByLabel("Son tarih", { exact: true }).fill(deadline);
    await page.getByRole("combobox", { name: "Teklif türü", exact: true }).selectOption("gift");
    await page
      .getByRole("button", { name: "Teklif gönder", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Yeni koleksiyon içeriği" }),
    ).toBeVisible();
    await creator.reload();
    await creator
      .getByRole("button", { name: "Kabul et", exact: true })
      .click();
    await creator
      .getByLabel("İçerik bağlantısı", { exact: true })
      .fill("https://example.com/content");
    await creator
      .getByLabel("Teslim raporu", { exact: true })
      .fill("Video teslim edildi.");
    await creator
      .getByRole("button", { name: "İçeriği teslim et", exact: true })
      .click();
    await expect(
      creator.getByRole("link", { name: "Teslim edilen içerik" }),
    ).toBeVisible();
    await page.reload();
    await page
      .getByRole("button", { name: "Tamamlandı onayı", exact: true })
      .click();
    await page.getByText("İş birliğini değerlendir", { exact: true }).click();
    await page
      .getByLabel("İş birliği yorumunuz", { exact: true })
      .fill("Zamanında ve başarılı teslimat.");
    await page
      .getByRole("button", { name: "Değerlendirmeyi gönder", exact: true })
      .click();
    await expect(
      page
        .getByRole("status")
        .filter({ hasText: "Değerlendirme incelemeye gönderildi." }),
    ).toBeVisible();
    const reviews = await (
      await page.request.get("/api/v1/account/reviews")
    ).json();
    expect(reviews.items[0].status).toBe("pending");
    await page.goto("/hesabim/degerlendirmeler");
    await expect(
      page.getByText("Zamanında ve başarılı teslimat.", { exact: true }),
    ).toBeVisible();
  } finally {
    await creatorContext.close();
    await root.dispose();
  }
});
