"use client";

import { useEffect, useState, useCallback } from "react";
import { Search, ArrowLeft } from "lucide-react";
import type { ActionType } from "@/lib/ghg/transition-planning/types";

type BrowseSolution = {
  _id?: string;
  solutionName: string;
  source: string;
  sector: string;
  cluster: string;
  classification: string;
  adoptionUnit: string;
  effectivenessTCO2ePerUnit: number | null;
  effectivenessUnit: string;
  costUsdPerTCO2e: number | null;
};

type Props = {
  onSelect: (sol: BrowseSolution) => void;
  onBack: () => void;
};

const CLASS_BADGES: Record<string, string> = {
  HIGHLY_RECOMMENDED: "bg-green-100 text-green-700",
  WORTHWHILE: "bg-blue-100 text-blue-700",
  KEEP_WATCHING: "bg-yellow-100 text-yellow-700",
  NOT_RECOMMENDED: "bg-red-100 text-red-700",
  COMING_SOON: "bg-gray-100 text-gray-500",
};

export function sectorToActionType(sector: string): ActionType {
  const s = sector.toLowerCase();
  if (s.includes("transport")) return "TRANSPORT";
  if (s.includes("waste")) return "WASTE";
  if (s.includes("building") || s.includes("electricity")) return "ENERGY";
  if (s.includes("industry")) return "PROCESS";
  if (s.includes("food") || s.includes("agriculture") || s.includes("falo")) return "OTHER";
  if (s.includes("nature") || s.includes("carbon removal") || s.includes("forest")) return "OTHER";
  return "OTHER";
}

export default function SolutionBrowser({ onSelect, onBack }: Props) {
  const [solutions, setSolutions] = useState<BrowseSolution[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeSector, setActiveSector] = useState("ALL");
  const [sectors, setSectors] = useState<string[]>([]);

  const fetchCatalog = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (activeSector !== "ALL") params.set("sector", activeSector);
      params.set("limit", "200");
      const res = await fetch(`/api/transition/solutions/catalog?${params}`);
      const data = await res.json();
      if (data.success) {
        setSolutions(data.solutions);
        if (sectors.length === 0) {
          const unique = [...new Set(data.solutions.map((s: BrowseSolution) => s.sector).filter(Boolean))].sort() as string[];
          setSectors(unique);
        }
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [search, activeSector, sectors.length]);

  useEffect(() => { fetchCatalog(); }, [fetchCatalog]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 mb-2">
        <button onClick={onBack} className="text-gray-500 hover:text-gray-700">
          <ArrowLeft size={20} />
        </button>
        <h3 className="text-base font-semibold text-[#0F2F4A]">Browse Solutions Library</h3>
      </div>
      <p className="text-xs text-gray-500 -mt-2 mb-3">
        Browse solutions from Project Drawdown, IRENA &amp; IPCC — select a solution to auto-fill the action form.
      </p>

      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search solutions..." className="w-full rounded-lg border border-gray-300 pl-9 pr-3 py-2 text-sm text-black"
          />
        </div>
        <select
          value={activeSector} onChange={(e) => setActiveSector(e.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600"
        >
          <option value="ALL">All Sectors</option>
          {sectors.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="py-8 text-center text-sm text-gray-400">Loading solutions...</div>
      ) : solutions.length === 0 ? (
        <div className="py-8 text-center text-sm text-gray-400">No solutions found.</div>
      ) : (
        <div className="max-h-80 overflow-y-auto space-y-2 border rounded-lg p-2">
          {solutions.map((sol, i) => (
            <button
              key={sol._id || i}
              onClick={() => onSelect(sol)}
              className="w-full text-left rounded-lg border border-gray-200 p-3 hover:border-[#007a5a]/40 hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-sm font-medium text-black">{sol.solutionName}</div>
                  <div className="text-xs text-gray-500 mt-0.5">{sol.sector} — {sol.cluster}</div>
                </div>
                <span className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-medium ${CLASS_BADGES[sol.classification] || "bg-gray-100 text-gray-600"}`}>
                  {sol.classification.replace(/_/g, " ")}
                </span>
              </div>
              <div className="mt-1 text-xs text-gray-400">
                Unit: {sol.adoptionUnit && sol.adoptionUnit !== "—" ? sol.adoptionUnit : "—"} | Impact: {sol.effectivenessTCO2ePerUnit != null ? `${sol.effectivenessTCO2ePerUnit.toLocaleString()} ${sol.effectivenessUnit}` : <span className="text-amber-500 font-medium">Effectiveness data unavailable</span>}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
