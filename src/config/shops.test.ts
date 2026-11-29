import { describe, expect, it } from 'vitest';
import { SHOPS } from './shops';

const url = (id: string, q: string) => SHOPS.find((s) => s.id === id)!.searchUrl(q);

describe('adresy wyszukiwania (od najtańszych)', () => {
  it('każdy sklep ma unikalne id i adres https', () => {
    expect(new Set(SHOPS.map((s) => s.id)).size).toBe(SHOPS.length);
    for (const s of SHOPS) expect(s.searchUrl('5901234123457')).toMatch(/^https:\/\//);
  });
  it('parametry sortowania', () => {
    expect(url('allegro', '5901234123457')).toBe('https://allegro.pl/listing?string=5901234123457&order=d');
    expect(url('ceneo', '5901234123457')).toBe('https://www.ceneo.pl/;szukaj-5901234123457;0112-0.htm');
    expect(url('amazonpl', '5901234123457')).toContain('s=price-asc-rank');
    expect(url('amazonde', '5901234123457')).toContain('s=price-asc-rank');
    expect(url('ebayde', '5901234123457')).toContain('_sop=15');
  });
  it('koduje nazwę produktu', () => {
    expect(url('allegro', ' Sony WH-1000XM5 ')).toBe('https://allegro.pl/listing?string=Sony%20WH-1000XM5&order=d');
    expect(url('ebayde', 'Sony WH-1000XM5')).toContain('_nkw=Sony+WH-1000XM5');
    expect(url('ceneo', 'a&b')).toContain('szukaj-a%26b;');
  });
  it('porównywarki nie pozwalają sprzedawać', () => {
    expect(SHOPS.filter((s) => !s.canSell).map((s) => s.id)).toEqual(['ceneo', 'idealo']);
  });
});
