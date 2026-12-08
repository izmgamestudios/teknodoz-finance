// src/components/Backup.tsx
import { useRef } from "react";
import { LEDGER_KEY, PORTFOLIO_KEY, PROFILE_KEY } from "../lib/storage";

const KEYS = [LEDGER_KEY, PORTFOLIO_KEY, PROFILE_KEY] as const;

export default function Backup() {
  const file = useRef<HTMLInputElement>(null);

  const exportAll = () => {
    const data: Record<string, unknown> = {};
    for (const k of KEYS) {
      try {
        const raw = localStorage.getItem(k);
        if (raw) data[k] = JSON.parse(raw);
      } catch { /* yoksay */ }
    }
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "teknodoz-finans-yedek.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const importAll = async (f: File) => {
    try {
      const data = JSON.parse(await f.text()) as Record<string, unknown>;
      if (typeof data !== "object" || data === null) throw new Error("bad");
      if (!window.confirm("Mevcut gelir-gider ve portföy verisinin üzerine yazılacak. Devam?")) return;
      for (const k of KEYS) if (k in data) localStorage.setItem(k, JSON.stringify(data[k]));
      window.location.reload();
    } catch {
      window.alert("Geçersiz yedek dosyası.");
    }
  };

  return (
    <section className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-2">
      <h2 className="font-bold">💾 Veri yedeği</h2>
      <p className="text-xs text-slate-500">
        Verilerin yalnızca bu tarayıcıda saklanır (sunucuya gönderilmez). Cihaz/tarayıcı değiştirirsen yedeği buradan taşıyabilirsin.
      </p>
      <div className="flex gap-3 text-sm">
        <button onClick={exportAll} className="rounded-lg border border-slate-300 px-3 py-1.5 hover:border-emerald-500">Yedekle (JSON)</button>
        <button onClick={() => file.current?.click()} className="rounded-lg border border-slate-300 px-3 py-1.5 hover:border-emerald-500">Geri yükle</button>
        <input ref={file} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importAll(e.target.files[0])} />
      </div>
    </section>
  );
}
