/**
 * Czyste funkcje: przeliczanie walut, podsumowanie cen i pary „kup tu → sprzedaj tam”.
 * Bez React i bez localStorage – w pełni testowane w pairs.test.ts.
 */
import type { Country, Currency } from '../config/shops';

export interface ShopInfo {
  id: string;
  name: string;
  country: Country;
  currency: Currency;
  canSell: boolean;
}

export interface CostSettings {
  /** Uwzględnij koszty sprzedaży (prowizja + wysyłka). */
  enabled: boolean;
  /** Prowizja w % wg id sklepu. */
  feePct: Record<string, number>;
  /** Wysyłka do kupującego w zł. */
  shippingDomestic: number;
  shippingAbroad: number;
  /** Kraj sprzedawcy – wysyłka do kupującego w tym kraju jest krajowa. */
  sellerCountry: Country;
}

export interface Pair {
  buyId: string;
  buyName: string;
  buyPricePln: number;
  sellId: string;
  sellName: string;
  sellPricePln: number;
  /** Różnica cen w zł (sprzedaż − zakup), bez kosztów. */
  diffPln: number;
  feePln: number;
  shippingPln: number;
  profitPln: number;
  profitPct: number;
}

export interface PriceRow {
  id: string;
  name: string;
  currency: Currency;
  /** Cena w walucie sklepu. */
  price: number;
  pricePln: number;
}

export type Level = 'green' | 'yellow' | 'red';

/**
 * Zamienia wpis użytkownika na liczbę. Przecinek i kropka działają tak samo,
 * spacje (także twarde) i „zł”/„€” są ignorowane. Puste / błędne / ujemne → null.
 */
export function parsePrice(input: string | undefined | null): number | null {
  if (input == null) return null;
  let s = String(input).replace(/[\s ]/g, '').replace(/zł|pln|€|eur/gi, '');
  if (s === '') return null;
  const lastComma = s.lastIndexOf(',');
  const lastDot = s.lastIndexOf('.');
  if (lastComma >= 0 && lastDot >= 0) {
    // Oba separatory: ostatni jest dziesiętny, pozostałe to separatory tysięcy (1.234,56 albo 1,234.56).
    const dec = lastComma > lastDot ? ',' : '.';
    const thou = dec === ',' ? '.' : ',';
    s = s.split(thou).join('').replace(dec, '.');
  } else {
    s = s.replace(',', '.');
  }
  if (!/^\d+(\.\d+)?$|^\.\d+$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Przelicza kwotę na zł wg kursu EUR/PLN. */
export function toPln(amount: number, currency: Currency, rate: number): number {
  return currency === 'EUR' ? amount * rate : amount;
}

/** Wszystkie wpisane ceny w zł, od najtańszej. Sklepy bez ceny są pomijane. */
export function priceSummary(shops: ShopInfo[], prices: Record<string, number | null | undefined>, rate: number): PriceRow[] {
  const rows: PriceRow[] = [];
  for (const shop of shops) {
    const price = prices[shop.id];
    if (price == null || !Number.isFinite(price)) continue;
    rows.push({ id: shop.id, name: shop.name, currency: shop.currency, price, pricePln: toPln(price, shop.currency, rate) });
  }
  return rows.sort((a, b) => a.pricePln - b.pricePln);
}

/**
 * Wszystkie pary „kup tu → sprzedaj tam”: sklep zakupu ma cenę, sklep sprzedaży ma cenę i pozwala sprzedawać,
 * sklepy są różne. Kierunki PL → DE, DE → PL i w obrębie kraju. Posortowane od największego zysku.
 *
 * Zysk = cena sprzedaży − prowizja − wysyłka do kupującego − cena zakupu (zł); bez kosztów: sprzedaż − zakup.
 * Zysk % = zysk ÷ cena zakupu × 100.
 */
export function computePairs(
  shops: ShopInfo[],
  prices: Record<string, number | null | undefined>,
  rate: number,
  costs: CostSettings,
): Pair[] {
  const priced = priceSummary(shops, prices, rate);
  const byId = new Map(shops.map((s) => [s.id, s]));
  const pairs: Pair[] = [];
  for (const buy of priced) {
    for (const sell of priced) {
      if (buy.id === sell.id) continue;
      const sellShop = byId.get(sell.id)!;
      if (!sellShop.canSell) continue;
      const diffPln = sell.pricePln - buy.pricePln;
      const feePln = costs.enabled ? (sell.pricePln * (costs.feePct[sell.id] ?? 0)) / 100 : 0;
      const shippingPln = costs.enabled
        ? sellShop.country === costs.sellerCountry
          ? costs.shippingDomestic
          : costs.shippingAbroad
        : 0;
      const profitPln = diffPln - feePln - shippingPln;
      const profitPct = buy.pricePln > 0 ? (profitPln / buy.pricePln) * 100 : 0;
      pairs.push({
        buyId: buy.id,
        buyName: buy.name,
        buyPricePln: buy.pricePln,
        sellId: sell.id,
        sellName: sell.name,
        sellPricePln: sell.pricePln,
        diffPln,
        feePln,
        shippingPln,
        profitPln,
        profitPct,
      });
    }
  }
  return pairs.sort((a, b) => b.profitPln - a.profitPln || b.profitPct - a.profitPct);
}

/** Kolor wiersza wg zysku %: zielony > green, żółty yellow–green, czerwony < yellow. */
export function profitLevel(profitPct: number, thresholds: { green: number; yellow: number }): Level {
  if (profitPct > thresholds.green) return 'green';
  if (profitPct >= thresholds.yellow) return 'yellow';
  return 'red';
}
