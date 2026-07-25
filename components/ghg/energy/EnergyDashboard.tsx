"use client";

import {
  Upload,
  Plus,
  Search,
  Download,
  Trash2,
  Pencil,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useCompany } from "@/context/CompanyContext";
import EnergyFormModal from "./EnergyFormModal";
import ImportEnergyModal from "./ImportEnergyModal";
import type { EnergyType, Tier } from "@/types/energy";
import { ghgFetch } from "@/lib/ghg/api-client";

type EnergyRecord = {
  _id?: string;
  id?: string;
  energyType: string;
  location?: string;
  quantity: number;
  unit: string;
  billingStartDate: string;
  billingEndDate: string;
  emissionsKgCO2e: number;
  uncertaintyLevel?: string;
  isDraft?: boolean;
  tier?: Tier;
  supplierEmissionFactor?: number;
  gridAverageFactor?: number;
  emissionFactor?: number;
  facilityPostcode?: string;
  buildingType?: string;
  floorArea?: number;
  gasFloorArea?: number;
  financialSpend?: number;
  regionalAveragePricePerUnit?: number;
  efMetadata?: {
    efSource: string;
    efDatasetVersion: string;
    efYear: number;
    efCitation: string;
    efValue: number;
    efUnit: string;
    isCustomOverride: boolean;
    noDataAvailable: boolean;
    highUncertainty: boolean;
    customOverrideJustification?: string;
    efCategory?: string;
  } | null;
};

type EnergyTab = "ELECTRICITY" | "GAS" | "STATIONARY_FUEL" | "HEAT_STEAM_COOLING";

const TAB_LABELS: Record<EnergyTab, string> = {
  ELECTRICITY: "Electricity",
  GAS: "Gas",
  STATIONARY_FUEL: "Stationary Fuel",
  HEAT_STEAM_COOLING: "Heat / Steam / Cooling",
};

const VISIBLE_TABS: EnergyTab[] = ["ELECTRICITY", "GAS", "STATIONARY_FUEL"];

export default function EnergyDashboard() {
  const { company } = useCompany();
  const [showForm, setShowForm] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [editRecord, setEditRecord] = useState<any>(null);
  const [defaultEnergyType, setDefaultEnergyType] = useState<EnergyType>("PURCHASED_ELECTRICITY");
  const [activeTab, setActiveTab] = useState<EnergyTab>("ELECTRICITY");
  const [financialYear, setFinancialYear] = useState("FY2026");
  const [records, setRecords] = useState<EnergyRecord[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [search, setSearch] = useState("");
  const [showDrafts, setShowDrafts] = useState(false);

  const loadRecords = async () => {
    const params = new URLSearchParams({ company, financialYear });
    params.set("isDraft", String(showDrafts));
    const res = await fetch(
      `/api/ghg/energy?${params}`,
      { cache: "no-store" }
    );
    const data = await res.json();
    if (data.success) {
      setRecords(data.records || []);
    }
  };

  const loadAnalytics = async () => {
    const res = await fetch(
      `/api/ghg/energy/analytics?company=${encodeURIComponent(company)}&financialYear=${encodeURIComponent(financialYear)}`,
      { cache: "no-store" }
    );
    const data = await res.json();
    setAnalytics(data);
  };

  const refreshEnergyData = async () => {
    await Promise.all([loadRecords(), loadAnalytics()]);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this entry?")) return;
    try {
      const res = await ghgFetch(
        `/api/ghg/energy`,
        {
          method: "POST",
          body: JSON.stringify({ _action: "delete", id }),
        },
        company,
        financialYear
      );
      const data = await res.json();
      if (!data.success) throw new Error(data.message || data.error || "Delete failed");
      refreshEnergyData();
    } catch (err) {
      console.error("Delete error:", err);
      alert("Failed to delete entry.");
    }
  };

  useEffect(() => {
    refreshEnergyData();
  }, [company, financialYear, showDrafts]);

  const tabMatch = (r: EnergyRecord) => {
    switch (activeTab) {
      case "ELECTRICITY": return r.energyType === "PURCHASED_ELECTRICITY";
      case "GAS": return r.energyType === "STATIONARY_FUEL";
      case "STATIONARY_FUEL": return r.energyType === "STATIONARY_FUEL";
      case "HEAT_STEAM_COOLING": return r.energyType === "PURCHASED_HEAT_STEAM_COOLING";
      default: return true;
    }
  };

  const filteredRecords = records.filter((r) => {
    if (!tabMatch(r)) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        r.energyType?.toLowerCase().includes(q) ||
        r.location?.toLowerCase().includes(q) ||
        String(r.quantity).includes(q)
      );
    }
    return true;
  });

  const monthlyTrend = analytics?.monthlyTrend || [];
  const maxMonthlyEmissions = Math.max(
    ...monthlyTrend.map((m: any) => Number(m.emissions || 0)),
    0
  );

  const openAddForm = (type: EnergyType) => {
    setEditRecord(null);
    setDefaultEnergyType(type);
    setShowForm(true);
  };

  const openEditForm = (record: EnergyRecord) => {
    setDefaultEnergyType(record.energyType as EnergyType);
    setEditRecord(record);
    setShowForm(true);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setEditRecord(null);
  };

  const totalDisplay = filteredRecords.reduce((sum, r) => sum + ((r.emissionsKgCO2e || 0) / 1000), 0);

  return (
    <div className="p-4 space-y-4">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F2F4A]">Energy</h1>
          <p className="text-sm text-gray-500 mt-1">
            Purchased electricity, heat, steam and cooling
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowImport(true)}
            className="h-10 px-4 rounded-lg bg-[#0B8F72] text-white text-sm flex items-center gap-2"
          >
            <Upload size={16} />
            Import
          </button>
          <button
            onClick={() => openAddForm("PURCHASED_ELECTRICITY")}
            className="h-10 px-4 rounded-lg bg-[#0B8F72] text-white text-sm flex items-center gap-2"
          >
            <Plus size={16} />
            Add Energy
          </button>
          <button
            onClick={() => setShowDrafts(!showDrafts)}
            className={`h-10 px-4 rounded-lg border text-sm flex items-center gap-2 transition-colors ${
              showDrafts
                ? "bg-yellow-50 border-yellow-300 text-yellow-700"
                : "bg-white border-gray-200 text-gray-500 hover:bg-gray-50"
            }`}
          >
            {showDrafts ? "Viewing Drafts" : "Drafts"}
          </button>
        </div>
      </div>

      {/* Top Cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border p-4">
          <div className="flex justify-between items-center mb-3">
            <h2 className="font-semibold text-base text-black">Energy Sources</h2>
            <select
              value={financialYear}
              onChange={(e) => setFinancialYear(e.target.value)}
              className="border rounded-md px-2 py-1 text-sm text-black"
            >
              <option value="FY2024">FY2024</option>
              <option value="FY2025">FY2025</option>
              <option value="FY2026">FY2026</option>
            </select>
          </div>
          {analytics?.breakdown ? (
            <div className="h-[170px] flex flex-col justify-center gap-3">
              {(() => {
                const items = [
                  { label: "Electricity", value: analytics.breakdown.electricity },
                  { label: "Gas / Fuel", value: (analytics.breakdown.gas || 0) + (analytics.breakdown.stationaryFuel || 0) },
                  { label: "Heat / Steam / Cooling", value: analytics.breakdown.heatSteamCooling || 0 },
                ];
                const maxT = Math.max(...items.map(i => (i.value || 0) / 1000), 0);
                return items.map((item) => {
                  const t = (item.value || 0) / 1000;
                  return (
                    <div key={item.label} className="flex items-center gap-3">
                      <div className="w-32 text-xs text-black">{item.label}</div>
                      <div className="flex-1 bg-gray-100 h-3 rounded-full overflow-hidden">
                        <div
                          className="bg-[#0B8F72] h-3"
                          style={{ width: maxT > 0 ? `${(t / maxT) * 85}%` : "0%" }}
                        />
                      </div>
                      <div className="w-24 text-xs text-right text-black whitespace-nowrap">{t.toFixed(3)} tCO₂e</div>
                    </div>
                  );
                });
              })()}
            </div>
          ) : (
            <div className="h-[170px] flex items-center justify-center text-sm text-gray-400">
              No data yet — add entries below
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border p-4">
          <div className="flex justify-between items-center mb-3">
            <h2 className="font-semibold text-base text-black">Emissions Trend</h2>
            <span className="text-xs text-gray-400">Last 12 months</span>
          </div>
          {monthlyTrend.length > 0 ? (
            <div className="h-[170px] flex items-end justify-between gap-2 overflow-hidden">
              {monthlyTrend.map((m: any) => {
                const emissionsKg = Number(m.emissions || 0);
                const emissionsT = emissionsKg / 1000;
                const barHeight = maxMonthlyEmissions > 0 ? Math.max((emissionsKg / maxMonthlyEmissions) * 92, 4) : 4;
                return (
                  <div key={m.month} className="flex min-w-0 flex-col items-center flex-1">
                    <span className="mb-1 text-[10px] leading-none text-black whitespace-nowrap">{emissionsT.toFixed(1)}</span>
                    <div className="h-[96px] flex items-end">
                      <div className="w-3 bg-[#0B8F72] rounded-t" style={{ height: `${barHeight}px` }} />
                    </div>
                    <span className="text-[10px] mt-2 text-gray-500">{m.month}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="h-[170px] flex items-center justify-center text-sm text-gray-400">Chart Placeholder</div>
          )}
        </div>
      </div>

      {/* Toolbar: Pill tabs + Filters */}
      <div className="flex justify-between items-center flex-nowrap gap-4">
        <div className="bg-gray-100 rounded-xl p-1 inline-flex flex-shrink-0">
          {VISIBLE_TABS.map((key) => {
            const isActive = activeTab === key;
            return (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`relative px-5 py-2 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap ${
                  isActive
                    ? "bg-white text-[#0F2F4A] shadow-sm"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                {TAB_LABELS[key]}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <select className="border rounded-lg px-3 py-2 text-sm text-black">
            <option>All Locations</option>
          </select>
          <div className="relative">
            <Search size={16} className="absolute left-3 top-2.5 text-gray-400" />
            <input
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="border rounded-lg pl-9 pr-3 py-2 w-48 text-sm text-black"
            />
          </div>
        </div>

        <div className="flex items-center gap-4 flex-shrink-0 ml-auto">
          <span className="text-sm text-gray-500 whitespace-nowrap">
            {filteredRecords.length} records •{" "}
            <span className="font-semibold ml-1">{totalDisplay.toFixed(3)} tCO₂e</span>
          </span>
          <button className="flex items-center gap-2 border rounded-lg px-3 py-2 text-sm text-black whitespace-nowrap">
            <Download size={16} />
            Export
          </button>
        </div>
      </div>

      {/* Data Table */}
      {filteredRecords.length === 0 ? (
        <div className="bg-white border border-dashed rounded-xl h-[300px] flex flex-col justify-center items-center">
          <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center mb-5">
            <Plus size={22} className="text-gray-500" />
          </div>
          <h3 className="text-xl font-semibold text-black">No energy data yet</h3>
          <p className="text-sm text-gray-500 mt-2">Purchased electricity, heat, steam and cooling</p>
          <button
            onClick={() => openAddForm("PURCHASED_ELECTRICITY")}
            className="mt-6 bg-[#0B8F72] text-white px-5 py-2.5 rounded-lg text-sm flex items-center gap-2"
          >
            <Plus size={16} />
            Add Energy
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-xl border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr className="text-left">
                <th className="p-3 text-black">Energy Type</th>
                <th className="p-3 text-black">Location</th>
                <th className="p-3 text-black">Quantity</th>
                <th className="p-3 text-black">Billing Period</th>
                <th className="p-3 text-black">EF Source</th>
                <th className="p-3 text-black">Uncertainty</th>
                <th className="p-3 text-black">Emissions</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.map((r) => (
                <tr key={r._id ?? r.id} className={`border-t hover:bg-gray-50 ${r.isDraft ? "opacity-60" : ""}`}>
                  <td className="p-3 text-black">
                    {r.energyType?.replace(/_/g, " ")}
                    {r.isDraft && <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-yellow-100 text-yellow-700">Draft</span>}
                  </td>
                  <td className="p-3 text-black">{r.location || "—"}</td>
                  <td className="p-3 text-black">{r.quantity} {r.unit}</td>
                  <td className="p-3 text-black">{r.billingStartDate} - {r.billingEndDate}</td>
                  <td className="p-3">
                    {r.efMetadata ? (
                      <div className="flex flex-col gap-0.5">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          r.efMetadata.noDataAvailable
                            ? "bg-gray-100 text-gray-500"
                            : r.efMetadata.isCustomOverride
                            ? "bg-orange-50 text-orange-600"
                            : "bg-green-50 text-green-700"
                        }`}>
                          {r.efMetadata.noDataAvailable
                            ? "No Data"
                            : r.efMetadata.isCustomOverride
                            ? "Custom"
                            : `${r.efMetadata.efSource} ${r.efMetadata.efYear}`}
                        </span>
                        {r.efMetadata.efDatasetVersion && (
                          <span className="text-[10px] text-gray-500" title={r.efMetadata.efCitation || ""}>
                            {r.efMetadata.efDatasetVersion}
                            {r.efMetadata.efCitation && (
                              <span className="ml-1 text-gray-400">· {r.efMetadata.efCitation.length > 40 ? r.efMetadata.efCitation.slice(0, 40) + "…" : r.efMetadata.efCitation}</span>
                            )}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400">—</span>
                    )}
                  </td>
                  <td className="p-3 text-black">
                    {r.uncertaintyLevel === "HIGH" ? (
                      <span className="rounded-full bg-yellow-100 px-2 py-0.5 text-[10px] font-medium text-yellow-700">High</span>
                    ) : r.uncertaintyLevel === "MEDIUM" ? (
                      <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-medium text-blue-700">Medium</span>
                    ) : (
                      <span className="rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-medium text-green-700">Low</span>
                    )}
                  </td>
                  <td className="p-3 font-medium text-[#0B8F72]">
                    {((r.emissionsKgCO2e || 0) / 1000).toFixed(3)} tCO₂e
                  </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEditForm(r)}
                          className="text-gray-400 hover:text-[#007a5a] transition-colors"
                          title="Edit entry"
                        >
                          <Pencil size={14} />
                        </button>
                        <button onClick={() => r._id && handleDelete(r._id)} className="text-gray-400 hover:text-red-500">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modals */}
      <EnergyFormModal
        open={showForm}
        onClose={handleCloseForm}
        onSaved={refreshEnergyData}
        defaultEnergyType={defaultEnergyType}
        editRecord={editRecord}
      />

      <ImportEnergyModal
        open={showImport}
        onClose={() => setShowImport(false)}
        onImportComplete={() => { setShowImport(false); refreshEnergyData(); }}
      />
    </div>
  );
}
