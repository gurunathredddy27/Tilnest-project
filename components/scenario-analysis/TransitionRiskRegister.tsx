"use client";

import { useState, useMemo } from "react";
import type { TransitionRiskRegisterRow } from "@/lib/ghg/scenario-analysis/types";
import { TRANSITION_RISK_CATEGORY_LABELS, TRANSITION_RISK_CATEGORY_COLORS, HEAT_LEVEL_MAP } from "@/lib/ghg/scenario-analysis/constants";
import { ArrowUpDown, ArrowUp, ArrowDown, Download } from "lucide-react";
import { downloadCsv } from "./exportCsv";

type Props = {
  rows: TransitionRiskRegisterRow[];
};

type SortKey = "riskName" | "category" | "likelihood" | "impactAmount" | "heatLevel";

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

export default function TransitionRiskRegister({ rows }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>("heatLevel");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const sorted = useMemo(() => {
    return [...rows].sort((a, b) => {
      let cmp = 0;
      if (sortKey === "riskName") cmp = a.riskName.localeCompare(b.riskName);
      else if (sortKey === "category") cmp = a.category.localeCompare(b.category);
      else if (sortKey === "likelihood") cmp = a.likelihood.localeCompare(b.likelihood);
      else if (sortKey === "impactAmount") cmp = a.impactAmount - b.impactAmount;
      else if (sortKey === "heatLevel") cmp = (HEAT_SORT_ORDER[a.heatLevel] ?? 99) - (HEAT_SORT_ORDER[b.heatLevel] ?? 99);
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [rows, sortKey, sortDir]);

  const SortIcon = ({ col }: { col: SortKey }) => {
    if (sortKey !== col) return <ArrowUpDown size={10} className="text-gray-300" />;
    return sortDir === "asc" ? <ArrowUp size={10} className="text-[#007a5a]" /> : <ArrowDown size={10} className="text-[#007a5a]" />;
  };

  return (
    <div className="bg-white rounded-xl border overflow-hidden">
      <div className="p-4 border-b flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-[#0f2f4a]">Transition Risk Register</h3>
          <p className="text-xs text-gray-400 mt-0.5">Quantified transition risks with ISSB/TCFD framework mapping</p>
        </div>
        <button
          onClick={() =>
            downloadCsv(
              "transition-risk-register.csv",
              ["Risk", "Category", "Driver", "Horizon", "Likelihood", "Impact ($)", "Heat", "Framework"],
              sorted.map((r) => [
                r.riskName,
                r.category,
                r.driver,
                r.timeHorizon,
                r.likelihood,
                r.impactAmount,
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
                { key: "riskName" as SortKey, label: "Risk" },
                { key: "category" as SortKey, label: "Category" },
                { key: null, label: "Driver" },
                { key: null, label: "Horizon" },
                { key: "likelihood" as SortKey, label: "Likelihood" },
                { key: "impactAmount" as SortKey, label: "Impact ($)" },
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
              const catColor = TRANSITION_RISK_CATEGORY_COLORS[row.category] || { bg: "bg-gray-50", text: "text-gray-700", border: "border-gray-200" };
              const heat = HEAT_LEVEL_MAP[row.heatLevel] || HEAT_LEVEL_MAP.MEDIUM;
              return (
                <tr key={row.riskId} className="border-t hover:bg-gray-50/50">
                  <td className="p-3 text-[11px] font-medium text-[#0f2f4a]">{row.riskName}</td>
                  <td className="p-3">
                    <span className={`rounded-full px-2 py-0.5 text-[9px] font-medium ${catColor.bg} ${catColor.text}`}>
                      {TRANSITION_RISK_CATEGORY_LABELS[row.category]}
                    </span>
                  </td>
                  <td className="p-3 text-[10px] text-gray-600 max-w-[200px] truncate">{row.driver}</td>
                  <td className="p-3 text-[10px] text-gray-600">{row.timeHorizon}</td>
                  <td className="p-3 text-[10px] text-gray-600">{row.likelihood}</td>
                  <td className="p-3 text-[11px] font-medium text-[#0f2f4a] text-right">{formatCurrency(row.impactAmount)}</td>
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
                <td colSpan={8} className="p-8 text-center text-xs text-gray-400">No transition risks mapped</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
