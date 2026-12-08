// src/lib/storage.ts
import { useEffect, useState } from "react";

export const LEDGER_KEY = "teknodoz-finance:ledger:v1";
export const PORTFOLIO_KEY = "teknodoz-finance:portfolio:v1";
export const PROFILE_KEY = "teknodoz-finance:risk:v1";

/** localStorage'a yazan useState. Özel mod/kota hatalarında sessizce bellekte çalışır. */
export function useLocalStorage<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* yoksay */
    }
  }, [key, value]);
  return [value, setValue] as const;
}

/** crypto.randomUUID yalnızca güvenli bağlamda (HTTPS/localhost) vardır; düz HTTP IP için yedekli. */
export const newId = (): string => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
