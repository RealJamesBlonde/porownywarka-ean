import { useMemo, useState } from 'react';
import { DEFAULT_RATE, DEFAULT_SHIPPING, DEFAULT_THRESHOLDS, SELLER_COUNTRY, SHOPS, type Currency } from './config/shops';
import { computePairs, parsePrice, priceSummary, profitLevel, type CostSettings, type Pair } from './calc/pairs';
import { usePersistentState } from './storage';

interface Entry {
  price: string;
  link: string;
}
type Entries = Record<string, Entry>;

interface Settings {
  costsEnabled: boolean;
  feePct: Record<string, string>;
  shippingDomestic: string;
  shippingAbroad: string;
  greenPct: string;
  yellowPct: string;
}

interface SavedComparison {
  id: string;
  query: string;
  date: string;
  rate: string;
  entries: Entries;
  best: { buyName: string; sellName: string; profitPln: number; profitPct: number } | null;
}

const fmt = (n: number, digits = 2) => n.toLocaleString('pl-PL', { minimumFractionDigits: digits, maximumFractionDigits: digits });
const money = (n: number, cur: Currency) => (cur === 'EUR' ? `${fmt(n)} €` : `${fmt(n)} zł`);
const fmtNum = (n: number) => String(n).replace('.', ',');

const emptyEntries = (): Entries => Object.fromEntries(SHOPS.map((s) => [s.id, { price: '', link: '' }]));

const DEFAULT_SETTINGS: Settings = {
  costsEnabled: true,
  feePct: Object.fromEntries(SHOPS.filter((s) => s.canSell).map((s) => [s.id, fmtNum(s.defaultFeePct)])),
  shippingDomestic: fmtNum(DEFAULT_SHIPPING.domestic),
  shippingAbroad: fmtNum(DEFAULT_SHIPPING.abroad),
  greenPct: fmtNum(DEFAULT_THRESHOLDS.green),
  yellowPct: fmtNum(DEFAULT_THRESHOLDS.yellow),
};

const num = (s: string | undefined, fallback: number) => parsePrice(s) ?? fallback;

export default function App() {
  const [query, setQuery] = usePersistentState('query', '');
  const [rate, setRate] = usePersistentState('rate', fmtNum(DEFAULT_RATE));
  const [entries, setEntries] = usePersistentState<Entries>('entries', emptyEntries());
  const [settings, setSettings] = usePersistentState<Settings>('settings', DEFAULT_SETTINGS);
  const [history, setHistory] = usePersistentState<SavedComparison[]>('history', []);
  const [tab, setTab] = useState<'compare' | 'history'>('compare');
  const [savedMsg, setSavedMsg] = useState('');

  const rateNum = parsePrice(rate);
  const rateOk = rateNum != null && rateNum > 0;
  const effectiveRate = rateOk ? rateNum : DEFAULT_RATE;

  const prices = useMemo(
    () => Object.fromEntries(SHOPS.map((s) => [s.id, parsePrice(entries[s.id]?.price)])),
    [entries],
  );

  const costs: CostSettings = {
    enabled: settings.costsEnabled,
    feePct: Object.fromEntries(SHOPS.map((s) => [s.id, num(settings.feePct[s.id], s.defaultFeePct)])),
    shippingDomestic: num(settings.shippingDomestic, DEFAULT_SHIPPING.domestic),
    shippingAbroad: num(settings.shippingAbroad, DEFAULT_SHIPPING.abroad),
    sellerCountry: SELLER_COUNTRY,
  };
  const thresholds = {
    green: num(settings.greenPct, DEFAULT_THRESHOLDS.green),
    yellow: num(settings.yellowPct, DEFAULT_THRESHOLDS.yellow),
  };

  const summary = priceSummary(SHOPS, prices, effectiveRate);
  const pairs = computePairs(SHOPS, prices, effectiveRate, costs);

  const setEntry = (id: string, patch: Partial<Entry>) =>
    setEntries((prev) => ({ ...prev, [id]: { ...(prev[id] ?? { price: '', link: '' }), ...patch } }));
  const setSetting = <K extends keyof Settings>(key: K, value: Settings[K]) => setSettings((prev) => ({ ...prev, [key]: value }));

  const trimmed = query.trim();

  function save() {
    const best = pairs[0];
    const item: SavedComparison = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      query: trimmed || '(bez nazwy)',
      date: new Date().toISOString(),
      rate,
      entries,
      best: best ? { buyName: best.buyName, sellName: best.sellName, profitPln: best.profitPln, profitPct: best.profitPct } : null,
    };
    setHistory((prev) => [item, ...prev]);
    setSavedMsg('Zapisano porównanie.');
    setTimeout(() => setSavedMsg(''), 2500);
  }

  function load(item: SavedComparison) {
    setQuery(item.query === '(bez nazwy)' ? '' : item.query);
    setRate(item.rate);
    setEntries({ ...emptyEntries(), ...item.entries });
    setTab('compare');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function clear() {
    setQuery('');
    setEntries(emptyEntries());
  }

  const hasAnyPrice = summary.length > 0;

  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          <span className="logo">EAN</span>
          <span className="title">Porównywarka EAN</span>
        </div>
        <nav className="tabs" role="tablist">
          <button role="tab" aria-selected={tab === 'compare'} className={tab === 'compare' ? 'tab active' : 'tab'} onClick={() => setTab('compare')}>
            Porównanie
          </button>
          <button role="tab" aria-selected={tab === 'history'} className={tab === 'history' ? 'tab active' : 'tab'} onClick={() => setTab('history')}>
            Historia ({history.length})
          </button>
        </nav>
      </header>

      <p className="banner">Ceny wpisane ręcznie, sprawdź je przed zakupem. Wynik orientacyjny, bez podatków.</p>

      {tab === 'compare' ? (
        <main className="stack">
          <section className="card">
            <div className="grid2">
              <label className="field">
                <span>EAN albo nazwa produktu</span>
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="np. 5901234123457"
                  autoComplete="off"
                />
              </label>
              <label className="field">
                <span>Kurs EUR/PLN</span>
                <input
                  inputMode="decimal"
                  value={rate}
                  onChange={(e) => setRate(e.target.value)}
                  className={rateOk ? '' : 'invalid'}
                  aria-invalid={!rateOk}
                />
                {!rateOk && <small className="err">Nieprawidłowy kurs – liczę z kursem {fmtNum(DEFAULT_RATE)}.</small>}
              </label>
            </div>
          </section>

          <section className="card">
            <h2>Sklepy</h2>
            <p className="muted small">„Szukaj” otwiera wyszukiwanie w nowej karcie, posortowane od najtańszych (idealo.de – zwykłe wyszukiwanie).</p>
            <ul className="shops">
              {SHOPS.map((shop) => {
                const entry = entries[shop.id] ?? { price: '', link: '' };
                const parsed = parsePrice(entry.price);
                const invalid = entry.price.trim() !== '' && parsed == null;
                return (
                  <li key={shop.id} className="shop">
                    <div className="shop-head">
                      <div>
                        <strong>{shop.name}</strong>
                        <span className="chip">{shop.country}</span>
                        <span className="chip">{shop.currency === 'EUR' ? '€' : 'zł'}</span>
                        {!shop.canSell && <span className="chip muted-chip">porównywarka – tylko zakup</span>}
                      </div>
                      {trimmed ? (
                        <a className="btn" href={shop.searchUrl(trimmed)} target="_blank" rel="noopener noreferrer">
                          Szukaj
                        </a>
                      ) : (
                        <button className="btn" disabled title="Wpisz EAN albo nazwę produktu">
                          Szukaj
                        </button>
                      )}
                    </div>
                    <div className="shop-fields">
                      <label className="field">
                        <span>Najniższa cena z dostawą ({shop.currency === 'EUR' ? '€' : 'zł'})</span>
                        <input
                          className={`price ${invalid ? 'invalid' : ''}`}
                          inputMode="decimal"
                          value={entry.price}
                          onChange={(e) => setEntry(shop.id, { price: e.target.value })}
                          placeholder="0,00"
                          aria-invalid={invalid}
                        />
                        {invalid && <small className="err">Wpisz liczbę, np. 129,99</small>}
                        {parsed != null && shop.currency === 'EUR' && rateOk && (
                          <small className="muted">≈ {money(parsed * effectiveRate, 'PLN')}</small>
                        )}
                      </label>
                      <label className="field">
                        <span>Link do oferty (opcjonalnie)</span>
                        <div className="link-row">
                          <input
                            type="url"
                            value={entry.link}
                            onChange={(e) => setEntry(shop.id, { link: e.target.value })}
                            placeholder="https://…"
                          />
                          {/^https?:\/\//i.test(entry.link.trim()) && (
                            <a className="btn ghost" href={entry.link.trim()} target="_blank" rel="noopener noreferrer">
                              Otwórz
                            </a>
                          )}
                        </div>
                      </label>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="actions">
              <button className="btn primary" onClick={save} disabled={!hasAnyPrice}>
                Zapisz porównanie
              </button>
              <button className="btn ghost" onClick={clear}>
                Wyczyść
              </button>
              {savedMsg && <span className="ok">{savedMsg}</span>}
            </div>
          </section>

          <section className="card">
            <h2>Podsumowanie cen</h2>
            {summary.length === 0 ? (
              <p className="muted">Wpisz ceny w sklepach, żeby zobaczyć porównanie.</p>
            ) : (
              <ol className="summary">
                {summary.map((row, i) => {
                  const cls = summary.length > 1 && i === 0 ? 'cheap' : summary.length > 1 && i === summary.length - 1 ? 'expensive' : '';
                  return (
                    <li key={row.id} className={cls}>
                      <span>{row.name}</span>
                      <span className="amount">
                        {money(row.pricePln, 'PLN')}
                        {row.currency === 'EUR' && <small className="muted"> ({money(row.price, 'EUR')})</small>}
                      </span>
                      {cls === 'cheap' && <span className="tag green">najtaniej</span>}
                      {cls === 'expensive' && <span className="tag red">najdrożej</span>}
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          <section className="card">
            <div className="card-head">
              <h2>Kup tu → sprzedaj tam</h2>
              <label className="switch">
                <input type="checkbox" checked={settings.costsEnabled} onChange={(e) => setSetting('costsEnabled', e.target.checked)} />
                Uwzględnij koszty sprzedaży
              </label>
            </div>
            <PairsTable pairs={pairs} thresholds={thresholds} costsEnabled={settings.costsEnabled} />
          </section>

          <section className="card">
            <details>
              <summary>
                <h2 className="inline">Ustawienia kosztów i kolorów</h2>
              </summary>
              <h3>Prowizje platform (%)</h3>
              <p className="muted small">Przybliżone – sprawdź cennik platformy.</p>
              <div className="grid4">
                {SHOPS.filter((s) => s.canSell).map((s) => (
                  <label key={s.id} className="field">
                    <span>{s.name}</span>
                    <input
                      inputMode="decimal"
                      value={settings.feePct[s.id] ?? ''}
                      onChange={(e) => setSetting('feePct', { ...settings.feePct, [s.id]: e.target.value })}
                    />
                  </label>
                ))}
              </div>
              <h3>Wysyłka do kupującego (zł)</h3>
              <div className="grid4">
                <label className="field">
                  <span>W kraju (sprzedaż w PL)</span>
                  <input inputMode="decimal" value={settings.shippingDomestic} onChange={(e) => setSetting('shippingDomestic', e.target.value)} />
                </label>
                <label className="field">
                  <span>Za granicę (sprzedaż w DE)</span>
                  <input inputMode="decimal" value={settings.shippingAbroad} onChange={(e) => setSetting('shippingAbroad', e.target.value)} />
                </label>
              </div>
              <h3>Progi kolorów (zysk %)</h3>
              <div className="grid4">
                <label className="field">
                  <span>Zielony powyżej</span>
                  <input inputMode="decimal" value={settings.greenPct} onChange={(e) => setSetting('greenPct', e.target.value)} />
                </label>
                <label className="field">
                  <span>Żółty od (poniżej – czerwony)</span>
                  <input inputMode="decimal" value={settings.yellowPct} onChange={(e) => setSetting('yellowPct', e.target.value)} />
                </label>
              </div>
              <button className="btn ghost" onClick={() => setSettings(DEFAULT_SETTINGS)}>
                Przywróć domyślne
              </button>
            </details>
          </section>
        </main>
      ) : (
        <main className="stack">
          <section className="card">
            <h2>Zapisane porównania</h2>
            {history.length === 0 ? (
              <p className="muted">Brak zapisanych porównań. Użyj przycisku „Zapisz porównanie”.</p>
            ) : (
              <ul className="history">
                {history.map((item) => (
                  <li key={item.id}>
                    <button className="history-main" onClick={() => load(item)} title="Wczytaj porównanie">
                      <strong>{item.query}</strong>
                      <span className="muted small">{new Date(item.date).toLocaleString('pl-PL')}</span>
                      <span className="small">
                        {item.best
                          ? `${item.best.buyName} → ${item.best.sellName}: ${fmt(item.best.profitPln)} zł (${fmt(item.best.profitPct, 1)}%)`
                          : 'brak pary kup → sprzedaj'}
                      </span>
                    </button>
                    <button
                      className="btn ghost danger"
                      onClick={() => setHistory((prev) => prev.filter((h) => h.id !== item.id))}
                      aria-label={`Usuń porównanie ${item.query}`}
                    >
                      Usuń
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </main>
      )}

      <footer className="foot">Dane zapisywane tylko w Twojej przeglądarce (localStorage).</footer>
    </div>
  );
}

function PairsTable({ pairs, thresholds, costsEnabled }: { pairs: Pair[]; thresholds: { green: number; yellow: number }; costsEnabled: boolean }) {
  if (pairs.length === 0) {
    return <p className="muted">Potrzebne są co najmniej dwie ceny, w tym jedna w sklepie, w którym można sprzedawać.</p>;
  }
  return (
    <div className="table-wrap">
      <table className="pairs">
        <thead>
          <tr>
            <th>Kup w</th>
            <th className="num">Cena zakupu</th>
            <th>Sprzedaj w</th>
            <th className="num">Cena sprzedaży</th>
            <th className="num">Różnica</th>
            <th className="num">Zysk</th>
            <th className="num">Zysk %</th>
          </tr>
        </thead>
        <tbody>
          {pairs.map((p) => (
            <tr key={`${p.buyId}-${p.sellId}`} className={profitLevel(p.profitPct, thresholds)}>
              <td data-label="Kup w">{p.buyName}</td>
              <td data-label="Cena zakupu" className="num">{fmt(p.buyPricePln)} zł</td>
              <td data-label="Sprzedaj w">{p.sellName}</td>
              <td data-label="Cena sprzedaży" className="num">{fmt(p.sellPricePln)} zł</td>
              <td data-label="Różnica" className="num">{fmt(p.diffPln)} zł</td>
              <td data-label="Zysk" className="num strong">
                {fmt(p.profitPln)} zł
                {costsEnabled && (
                  <small className="costs">
                    prowizja {fmt(p.feePln)} zł · wysyłka {fmt(p.shippingPln)} zł
                  </small>
                )}
              </td>
              <td data-label="Zysk %" className="num strong">{fmt(p.profitPct, 1)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
      {costsEnabled && <p className="muted small">Zysk = cena sprzedaży − prowizja − wysyłka do kupującego − cena zakupu.</p>}
    </div>
  );
}
