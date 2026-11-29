/**
 * Lista sklepów – jedyne miejsce, w którym dodaje się kolejny sklep.
 *
 * `searchUrl` otwiera wyszukiwanie EAN (albo nazwy) posortowane od najtańszych,
 * jeśli sklep pozwala ustawić sortowanie w adresie. Parametry sortowania opisane przy każdym sklepie.
 * Adresy wzorowane na src/ai/shopSearch.ts z repozytorium RealJamesBlonde/arbitraz-pl-de.
 */

export type Country = 'PL' | 'DE';
export type Currency = 'PLN' | 'EUR';

export interface Shop {
  id: string;
  name: string;
  country: Country;
  currency: Currency;
  /** Czy można tu sprzedawać (porównywarki – nie). */
  canSell: boolean;
  /** Domyślna prowizja platformy w % (tylko sklepy, w których można sprzedawać). */
  defaultFeePct: number;
  /** Adres wyszukiwania posortowanego od najtańszych (jeśli sklep na to pozwala). */
  searchUrl: (query: string) => string;
}

const enc = (q: string) => encodeURIComponent(q.trim());
const plus = (q: string) => enc(q).replace(/%20/g, '+');

export const SHOPS: Shop[] = [
  {
    id: 'allegro',
    name: 'Allegro',
    country: 'PL',
    currency: 'PLN',
    canSell: true,
    defaultFeePct: 10,
    // order=d – „cena z dostawą: od najniższej” (order=p – sama cena rosnąco, bez dostawy).
    searchUrl: (q) => `https://allegro.pl/listing?string=${enc(q)}&order=d`,
  },
  {
    id: 'ceneo',
    name: 'Ceneo',
    country: 'PL',
    currency: 'PLN',
    canSell: false,
    defaultFeePct: 0,
    // Sortowanie zapisane w ścieżce: „;0112-0” – po cenie rosnąco (0112-1 – malejąco).
    searchUrl: (q) => `https://www.ceneo.pl/;szukaj-${plus(q)};0112-0.htm`,
  },
  {
    id: 'amazonpl',
    name: 'Amazon.pl',
    country: 'PL',
    currency: 'PLN',
    canSell: true,
    defaultFeePct: 15,
    // s=price-asc-rank – „Cena: od najniższej”.
    searchUrl: (q) => `https://www.amazon.pl/s?k=${plus(q)}&s=price-asc-rank`,
  },
  {
    id: 'ebayde',
    name: 'eBay.de',
    country: 'DE',
    currency: 'EUR',
    canSell: true,
    defaultFeePct: 11,
    // _sop=15 – „Preis + Versand: niedrigster zuerst” (_sop=2 – sam Preis aufsteigend, ustawienie starsze).
    searchUrl: (q) => `https://www.ebay.de/sch/i.html?_nkw=${plus(q)}&_sop=15`,
  },
  {
    id: 'amazonde',
    name: 'Amazon.de',
    country: 'DE',
    currency: 'EUR',
    canSell: true,
    defaultFeePct: 15,
    // s=price-asc-rank – „Preis: aufsteigend”.
    searchUrl: (q) => `https://www.amazon.de/s?k=${plus(q)}&s=price-asc-rank`,
  },
  {
    id: 'idealo',
    name: 'idealo.de',
    country: 'DE',
    currency: 'EUR',
    canSell: false,
    defaultFeePct: 0,
    // Wyszukiwarka idealo nie ma udokumentowanego parametru sortowania w adresie – zwykłe wyszukiwanie.
    // Na karcie produktu idealo i tak sortuje oferty od najtańszej.
    searchUrl: (q) => `https://www.idealo.de/preisvergleich/MainSearchProductCategory.html?q=${enc(q)}`,
  },
];

/** Kraj sprzedawcy: wysyłka do kupującego na platformie w tym kraju liczy się jako krajowa. */
export const SELLER_COUNTRY: Country = 'PL';

export const DEFAULT_RATE = 4.25;
export const DEFAULT_SHIPPING = { domestic: 15, abroad: 40 };
export const DEFAULT_THRESHOLDS = { green: 20, yellow: 5 };
