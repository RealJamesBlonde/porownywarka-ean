# Porównywarka EAN

Prosta porównywarka cen po polsku: wpisujesz EAN, otwierasz wyszukiwanie w sklepach w Polsce i w Niemczech (Allegro, Ceneo, Amazon.pl, eBay.de, Amazon.de, idealo.de), wpisujesz najniższe ceny, a aplikacja pokazuje, gdzie kupić najtaniej i gdzie sprzedać z największym zyskiem.

- Bez AI i bez zewnętrznych API – ceny wpisujesz sam, więc są prawdziwe.
- Opcjonalnie uwzględnia prowizje platform i koszt wysyłki.
- Dane zapisywane tylko w Twojej przeglądarce.

Pełna specyfikacja: [SPEC.md](SPEC.md).

> Wynik orientacyjny, bez podatków. Sprawdź ceny przed zakupem.

## Uruchomienie

```bash
npm install
npm run dev      # serwer deweloperski
npm test         # testy (Vitest)
npm run build    # wersja produkcyjna w dist/
```

- **Sklepy i adresy wyszukiwania** (z parametrami sortowania od najtańszych): `src/config/shops.ts` – tu dodajesz kolejny sklep.
- **Pary i zysk** (czyste funkcje): `src/calc/pairs.ts`, testy w `src/calc/pairs.test.ts`.
- Wysyłka do kupującego liczy się jako krajowa, gdy sklep sprzedaży jest w Polsce (kraj sprzedawcy: `SELLER_COUNTRY`), w przeciwnym razie jako zagraniczna.
- **Publikacja:** `.github/workflows/deploy.yml` – po każdym pushu na `main` testy, build i wdrożenie na GitHub Pages
  (`https://<user>.github.io/porownywarka-ean/`). W ustawieniach repo: **Settings → Pages → Source: GitHub Actions**.
