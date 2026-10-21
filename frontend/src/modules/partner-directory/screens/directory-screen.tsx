"use client";
import {
  page,
  partner,
  publicReview,
  publicSupplyProduct,
} from "@/modules/commerce/contracts";
import { money, safeExternalUrl } from "@/modules/commerce/format";
import {
  Card,
  Empty,
  Heading,
  MediaImage,
  Pagination,
  Resource,
  Search,
  useListQuery,
  useResource,
} from "@/modules/commerce/ui";
import Link from "next/link";
export function DirectoryScreen({ kind }: { kind: "supplier" | "influencer" }) {
  const query = useListQuery(),
    resource = useResource(
      `/public/partners?kind=${kind}&${query}`,
      page(partner),
    );
  return (
    <div className="cx-page">
      <Heading
        title={
          kind === "supplier"
            ? "Tedarikçileri keşfedin"
            : "İçerik üreticilerini keşfedin"
        }
        description="Aktif iş ortaklarını inceleyin, mağazanıza uygun profilleri bulun."
        actions={
          <Link className="cx-button" href="/hesabim">
            Çalışma alanım
          </Link>
        }
      />
      <Search />
      <Resource state={resource}>
        <div className="cx-grid">
          {resource.data?.items.map((p) => (
            <Card title={p.name} key={p.id}>
              {p.logo && (
                <MediaImage
                  className="cx-avatar"
                  src={p.logo}
                  alt=""
                  loading="lazy"
                />
              )}
              <p>
                {p.category} {p.city && `· ${p.city}`}
              </p>
              <p>{p.bio || "Profil açıklaması henüz eklenmemiş."}</p>
              <Link
                className="cx-button secondary"
                href={`/${kind === "supplier" ? "tedarikci" : "influencer"}/${encodeURIComponent(p.slug)}`}
              >
                Profili görüntüle
              </Link>
            </Card>
          ))}
        </div>
        {!resource.data?.items.length && (
          <Empty>Aramanıza uygun aktif profil bulunamadı.</Empty>
        )}
        {resource.data && <Pagination {...resource.data} />}
      </Resource>
    </div>
  );
}
export function PartnerPublicScreen({
  slug,
  kind,
}: {
  slug: string;
  kind: "supplier" | "influencer";
}) {
  const query = useListQuery(),
    resource = useResource(
      `/public/partners/${encodeURIComponent(slug)}`,
      partner,
    ),
    products = useResource(
      kind === "supplier"
        ? `/public/partners/${encodeURIComponent(slug)}/products?${query}`
        : null,
      page(publicSupplyProduct),
    ),
    reviews = useResource(
      `/public/partners/${encodeURIComponent(slug)}/reviews?${query}`,
      page(publicReview),
    );
  return (
    <div className="cx-page">
      <Resource state={resource}>
        {resource.data && (
          <>
            <Heading
              title={resource.data.name}
              description={`${resource.data.category} · ${resource.data.city}`}
              actions={
                <Link className="cx-button secondary" href="/hesabim">
                  Mağazamdan iletişim kur
                </Link>
              }
            />
            <Card>
              {resource.data.logo && (
                <MediaImage
                  className="cx-avatar"
                  src={resource.data.logo}
                  alt=""
                />
              )}
              <p>{resource.data.bio}</p>
              <div className="cx-actions">
                {resource.data.links.map(
                  (l) =>
                    safeExternalUrl(l.url) && (
                      <a
                        className="cx-link"
                        key={l.url}
                        href={safeExternalUrl(l.url)!}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {l.platform}
                      </a>
                    ),
                )}
              </div>
            </Card>
            {kind === "supplier" ? (
              <Card title="Tedarik kataloğu">
                <Search />
                <Resource state={products}>
                  <div className="cx-grid">
                    {products.data?.items.map((p) => (
                      <section key={p.id} className="cx-card">
                        {p.images[0] && (
                          <MediaImage
                            className="cx-photo"
                            src={p.images[0]}
                            alt={p.name}
                            loading="lazy"
                          />
                        )}
                        <h3>{p.name}</h3>
                        <p>{p.description}</p>
                        <strong>{money(p.priceCents)}</strong>
                        <p>
                          Minimum {p.minimum} adet · Kullanılabilir stok:{" "}
                          {p.stock}
                        </p>
                      </section>
                    ))}
                  </div>
                  {!products.data?.items.length && <Empty />}
                  {products.data && <Pagination {...products.data} />}
                </Resource>
              </Card>
            ) : (
              <Card title="Portföy">
                <div className="cx-grid">
                  {resource.data.portfolio.map((p) => (
                    <section key={p.id}>
                      {p.image && (
                        <MediaImage
                          className="cx-photo"
                          src={p.image}
                          alt={p.title}
                          loading="lazy"
                        />
                      )}
                      <h3>{p.title}</h3>
                      {safeExternalUrl(p.url) && (
                        <a
                          className="cx-link"
                          href={safeExternalUrl(p.url)!}
                          target="_blank"
                          rel="noreferrer"
                        >
                          İçeriği görüntüle
                        </a>
                      )}
                    </section>
                  ))}
                </div>
                {!resource.data.portfolio.length && (
                  <Empty>Henüz portföy paylaşılmamış.</Empty>
                )}
              </Card>
            )}
          </>
        )}
      </Resource>
      <Card title="Doğrulanmış değerlendirmeler">
        <Resource state={reviews}>
          {reviews.data?.items.map((r) => (
            <div className="cx-row" key={r.id}>
              <div>
                <strong>{r.rating} / 5</strong>
                <p>{r.text}</p>
                {r.reply && <p>İşletme yanıtı: {r.reply}</p>}
              </div>
            </div>
          ))}
          {!reviews.data?.items.length && <Empty />}
          {reviews.data && <Pagination {...reviews.data} />}
        </Resource>
      </Card>
    </div>
  );
}
