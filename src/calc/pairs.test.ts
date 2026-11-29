import { describe, expect, it } from 'vitest';
import { computePairs, parsePrice, priceSummary, profitLevel, toPln, type CostSettings, type ShopInfo } from './pairs';

const SHOPS: ShopInfo[] = [
  { id: 'allegro', name: 'Allegro', country: 'PL', currency: 'PLN', canSell: true },
  { id: 'ceneo', name: 'Ceneo', country: 'PL', currency: 'PLN', canSell: false },
  { id: 'ebayde', name: 'eBay.de', country: 'DE', currency: 'EUR', canSell: true },
  { id: 'idealo', name: 'idealo.de', country: 'DE', currency: 'EUR', canSell: false },
];

const COSTS: CostSettings = {
  enabled: true,
  feePct: { allegro: 10, ebayde: 11 },
  shippingDomestic: 15,
  shippingAbroad: 40,
  sellerCountry: 'PL',
};
const OFF: CostSettings = { ...COSTS, enabled: false };
const RATE = 4.25;

const find = (pairs: ReturnType<typeof computePairs>, buy: string, sell: string) =>
  pairs.find((p) => p.buyId === buy && p.sellId === sell);

describe('parsePrice', () => {
  it('przecinek i kropka działają tak samo', () => {
    expect(parsePrice('12,5')).toBe(12.5);
    expect(parsePrice('12.5')).toBe(12.5);
    expect(parsePrice(' 1 299,99 zł')).toBe(1299.99);
    expect(parsePrice('1.299,99')).toBe(1299.99);
    expect(parsePrice('1,299.99')).toBe(1299.99);
    expect(parsePrice('49 €')).toBe(49);
  });
  it('puste i błędne wartości → null', () => {
    expect(parsePrice('')).toBeNull();
    expect(parsePrice('  ')).toBeNull();
    expect(parsePrice('abc')).toBeNull();
    expect(parsePrice('-5')).toBeNull();
    expect(parsePrice('1,2,3')).toBeNull();
    expect(parsePrice(undefined)).toBeNull();
  });
});

describe('przeliczanie walut', () => {
  it('EUR → zł wg kursu, zł bez zmian', () => {
    expect(toPln(100, 'EUR', 4.25)).toBeCloseTo(425, 2);
    expect(toPln(100, 'PLN', 4.25)).toBe(100);
  });
  it('podsumowanie cen w zł od najtańszej, pomija sklepy bez ceny', () => {
    const rows = priceSummary(SHOPS, { allegro: 200, ceneo: 190, ebayde: 60, idealo: null }, RATE);
    expect(rows.map((r) => r.id)).toEqual(['ceneo', 'allegro', 'ebayde']);
    expect(rows[2].pricePln).toBeCloseTo(255, 2);
    expect(rows[2].price).toBe(60);
  });
});

describe('computePairs', () => {
  it('para PL → DE z kosztami', () => {
    const pairs = computePairs(SHOPS, { ceneo: 150, ebayde: 60 }, RATE, COSTS);
    const p = find(pairs, 'ceneo', 'ebayde')!;
    // sprzedaż 60 € × 4,25 = 255 zł; prowizja 11% = 28,05; wysyłka za granicę 40; zysk = 255 − 28,05 − 40 − 150
    expect(p.sellPricePln).toBeCloseTo(255, 2);
    expect(p.diffPln).toBeCloseTo(105, 2);
    expect(p.feePln).toBeCloseTo(28.05, 2);
    expect(p.shippingPln).toBe(40);
    expect(p.profitPln).toBeCloseTo(36.95, 2);
    expect(p.profitPct).toBeCloseTo(24.63, 2);
  });

  it('para DE → PL z kosztami (wysyłka krajowa)', () => {
    const pairs = computePairs(SHOPS, { idealo: 40, allegro: 220 }, RATE, COSTS);
    const p = find(pairs, 'idealo', 'allegro')!;
    // zakup 40 € = 170 zł; prowizja 10% od 220 = 22; wysyłka krajowa 15; zysk = 220 − 22 − 15 − 170 = 13
    expect(p.buyPricePln).toBeCloseTo(170, 2);
    expect(p.feePln).toBeCloseTo(22, 2);
    expect(p.shippingPln).toBe(15);
    expect(p.profitPln).toBeCloseTo(13, 2);
    expect(p.profitPct).toBeCloseTo(7.65, 2);
  });

  it('para w obrębie jednego kraju (Ceneo → Allegro)', () => {
    const p = find(computePairs(SHOPS, { ceneo: 100, allegro: 150 }, RATE, COSTS), 'ceneo', 'allegro')!;
    expect(p.profitPln).toBeCloseTo(150 - 15 - 15 - 100, 2);
  });

  it('przełącznik kosztów wyłączony: zysk = sprzedaż − zakup', () => {
    const p = find(computePairs(SHOPS, { ceneo: 150, ebayde: 60 }, RATE, OFF), 'ceneo', 'ebayde')!;
    expect(p.feePln).toBe(0);
    expect(p.shippingPln).toBe(0);
    expect(p.profitPln).toBeCloseTo(105, 2);
    expect(p.profitPct).toBeCloseTo(70, 2);
  });

  it('pomija sklepy bez ceny i porównywarki jako miejsce sprzedaży', () => {
    const pairs = computePairs(SHOPS, { allegro: 200, ceneo: 180, ebayde: 50, idealo: undefined }, RATE, COSTS);
    expect(pairs.some((p) => p.sellId === 'ceneo' || p.sellId === 'idealo')).toBe(false);
    expect(pairs.some((p) => p.buyId === 'idealo')).toBe(false);
    expect(pairs.some((p) => p.buyId === p.sellId)).toBe(false);
    // kupno: allegro, ceneo, ebayde; sprzedaż: allegro, ebayde → 3 × 2 − 2 (ten sam sklep) = 4
    expect(pairs).toHaveLength(4);
  });

  it('porównywarka może być miejscem zakupu', () => {
    const pairs = computePairs(SHOPS, { ceneo: 100, allegro: 200 }, RATE, COSTS);
    expect(pairs.map((p) => `${p.buyId}>${p.sellId}`)).toEqual(['ceneo>allegro']);
  });

  it('jedna cena lub brak cen → brak par', () => {
    expect(computePairs(SHOPS, {}, RATE, COSTS)).toEqual([]);
    expect(computePairs(SHOPS, { allegro: 100 }, RATE, COSTS)).toEqual([]);
  });

  it('sortowanie od największego zysku', () => {
    const pairs = computePairs(SHOPS, { allegro: 300, ceneo: 100, ebayde: 50, idealo: 30 }, RATE, COSTS);
    const profits = pairs.map((p) => p.profitPln);
    expect(profits).toEqual([...profits].sort((a, b) => b - a));
    expect(`${pairs[0].buyId}>${pairs[0].sellId}`).toBe('ceneo>allegro');
  });
});

describe('profitLevel', () => {
  const t = { green: 20, yellow: 5 };
  it('progi kolorów', () => {
    expect(profitLevel(25, t)).toBe('green');
    expect(profitLevel(20, t)).toBe('yellow');
    expect(profitLevel(5, t)).toBe('yellow');
    expect(profitLevel(4.99, t)).toBe('red');
    expect(profitLevel(-10, t)).toBe('red');
  });
});
