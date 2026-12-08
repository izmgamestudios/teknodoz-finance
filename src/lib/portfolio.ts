// src/lib/portfolio.ts
// Yatırım takibi + kural tabanlı eğitim amaçlı öneri motoru. Kişiye özel yatırım tavsiyesi DEĞİLDİR.
import { categoryBreakdown, lastDays, totals, type Tx } from "./ledger";

export type AssetClass = "deposit" | "fund" | "gold" | "fx" | "stock" | "crypto" | "other";

export const ASSET_LABELS: Record<AssetClass, string> = {
  deposit: "Mevduat / Nakit",
  fund: "Fon",
  gold: "Altın",
  fx: "Döviz",
  stock: "Hisse",
  crypto: "Kripto",
  other: "Diğer",
};

export interface Holding {
  id: string;
  name: string;
  assetClass: AssetClass;
  quantity: number;
  buyPrice: number; // birim alış maliyeti (TL)
  currentPrice: number; // birim güncel fiyat (TL) — elle güncellenir
  buyDate: string;
}

export const valueOf = (h: Holding) => h.quantity * h.currentPrice;
export const costOf = (h: Holding) => h.quantity * h.buyPrice;

export interface ClassShare {
  assetClass: AssetClass;
  value: number;
  pct: number;
}

export interface PortfolioSummary {
  cost: number;
  value: number;
  pnl: number;
  pnlPct: number;
  byClass: ClassShare[];
}

export function summarizePortfolio(hs: Holding[]): PortfolioSummary {
  const cost = hs.reduce((s, h) => s + costOf(h), 0);
  const value = hs.reduce((s, h) => s + valueOf(h), 0);
  const m = new Map<AssetClass, number>();
  for (const h of hs) m.set(h.assetClass, (m.get(h.assetClass) ?? 0) + valueOf(h));
  const byClass = [...m.entries()]
    .map(([assetClass, v]) => ({ assetClass, value: v, pct: value > 0 ? (v / value) * 100 : 0 }))
    .sort((a, b) => b.value - a.value);
  return { cost, value, pnl: value - cost, pnlPct: cost > 0 ? ((value - cost) / cost) * 100 : 0, byClass };
}

export type RiskProfile = "conservative" | "balanced" | "growth";

export const PROFILES: Record<RiskProfile, { label: string; desc: string; target: Record<AssetClass, number> }> = {
  conservative: {
    label: "Temkinli",
    desc: "Sermaye korumayı öncelikler, dalgalanmaya düşük tolerans.",
    target: { deposit: 45, fund: 20, gold: 20, fx: 5, stock: 10, crypto: 0, other: 0 },
  },
  balanced: {
    label: "Dengeli",
    desc: "Orta vadeli büyüme için makul dalgalanmayı kabul eder.",
    target: { deposit: 25, fund: 25, gold: 15, fx: 5, stock: 25, crypto: 5, other: 0 },
  },
  growth: {
    label: "Büyüme odaklı",
    desc: "Uzun vade (7+ yıl) ve yüksek dalgalanma toleransı.",
    target: { deposit: 10, fund: 25, gold: 10, fx: 5, stock: 40, crypto: 10, other: 0 },
  },
};

export interface Insight {
  level: "good" | "warn" | "info";
  title: string;
  text: string;
}

const pct = (n: number) => `%${n.toFixed(0)}`;
const trMoney = (n: number) => new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 }).format(n) + " ₺";

export function buildInsights(txs: Tx[], holdings: Holding[], today: string): Insight[] {
  const out: Insight[] = [];
  const recent = lastDays(txs, today, 30);

  // --- Nakit akışı ---
  if (recent.length === 0) {
    out.push({ level: "info", title: "Veri bekleniyor", text: "Son 30 günde gelir/gider kaydı yok. Birkaç işlem ekleyince kişiselleştirilmiş içgörüler burada görünür." });
  } else {
    const t = totals(recent);
    if (t.expense > t.income) {
      out.push({ level: "warn", title: "Giderler geliri aşıyor", text: `Son 30 günde ${trMoney(t.expense - t.income)} açık var. Önce değişken giderleri (yemek, eğlence, abonelik) gözden geçir.` });
    } else if (t.income > 0) {
      const rate = ((t.income - t.expense) / t.income) * 100;
      if (rate >= 20) out.push({ level: "good", title: `Tasarruf oranı ${pct(rate)}`, text: "50/30/20 kuralındaki %20 hedefini yakalıyorsun. Bu payı otomatik yatırıma bağlamayı düşün." });
      else if (rate < 10) out.push({ level: "warn", title: `Tasarruf oranı ${pct(rate)}`, text: "Hedef en az %10–20. En büyük gider kategorini küçültmek en hızlı kaldıraçtır." });
      else out.push({ level: "info", title: `Tasarruf oranı ${pct(rate)}`, text: "Fena değil; %20'ye yaklaşmak için ayda küçük bir kesinti yeterli olabilir." });
    }
    const top = categoryBreakdown(recent, "expense")[0];
    if (top && top.pct > 40) {
      out.push({ level: "info", title: `Gider ağırlığı: ${top.category}`, text: `Harcamaların ${pct(top.pct)}'i tek kategoride. Bu kalemde pazarlık/alternatif aramak en yüksek etkiyi verir.` });
    }
  }

  // --- Acil durum fonu ---
  const monthlyExpense = totals(recent).expense;
  const s = summarizePortfolio(holdings);
  const liquid = holdings.filter((h) => h.assetClass === "deposit").reduce((a, h) => a + valueOf(h), 0);
  if (monthlyExpense > 0) {
    const months = liquid / monthlyExpense;
    if (months < 3) {
      out.push({ level: "warn", title: `Acil fon yaklaşık ${months.toFixed(1)} aylık`, text: `Hedef 3–6 ay (${trMoney(monthlyExpense * 3)} – ${trMoney(monthlyExpense * 6)}). Risk almadan önce önce bu güvenlik ağını tamamla. (Yalnızca "Mevduat/Nakit" varlıkları sayılır.)` });
    } else {
      out.push({ level: "good", title: `Acil fon yaklaşık ${months.toFixed(1)} aylık`, text: "Güvenlik ağın yeterli görünüyor." });
    }
  }

  // --- Portföy ---
  if (holdings.length === 0) {
    out.push({ level: "info", title: "Portföy boş", text: "Yatırım sekmesinden varlıklarını ekle; dağılım ve risk analizi otomatik çıkar." });
    return out;
  }
  if (s.value > 0) {
    const biggest = [...holdings].sort((a, b) => valueOf(b) - valueOf(a))[0];
    const share = (valueOf(biggest) / s.value) * 100;
    if (holdings.length >= 2 && share > 40) {
      out.push({ level: "warn", title: `Yoğunlaşma: ${biggest.name}`, text: `Portföyün ${pct(share)}'i tek varlıkta. Tek varlık riskini azaltmak için çeşitlendirmeyi düşün.` });
    }
    const top = s.byClass[0];
    if (top && top.pct > 60 && s.byClass.length > 1) {
      out.push({ level: "warn", title: `Sınıf yoğunlaşması: ${ASSET_LABELS[top.assetClass]}`, text: `Portföyün ${pct(top.pct)}'i tek varlık sınıfında.` });
    }
    const crypto = s.byClass.find((c) => c.assetClass === "crypto");
    if (crypto && crypto.pct > 10) {
      out.push({ level: "warn", title: `Kripto payı ${pct(crypto.pct)}`, text: "Çok yüksek dalgalanma gösteren varlık sınıfı; kaybetmeyi göze alabileceğin kadarıyla sınırlı tut." });
    }
    if (s.pnlPct <= -20) {
      out.push({ level: "info", title: `Portföy maliyetin ${pct(Math.abs(s.pnlPct))} altında`, text: "Panik satışı uzun vadeli getiriyi en çok bozan davranıştır. Karar vermeden önce yatırım gerekçeni ve vadeni yeniden değerlendir." });
    }
  }
  if (holdings.length < 3) {
    out.push({ level: "info", title: "Az sayıda varlık", text: "Farklı sınıflardan en az 3–4 varlıkla başlamak riski dağıtır." });
  }
  return out;
}

export interface AllocationGap {
  assetClass: AssetClass;
  current: number;
  target: number;
  diff: number; // current - target (puan)
}

export function allocationGaps(hs: Holding[], profile: RiskProfile): AllocationGap[] {
  const s = summarizePortfolio(hs);
  const target = PROFILES[profile].target;
  return (Object.keys(target) as AssetClass[]).map((assetClass) => {
    const current = s.byClass.find((c) => c.assetClass === assetClass)?.pct ?? 0;
    return { assetClass, current, target: target[assetClass], diff: current - target[assetClass] };
  });
}
