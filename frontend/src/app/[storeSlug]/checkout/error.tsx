"use client";
export default function Error({ reset }: { reset: () => void }) {
  return (
    <section className="cx-page" role="alert">
      <h1>Sayfa yüklenemedi</h1>
      <p>Bağlantınızı ve oturumunuzu kontrol edip tekrar deneyin.</p>
      <button className="cx-button" onClick={reset}>
        Tekrar dene
      </button>
    </section>
  );
}
