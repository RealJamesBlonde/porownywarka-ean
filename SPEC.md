# Porównywarka EAN – specyfikacja

Prosta aplikacja webowa po polsku. Wpisuję kod EAN, otwieram wyszukiwanie w kilku sklepach w Polsce i w Niemczech, wpisuję najniższe ceny, a aplikacja pokazuje, gdzie produkt jest najtańszy, gdzie najdroższy i ile można zarobić, kupując w jednym miejscu i sprzedając w drugim.

**Bez AI, bez zewnętrznych API, bez VAT i podatków.** Ceny w sklepach zawierają już VAT, porównujemy je wprost.

**Stos:** Vite + React + TypeScript, testy w Vitest. Działa w całości w przeglądarce. Dane zapisywane tylko w localStorage (odczyt i zapis w try/catch). Publikacja na GitHub Pages przez GitHub Actions po każdej zmianie na `main` (base w Vite: `/porownywarka-ean/`).

---

## 1. Ekran główny (jeden ekran)

**Pole produktu:** EAN albo nazwa produktu.

**Kurs EUR/PLN:** pole do wpisania (domyślnie 4,25), zapamiętywane. Potrzebne, żeby porównać ceny w złotych i euro.

**Lista sklepów** (każdy sklep to jeden wiersz):

| Sklep | Kraj | Waluta | Można tu sprzedawać? |
|---|---|---|---|
| Allegro | PL | zł | tak |
| Ceneo | PL | zł | nie (porównywarka) |
| Amazon.pl | PL | zł | tak |
| eBay.de | DE | € | tak |
| Amazon.de | DE | € | tak |
| idealo.de | DE | € | nie (porównywarka) |

W każdym wierszu:
- przycisk **„Szukaj”** otwierający w nowej karcie wyszukiwanie EAN (albo nazwy) w tym sklepie, **posortowane od najtańszych**. Parametry sortowania każdego sklepu sprawdź i opisz w kodzie. Jeśli sklep nie pozwala sortować przez adres, otwórz zwykłe wyszukiwanie.
- pole **„Najniższa cena z dostawą”** w walucie sklepu,
- opcjonalne pole **„Link do oferty”** (wklejam, jeśli chcę go zapamiętać).

Lista sklepów i ich adresy wyszukiwania w jednym pliku konfiguracyjnym, żeby łatwo dodać kolejny sklep.

## 2. Wyniki (pod listą sklepów, liczone na bieżąco)

**Podsumowanie cen:** wszystkie wpisane ceny przeliczone na zł, posortowane od najtańszej. Najtańsza oznaczona na zielono, najdroższa na czerwono. Przy cenach w € pokaż też kwotę w €.

**Tabela „kup tu → sprzedaj tam”:**
- każda para, w której sklep zakupu ma cenę, a sklep sprzedaży ma cenę i pozwala sprzedawać,
- obie strony: PL → DE i DE → PL, także w obrębie jednego kraju (np. Ceneo → Allegro),
- kolumny: kup w, cena zakupu, sprzedaj w, cena sprzedaży, różnica w zł, zysk w zł (patrz niżej), zysk w %,
- posortowana od największego zysku, kolory: zielony > 20%, żółty 5–20%, czerwony < 5% (progi edytowalne).

**Koszty sprzedaży (przełącznik „Uwzględnij koszty sprzedaży”, domyślnie włączony):**
- prowizja platformy w %: Allegro 10%, Amazon.pl 15%, eBay.de 11%, Amazon.de 15%. Wartości przybliżone, edytowalne, z dopiskiem „przybliżone – sprawdź cennik platformy”,
- koszt wysyłki do kupującego w zł: w kraju 15 zł, za granicę 40 zł (edytowalne).
- Zysk = cena sprzedaży − prowizja − wysyłka do kupującego − cena zakupu (wszystko w zł). Zysk % = zysk ÷ cena zakupu × 100.
- Gdy przełącznik jest wyłączony: zysk = cena sprzedaży − cena zakupu.

**Stały dopisek:** „Ceny wpisane ręcznie, sprawdź je przed zakupem. Wynik orientacyjny, bez podatków.”

## 3. Historia

- Przycisk **„Zapisz porównanie”**: zapisuje EAN/nazwę, datę, wpisane ceny i linki oraz najlepszą parę.
- Lista zapisanych porównań pod spodem albo w osobnej zakładce: kliknięcie wczytuje porównanie z powrotem, przycisk usuwa.
- Przycisk **„Wyczyść”** czyści formularz.

## 4. Wygląd

Czysty, nowoczesny, czytelny na telefonie. Duże pola do wpisywania cen (klawiatura numeryczna na telefonie), przecinek i kropka jako separator dziesiętny działają tak samo.

## 5. Testy

Funkcja licząca pary i zysk to osobny moduł czystych funkcji, pokryty testami w Vitest: przeliczanie walut, para PL → DE, para DE → PL, przełącznik kosztów włączony i wyłączony, pomijanie sklepów bez ceny i porównywarek jako miejsca sprzedaży, sortowanie po zysku.

## Poza zakresem tej wersji

AI, automatyczne pobieranie cen, VAT, podatki, cło, rejestracje (LUCID, ElektroG). Jeśli aplikacja się sprawdzi, kolejnym krokiem może być automatyczne pobieranie cen z eBay przez oficjalne API eBay.
