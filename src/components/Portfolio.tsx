// src/components/Portfolio.tsx
import { useState, type Dispatch, type SetStateAction } from "react";
import { tl } from "../lib/finance";
import { fmtDate } from "../lib/ledger";
import { ASSET_LABELS, costOf, summarizePortfolio, valueOf, type AssetClass, type Holding } from "../lib/portfolio";
import { newId } from "../lib/storage";
import { Bar, Card, Field, Stat, inputCls, toneOf } from "./ui";

const num = (s: string) => Number(s.replace(",", "."));

export default function Portfolio({ holdings, setHoldings }: { holdings: Holding[]; setHoldings: Dispatch<SetStateAction<Holding[]>> }) {
  const [name, setName] = useState("");
  const [assetClass, setAssetClass] = useState<AssetClass>("fund");
  const [qty, setQty] = useState("");
  const [buy, setBuy] = useState("");
  const [cur, setCur] = useState("");
  const s = summarizePortfolio(holdings);

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const q = num(qty), b = num(buy), c = cur === "" ? b : num(cur);
    if (!name.trim() || ![q, b, c].every((n) => Number.isFinite(n) && n >= 0) || q <= 0) return;
    setHoldings((p) => [...p, { id: newId(), name: name.trim().slice(0, 40), assetClass, quantity: q, buyPrice: b, currentPrice: c, buyDate: fmtDate(new Date()) }]);
    setName(""); setQty(""); setBuy(""); setCur("");
  };

  const setPrice = (id: string, v: string) => {
    const n = num(v);
    if (Number.isFinite(n) && n >= 0) setHoldings((p) => p.map((h) => (h.id === id ? { ...h, currentPrice: n } : h)));
  };

  return (
    <div className="space-y-5">
      <Card title="➕ Varlık ekle">
        <form onSubmit={add} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Ad (ör. Altın gram, BIST fonu)">
              <input className={inputCls} required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label="Sınıf">
              <select className={inputCls} value={assetClass} onChange={(e) => setAssetClass(e.target.value as AssetClass)}>
                {(Object.keys(ASSET_LABELS) as AssetClass[]).map((k) => <option key={k} value={k}>{ASSET_LABELS[k]}</option>)}
              </select>
            </Field>
            <Field label="Adet / miktar">
              <input className={inputCls} inputMode="decimal" required value={qty} onChange={(e) => setQty(e.target.value)} />
            </Field>
            <Field label="Alış fiyatı (₺/birim)">
              <input className={inputCls} inputMode="decimal" required value={buy} onChange={(e) => setBuy(e.target.value)} />
            </Field>
            <Field label="Güncel fiyat (₺/birim)">
              <input className={inputCls} inputMode="decimal" placeholder="boşsa alış fiyatı" value={cur} onChange={(e) => setCur(e.target.value)} />
            </Field>
          </div>
          <button className="w-full rounded-xl bg-slate-900 text-white font-semibold py-2.5">Ekle</button>
        </form>
        <p className="text-xs text-slate-400">Fiyatlar elle girilir/güncellenir; canlı piyasa verisi bu sürümde yoktur.</p>
      </Card>

      <Card title="📊 Portföy özeti">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <Stat label="Maliyet" value={tl(s.cost)} />
          <Stat label="Güncel değer" value={tl(s.value)} />
          <Stat label="Kâr / Zarar" value={tl(s.pnl)} tone={toneOf(s.pnl)} />
          <Stat label="Getiri" value={`%${s.pnlPct.toFixed(1)}`} tone={toneOf(s.pnlPct)} />
        </div>
        {s.byClass.length > 0 && (
          <ul className="space-y-2">
            {s.byClass.map((c) => (
              <li key={c.assetClass}>
                <div className="flex justify-between text-sm">
                  <span>{ASSET_LABELS[c.assetClass]}</span>
                  <span className="text-slate-500">{tl(c.value)} · %{c.pct.toFixed(0)}</span>
                </div>
                <Bar pct={c.pct} />
              </li>
            ))}
          </ul>
        )}
      </Card>

      {holdings.length > 0 && (
        <Card title="📋 Varlıklar">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500 border-b border-slate-200">
                  <th className="py-2 pr-2 font-medium">Varlık</th>
                  <th className="py-2 px-2 font-medium text-right">Adet</th>
                  <th className="py-2 px-2 font-medium text-right">Güncel fiyat</th>
                  <th className="py-2 px-2 font-medium text-right">Değer</th>
                  <th className="py-2 px-2 font-medium text-right">K/Z</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {holdings.map((h) => {
                  const pnl = valueOf(h) - costOf(h);
                  return (
                    <tr key={h.id} className="border-b border-slate-100">
                      <td className="py-2 pr-2">
                        <div>{h.name}</div>
                        <div className="text-xs text-slate-400">{ASSET_LABELS[h.assetClass]}</div>
                      </td>
                      <td className="py-2 px-2 text-right">{h.quantity}</td>
                      <td className="py-2 px-2 text-right">
                        <input
                          aria-label={`${h.name} güncel fiyat`}
                          className="w-24 rounded border border-slate-200 px-2 py-1 text-right"
                          inputMode="decimal"
                          defaultValue={h.currentPrice}
                          onBlur={(e) => setPrice(h.id, e.target.value)}
                        />
                      </td>
                      <td className="py-2 px-2 text-right whitespace-nowrap">{tl(valueOf(h))}</td>
                      <td className={`py-2 px-2 text-right whitespace-nowrap font-semibold ${pnl < 0 ? "text-rose-600" : "text-emerald-600"}`}>{tl(pnl)}</td>
                      <td className="py-2 pl-2">
                        <button onClick={() => setHoldings((p) => p.filter((x) => x.id !== h.id))} aria-label="Sil" className="text-slate-300 hover:text-rose-600">✕</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
