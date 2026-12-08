// src/lib/ledger.test.ts
import { describe, expect, it } from "vitest";
import { categoryBreakdown, lastDays, periodKey, periodLabel, summarize, toCSV, totals, type Tx } from "./ledger";
import { PROFILES, allocationGaps, buildInsights, summarizePortfolio, type Holding } from "./portfolio";

const tx = (date: string, type: Tx["type"], amount: number, category = "Diğer"): Tx => ({ id: date + amount, date, type, amount, category, note: "" });

describe("ledger", () => {
  it("periodKey: hafta Pazartesi'ye, ay YYYY-MM'e gider", () => {
    expect(periodKey("2026-12-08", "week")).toBe("2026-12-07"); // 8 Aralık 2026 Salı
    expect(periodKey("2026-12-06", "week")).toBe("2026-11-30"); // Pazar → önceki Pazartesi
    expect(periodKey("2026-12-08", "month")).toBe("2026-12");
    expect(periodKey("2026-12-08", "day")).toBe("2026-12-08");
  });

  it("periodLabel", () => {
    expect(periodLabel("2026-12", "month")).toBe("Aralık 2026");
    expect(periodLabel("2026-12-07", "week")).toBe("07.12.2026 – 13.12.2026");
  });

  it("summarize: dönemlere göre toplar, yeniden eskiye sıralar", () => {
    const txs = [tx("2026-12-01", "income", 1000), tx("2026-12-02", "expense", 300), tx("2026-11-30", "expense", 50)];
    const m = summarize(txs, "month");
    expect(m.map((r) => r.key)).toEqual(["2026-12", "2026-11"]);
    expect(m[0]).toMatchObject({ income: 1000, expense: 300, net: 700, count: 2 });
    expect(summarize(txs, "day")).toHaveLength(3);
  });

  it("totals, categoryBreakdown, lastDays", () => {
    const txs = [tx("2026-12-01", "expense", 300, "Kira"), tx("2026-12-02", "expense", 100, "Market"), tx("2026-10-01", "income", 5)];
    expect(totals(txs)).toEqual({ income: 5, expense: 400, net: -395 });
    expect(categoryBreakdown(txs, "expense")[0]).toMatchObject({ category: "Kira", pct: 75 });
    expect(lastDays(txs, "2026-12-08", 30)).toHaveLength(2);
  });

  it("toCSV: tırnakları kaçırır ve BOM ekler", () => {
    const csv = toCSV([{ ...tx("2026-12-01", "expense", 10), note: 'a "b"' }]);
    expect(csv.startsWith("﻿")).toBe(true);
    expect(csv).toContain('"a ""b"""');
  });
});

describe("portfolio", () => {
  const h = (name: string, assetClass: Holding["assetClass"], qty: number, buy: number, cur: number): Holding => ({
    id: name, name, assetClass, quantity: qty, buyPrice: buy, currentPrice: cur, buyDate: "2026-01-01",
  });

  it("hedef dağılımlar %100 eder", () => {
    for (const p of Object.values(PROFILES)) expect(Object.values(p.target).reduce((a, b) => a + b, 0)).toBe(100);
  });

  it("summarizePortfolio: K/Z ve dağılım", () => {
    const s = summarizePortfolio([h("A", "stock", 10, 100, 150), h("B", "gold", 1, 500, 500)]);
    expect(s.cost).toBe(1500);
    expect(s.value).toBe(2000);
    expect(s.pnlPct).toBeCloseTo(33.33, 1);
    expect(s.byClass[0]).toMatchObject({ assetClass: "stock", pct: 75 });
  });

  it("allocationGaps: mevcut − hedef", () => {
    const g = allocationGaps([h("A", "stock", 1, 100, 100)], "conservative");
    expect(g.find((x) => x.assetClass === "stock")!.diff).toBe(90);
    expect(g.find((x) => x.assetClass === "deposit")!.diff).toBe(-45);
  });

  it("buildInsights: yoğunlaşma, acil fon ve gider>gelir uyarıları", () => {
    const txs = [tx("2026-12-01", "income", 1000), tx("2026-12-02", "expense", 1500, "Kira")];
    const ins = buildInsights(txs, [h("BTC", "crypto", 1, 100, 100), h("Fon", "fund", 1, 10, 10)], "2026-12-08");
    const titles = ins.map((i) => i.title).join("|");
    expect(titles).toContain("Giderler geliri aşıyor");
    expect(titles).toContain("Yoğunlaşma: BTC");
    expect(titles).toContain("Kripto payı");
    expect(ins.some((i) => i.title.startsWith("Acil fon") && i.level === "warn")).toBe(true);
  });
});
