"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import "../commerce.css";
import { statusLabel } from "../utils/commerce";
export function Heading({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="cx-heading">
      <div>
        <span className="cx-eyebrow">ALCEIX ÇALIŞMA ALANI</span>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions}
    </header>
  );
}
export function Card({
  title,
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <section className="cx-card">
      {title && <h2>{title}</h2>}
      {children}
    </section>
  );
}
export function Feedback({
  action,
}: {
  action: { message: string; failed: boolean };
}) {
  return action.message ? (
    <p
      className={`cx-feedback ${action.failed ? "is-error" : ""}`}
      role={action.failed ? "alert" : "status"}
    >
      {action.message}
    </p>
  ) : null;
}
export function Resource({
  state,
  children,
}: {
  state: { loading: boolean; error: string; reload: () => void };
  children: ReactNode;
}) {
  return state.loading ? (
    <div className="cx-skeleton" role="status" aria-label="Yükleniyor">
      <i />
      <i />
      <i />
    </div>
  ) : state.error ? (
    <div className="cx-feedback is-error" role="alert">
      <p>{state.error}</p>
      <button className="cx-button secondary" onClick={state.reload}>
        Tekrar dene
      </button>
      {
        <Link
          href={`/giris-yap?${new URLSearchParams({ next: typeof window !== "undefined" ? window.location.pathname : "/hesabim" })}`}
        >
          Oturumu yenile
        </Link>
      }
    </div>
  ) : (
    <>{children}</>
  );
}
export function Status({ value }: { value: string }) {
  return (
    <span
      className={`cx-status ${["paid", "completed", "active", "approved", "delivered"].includes(value) ? "success" : ["failed", "rejected", "cancelled"].includes(value) ? "danger" : ""}`}
    >
      {statusLabel(value)}
    </span>
  );
}
export function Empty({
  children = "Henüz kayıt yok.",
}: {
  children?: ReactNode;
}) {
  return (
    <div className="cx-empty">
      <span className="material-symbols-outlined" aria-hidden="true">
        inbox
      </span>
      <p>{children}</p>
    </div>
  );
}
export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="cx-field">
      <span>{label}</span>
      {children}
    </label>
  );
}
export function Search() {
  const router = useRouter(),
    path = usePathname(),
    query = useSearchParams();
  return (
    <form
      className="cx-toolbar"
      onSubmit={(e) => {
        e.preventDefault();
        const next = new URLSearchParams(query);
        next.set("q", String(new FormData(e.currentTarget).get("q") || ""));
        next.set("page", "1");
        router.push(`${path}?${next}`);
      }}
    >
      <label className="cx-field">
        <span>Ara</span>
        <input
          name="q"
          type="search"
          maxLength={120}
          defaultValue={query.get("q") || ""}
          key={query.get("q")}
        />
      </label>
      <button className="cx-button">Ara</button>
    </form>
  );
}
export function Pagination({
  page,
  pages,
  total,
}: {
  page: number;
  pages: number;
  total: number;
}) {
  const query = useSearchParams(),
    path = usePathname();
  function url(p: number) {
    const next = new URLSearchParams(query);
    next.set("page", String(p));
    return `${path}?${next}`;
  }
  return (
    <nav className="cx-pagination" aria-label="Sayfalama">
      <span>
        {total} kayıt · Sayfa {page} / {Math.max(1, pages)}
      </span>
      <div>
        {page > 1 && (
          <Link className="cx-button secondary" href={url(page - 1)}>
            Önceki
          </Link>
        )}
        {page < pages && (
          <Link className="cx-button secondary" href={url(page + 1)}>
            Sonraki
          </Link>
        )}
      </div>
    </nav>
  );
}
export function useListQuery() {
  const query = useSearchParams();
  const p = Number(query.get("page"));
  return new URLSearchParams({
    page: String(Number.isInteger(p) && p > 0 ? p : 1),
    limit: "20",
    q: (query.get("q") || "").slice(0, 120),
  }).toString();
}
