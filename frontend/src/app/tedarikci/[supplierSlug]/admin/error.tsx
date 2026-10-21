"use client";
export default function Error({ reset }: { reset: () => void }) {
  return (
    <section className="cx-card" role="alert">
      <h1>Çalışma alanı yüklenemedi</h1>
      <button className="cx-button" onClick={reset}>
        Tekrar dene
      </button>
    </section>
  );
}
