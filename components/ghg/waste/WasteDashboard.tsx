"use client";

import { useEffect, useState, useCallback } from "react";
import { useCompany } from "@/context/CompanyContext";
import { Plus, Upload, Search, Download, Trash2, Droplets, Edit3 } from "lucide-react";
import { exportCsv } from "@/lib/ghg/exportCsv";
import WasteGateway from "./WasteGateway";
import ImportWasteModal from "./ImportWasteModal";

type WasteRecord = {
  _id: string;
  label: string;
  module: string;
  tier: string;
  monthsActive: number;
  totalScope3CO2e: number;
  totalBiogenicCO2: number;
  financialYear: string;
  createdAt: string;
  isDraft?: boolean;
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
  } | null;
  solidTier1Result?: any;
  solidTier2AResult?: any;
  solidTier2BResult?: any;
  solidTier3Result?: any;
  wastewaterTier1Result?: any;
  wastewaterTier2Result?: any;
  wastewaterTier3Result?: any;
};

const MODULE_LABELS: Record<string, string> = {
  SOLID_WASTE: "Solid Waste",
  WASTEWATER: "Wastewater & Effluent",
};

const MODULE_COLORS: Record<string, string> = {
  SOLID_WASTE: "bg-green-100 text-green-700",
  WASTEWATER: "bg-blue-100 text-blue-700",
};

const TIER_COLORS: Record<string, string> = {
  TIER_1: "bg-green-100 text-green-700",
  TIER_2A: "bg-blue-100 text-blue-700",
  TIER_2B: "bg-purple-100 text-purple-700",
  TIER_2: "bg-blue-100 text-blue-700",
  TIER_3: "bg-yellow-100 text-yellow-700",
};

export default function WasteDashboard() {
  const { company } = useCompany();
  const [records, setRecords] = useState<WasteRecord[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [editRecord, setEditRecord] = useState<WasteRecord | null>(null);
  const [showDrafts, setShowDrafts] = useState(false);
  const [financialYear, setFinancialYear] = useState("FY2026");
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"SOLID_WASTE" | "WASTEWATER">("SOLID_WASTE");

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const url = `/api/ghg/waste?company=${encodeURIComponent(company)}&financialYear=${financialYear}&isDraft=${showDrafts}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setRecords(data.records);
        setSummary(data.summary);
      }
    } catch (err) {
      console.error("Failed to fetch waste records", err);
    } finally {
      setLoading(false);
    }
  }, [company, financialYear, showDrafts]);

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this waste entry?")) return;
    try {
      const params = new URLSearchParams({ company: company || "", fy: financialYear });
      const res = await fetch(`/api/ghg/waste?${params}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ _action: "delete", id }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || data.error || "Delete failed");
      fetchRecords();
    } catch (err) {
      console.error(err);
      alert("Failed to delete waste entry.");
    }
  };

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const tabRecords = records.filter((r) => r.module === activeTab);

  const filteredRecords = tabRecords.filter((r) =>
    (r.label || "").toLowerCase().includes(search.toLowerCase()),
  );

  const totalScope3 = tabRecords.reduce((s, r) => s + (r.totalScope3CO2e || 0), 0);
  const totalBiogenic = tabRecords.reduce((s, r) => s + (r.totalBiogenicCO2 || 0), 0);

  const monthlyData = tabRecords.reduce<Record<string, number>>((acc, r) => {
    const d = new Date(r.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    acc[key] = (acc[key] || 0) + (r.totalScope3CO2e || 0);
    return acc;
  }, {});
  const monthlyEntries = Object.entries(monthlyData).sort(([a], [b]) => a.localeCompare(b));
  const maxMonthly = monthlyEntries.length > 0 ? Math.max(...monthlyEntries.map(([, v]) => v)) : 1;

  return (
    <div className="p-4 space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F2F4A]">Waste &amp; Reuse</h1>
          <p className="text-sm text-gray-500 mt-1">Scope 3 — Category 5 (Waste Generated in Operations) — Solid waste and wastewater/effluent</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowImport(true)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm bg-[#0B8F72] text-white">
            <Upload size={16} />
            Import
          </button>
          <button onClick={() => setShowForm(true)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm bg-[#007a5a] text-white">
            <Plus size={16} />
            Add Entry
          </button>
          <button
            onClick={() => setShowDrafts(!showDrafts)}
            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm border ${showDrafts ? "bg-yellow-50 border-yellow-300 text-yellow-700" : "border-gray-300 text-gray-600 hover:bg-gray-50"}`}
          >
            {showDrafts ? "Viewing Drafts" : "Drafts"}
          </button>
        </div>
      </div>

      {/* Summary row */}
      <div className="flex items-center gap-4 text-sm text-gray-500">
        <span>
          <span className="font-medium text-[#0f2f4a]">{summary?.solidWasteCount ?? 0}</span> Solid Waste
        </span>
        <span className="text-gray-300">|</span>
        <span>
          <span className="font-medium text-[#0f2f4a]">{summary?.wastewaterCount ?? 0}</span> Wastewater
        </span>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-200">
        <button onClick={() => setActiveTab("SOLID_WASTE")}
          className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition ${activeTab === "SOLID_WASTE" ? "border-[#007a5a] text-[#007a5a]" : "border-transparent text-gray-500 hover:text-gray-700"}`}>
          <Trash2 size={16} />
          Solid Waste
        </button>
        <button onClick={() => setActiveTab("WASTEWATER")}
          className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition ${activeTab === "WASTEWATER" ? "border-[#007a5a] text-[#007a5a]" : "border-transparent text-gray-500 hover:text-gray-700"}`}>
          <Droplets size={16} />
          Wastewater &amp; Effluent
        </button>
      </div>

      {/* Top Cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border p-4">
          <div className="flex justify-between items-center mb-3">
            <h2 className="font-semibold text-base text-black">Emissions Trend</h2>
            <span className="text-xs text-gray-400">Last 12 months</span>
          </div>
          {monthlyEntries.length === 0 ? (
            <div className="h-[170px] flex items-center justify-center text-sm text-gray-400">No data yet</div>
          ) : (
            <div className="h-[170px] flex items-end justify-between">
              {monthlyEntries.map(([month, val]) => (
                <div key={month} className="flex flex-col items-center flex-1">
                  <div className="w-3 bg-[#0B8F72] rounded-t" style={{ height: `${Math.max((val / maxMonthly) * 150, 4)}px` }} />
                  <span className="text-[10px] mt-2 text-gray-500">{month.slice(5)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border p-4">
          <div className="flex justify-between items-center mb-3">
            <h2 className="font-semibold text-base text-black">Biogenic CO₂ Memo</h2>
            <span className="text-xs text-gray-400">Outside of Scopes</span>
          </div>
          {totalBiogenic === 0 ? (
            <div className="h-[170px] flex items-center justify-center text-sm text-gray-400">No biogenic CO₂ reported</div>
          ) : (
            <div className="h-[170px] flex flex-col justify-center items-center">
              <div className="text-4xl font-bold text-[#0f2f4a]">{totalBiogenic.toFixed(4)}</div>
              <div className="text-sm text-gray-500 mt-2">tCO₂ — Biogenic (Memo)</div>
            </div>
          )}
        </div>
      </div>

      {/* Search and totals */}
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-2.5 text-gray-400" />
            <input
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="border rounded-lg pl-9 pr-3 py-2 w-56 text-sm text-black"
            />
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-500">
            {filteredRecords.length} records ·
            <span className="font-semibold ml-1 text-[#0B8F72]">{totalScope3.toFixed(4)} tCO₂e Scope 3</span>
          </span>
          <button
            onClick={() => exportCsv(filteredRecords, [
              { label: "Label", value: (r) => r.label || "—" },
              { label: "Module", value: (r) => MODULE_LABELS[r.module] || r.module },
              { label: "Tier", value: (r) => r.tier?.replace("_", " ") || "—" },
              { label: "Months", value: (r) => r.monthsActive },
              { label: "Scope 3 (tCO₂e)", value: (r) => (r.totalScope3CO2e ?? 0).toFixed(4) },
              { label: "Biogenic (tCO₂)", value: (r) => (r.totalBiogenicCO2 ?? 0).toFixed(4) },
              { label: "Date", value: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleDateString() : "—") },
            ], `waste-${activeTab.toLowerCase()}.csv`)}
            className="flex items-center gap-2 border rounded-lg px-3 py-2 text-sm text-black"
          >
            <Download size={16} />
            Export
          </button>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="bg-white rounded-xl border p-8 text-center text-sm text-gray-400">Loading...</div>
      ) : filteredRecords.length === 0 ? (
        <div className="bg-white border border-dashed rounded-xl h-[300px] flex flex-col justify-center items-center">
          <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center mb-5">
            {activeTab === "SOLID_WASTE" ? <Trash2 size={22} className="text-gray-500" /> : <Droplets size={22} className="text-gray-500" />}
          </div>
          <h3 className="text-xl font-semibold text-black">
            No {activeTab === "SOLID_WASTE" ? "solid waste" : "wastewater"} data yet
          </h3>
          <p className="text-sm text-gray-500 mt-2">
            {activeTab === "SOLID_WASTE" ? "Add garbage, recycling, organics, or hazardous waste records" : "Add sewage, trade waste, or greywater records"}
          </p>
          <button onClick={() => setShowForm(true)} className="mt-6 bg-[#0B8F72] text-white px-5 py-2.5 rounded-lg text-sm flex items-center gap-2">
            <Plus size={16} />
            Add Entry
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-xl border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr className="text-left">
                <th className="p-3 text-black">Label</th>
                <th className="p-3 text-black">Module</th>
                <th className="p-3 text-black">Tier</th>
                <th className="p-3 text-black">EF Source</th>
                <th className="p-3 text-black">Months</th>
                <th className="p-3 text-black">Scope 3 (tCO₂e)</th>
                <th className="p-3 text-black">Biogenic (tCO₂)</th>
                <th className="p-3 text-black">Date</th>
                <th className="p-3 text-black" />
              </tr>
            </thead>
            <tbody>
              {filteredRecords.map((record) => (
                <tr key={record._id} className={`border-t hover:bg-gray-50 ${record.isDraft ? "opacity-60" : ""}`}>
                  <td className="p-3 text-black font-medium">
                    {record.label || "—"}
                    {record.isDraft && <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-yellow-100 text-yellow-700">Draft</span>}
                  </td>
                  <td className="p-3">
                    <span className={`rounded px-1.5 py-0.5 text-[10px] ${MODULE_COLORS[record.module] || "bg-gray-100 text-gray-700"}`}>
                      {MODULE_LABELS[record.module] || record.module}
                    </span>
                  </td>
                  <td className="p-3">
                    <span className={`rounded px-1.5 py-0.5 text-[10px] ${TIER_COLORS[record.tier] || "bg-gray-100 text-gray-700"}`}>
                      {record.tier?.replace("_", " ") || "—"}
                    </span>
                  </td>
                  <td className="p-3">
                    {record.efMetadata ? (
                      <div className="flex flex-col gap-0.5">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          record.efMetadata.noDataAvailable
                            ? "bg-gray-100 text-gray-500"
                            : record.efMetadata.isCustomOverride
                            ? "bg-orange-50 text-orange-600"
                            : "bg-green-50 text-green-700"
                        }`}>
                          {record.efMetadata.noDataAvailable
                            ? "No Data"
                            : record.efMetadata.isCustomOverride
                            ? "Custom"
                            : `${record.efMetadata.efSource} ${record.efMetadata.efYear}`}
                        </span>
                        {record.efMetadata.efDatasetVersion && (
                          <span className="text-[10px] text-gray-500" title={record.efMetadata.efCitation || ""}>
                            {record.efMetadata.efDatasetVersion}
                            {record.efMetadata.efCitation && (
                              <span className="ml-1 text-gray-400">· {record.efMetadata.efCitation.length > 40 ? record.efMetadata.efCitation.slice(0, 40) + "…" : record.efMetadata.efCitation}</span>
                            )}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400">—</span>
                    )}
                  </td>
                  <td className="p-3 text-black">{record.monthsActive}/12</td>
                  <td className="p-3 font-semibold text-[#0B8F72]">{record.totalScope3CO2e?.toFixed(4) || "0.0000"}</td>
                  <td className="p-3 font-semibold text-[#2d4a5f]">{record.totalBiogenicCO2?.toFixed(4) || "0.0000"}</td>
                  <td className="p-3 text-xs text-gray-500">{record.createdAt ? new Date(record.createdAt).toLocaleDateString() : "—"}</td>
                  <td className="p-3 text-right flex items-center justify-end gap-2">
                    <button
                      onClick={() => { setEditRecord(record); setShowForm(true); }}
                      className="text-gray-400 hover:text-[#007a5a]"
                      title="Edit"
                    >
                      <Edit3 size={14} />
                    </button>
                    <button onClick={() => handleDelete(record._id)} className="text-gray-400 hover:text-red-500">
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Import Modal */}
      <ImportWasteModal
        open={showImport}
        onClose={() => setShowImport(false)}
        onImportComplete={() => { setShowImport(false); fetchRecords(); }}
      />

      {/* Gateway Modal */}
      {showForm && (
        <div className="fixed inset-0 z-[9999] bg-black/40 flex items-center justify-center">
          <div className="bg-white rounded-xl shadow-xl w-[92vw] max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="bg-white border-b px-6 py-4 flex justify-between items-center">
              <h2 className="text-lg font-semibold text-black">{editRecord ? "Edit Waste Entry" : "Add Waste Entry"}</h2>
              <button onClick={() => { setShowForm(false); setEditRecord(null); }} className="text-xl text-gray-500 hover:text-black">✕</button>
            </div>
            <div className="flex-1 overflow-hidden p-6 flex flex-col min-h-0">
              <WasteGateway
                editRecord={editRecord}
                onComplete={() => { setShowForm(false); setEditRecord(null); fetchRecords(); }}
                onCancel={() => { setShowForm(false); setEditRecord(null); }}
                onClose={() => { setShowForm(false); setEditRecord(null); }}
                onSaved={() => { setShowForm(false); setEditRecord(null); fetchRecords(); }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
