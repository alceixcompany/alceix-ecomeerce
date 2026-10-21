"use client";
import { useState } from "react";
import {
  Card,
  Empty,
  Feedback,
  Field,
  Heading,
  Pagination,
  Resource,
  Status,
  useListQuery,
} from "../components/ui";
import { useAction, useResource } from "../hooks/use-resource";
import { walletApi } from "../services/wallet-api";
import { bank, journal, page, wallet, withdrawal } from "../types/contracts";
import { amount, date, money, safeExternalUrl } from "../utils/commerce";
export function WalletScreen({
  kind,
  scope,
  canWrite = true,
}: {
  kind: "account" | "store" | "partner";
  scope: string;
  canWrite?: boolean;
}) {
  const client = walletApi(kind, scope);
  const query = useListQuery(),
    balance = useResource(client.paths.summary, wallet, true),
    banking = useResource(client.paths.bank, bank.nullable()),
    history = useResource(
      `${client.paths.withdrawals}?${query}`,
      page(withdrawal),
      true,
    ),
    ledger = useResource(`${client.paths.journal}?${query}`, page(journal)),
    action = useAction();
  const [owner, setOwner] = useState(""),
    [iban, setIban] = useState("");
  return (
    <>
      <Heading
        title="Cüzdan ve finans"
        description="Kullanılabilir bakiye, bekleyen hakedişler ve banka işlemleri."
      />
      <Feedback action={action} />
      <Resource state={balance}>
        <div className="cx-stats">
          <Card title="Kullanılabilir bakiye">
            <strong>
              {balance.data ? money(balance.data.availableCents) : "—"}
            </strong>
          </Card>
          <Card title="Bekleyen hakediş">
            <strong>
              {balance.data ? money(balance.data.pendingCents) : "—"}
            </strong>
          </Card>
          <Card title="Para birimi">
            <strong>TRY</strong>
            <p className="cx-muted">
              Tüm hareketler sunucudaki muhasebe kayıtlarından gelir.
            </p>
          </Card>
        </div>
      </Resource>
      <div className="cx-grid">
        <Card title="Banka hesabı">
          <Resource state={banking}>
            {banking.data ? (
              <>
                <strong>{banking.data.owner}</strong>
                <p>{banking.data.maskedIban}</p>
                <Status value="approved" />
              </>
            ) : (
              <p>Doğrulanmış banka hesabı yok.</p>
            )}
            {canWrite && (
              <>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const payload = {
                      owner: owner.trim(),
                      iban: iban.replace(/\s/g, ""),
                      version: banking.data?.version || 0,
                    };
                    if (
                      await action.run(
                        () =>
                          client.verifyBank({
                            ...payload,
                            requestId: action.requestId(
                              JSON.stringify(payload),
                            ),
                          }),
                        "Banka hesabı sağlayıcı tarafından doğrulandı.",
                      )
                    ) {
                      setIban("");
                      banking.reload();
                    }
                  }}
                >
                  <Field label="Hesap sahibinin tam adı">
                    <input
                      required
                      minLength={2}
                      maxLength={150}
                      value={owner}
                      onChange={(e) => setOwner(e.target.value)}
                      autoComplete="off"
                    />
                  </Field>
                  <Field label="Türkiye IBAN">
                    <input
                      required
                      pattern="TR[0-9 ]{24,30}"
                      maxLength={34}
                      value={iban}
                      onChange={(e) => setIban(e.target.value.toUpperCase())}
                      autoComplete="off"
                      placeholder="TR…"
                    />
                  </Field>
                  <button
                    className="cx-button secondary"
                    disabled={action.busy}
                  >
                    Banka sahipliğini doğrula
                  </button>
                </form>
                <p>
                  <button
                    className="cx-link"
                    disabled={action.busy}
                    onClick={() =>
                      action.run(async () => {
                        const result = await client.onboard(
                          action.requestId("onboarding"),
                        );
                        const url = safeExternalUrl(result.verificationUrl);
                        if (!url)
                          throw new Error(
                            "Sağlayıcı geçerli bir doğrulama bağlantısı döndürmedi.",
                          );
                        window.location.assign(url);
                      }, "Doğrulama sayfasına yönlendiriliyor.")
                    }
                  >
                    Sağlayıcı hesap doğrulamasına git
                  </button>
                </p>
              </>
            )}
          </Resource>
        </Card>
        <Card title="Para çekme talebi">
          <p className="cx-muted">
            Talep tutarı inceleme boyunca ayrılır. Onay, sağlayıcıya aktarım
            başlatır; ödeme sonucu ayrıca doğrulanır.
          </p>
          {canWrite ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const value = String(
                  new FormData(e.currentTarget).get("amount"),
                );
                await action.run(async () => {
                  const amountCents = amount(value);
                  await client.withdraw({
                    requestId: action.requestId(value),
                    amountCents,
                  });
                  action.forget(value);
                  history.reload();
                  balance.reload();
                }, "Para çekme talebi incelemeye alındı.");
              }}
            >
              <Field label="Çekilecek tutar (TL)">
                <input
                  name="amount"
                  inputMode="decimal"
                  required
                  pattern="[0-9]+([.,][0-9]{1,2})?"
                />
              </Field>
              <button
                className="cx-button"
                disabled={
                  action.busy ||
                  !banking.data ||
                  !balance.data ||
                  balance.data.availableCents <= 0
                }
              >
                Talep oluştur
              </button>
            </form>
          ) : (
            <p>Bu çalışma alanında yalnız finans görüntüleme yetkiniz var.</p>
          )}
        </Card>
      </div>
      <Card title="Para çekme geçmişi">
        <Resource state={history}>
          <div className="cx-table">
            <table>
              <thead>
                <tr>
                  <th>Tarih</th>
                  <th>Tutar</th>
                  <th>Durum</th>
                  <th>İşlem</th>
                </tr>
              </thead>
              <tbody>
                {history.data?.items.map((w) => (
                  <tr key={w.id}>
                    <td>{date(w.createdAt)}</td>
                    <td>{money(w.amountCents)}</td>
                    <td>
                      <Status value={w.status} />
                      <p>{w.reviewReason}</p>
                    </td>
                    <td>
                      {canWrite && ["review", "failed"].includes(w.status) && (
                        <button
                          className="cx-button danger"
                          disabled={action.busy}
                          onClick={async () => {
                            if (!confirm("Para çekme talebi iptal edilsin mi?"))
                              return;
                            if (
                              await action.run(() =>
                                client.cancelWithdrawal(w.id),
                              )
                            ) {
                              history.reload();
                              balance.reload();
                            }
                          }}
                        >
                          İptal et
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!history.data?.items.length && <Empty />}
          {history.data && <Pagination {...history.data} />}
        </Resource>
      </Card>
      <Card title="Muhasebe hareketleri">
        <Resource state={ledger}>
          {ledger.data?.items.map((j) => (
            <div className="cx-row" key={j.id}>
              <div>
                <strong>{j.kind}</strong>
                <p>{date(j.createdAt)}</p>
                <small className="cx-wrap">{j.referenceId}</small>
              </div>
              <div>
                {j.postings.map((p, i) => (
                  <p key={i}>
                    {p.account}: {money(p.deltaCents)}
                  </p>
                ))}
              </div>
            </div>
          ))}
          {!ledger.data?.items.length && <Empty />}
          {ledger.data && <Pagination {...ledger.data} />}
        </Resource>
      </Card>
    </>
  );
}
