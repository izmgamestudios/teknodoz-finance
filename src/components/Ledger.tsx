// src/components/Ledger.tsx
import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import {
  EXPENSE_CATEGORIES, INCOME_CATEGORIES, categoryBreakdown, fmtDate, periodLabel, summarize, toCSV, totals,
  type Period, type Tx, type TxType,
} from "../lib/ledger";
import { newId } from "../lib/storage";
import { tl } from "../lib/finance";
import { Bar, Card, Field, Stat, inputCls, toneOf } from "./ui";

const PERIODS: { id: Period; label: string }[] = [
  { id: "day", label: "Günlük" },
  { id: "week", label: "Haftalık" },
  { id: "month", label: "Aylık" },
];

function download(name: string, content: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Ledger({ txs, setTxs }: { txs: Tx[]; setTxs: Dispatch<SetStateAction<Tx[]>> }) {
  const [type, setType] = useState<TxType>("expense");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(() => fmtDate(new Date()));
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [note, setNote] = useState("");
  const [period, setPeriod] = useState<Period>("month");

  const cats = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const rows = useMemo(() => summarize(txs, period), [txs, period]);
  const all = totals(txs);
  const breakdown = useMemo(() => categoryBreakdown(txs, "expense").slice(0, 6), [txs]);
  const recent = useMemo(() => [...txs].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id.localeCompare(a.id))).slice(0, 15), [txs]);

  const changeType = (t: TxType) => {
    setType(t);
    setCategory(t === "income" ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
  };

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(amount.replace(",", "."));
    if (!Number.isFinite(n) || n <= 0 || !date) return;
    setTxs((p) => [...p, { id: newId(), date, type, category, amount: n, note: note.trim().slice(0, 120) }]);
    setAmount("");
    setNote("");
  };

  return (
    <div className="space-y-5">
      <Card title="➕ Yeni işlem">
        <form onSubmit={add} className="space-y-3">
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="İşlem türü">
            {(["expense", "income"] as const).map((t) => (
              <button
                type="button"
                key={t}
                onClick={() => changeType(t)}
                aria-pressed={type === t}
                className={`rounded-lg py-2 text-sm font-semibold border ${type === t ? (t === "income" ? "bg-emerald-600 text-white border-emerald-600" : "bg-rose-600 text-white border-rose-600") : "bg-white text-slate-600 border-slate-300"}`}
              >
                {t === "income" ? "Gelir" : "Gider"}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Tutar (₺)">
              <input className={inputCls} inputMode="decimal" required value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" />
            </Field>
            <Field label="Tarih">
              <input className={inputCls} type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
            <Field label="Kategori">
              <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value)}>
                {cats.map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Not (opsiyonel)">
              <input className={inputCls} maxLength={120} value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
          </div>
          <button className="w-full rounded-xl bg-slate-900 text-white font-semibold py-2.5">Kaydet</button>
        </form>
      </Card>

      <Card
        title="📅 Gelir-Gider Tablosu"
        right={
          <div className="flex rounded-lg border border-slate-300 overflow-hidden text-xs" role="tablist">
            {PERIODS.map((p) => (
              <button key={p.id} role="tab" aria-selected={period === p.id} onClick={() => setPeriod(p.id)} className={`px-3 py-1.5 ${period === p.id ? "bg-emerald-600 text-white" : "bg-white text-slate-600"}`}>
                {p.label}
              </button>
            ))}
          </div>
        }
      >
        <div className="grid grid-cols-3 gap-2">
          <Stat label="Toplam gelir" value={tl(all.income)} tone="good" />
          <Stat label="Toplam gider" value={tl(all.expense)} tone="bad" />
          <Stat label="Net" value={tl(all.net)} tone={toneOf(all.net)} />
        </div>
        {rows.length === 0 ? (
          <p className="text-sm text-slate-500">Henüz işlem yok. Yukarıdan ilk kaydını ekle.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500 border-b border-slate-200">
                  <th className="py-2 pr-2 font-medium">Dönem</th>
                  <th className="py-2 px-2 font-medium text-right">Gelir</th>
                  <th className="py-2 px-2 font-medium text-right">Gider</th>
                  <th className="py-2 pl-2 font-medium text-right">Net</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.key} className="border-b border-slate-100">
                    <td className="py-2 pr-2 whitespace-nowrap">{periodLabel(r.key, period)}</td>
                    <td className="py-2 px-2 text-right text-emerald-700 whitespace-nowrap">{tl(r.income)}</td>
                    <td className="py-2 px-2 text-right text-rose-700 whitespace-nowrap">{tl(r.expense)}</td>
                    <td className={`py-2 pl-2 text-right font-semibold whitespace-nowrap ${r.net < 0 ? "text-rose-600" : "text-slate-900"}`}>{tl(r.net)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {breakdown.length > 0 && (
        <Card title="🧾 Gider dağılımı">
          <ul className="space-y-2">
            {breakdown.map((c) => (
              <li key={c.category}>
                <div className="flex justify-between text-sm">
                  <span>{c.category}</span>
                  <span className="text-slate-500">{tl(c.amount)} · %{c.pct.toFixed(0)}</span>
                </div>
                <Bar pct={c.pct} color="bg-rose-400" />
              </li>
            ))}
          </ul>
        </Card>
      )}

      {recent.length > 0 && (
        <Card
          title="🕒 Son işlemler"
          right={
            <button onClick={() => download("gelir-gider.csv", toCSV(txs), "text/csv;charset=utf-8")} className="text-xs text-emerald-700 underline">
              CSV indir
            </button>
          }
        >
          <ul className="divide-y divide-slate-100">
            {recent.map((t) => (
              <li key={t.id} className="py-2 flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <div className="truncate">{t.category}{t.note && <span className="text-slate-400"> · {t.note}</span>}</div>
                  <div className="text-xs text-slate-400">{t.date}</div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className={`font-semibold ${t.type === "income" ? "text-emerald-700" : "text-rose-700"}`}>
                    {t.type === "income" ? "+" : "−"}{tl(t.amount)}
                  </span>
                  <button onClick={() => setTxs((p) => p.filter((x) => x.id !== t.id))} aria-label="Sil" className="text-slate-300 hover:text-rose-600">✕</button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
