"use client";

import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { useCompany } from "@/context/CompanyContext";
import {
  Plus, Search, Trash2, MoreHorizontal, Edit, Copy, TrendingDown,
  DollarSign, Clock, Target, Beaker,
} from "lucide-react";
import {
  ComposedChart, Bar, Area, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from "recharts";
import {
  ACTION_TYPE_LABELS, ACTION_TYPE_COLORS,
  PROJECTION_YEARS,
} from "@/lib/ghg/transition-planning/constants";
import type {
  TransitionAction, ProjectionDataset, ProjectionYear, ActionType,
} from "@/lib/ghg/transition-planning/types";
import type { ExternalTrendConfig } from "@/lib/ghg/transition-planning/external-trends/types";

import type { ExternalTrendType } from "@/lib/ghg/transition-planning/external-trends/types";
import type { MACDataset } from "@/lib/ghg/transition-planning/mac/types";
import type { SSPDataset } from "@/lib/ghg/transition-planning/ssp/types";
import { computeSSPProjections } from "@/lib/ghg/transition-planning/ssp/calculator";
import { computeActionImpact } from "@/lib/ghg/transition-planning/actions/impact";
import { computeActionROI } from "@/lib/ghg/transition-planning/actions/roi";
import ActionModal from "./ActionModal";
import WhatIfPanel from "./WhatIfPanel";
import ExternalTrendsPanel from "./ExternalTrendsPanel";
import MACCurvePanel from "./MACCurvePanel";
import WarmingScenariosPanel from "./WarmingScenariosPanel";

type Summary = {
  totalAbatement: number;
  totalSavings: number;
  averagePayback: number;
  actionCount: number;
};

type Tab = "actions" | "external-trends" | "mac-curve" | "warming-scenarios";

const DEFAULT_TRENDS: ExternalTrendConfig[] = [
  { type: "GRID_DECARBONIZATION", enabled: false, intensity: 50, customNote: "" },
  { type: "FLEET_EV_PENETRATION", enabled: false, intensity: 50, customNote: "" },
  { type: "SUPPLY_CHAIN_MATURATION", enabled: false, intensity: 50, customNote: "" },
];

export default function TransitionPlanningDashboard() {
  const { company } = useCompany();
  const [actions, setActions] = useState<TransitionAction[]>([]);
  const [baseline, setBaseline] = useState<{ scope1: number; scope2: number; scope3: number; total: number } | null>(null);
  const [historical, setHistorical] = useState<{ year: number; scope1: number; scope2: number; scope3: number }[]>([]);
  const [projection, setProjection] = useState<ProjectionDataset | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [financialYear, setFinancialYear] = useState("FY2026");
  const [search, setSearch] = useState("");
  const [activeType, setActiveType] = useState("ALL");
  const [targetYear, setTargetYear] = useState<ProjectionYear>(2030);
  const [locationFilter, setLocationFilter] = useState("ALL");
  const [showActionModal, setShowActionModal] = useState(false);
  const [showWhatIf, setShowWhatIf] = useState(false);
  const [editingAction, setEditingAction] = useState<TransitionAction | null>(null);
  const [contextMenu, setContextMenu] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("actions");
  const [externalTrends, setExternalTrends] = useState<ExternalTrendConfig[]>(DEFAULT_TRENDS);
  const [trendsSaving, setTrendsSaving] = useState(false);
  const [macCurve, setMacCurve] = useState<MACDataset | null>(null);
  const [warmingScenarios, setWarmingScenarios] = useState<SSPDataset | null>(null);

  const contextMenuRef = useRef<HTMLDivElement>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number; flipUp: boolean } | null>(null);

  useEffect(() => {
    if (!contextMenu) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (contextMenuRef.current && !contextMenuRef.current.contains(e.target as Node)) {
        setContextMenu(null);
        setMenuPos(null);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setContextMenu(null);
        setMenuPos(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [contextMenu]);

  const openContextMenu = (id: string, buttonEl: HTMLButtonElement) => {
    if (contextMenu === id) {
      setContextMenu(null);
      setMenuPos(null);
      return;
    }
    const rect = buttonEl.getBoundingClientRect();
    const menuHeight = 140;
    const spaceBelow = window.innerHeight - rect.bottom;
    const flipUp = spaceBelow < menuHeight;
    setContextMenu(id);
    setMenuPos({
      top: flipUp ? rect.top - menuHeight - 4 : rect.bottom + 4,
      left: rect.right - 144,
      flipUp,
    });
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ company, financialYear });
      const res = await fetch(`/api/ghg/transition-planning?${params}`);
      const data = await res.json();
      if (data.success) {
        setActions(data.actions);
        setBaseline(data.baseline);
        setHistorical(data.historical);
        setProjection(data.projection);
        setSummary(data.summary);
        setMacCurve(data.macCurve || null);
        setWarmingScenarios(data.warmingScenarios || null);
        if (data.externalTrends) {
          setExternalTrends(data.externalTrends);
        }
      }
    } catch (err) {
      console.error("Failed to fetch transition planning data", err);
    } finally {
      setLoading(false);
    }
  }, [company, financialYear]);

  useEffect(() => { if (company) fetchData(); }, [company, fetchData]);

  const handleSaveTrends = useCallback(async () => {
    setTrendsSaving(true);
    try {
      const params = new URLSearchParams({ company, fy: financialYear });
      const res = await fetch(`/api/ghg/transition-planning?${params}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          _action: "save-trends",
          company,
          financialYear,
          trends: externalTrends,
        }),
      });
      const data = await res.json();
      if (data.success) {
        fetchData();
      }
    } catch (err) {
      console.error("Failed to save trends", err);
    } finally {
      setTrendsSaving(false);
    }
  }, [company, financialYear, externalTrends, fetchData]);

  const locations = useMemo(() => {
    const set = new Set(actions.map((a) => a.location).filter(Boolean));
    return ["ALL", ...Array.from(set)];
  }, [actions]);

  const filteredActions = useMemo(() => {
    return actions.filter((a) => {
      const typeMatch = activeType === "ALL" || a.type === activeType;
      const searchMatch = a.name?.toLowerCase().includes(search.toLowerCase());
      const locMatch = locationFilter === "ALL" || a.location === locationFilter;
      return typeMatch && searchMatch && locMatch;
    });
  }, [actions, activeType, search, locationFilter]);

  const chartData = useMemo(() => {
    if (!projection) return [];
    const hist = projection.historical || [];
    const bau = projection.bau || [];
    const sbti = projection.sbtiPathway || [];
    const withActions = projection.withActions || [];
    const extTrends = projection.externalTrends || [];

    const maxYear = targetYear;
    const years: number[] = [];

    for (const h of hist) {
      if (!years.includes(h.year)) years.push(h.year);
    }
    for (const b of bau) {
      if (b.year <= maxYear && !years.includes(b.year)) years.push(b.year);
    }
    years.sort((a, b) => a - b);

    const histMap: Record<number, typeof hist[0]> = {};
    for (const h of hist) histMap[h.year] = h;

    const bauMap: Record<number, number> = {};
    for (const b of bau) bauMap[b.year] = b.total;

    const extMap: Record<number, number> = {};
    for (const e of extTrends) extMap[e.year] = e.reduction;

    const waMap: Record<number, number> = {};
    for (const w of withActions) waMap[w.year] = w.total;

    const sbtiMap: Record<number, number> = {};
    for (const s of sbti) sbtiMap[s.year] = s.requiredTotal;

    return years.map((y) => {
      const h = histMap[y];
      const bauTotal = bauMap[y] || 0;
      const extReduction = extMap[y] || 0;
      return {
        year: y,
        scope1: h?.scope1 || 0,
        scope2: h?.scope2 || 0,
        scope3: h?.scope3 || 0,
        historical: h ? h.scope1 + h.scope2 + h.scope3 : 0,
        bau: bauTotal,
        externalWedge: Math.max(0, bauTotal - extReduction),
        withActions: waMap[y] ?? 0,
        sbti: sbtiMap[y] || 0,
      };
    });
  }, [projection, targetYear]);

  const fyMatch = financialYear.match(/FY(\d{4})/);
  const currentYear = fyMatch ? parseInt(fyMatch[1]) : new Date().getFullYear();

  const localWarmingScenarios = useMemo(() => {
    if (!baseline) return null;
    const activeActions = actions
      .filter((a) => a.isActive)
      .map((a) => ({
        ...a,
        netGhgAbatement: computeActionImpact(a, baseline.scope1, baseline.scope2, baseline.scope3).netGhgAbatement,
      }));
    return computeSSPProjections({
      baselineYear: currentYear,
      baselineScope1: baseline.scope1,
      baselineScope2: baseline.scope2,
      baselineScope3: baseline.scope3,
      targetYears: [2030, 2040, 2050],
      actions: activeActions,
      externalTrends,
    });
  }, [actions, baseline, externalTrends, currentYear]);

  const handleToggleActive = useCallback((action: TransitionAction) => {
    const toggled = !action.isActive;
    setActions((prev) => {
      if (!toggled) return prev.map((a) => (a._id === action._id ? { ...a, isActive: false } : a));
      const impact = computeActionImpact(action, baseline?.scope1 || 0, baseline?.scope2 || 0, baseline?.scope3 || 0);
      const roi = computeActionROI(action);
      return prev.map((a) =>
        a._id === action._id
          ? { ...a, isActive: true, netGhgAbatement: impact.netGhgAbatement, netSavings: roi.netSavings, paybackPeriod: roi.paybackPeriod }
          : a
      );
    });
    const params = new URLSearchParams({ company, fy: financialYear });
    fetch(`/api/ghg/transition-planning?${params}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ _action: "update", id: action._id, isActive: toggled }),
    }).catch((err) => {
      console.error("Failed to toggle action", err);
      setActions((prev) => prev.map((a) => (a._id === action._id ? { ...a, isActive: !toggled } : a)));
    });
  }, [company, financialYear, baseline]);

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this action?")) return;
    try {
      const params = new URLSearchParams({ company, fy: financialYear });
      await fetch(`/api/ghg/transition-planning?${params}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ _action: "delete", id }),
      });
      fetchData();
    } catch (err) {
      console.error("Failed to delete action", err);
    }
  };

  const handleDuplicate = async (action: TransitionAction) => {
    try {
      const params = new URLSearchParams({ company, fy: financialYear });
      await fetch(`/api/ghg/transition-planning?${params}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          _action: "create",
          ...action,
          _id: undefined,
          name: `${action.name} (Copy)`,
          company,
          financialYear,
          baselineScope1: baseline?.scope1 || 0,
          baselineScope2: baseline?.scope2 || 0,
          baselineScope3: baseline?.scope3 || 0,
        }),
      });
      fetchData();
    } catch (err) {
      console.error("Failed to duplicate action", err);
    }
  };

  const handleEdit = (action: TransitionAction) => {
    setEditingAction(action);
    setShowActionModal(true);
    setContextMenu(null);
    setMenuPos(null);
  };

  const maxChartValue = useMemo(() => {
    if (chartData.length === 0) return 1;
    return Math.max(...chartData.map((d) => Math.max(d.bau, d.historical, d.withActions, d.sbti)));
  }, [chartData]);

  const filteredSummary = useMemo(() => {
    const chartActions = actions.filter((a) => {
      const typeMatch = activeType === "ALL" || a.type === activeType;
      const locMatch = locationFilter === "ALL" || a.location === locationFilter;
      return typeMatch && locMatch && a.isActive;
    });
    let totalAbatement = 0;
    let totalSavings = 0;
    let paybackSum = 0;
    let paybackCount = 0;
    for (const a of chartActions) {
      totalAbatement += a.netGhgAbatement || 0;
      totalSavings += a.netSavings || 0;
      if (a.paybackPeriod != null && isFinite(a.paybackPeriod) && a.paybackPeriod > 0) {
        paybackSum += a.paybackPeriod;
        paybackCount++;
      }
    }
    return {
      totalAbatement,
      totalSavings,
      averagePayback: paybackCount > 0 ? paybackSum / paybackCount : 0,
    };
  }, [actions, activeType, locationFilter]);

  const externalTrendEnabled = externalTrends.some((t) => t.enabled);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F2F4A]">Emission Pathways</h1>
          <p className="text-sm text-gray-500 mt-1">
            Project baseline emissions, model reduction actions, and track SBTi compliance
          </p>
        </div>
        {activeTab === "actions" && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowWhatIf(true)}
              className="flex items-center gap-2 rounded-lg border border-[#0B8F72]/30 px-4 py-2.5 text-sm text-[#0B8F72] hover:bg-[#0B8F72]/5"
            >
              <Beaker size={16} />
              Scenario Builder
            </button>
            <button
              onClick={() => { setEditingAction(null); setShowActionModal(true); }}
              className="flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm bg-[#0B8F72] text-white hover:bg-[#0B8F72]/90"
            >
              <Plus size={16} />
              Add Action
            </button>
          </div>
        )}
        {activeTab === "external-trends" && (
          <button
            onClick={handleSaveTrends}
            disabled={trendsSaving}
            className="flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm bg-[#0B8F72] text-white hover:bg-[#0B8F72]/90 disabled:opacity-50"
          >
            {trendsSaving ? "Saving..." : "Save Trends"}
          </button>
        )}
      </div>

      {/* Global Controls */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-600">Location:</label>
          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="border rounded-lg px-3 py-2 text-sm text-black bg-white"
          >
            {locations.map((loc) => (
              <option key={loc} value={loc}>{loc === "ALL" ? "All Locations" : loc}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-600">Action Type:</label>
          <select
            value={activeType}
            onChange={(e) => setActiveType(e.target.value)}
            className="border rounded-lg px-3 py-2 text-sm text-black bg-white"
          >
            <option value="ALL">All Types</option>
            {Object.entries(ACTION_TYPE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-600">Financial Year:</label>
          <select
            value={financialYear}
            onChange={(e) => setFinancialYear(e.target.value)}
            className="border rounded-lg px-3 py-2 text-sm text-black bg-white"
          >
            <option value="FY2024">FY2024</option>
            <option value="FY2025">FY2025</option>
            <option value="FY2026">FY2026</option>
          </select>
        </div>
        <div className="flex items-center gap-1 ml-auto">
          <span className="text-sm text-gray-600 mr-2">Target Year:</span>
          {PROJECTION_YEARS.map((y) => (
            <button
              key={y}
              onClick={() => setTargetYear(y)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                targetYear === y
                  ? "bg-[#0F2F4A] text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {y}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center">
              <TrendingDown size={16} className="text-green-600" />
            </div>
            <span className="text-xs text-gray-500">Total Abatement</span>
          </div>
          <p className="text-xl font-bold text-[#0F2F4A]">{filteredSummary.totalAbatement.toFixed(2)}</p>
          <p className="text-xs text-gray-400">tCO₂e / year</p>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center">
              <DollarSign size={16} className="text-green-600" />
            </div>
            <span className="text-xs text-gray-500">Total Savings</span>
          </div>
          <p className="text-xl font-bold text-[#0F2F4A]">${filteredSummary.totalSavings.toFixed(2)}</p>
          <p className="text-xs text-gray-400">per year</p>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center">
              <Clock size={16} className="text-amber-600" />
            </div>
            <span className="text-xs text-gray-500">Average Payback</span>
          </div>
          <p className="text-xl font-bold text-[#0F2F4A]">{filteredSummary.averagePayback.toFixed(1)}</p>
          <p className="text-xs text-gray-400">years</p>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
              <Target size={16} className="text-blue-600" />
            </div>
            <span className="text-xs text-gray-500">Baseline Total</span>
          </div>
          <p className="text-xl font-bold text-[#0F2F4A]">{(baseline?.total || 0).toFixed(2)}</p>
          <p className="text-xs text-gray-400">tCO₂e current</p>
        </div>
      </div>

      {/* Wedge Chart */}
      <div className={`bg-white rounded-xl border transition-all ${activeTab === "external-trends" && externalTrendEnabled ? "ring-2 ring-blue-300" : ""}`}>
        <div className="p-6">
          <h2 className="text-lg font-semibold text-[#0F2F4A] mb-4">Emission Pathways — {targetYear}</h2>
        </div>
        <div className="px-6 pb-6 h-[380px]">
        {chartData.length === 0 ? (
          <div className="h-full flex items-center justify-center text-sm text-gray-400">
            No projection data available. Add emission records first.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="year" tick={{ fontSize: 12, fill: "#000" }} />
              <YAxis tick={{ fontSize: 12, fill: "#000" }} tickFormatter={(v) => v.toFixed(0)} />
              <Tooltip
                formatter={(value: any, name: any) => [Number(value).toFixed(2) + " tCO₂e", name]}
                contentStyle={{ fontSize: 12 }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="scope1" stackId="hist" fill="#0B8F72" name="Scope 1" opacity={0.8} />
              <Bar dataKey="scope2" stackId="hist" fill="#3B82F6" name="Scope 2" opacity={0.8} />
              <Bar dataKey="scope3" stackId="hist" fill="#8B5CF6" name="Scope 3" opacity={0.8} />
              <Area
                type="monotone"
                dataKey="bau"
                stroke="#EF4444"
                fill="#FEE2E2"
                strokeWidth={2}
                name="BAU Projection"
                dot={false}
              />
              <Area
                type="monotone"
                dataKey="externalWedge"
                stroke={activeTab === "external-trends" && externalTrendEnabled ? "#2563EB" : "#3B82F6"}
                fill={activeTab === "external-trends" && externalTrendEnabled ? "#BFDBFE" : "#DBEAFE"}
                strokeWidth={activeTab === "external-trends" && externalTrendEnabled ? 3 : 1}
                name="External Trends"
                dot={false}
              />
              <Area
                type="monotone"
                dataKey="withActions"
                stroke="#0B8F72"
                fill="#D1FAE5"
                strokeWidth={2}
                name="With Actions"
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="sbti"
                stroke="#8B5CF6"
                strokeDasharray="2 4"
                strokeWidth={2}
                name="SBTi Pathway"
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        )}
        </div>
        <div className="flex items-center gap-6 px-6 pb-6 text-xs text-gray-500">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-red-400" /> Business as Usual (BAU)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-blue-400" /> External Trends
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#0B8F72]" /> With Internal Actions
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-purple-400" style={{ borderStyle: "dashed" }} /> SBTi 1.5°C Pathway
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-green-200" /> Scope 1 (Historical)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-blue-200" /> Scope 2 (Historical)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-purple-200" /> Scope 3 (Historical)
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <div className="flex gap-0">
          <button
            onClick={() => setActiveTab("actions")}
            className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "actions"
                ? "border-[#0B8F72] text-[#0B8F72]"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            Internal Actions
            <span className="ml-2 text-xs bg-gray-100 text-gray-600 rounded-full px-2 py-0.5">
              {actions.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab("external-trends")}
            className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "external-trends"
                ? "border-blue-500 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            External Trends
            {externalTrendEnabled && (
              <span className="ml-2 text-xs bg-blue-100 text-blue-600 rounded-full px-2 py-0.5">
                {externalTrends.filter((t) => t.enabled).length} active
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab("mac-curve")}
            className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "mac-curve"
                ? "border-amber-500 text-amber-600"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            MAC Curve
            {macCurve && macCurve.points.length > 0 && (
              <span className="ml-2 text-xs bg-amber-100 text-amber-600 rounded-full px-2 py-0.5">
                {macCurve.points.length} actions
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab("warming-scenarios")}
            className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "warming-scenarios"
                ? "border-red-500 text-red-600"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            Climate Risk (SSP)
            {localWarmingScenarios && localWarmingScenarios.scenarios.length > 0 && (
              <span className="ml-2 text-xs bg-red-100 text-red-600 rounded-full px-2 py-0.5">
                {localWarmingScenarios.scenarios.length} scenarios
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === "actions" && (
        <div className="bg-white rounded-xl border overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b">
            <h2 className="text-lg font-semibold text-[#0F2F4A]">Internal Actions</h2>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search size={16} className="absolute left-3 top-2.5 text-gray-400" />
                <input
                  placeholder="Search actions..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="border rounded-lg pl-9 pr-3 py-2 w-48 text-sm text-black"
                />
              </div>
              <span className="text-sm text-gray-500">{filteredActions.length} actions</span>
            </div>
          </div>

          {filteredActions.length === 0 ? (
            <div className="p-8 text-center text-sm text-gray-400">
              No actions found. Click &quot;Add Action&quot; to create one.
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr className="text-left">
                  <th className="p-3 w-10"></th>
                  <th className="p-3 text-black">Type</th>
                  <th className="p-3 text-black">Action Name</th>
                  <th className="p-3 text-black">Target Year</th>
                  <th className="p-3 text-black">Action Impact</th>
                  <th className="p-3 text-black">Net Impact (tCO₂e)</th>
                  <th className="p-3 text-black">Net Savings ($)</th>
                  <th className="p-3 text-black">Payback (yrs)</th>
                  <th className="p-3 text-black w-10"></th>
                </tr>
              </thead>
              <tbody>
                {filteredActions.map((a) => {
                  const typeColor = ACTION_TYPE_COLORS[a.type] || ACTION_TYPE_COLORS.OTHER;
                  return (
                    <tr key={a._id} className="border-t hover:bg-gray-50">
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={a.isActive}
                          onChange={() => handleToggleActive(a)}
                          className="w-4 h-4 rounded border-gray-300 text-[#0B8F72] focus:ring-[#0B8F72]"
                        />
                      </td>
                      <td className="p-3">
                        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium ${typeColor.bg} ${typeColor.text}`}>
                          {ACTION_TYPE_LABELS[a.type]}
                        </span>
                      </td>
                      <td className="p-3 text-black font-medium">
                        {a.name}
                        {a.solutionSource && (
                          <span className="ml-1.5 rounded bg-green-100 text-green-700 px-1.5 py-0.5 text-[9px] font-medium">
                            {a.solutionSource.replace(/_/g, " ")}
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-black">{a.targetYear}</td>
                      <td className="p-3 text-xs text-gray-600">
                        {a.expectedEmissionReductionPct > 0
                          ? `↓ ${a.expectedEmissionReductionPct}% ${a.type === "ENERGY" ? "Purchased electricity" : a.type === "TRAVEL" ? "Business travel" : a.type === "WASTE" ? "Waste emissions" : a.type === "TRANSPORT" ? "Transport emissions" : "Scope 1 emissions"}`
                          : "—"}
                      </td>
                      <td className="p-3 font-semibold text-green-700">
                        {a.netGhgAbatement != null && a.netGhgAbatement > 0 ? `↓ ${a.netGhgAbatement.toFixed(2)}` : "—"}
                      </td>
                      <td className="p-3 text-black">
                        {a.netSavings != null && a.netSavings > 0 ? `$${a.netSavings.toFixed(2)}` : "—"}
                      </td>
                      <td className="p-3 text-black">
                        {a.paybackPeriod != null && isFinite(a.paybackPeriod) ? a.paybackPeriod.toFixed(1) : "—"}
                      </td>
                      <td className="p-3">
                        <div ref={contextMenu === a._id ? contextMenuRef : undefined} className="relative">
                          <button
                            onClick={(e) => openContextMenu(a._id!, e.currentTarget)}
                            className="p-1 rounded hover:bg-gray-100"
                          >
                            <MoreHorizontal size={16} className="text-gray-500" />
                          </button>
                          {contextMenu === a._id && menuPos && (
                            <div
                              className="fixed bg-white border rounded-lg shadow-xl z-[9999] py-1 w-36"
                              style={{ top: menuPos.top, left: menuPos.left }}
                            >
                              <button
                                onClick={() => handleEdit(a)}
                                className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                              >
                                <Edit size={14} /> Edit
                              </button>
                              <button
                                onClick={() => { handleDuplicate(a); setContextMenu(null); setMenuPos(null); }}
                                className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                              >
                                <Copy size={14} /> Duplicate
                              </button>
                              <button
                                onClick={() => { handleDelete(a._id!); setContextMenu(null); setMenuPos(null); }}
                                className="flex items-center gap-2 w-full px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                              >
                                <Trash2 size={14} /> Delete
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {activeTab === "external-trends" && (
        <ExternalTrendsPanel
          trends={externalTrends}
          onTrendChange={setExternalTrends}
          baselineYear={2026}
        />
      )}

      {activeTab === "mac-curve" && (macCurve ? (
        <MACCurvePanel macCurve={macCurve} />
      ) : (
        <div className="bg-white rounded-xl border p-8 text-center text-sm text-gray-400">
          No MAC data available. Add active transition actions to see the Marginal Abatement Cost curve.
        </div>
      ))}

      {activeTab === "warming-scenarios" && (localWarmingScenarios ? (
        <WarmingScenariosPanel warmingScenarios={localWarmingScenarios} />
      ) : (
        <div className="bg-white rounded-xl border p-8 text-center text-sm text-gray-400">
          No warming scenario data available. Add baseline emission records to see SSP projections.
        </div>
      ))}

      {/* Action Modal */}
      {showActionModal && (
        <ActionModal
          action={editingAction}
          baseline={baseline}
          onClose={() => { setShowActionModal(false); setEditingAction(null); }}
          onSaved={() => { setShowActionModal(false); setEditingAction(null); fetchData(); }}
        />
      )}

      {/* What-If Scenario Builder */}
      {showWhatIf && (
        <WhatIfPanel
          baseline={baseline}
          onClose={() => setShowWhatIf(false)}
          onApplied={() => { setShowWhatIf(false); fetchData(); }}
        />
      )}
    </div>
  );
}
