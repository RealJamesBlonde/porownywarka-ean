import { useEffect, useState } from 'react';

const PREFIX = 'porownywarka-ean:';

/** Odczyt z localStorage w try/catch – przy braku dostępu zwraca wartość domyślną. */
export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (fallback && typeof fallback === 'object' && !Array.isArray(fallback) && parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return { ...fallback, ...parsed };
    }
    if (Array.isArray(fallback) && !Array.isArray(parsed)) return fallback;
    return parsed as T;
  } catch {
    return fallback;
  }
}

/** Zapis do localStorage w try/catch – tryb prywatny / pełna pamięć nie psują aplikacji. */
export function saveJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // brak zapisu – aplikacja działa dalej
  }
}

export function usePersistentState<T>(key: string, fallback: T): [T, (v: T | ((prev: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => loadJson(key, fallback));
  useEffect(() => saveJson(key, value), [key, value]);
  return [value, setValue];
}
