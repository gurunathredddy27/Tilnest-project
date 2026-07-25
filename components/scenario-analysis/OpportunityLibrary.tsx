"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import type { TransitionRisk, MappedOpportunity, OpportunityCategory, OpportunityDef } from "@/lib/ghg/scenario-analysis/types";
import {
  OPPORTUNITY_CATEGORY_LABELS,
  OPPORTUNITY_CATEGORY_COLORS,
} from "@/lib/ghg/scenario-analysis/constants";
import { useOpportunityLibrary } from "@/lib/ghg/scenario-analysis/useLciData";
import OpportunityCard from "./OpportunityCard";
import { Search, BookOpen, Database } from "lucide-react";

type Props = {
  materialRisks: TransitionRisk[];
  mappings: MappedOpportunity[];
  onAddToCanvas: (opportunity: OpportunityDef) => void;
};

const CATEGORIES: OpportunityCategory[] = ["PRODUCTS_SERVICES", "ENERGY_SOURCE", "RESOURCE_EFFICIENCY", "MARKETS"];

const SECTOR_CATEGORY_MAP: Record<string, OpportunityCategory> = {
  buildings: "RESOURCE_EFFICIENCY",
  electricity: "ENERGY_SOURCE",
  transportation: "PRODUCTS_SERVICES",
  industry: "RESOURCE_EFFICIENCY",
  food: "PRODUCTS_SERVICES",
  agriculture: "PRODUCTS_SERVICES",
  "food, agriculture, land & ocean (falo)": "PRODUCTS_SERVICES",
  "falo": "PRODUCTS_SERVICES",
  "falo & nature-based carbon removal": "PRODUCTS_SERVICES",
  nature: "MARKETS",
  "nature-based carbon removal": "MARKETS",
  health: "PRODUCTS_SERVICES",
  "health & education": "PRODUCTS_SERVICES",
  geoengineering: "MARKETS",
  "industrial carbon removal": "RESOURCE_EFFICIENCY",
  "buildings & electricity": "ENERGY_SOURCE",
  "buildings & industry": "RESOURCE_EFFICIENCY",
  "electricity & industry": "ENERGY_SOURCE",
  "industry, materials & waste": "RESOURCE_EFFICIENCY",
  "other energy": "ENERGY_SOURCE",
};

function sectorToCategory(sector: string): OpportunityCategory {
  const s = sector.toLowerCase().trim();
  for (const [key, cat] of Object.entries(SECTOR_CATEGORY_MAP)) {
    if (s.includes(key)) return cat;
  }
  return "MARKETS";
}

function inferMitigatesRiskCategories(sector: string, cluster: string): string[] {
  const s = sector.toLowerCase();
  const c = cluster.toLowerCase();
  const cats: string[] = [];
  if (s.includes("electricity") || s.includes("energy") || c.includes("efficiency") || c.includes("shift energy")) {
    cats.push("POLICY", "TECHNOLOGY");
  }
  if (s.includes("transport")) {
    cats.push("TECHNOLOGY", "POLICY");
  }
  if (s.includes("waste") || s.includes("industry") || s.includes("materials")) {
    cats.push("POLICY", "LEGAL");
  }
  if (s.includes("food") || s.includes("agriculture") || s.includes("nature") || s.includes("forest") || s.includes("land")) {
    cats.push("MARKET", "POLICY");
  }
  if (cats.length === 0) cats.push("POLICY", "MARKET");
  return [...new Set(cats)];
}

export default function OpportunityLibrary({ materialRisks, mappings, onAddToCanvas }: Props) {
  const [activeTab, setActiveTab] = useState<"library" | "solutions">("library");
  const { data: OPPORTUNITY_LIBRARY } = useOpportunityLibrary();

  // Solutions Library state
  const [solutions, setSolutions] = useState<any[]>([]);
  const [solutionsLoading, setSolutionsLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<OpportunityCategory | "">("");
  const [activeSolutionSector, setActiveSolutionSector] = useState("");

  const mappedIds = useMemo(
    () => new Set(mappings.map((m) => m.opportunityId)),
    [mappings]
  );

  const fetchSolutions = useCallback(async () => {
    setSolutionsLoading(true);
    try {
      const params = new URLSearchParams({ limit: "200" });
      if (activeSolutionSector) params.set("sector", activeSolutionSector);
      const res = await fetch(`/api/transition/solutions/catalog?${params}`);
      const data = await res.json();
      if (data.success) setSolutions(data.solutions || []);
    } catch {
    } finally {
      setSolutionsLoading(false);
    }
  }, [activeSolutionSector]);

  useEffect(() => {
    if (activeTab === "solutions") fetchSolutions();
  }, [activeTab, fetchSolutions]);

  const solutionSectors = useMemo(() => {
    return [...new Set(solutions.map((s: any) => s.sector).filter(Boolean))].sort() as string[];
  }, [solutions]);

  const solutionSearchResults = useMemo(() => {
    return solutions.filter((s: any) => {
      if (!search) return true;
      const q = search.toLowerCase();
      return (s.solutionName || "").toLowerCase().includes(q)
        || (s.sector || "").toLowerCase().includes(q)
        || (s.cluster || "").toLowerCase().includes(q);
    });
  }, [solutions, search]);

  const filtered = useMemo(() => {
    return OPPORTUNITY_LIBRARY.filter((opp) => {
      const matchSearch = !search ||
        opp.name.toLowerCase().includes(search.toLowerCase()) ||
        opp.description.toLowerCase().includes(search.toLowerCase());
      const matchCat = !activeCategory || opp.category === activeCategory;
      return matchSearch && matchCat;
    });
  }, [search, activeCategory]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    CATEGORIES.forEach((cat) => { c[cat] = OPPORTUNITY_LIBRARY.filter((o) => o.category === cat).length; });
    return c;
  }, []);

  const handleSolutionClick = (sol: any) => {
    const cat = sectorToCategory(sol.sector);
    const safeId = "SOLUTION_" + (sol.solutionName || "").replace(/[^a-zA-Z0-9]/g, "_");
    if (mappedIds.has(safeId)) return;

    const opp: OpportunityDef = {
      id: safeId,
      name: sol.solutionName || "Unknown Solution",
      category: cat,
      description: `${sol.sector} — ${sol.cluster || ""}${sol.effectivenessTCO2ePerUnit != null ? ` | ${sol.effectivenessTCO2ePerUnit.toLocaleString()} ${sol.effectivenessUnit || "tCO₂e/yr"} per ${sol.adoptionUnit || "unit"}` : ""}`,
      mitigatesRiskCategories: inferMitigatesRiskCategories(sol.sector || "", sol.cluster || "") as any[],
      source: sol.source || "PROJECT_DRAWDOWN",
      solutionInfo: {
        source: sol.source || "PROJECT_DRAWDOWN",
        sector: sol.sector || "",
        cluster: sol.cluster || "",
        effectivenessTCO2ePerUnit: sol.effectivenessTCO2ePerUnit ?? null,
        costUsdPerTCO2e: sol.costUsdPerTCO2e ?? null,
        adoptionUnit: sol.adoptionUnit || "",
      },
    };
    onAddToCanvas(opp);
  };

  return (
    <div className="bg-white rounded-xl border p-4">
      {/* Tabs */}
      <div className="flex gap-0 mb-3 border-b border-gray-200">
        <button
          onClick={() => setActiveTab("library")}
          className={`flex items-center gap-1.5 pb-2 px-3 text-xs font-medium border-b-2 transition-colors ${
            activeTab === "library"
              ? "border-[#007a5a] text-[#007a5a]"
              : "border-transparent text-gray-400 hover:text-gray-600"
          }`}
        >
          <BookOpen size={14} />
          Opportunity Library
        </button>
        <button
          onClick={() => setActiveTab("solutions")}
          className={`flex items-center gap-1.5 pb-2 px-3 text-xs font-medium border-b-2 transition-colors ${
            activeTab === "solutions"
              ? "border-[#007a5a] text-[#007a5a]"
              : "border-transparent text-gray-400 hover:text-gray-600"
          }`}
        >
          <Database size={14} />
          Solutions Library
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-3">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={activeTab === "library" ? "Search opportunities..." : "Search solutions..."}
          className="w-full border rounded-lg pl-9 pr-3 py-2 text-xs text-black placeholder:text-gray-400"
        />
      </div>

      {/* === OPPORTUNITY LIBRARY TAB === */}
      {activeTab === "library" && (
        <>
          <div className="flex flex-wrap gap-1.5 mb-3">
            <button
              onClick={() => setActiveCategory("")}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                !activeCategory ? "bg-[#007a5a] text-white" : "bg-gray-100 text-gray-500 hover:bg-gray-200"
              }`}
            >
              All
            </button>
            {CATEGORIES.map((cat) => {
              const colors = OPPORTUNITY_CATEGORY_COLORS[cat];
              const isActive = activeCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(isActive ? "" : cat)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    isActive
                      ? `${colors.bg} ${colors.text} ring-1 ring-current/20`
                      : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                  }`}
                >
                  {OPPORTUNITY_CATEGORY_LABELS[cat]}
                  <span className="ml-1 opacity-60">{counts[cat]}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
            {filtered.map((opp) => (
              <div
                key={opp.id}
                onClick={() => !mappedIds.has(opp.id) && onAddToCanvas(opp)}
                className={`${mappedIds.has(opp.id) ? "opacity-50 cursor-default" : "cursor-pointer"}`}
              >
                <OpportunityCard
                  opportunity={opp}
                  materialRisks={materialRisks}
                  mapping={mappings.find((m) => m.opportunityId === opp.id)}
                  onMap={() => {}}
                  onUnmap={() => {}}
                  onUpdateNotes={() => {}}
                  isSidebar
                />
              </div>
            ))}
            {filtered.length === 0 && (
              <p className="text-center text-xs text-gray-400 py-6">No opportunities match your search</p>
            )}
          </div>
        </>
      )}

      {/* === SOLUTIONS LIBRARY TAB === */}
      {activeTab === "solutions" && (
        <>
          {/* Sector filter */}
          <div className="flex flex-wrap gap-1.5 mb-3">
            <button
              onClick={() => setActiveSolutionSector("")}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                !activeSolutionSector ? "bg-[#007a5a] text-white" : "bg-gray-100 text-gray-500 hover:bg-gray-200"
              }`}
            >
              All
            </button>
            {solutionSectors.map((sector) => (
              <button
                key={sector}
                onClick={() => setActiveSolutionSector(activeSolutionSector === sector ? "" : sector)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  activeSolutionSector === sector
                    ? "bg-[#0B8F72]/10 text-[#0B8F72] ring-1 ring-[#0B8F72]/30"
                    : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                }`}
              >
                {sector}
              </button>
            ))}
          </div>

          {/* Solutions list */}
          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
            {solutionsLoading ? (
              <p className="text-center text-xs text-gray-400 py-6">Loading solutions...</p>
            ) : solutionSearchResults.length === 0 ? (
              <p className="text-center text-xs text-gray-400 py-6">No solutions match your search</p>
            ) : (
              solutionSearchResults.map((sol: any, i: number) => {
                const safeId = "SOLUTION_" + (sol.solutionName || "").replace(/[^a-zA-Z0-9]/g, "_");
                const isMapped = mappedIds.has(safeId);
                const cat = sectorToCategory(sol.sector);
                const catColor = OPPORTUNITY_CATEGORY_COLORS[cat] || OPPORTUNITY_CATEGORY_COLORS.MARKETS;
                return (
                  <button
                    key={safeId + "_" + i}
                    onClick={() => handleSolutionClick(sol)}
                    disabled={isMapped}
                    className={`w-full text-left rounded-lg border p-3 transition-colors ${
                      isMapped
                        ? "border-gray-100 opacity-50 cursor-default"
                        : "border-gray-200 hover:border-[#007a5a]/40 hover:bg-gray-50 cursor-pointer"
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${catColor.bg} ${catColor.text}`}>
                            {OPPORTUNITY_CATEGORY_LABELS[cat]}
                          </span>
                          <span className="text-[10px] text-gray-400">{sol.source || "PROJECT_DRAWDOWN"}</span>
                        </div>
                        <p className="text-xs font-semibold text-[#0f2f4a]">{sol.solutionName}</p>
                        <p className="text-[11px] text-gray-500 mt-0.5">{sol.sector}{sol.cluster ? ` — ${sol.cluster}` : ""}</p>
                        {sol.effectivenessTCO2ePerUnit != null ? (
                          <p className="text-[10px] text-gray-400 mt-0.5">
                            {sol.effectivenessTCO2ePerUnit.toLocaleString()} {sol.effectivenessUnit || "tCO₂e/yr"} per {sol.adoptionUnit || "unit"}
                            {sol.costUsdPerTCO2e != null ? ` | $${sol.costUsdPerTCO2e}/tCO₂e` : ""}
                          </p>
                        ) : (
                          <p className="text-[10px] text-amber-500 mt-0.5 font-medium">Effectiveness data unavailable</p>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
            <p className="text-[10px] text-gray-400 mt-2 italic text-center">
              Solutions from Project Drawdown, IRENA &amp; IPCC. Click to add as an opportunity.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
