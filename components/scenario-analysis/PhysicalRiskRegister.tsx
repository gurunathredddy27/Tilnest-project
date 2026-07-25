"use client";

import { useState, useMemo } from "react";
import type { PhysicalRiskRegisterRow } from "@/lib/ghg/scenario-analysis/types";
import { HEAT_LEVEL_MAP } from "@/lib/ghg/scenario-analysis/constants";
import { ArrowUpDown, ArrowUp, ArrowDown, Download } from "lucide-react";
import { downloadCsv } from "./exportCsv";

type Props = {
  rows: PhysicalRiskRegisterRow[];
};

type SortKey = "hazardLabel" | "hazardCategory" | "impactedAssets" | "financialImpact" | "heatLevel";

function formatCurrency(val: number): string {
  const abs = Math.abs(val);
  const sign = val < 0 ? "-" : "";
  if (abs >= 1e15) return `${sign}$${(abs / 1e15).toFixed(2)}Q`;
  if (abs >= 1e12) return `${sign}$${(abs / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(1)}B`;
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(1)}M`;
  if (abs >= 1e3) return `${sign}$${(abs / 1e3).toFixed(0)}K`;
  if (abs === 0) return "$0";
  return `${sign}$${abs.toLocaleString()}`;
}

const HEAT_SORT_ORDER: Record<string, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };

export default function PhysicalRiskRegister({ rows }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>("heatLevel");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir("asc"); }
  };

  const sorted = useMemo(() => {
    return [...rows].sort((a, b) => {
      let cmp = 0;
      if (sortKey === "hazardLabel") cmp = a.hazardLabel.localeCompare(b.hazardLabel);
      else if (sortKey === "hazardCategory") cmp = a.hazardCategory.localeCompare(b.hazardCategory);
      else if (sortKey === "impactedAssets") cmp = a.impactedAssets - b.impactedAssets;
      else if (sortKey === "financialImpact") cmp = a.financialImpact - b.financialImpact;
      else if (sortKey === "heatLevel") cmp = (HEAT_SORT_ORDER[a.heatLevel] ?? 99) - (HEAT_SORT_ORDER[b.heatLevel] ?? 99);
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [rows, sortKey, sortDir]);

  const SortIcon = ({ col }: { col: SortKey }) => {
    if (sortKey !== col) return <ArrowUpDown size={10} className="text-gray-300" />;
    return sortDir === "asc" ? <ArrowUp size={10} className="text-[#007a5a]" /> : <ArrowDown size={10} className="text-[#007a5a]" />;
  };

  const ACUTE_CHRONIC_COLORS = {
    ACUTE: { bg: "bg-red-50", text: "text-red-700" },
    CHRONIC: { bg: "bg-purple-50", text: "text-purple-700" },
  };

  return (
    <div className="bg-white rounded-xl border overflow-hidden">
      <div className="p-4 border-b flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-[#0f2f4a]">Physical Risk Register</h3>
          <p className="text-xs text-gray-400 mt-0.5">Acute and chronic hazard exposures with ISSB/TCFD mapping</p>
        </div>
        <button
          onClick={() =>
            downloadCsv(
              "physical-risk-register.csv",
              ["Hazard", "Type", "Driver", "Assets", "Financial Impact ($)", "Heat", "Framework"],
              sorted.map((r) => [
                r.hazardLabel,
                r.hazardCategory,
                r.driver,
                r.impactedAssets,
                r.financialImpact,
                r.heatLevel,
                r.frameworkTags.join("; "),
              ])
            )
          }
          className="flex items-center gap-1.5 text-[10px] text-gray-500 hover:text-[#007a5a] border rounded-lg px-2.5 py-1.5 hover:bg-[#007a5a]/5 transition-colors"
        >
          <Download size={12} /> Export CSV
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              {([
                { key: "hazardLabel" as SortKey, label: "Hazard" },
                { key: "hazardCategory" as SortKey, label: "Type" },
                { key: null, label: "Driver" },
                { key: "impactedAssets" as SortKey, label: "Assets" },
                { key: "financialImpact" as SortKey, label: "Financial Impact ($)" },
                { key: "heatLevel" as SortKey, label: "Heat" },
                { key: null, label: "Framework" },
              ]).map((col) => (
                <th
                  key={col.label}
                  className={`p-3 text-left text-[10px] text-gray-500 font-medium uppercase border-b ${col.key ? "cursor-pointer select-none hover:text-[#0f2f4a]" : ""}`}
                  onClick={() => col.key && handleSort(col.key)}
                >
                  <span className="flex items-center gap-1">
                    {col.label}
                    {col.key && <SortIcon col={col.key} />}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => {
              const heat = HEAT_LEVEL_MAP[row.heatLevel] || HEAT_LEVEL_MAP.MEDIUM;
              const catColor = ACUTE_CHRONIC_COLORS[row.hazardCategory];
              return (
                <tr key={row.hazardType} className="border-t hover:bg-gray-50/50">
                  <td className="p-3 text-[11px] font-medium text-[#0f2f4a]">{row.hazardLabel}</td>
                  <td className="p-3">
                    <span className={`rounded-full px-2 py-0.5 text-[9px] font-medium ${catColor.bg} ${catColor.text}`}>
                      {row.hazardCategory}
                    </span>
                  </td>
                  <td className="p-3 text-[10px] text-gray-600 max-w-[200px] truncate">{row.driver}</td>
                  <td className="p-3 text-[11px] text-[#0f2f4a] text-center">{row.impactedAssets}</td>
                  <td className="p-3 text-[11px] font-medium text-[#0f2f4a] text-right">{formatCurrency(row.financialImpact)}</td>
                  <td className="p-3">
                    <span className={`rounded-full px-2 py-0.5 text-[9px] font-medium ${heat.bg} ${heat.color}`}>
                      {heat.label}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-1">
                      {row.frameworkTags.map((tag) => (
                        <span key={tag} className="rounded bg-blue-50 text-blue-700 px-1.5 py-0.5 text-[8px] font-mono font-medium">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              );
            })}
            {sorted.length === 0 && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-xs text-gray-400">No physical risks identified</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
