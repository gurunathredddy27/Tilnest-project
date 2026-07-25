"use client";

import { Fragment, useMemo } from "react";
import type {
  FinancialModelerRow,
  MappedOpportunity,
  OpportunityCategory,
  PhaseFinancials,
  NGFSScenarioId,
} from "@/lib/ghg/scenario-analysis/types";
import {
  OPPORTUNITY_CATEGORY_LABELS,
  OPPORTUNITY_CATEGORY_COLORS,
  PHASE_LABELS,
  PHASE_COLORS,
  NGFS_SCENARIOS,
} from "@/lib/ghg/scenario-analysis/constants";
import { DollarSign, TrendingUp, TrendingDown, Calculator } from "lucide-react";

type Props = {
  rows: FinancialModelerRow[];
  mappedOpportunities: MappedOpportunity[];
  onRowsChange: (rows: FinancialModelerRow[]) => void;
  selectedScenario: NGFSScenarioId | "";
  onScenarioChange: (scenarioId: NGFSScenarioId | "") => void;
  availableScenarios: NGFSScenarioId[];
};

const PHASES = ["short", "medium", "long"] as const;
type PhaseKey = (typeof PHASES)[number];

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

function phaseTotal(phase: PhaseFinancials): number {
  return phase.opexSavings + phase.newRevenue;
}

export default function FinancialModeler({ rows, mappedOpportunities, onRowsChange, selectedScenario, onScenarioChange, availableScenarios }: Props) {
  const activeOpps = mappedOpportunities.filter((m) => m.mappedRiskId && m.opportunityId);
  const scenarioDefs = NGFS_SCENARIOS.filter((s) => availableScenarios.includes(s.id));

  const totalCapex = useMemo(() => rows.reduce((s, r) => s + r.implementationCapex, 0), [rows]);

  const phaseSums = useMemo(() => {
    const sums: Record<PhaseKey, { opexSavings: number; newRevenue: number; total: number }> = {
      short: { opexSavings: 0, newRevenue: 0, total: 0 },
      medium: { opexSavings: 0, newRevenue: 0, total: 0 },
      long: { opexSavings: 0, newRevenue: 0, total: 0 },
    };
    rows.forEach((r) => {
      PHASES.forEach((p) => {
        sums[p].opexSavings += r[p].opexSavings;
        sums[p].newRevenue += r[p].newRevenue;
        sums[p].total += phaseTotal(r[p]);
      });
    });
    return sums;
  }, [rows]);

  const grandTotalReturn = useMemo(
    () => PHASES.reduce((s, p) => s + phaseSums[p].total, 0),
    [phaseSums]
  );
  const roi = totalCapex > 0 ? ((grandTotalReturn - totalCapex) / totalCapex) * 100 : 0;
  const roiPositive = roi >= 0;

  const updateRow = (idx: number, field: string, value: number) => {
    const next = [...rows];
    if (field === "implementationCapex") {
      next[idx] = { ...next[idx], implementationCapex: value };
    } else {
      const [phase, subField] = field.split(".") as [PhaseKey, "opexSavings" | "newRevenue"];
      next[idx] = {
        ...next[idx],
        [phase]: { ...next[idx][phase], [subField]: value },
      };
    }
    onRowsChange(next);
  };

  if (activeOpps.length === 0) {
    return (
      <div className="bg-white rounded-xl border p-12 text-center">
        <Calculator size={40} className="mx-auto text-gray-300 mb-3" />
        <p className="text-sm font-medium text-gray-500">No mapped opportunities yet</p>
        <p className="text-xs text-gray-400 mt-1">
          Go to the Opportunity Sandbox tab to map opportunities to risks first.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center">
              <DollarSign size={16} className="text-red-600" />
            </div>
            <span className="text-[10px] text-gray-500 font-medium uppercase tracking-wide">Total CapEx</span>
          </div>
          <p className="text-2xl font-bold text-[#0f2f4a]">{formatCurrency(totalCapex)}</p>
        </div>

        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-[#007a5a]/10 flex items-center justify-center">
              <TrendingUp size={16} className="text-[#007a5a]" />
            </div>
            <span className="text-[10px] text-gray-500 font-medium uppercase tracking-wide">Total Return</span>
          </div>
          <p className="text-2xl font-bold text-[#007a5a]">{formatCurrency(grandTotalReturn)}</p>
        </div>

        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${roiPositive ? "bg-[#007a5a]/10" : "bg-red-50"}`}>
              {roiPositive ? (
                <TrendingUp size={16} className="text-[#007a5a]" />
              ) : (
                <TrendingDown size={16} className="text-red-600" />
              )}
            </div>
            <span className="text-[10px] text-gray-500 font-medium uppercase tracking-wide">Net ROI</span>
          </div>
          <p className={`text-2xl font-bold ${roiPositive ? "text-[#007a5a]" : "text-red-600"}`}>
            {roiPositive ? "+" : ""}{roi.toFixed(0)}%
          </p>
        </div>

        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
              <Calculator size={16} className="text-blue-600" />
            </div>
            <span className="text-[10px] text-gray-500 font-medium uppercase tracking-wide">Opportunities</span>
          </div>
          <p className="text-2xl font-bold text-[#0f2f4a]">{rows.length}</p>
        </div>
      </div>

      {/* Scenario Selector */}
      <div className="bg-white rounded-xl border p-4 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-[#0f2f4a]">Opportunity Financial Modeler</h3>
          <p className="text-xs text-gray-400 mt-0.5">Enter implementation costs and projected returns per time horizon</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500">Scenario:</span>
          <select
            value={selectedScenario}
            onChange={(e) => onScenarioChange(e.target.value as NGFSScenarioId | "")}
            className="border rounded-lg px-3 py-1.5 text-xs font-medium text-black bg-white focus:outline-none focus:ring-1 focus:ring-[#007a5a]/30"
          >
            <option value="">All Scenarios (Combined)</option>
            {scenarioDefs.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Spreadsheet Grid */}
      <div className="bg-white rounded-xl border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[1100px]">
            <thead>
              {/* Phase Group Headers */}
              <tr className="bg-gray-50">
                <th className="p-2 border-r border-b" rowSpan={2}>
                  <span className="text-[10px] text-gray-500 font-medium uppercase tracking-wide">Opportunity</span>
                </th>
                <th className="p-2 border-r border-b" rowSpan={2}>
                  <span className="text-[10px] text-gray-500 font-medium uppercase tracking-wide">Implementation CapEx ($)</span>
                </th>
                {PHASES.map((phase) => (
                  <th
                    key={phase}
                    className="p-2 border-r border-b text-center"
                    colSpan={2}
                  >
                    <span className={`text-[10px] font-medium uppercase tracking-wide ${PHASE_COLORS[phase].text}`}>
                      {PHASE_LABELS[phase]}
                    </span>
                  </th>
                ))}
              </tr>
              {/* Sub-column Headers */}
              <tr className="bg-gray-50">
                {PHASES.map((phase) => (
                  <Fragment key={phase}>
                    <th className="p-1.5 border-r border-b">
                      <span className="text-[9px] text-gray-500">OpEx Savings ($)</span>
                    </th>
                    <th className={`p-1.5 border-r border-b ${phase === "long" ? "" : ""}`}>
                      <span className="text-[9px] text-gray-500">New Revenue ($)</span>
                    </th>
                  </Fragment>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => {
                const catColor = OPPORTUNITY_CATEGORY_COLORS[row.category] || OPPORTUNITY_CATEGORY_COLORS.PRODUCTS_SERVICES;
                return (
                  <tr key={row.opportunityId} className="border-t hover:bg-gray-50/50">
                    <td className="p-2.5 border-r min-w-[200px]">
                      <p className="text-[11px] font-medium text-[#0f2f4a] truncate">{row.opportunityName}</p>
                      <span className={`rounded-full px-2 py-0.5 text-[9px] font-medium ${catColor.bg} ${catColor.text}`}>
                        {OPPORTUNITY_CATEGORY_LABELS[row.category]}
                      </span>
                    </td>
                    <td className="p-1.5 border-r">
                      <input
                        type="number"
                        value={row.implementationCapex || ""}
                        onChange={(e) => updateRow(idx, "implementationCapex", e.target.value === "" ? 0 : Number(e.target.value))}
                        placeholder="0"
                        className="w-full border rounded px-2 py-1.5 text-[10px] text-right text-black bg-white focus:outline-none focus:ring-1 focus:ring-[#007a5a]/30 focus:border-[#007a5a]"
                      />
                    </td>
                    {PHASES.map((phase) => (
                      <Fragment key={phase}>
                        <td className="p-1.5 border-r">
                          <input
                            type="number"
                            value={row[phase].opexSavings || ""}
                            onChange={(e) => updateRow(idx, `${phase}.opexSavings`, e.target.value === "" ? 0 : Number(e.target.value))}
                            placeholder="0"
                            className="w-full border rounded px-2 py-1.5 text-[10px] text-right text-black bg-white focus:outline-none focus:ring-1 focus:ring-[#007a5a]/30 focus:border-[#007a5a]"
                          />
                        </td>
                        <td className={`p-1.5 ${phase === "long" ? "" : "border-r"}`}>
                          <input
                            type="number"
                            value={row[phase].newRevenue || ""}
                            onChange={(e) => updateRow(idx, `${phase}.newRevenue`, e.target.value === "" ? 0 : Number(e.target.value))}
                            placeholder="0"
                            className="w-full border rounded px-2 py-1.5 text-[10px] text-right text-black bg-white focus:outline-none focus:ring-1 focus:ring-[#007a5a]/30 focus:border-[#007a5a]"
                          />
                        </td>
                      </Fragment>
                    ))}
                  </tr>
                );
              })}
            </tbody>
            {/* Totals Row */}
            <tfoot>
              <tr className="bg-gray-50 border-t-2 border-gray-200">
                <td className="p-2.5 border-r font-semibold text-[11px] text-[#0f2f4a]">Totals</td>
                <td className="p-2.5 border-r font-semibold text-[11px] text-[#0f2f4a] text-right">
                  {formatCurrency(totalCapex)}
                </td>
                {PHASES.map((phase) => (
                  <Fragment key={phase}>
                    <td className="p-2 border-r text-right">
                      <span className="text-[10px] font-semibold text-[#007a5a]">
                        {formatCurrency(phaseSums[phase].opexSavings)}
                      </span>
                    </td>
                    <td className={`p-2 text-right ${phase === "long" ? "" : "border-r"}`}>
                      <span className="text-[10px] font-semibold text-blue-600">
                        {formatCurrency(phaseSums[phase].newRevenue)}
                      </span>
                    </td>
                  </Fragment>
                ))}
              </tr>
              <tr className="bg-gray-50 border-t">
                <td className="p-2.5 border-r font-semibold text-[11px] text-[#0f2f4a]">Phase Total</td>
                <td className="p-2.5 border-r" />
                {PHASES.map((phase) => (
                  <Fragment key={phase}>
                    <td colSpan={2} className={`p-2 text-right ${phase === "long" ? "" : "border-r"}`}>
                      <span className="text-[10px] font-bold text-[#0f2f4a]">
                        {formatCurrency(phaseSums[phase].total)}
                      </span>
                    </td>
                  </Fragment>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
