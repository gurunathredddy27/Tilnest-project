"use client";

import { useEffect, useState, useCallback } from "react";
import { Search } from "lucide-react";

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

export default function CatalogStep({ onSelect, onBack }: Props) {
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
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
        <h2 className="mb-1 text-lg font-semibold text-[#0f2f4a]">Solution Catalog</h2>
        <p className="mb-4 text-sm text-gray-500">Browse the climate solutions library. Select one to calculate your adoption impact.</p>

        <div className="mb-4 flex items-center gap-3">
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
          <div className="py-8 text-center text-sm text-gray-400">No solutions found. Try a different search.</div>
        ) : (
          <div className="max-h-96 overflow-y-auto space-y-2">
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
                  Unit: {sol.adoptionUnit || "—"} | Impact: {sol.effectivenessTCO2ePerUnit != null ? `${sol.effectivenessTCO2ePerUnit.toLocaleString()} ${sol.effectivenessUnit}` : "—"}
                </div>
              </button>
            ))}
          </div>
        )}

        <div className="mt-6 flex justify-between">
          <button onClick={onBack} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600">Back</button>
        </div>
      </div>
    </div>
  );
}
