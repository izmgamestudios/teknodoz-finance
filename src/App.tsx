// src/App.tsx
import { useState } from "react";
import Backup from "./components/Backup";
import Badges from "./components/Badges";
import Header from "./components/Header";
import Insights from "./components/Insights";
import Learn from "./components/Learn";
import Ledger from "./components/Ledger";
import Portfolio from "./components/Portfolio";
import Simulators from "./components/Simulators";
import type { Tx } from "./lib/ledger";
import type { Holding, RiskProfile } from "./lib/portfolio";
import { LEDGER_KEY, PORTFOLIO_KEY, PROFILE_KEY, useLocalStorage } from "./lib/storage";

const TABS = [
  { id: "ledger", label: "💸 Gelir-Gider" },
  { id: "invest", label: "📊 Yatırım" },
  { id: "insights", label: "💡 Öneriler" },
  { id: "learn", label: "📚 Öğren" },
  { id: "sim", label: "🧪 Simülatör" },
  { id: "badges", label: "🏆 Rozetler" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function App() {
  const [tab, setTab] = useState<TabId>("ledger");
  const [txs, setTxs] = useLocalStorage<Tx[]>(LEDGER_KEY, []);
  const [holdings, setHoldings] = useLocalStorage<Holding[]>(PORTFOLIO_KEY, []);
  const [profile, setProfile] = useLocalStorage<RiskProfile>(PROFILE_KEY, "balanced");

  return (
    <div className="min-h-screen">
      <Header />
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="mx-auto max-w-3xl px-2 flex overflow-x-auto" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`px-3 py-3 text-sm font-medium border-b-2 whitespace-nowrap ${tab === t.id ? "border-emerald-600 text-emerald-700" : "border-transparent text-slate-500 hover:text-slate-800"}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </nav>
      <main className="mx-auto max-w-3xl px-4 py-6 space-y-5">
        {tab === "ledger" && <><Ledger txs={txs} setTxs={setTxs} /><Backup /></>}
        {tab === "invest" && <Portfolio holdings={holdings} setHoldings={setHoldings} />}
        {tab === "insights" && <Insights txs={txs} holdings={holdings} profile={profile} setProfile={setProfile} />}
        {tab === "learn" && <Learn />}
        {tab === "sim" && <Simulators />}
        {tab === "badges" && <Badges />}
      </main>
    </div>
  );
}
