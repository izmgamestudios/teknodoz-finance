// src/components/Insights.tsx
import { useMemo, type Dispatch, type SetStateAction } from "react";
import { fmtDate, type Tx } from "../lib/ledger";
import { ASSET_LABELS, PROFILES, allocationGaps, buildInsights, type Holding, type RiskProfile } from "../lib/portfolio";
import { Card } from "./ui";

const TONE = {
  good: "border-emerald-300 bg-emerald-50",
  warn: "border-amber-300 bg-amber-50",
  info: "border-slate-200 bg-slate-50",
} as const;
const ICON = { good: "✅", warn: "⚠️", info: "ℹ️" } as const;

export default function Insights({
  txs, holdings, profile, setProfile,
}: { txs: Tx[]; holdings: Holding[]; profile: RiskProfile; setProfile: Dispatch<SetStateAction<RiskProfile>> }) {
  const today = fmtDate(new Date());
  const insights = useMemo(() => buildInsights(txs, holdings, today), [txs, holdings, today]);
  const gaps = useMemo(() => allocationGaps(holdings, profile), [holdings, profile]);
  const p = PROFILES[profile];

  return (
    <div className="space-y-5">
      <Card title="💡 Kişisel içgörüler">
        <ul className="space-y-2">
          {insights.map((i, k) => (
            <li key={k} className={`rounded-xl border p-3 ${TONE[i.level]}`}>
              <div className="font-semibold text-sm">{ICON[i.level]} {i.title}</div>
              <p className="text-sm text-slate-700 mt-0.5">{i.text}</p>
            </li>
          ))}
        </ul>
      </Card>

      <Card title="🎯 Hedef dağılım">
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Risk profili">
          {(Object.keys(PROFILES) as RiskProfile[]).map((k) => (
            <button key={k} aria-pressed={profile === k} onClick={() => setProfile(k)} className={`rounded-lg border py-2 text-sm font-semibold ${profile === k ? "bg-emerald-600 text-white border-emerald-600" : "bg-white text-slate-600 border-slate-300"}`}>
              {PROFILES[k].label}
            </button>
          ))}
        </div>
        <p className="text-xs text-slate-500">{p.desc}</p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500 border-b border-slate-200">
                <th className="py-2 pr-2 font-medium">Sınıf</th>
                <th className="py-2 px-2 font-medium text-right">Şu an</th>
                <th className="py-2 px-2 font-medium text-right">Hedef</th>
                <th className="py-2 pl-2 font-medium text-right">Fark</th>
              </tr>
            </thead>
            <tbody>
              {gaps.map((g) => (
                <tr key={g.assetClass} className="border-b border-slate-100">
                  <td className="py-2 pr-2">{ASSET_LABELS[g.assetClass]}</td>
                  <td className="py-2 px-2 text-right">%{g.current.toFixed(0)}</td>
                  <td className="py-2 px-2 text-right">%{g.target}</td>
                  <td className={`py-2 pl-2 text-right font-semibold ${Math.abs(g.diff) < 5 ? "text-slate-400" : g.diff > 0 ? "text-amber-600" : "text-sky-600"}`}>
                    {g.diff > 0 ? "+" : ""}{g.diff.toFixed(0)} puan
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {holdings.length === 0 && <p className="text-sm text-slate-500">Karşılaştırma için Yatırım sekmesinden varlık ekle.</p>}
      </Card>

      <p className="text-xs text-slate-500 leading-relaxed rounded-xl bg-slate-100 p-3">
        Bu bölüm kural tabanlı, genel ve eğitim amaçlı içgörüler üretir; belirli bir varlığı al/sat demez. Kişiye özel
        yatırım danışmanlığı yetkili kuruluşlar tarafından verilir ve bu içerik yatırım tavsiyesi değildir.
      </p>
    </div>
  );
}
