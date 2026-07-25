"use client";

import { useState, useMemo } from "react";
import type { OpportunityRegisterRow, ReadinessStatus } from "@/lib/ghg/scenario-analysis/types";
import {
  OPPORTUNITY_CATEGORY_LABELS,
  OPPORTUNITY_CATEGORY_COLORS,
  READINESS_STATUS_MAP,
  READINESS_STATUS_OPTIONS,
} from "@/lib/ghg/scenario-analysis/constants";
import { ArrowUpDown, ArrowUp, ArrowDown, ChevronDown, Download } from "lucide-react";
import { downloadCsv } from "./exportCsv";

type Props = {
  rows: OpportunityRegisterRow[];
  onStatusChange: (opportunityId: string, status: ReadinessStatus) => void;
};

type SortKey = "opportunityName" | "category" | "potentialValue" | "readinessStatus";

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

const STATUS_SORT_ORDER: Record<string, number> = { ACTIVE: 0, IN_PROGRESS: 1, PLANNING: 2 };

export default function OpportunitiesRegister({ rows, onStatusChange }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>("potentialValue");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir("desc"); }
  };

  const sorted = useMemo(() => {
    return [...rows].sort((a, b) => {
      let cmp = 0;
      if (sortKey === "opportunityName") cmp = a.opportunityName.localeCompare(b.opportunityName);
      else if (sortKey === "category") cmp = a.category.localeCompare(b.category);
      else if (sortKey === "potentialValue") cmp = a.potentialValue - b.potentialValue;
      else if (sortKey === "readinessStatus") cmp = (STATUS_SORT_ORDER[a.readinessStatus] ?? 99) - (STATUS_SORT_ORDER[b.readinessStatus] ?? 99);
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
          <h3 className="text-sm font-semibold text-[#0f2f4a]">Climate Opportunities Register</h3>
          <p className="text-xs text-gray-400 mt-0.5">Mapped opportunities with potential value and readiness status</p>
        </div>
        <button
          onClick={() =>
            downloadCsv(
              "climate-opportunities-register.csv",
              ["Opportunity", "Type", "Mapped Risk", "Potential ($)", "Readiness"],
              sorted.map((r) => [
                r.opportunityName,
                r.category,
                r.mappedRiskName || "—",
                r.potentialValue,
                r.readinessStatus,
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
                { key: "opportunityName" as SortKey, label: "Opportunity" },
                { key: "category" as SortKey, label: "Type" },
                { key: null, label: "Mapped Risk" },
                { key: "potentialValue" as SortKey, label: "Potential ($)" },
                { key: "readinessStatus" as SortKey, label: "Readiness" },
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
              const catColor = OPPORTUNITY_CATEGORY_COLORS[row.category] || OPPORTUNITY_CATEGORY_COLORS.PRODUCTS_SERVICES;
              const status = READINESS_STATUS_MAP[row.readinessStatus];
              return (
                <tr key={row.opportunityId} className="border-t hover:bg-gray-50/50">
                  <td className="p-3 text-[11px] font-medium text-[#0f2f4a]">{row.opportunityName}</td>
                  <td className="p-3">
                    <span className={`rounded-full px-2 py-0.5 text-[9px] font-medium ${catColor.bg} ${catColor.text}`}>
                      {OPPORTUNITY_CATEGORY_LABELS[row.category]}
                    </span>
                  </td>
                  <td className="p-3 text-[10px] text-gray-600">{row.mappedRiskName || "—"}</td>
                  <td className="p-3 text-[11px] font-medium text-[#0f2f4a] text-right">{formatCurrency(row.potentialValue)}</td>
                  <td className="p-3">
                    <div className="relative">
                      <select
                        value={row.readinessStatus}
                        onChange={(e) => onStatusChange(row.opportunityId, e.target.value as ReadinessStatus)}
                        className={`appearance-none w-full rounded-lg px-2.5 py-1.5 pr-7 text-[10px] font-medium border-0 focus:outline-none focus:ring-1 focus:ring-[#007a5a]/30 ${status.bg} ${status.color}`}
                      >
                        {READINESS_STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                      <ChevronDown size={12} className="absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none opacity-50" />
                    </div>
                  </td>
                </tr>
              );
            })}
            {sorted.length === 0 && (
              <tr>
                <td colSpan={5} className="p-8 text-center text-xs text-gray-400">No opportunities mapped</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
