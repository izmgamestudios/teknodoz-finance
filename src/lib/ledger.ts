// src/lib/ledger.ts
// Gelir-gider defteri: saf fonksiyonlar (UI'dan bağımsız, test edilebilir).

export type TxType = "income" | "expense";
export type Period = "day" | "week" | "month";

export interface Tx {
  id: string;
  date: string; // YYYY-MM-DD (yerel)
  type: TxType;
  category: string;
  amount: number; // her zaman pozitif
  note: string;
}

export const INCOME_CATEGORIES = ["Maaş", "Ek gelir", "Yatırım geliri", "Diğer"];
export const EXPENSE_CATEGORIES = [
  "Kira", "Fatura", "Market", "Ulaşım", "Yemek", "Abonelik",
  "Sağlık", "Eğitim", "Eğlence", "Borç ödemesi", "Diğer",
];

const pad = (n: number) => String(n).padStart(2, "0");
export const fmtDate = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseDate = (s: string): Date => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};

/** Gün → kendisi, ay → YYYY-MM, hafta → o haftanın Pazartesi'si. */
export function periodKey(date: string, p: Period): string {
  if (p === "day") return date;
  if (p === "month") return date.slice(0, 7);
  const dt = parseDate(date);
  dt.setDate(dt.getDate() - ((dt.getDay() + 6) % 7));
  return fmtDate(dt);
}

const MONTHS = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const trDate = (d: Date) => `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;

export function periodLabel(key: string, p: Period): string {
  if (p === "day") return trDate(parseDate(key));
  if (p === "month") {
    const [y, m] = key.split("-").map(Number);
    return `${MONTHS[m - 1]} ${y}`;
  }
  const start = parseDate(key);
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  return `${trDate(start)} – ${trDate(end)}`;
}

export interface PeriodRow {
  key: string;
  income: number;
  expense: number;
  net: number;
  count: number;
}

/** Dönem bazında toplamlar, en yeni dönem üstte. */
export function summarize(txs: Tx[], p: Period): PeriodRow[] {
  const map = new Map<string, PeriodRow>();
  for (const t of txs) {
    const key = periodKey(t.date, p);
    const row = map.get(key) ?? { key, income: 0, expense: 0, net: 0, count: 0 };
    if (t.type === "income") row.income += t.amount;
    else row.expense += t.amount;
    row.net = row.income - row.expense;
    row.count++;
    map.set(key, row);
  }
  return [...map.values()].sort((a, b) => (a.key < b.key ? 1 : -1));
}

export function totals(txs: Tx[]) {
  let income = 0;
  let expense = 0;
  for (const t of txs) (t.type === "income" ? (income += t.amount) : (expense += t.amount));
  return { income, expense, net: income - expense };
}

export interface CategoryShare {
  category: string;
  amount: number;
  pct: number;
}

export function categoryBreakdown(txs: Tx[], type: TxType): CategoryShare[] {
  const m = new Map<string, number>();
  let sum = 0;
  for (const t of txs) {
    if (t.type !== type) continue;
    m.set(t.category, (m.get(t.category) ?? 0) + t.amount);
    sum += t.amount;
  }
  return [...m.entries()]
    .map(([category, amount]) => ({ category, amount, pct: sum > 0 ? (amount / sum) * 100 : 0 }))
    .sort((a, b) => b.amount - a.amount);
}

/** Son `days` gün (bugün dahil). */
export function lastDays(txs: Tx[], today: string, days: number): Tx[] {
  const from = parseDate(today);
  from.setDate(from.getDate() - (days - 1));
  const f = fmtDate(from);
  return txs.filter((t) => t.date >= f && t.date <= today);
}

const csvCell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;

export function toCSV(txs: Tx[]): string {
  const head = ["Tarih", "Tür", "Kategori", "Tutar", "Not"].map(csvCell).join(",");
  const rows = [...txs]
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .map((t) => [t.date, t.type === "income" ? "Gelir" : "Gider", t.category, t.amount, t.note].map(csvCell).join(","));
  return "﻿" + [head, ...rows].join("\n"); // BOM: Excel'de Türkçe karakterler bozulmasın
}
