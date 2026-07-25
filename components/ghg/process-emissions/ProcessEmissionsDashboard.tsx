"use client";

import { useEffect, useState, useCallback } from "react";
import { useCompany } from "@/context/CompanyContext";
import { Plus, Upload, Search, Download, Trash2, Edit3 } from "lucide-react";
import { exportCsv } from "@/lib/ghg/exportCsv";
import { PROCESS_SECTOR_LABELS } from "@/lib/ghg/process-emissions";
import ProcessEmissionsGateway from "./ProcessEmissionsGateway";
import ImportProcessEmissionsModal from "./ImportProcessEmissionsModal";

type ProcessRecord = {
  _id: string;
  label: string;
  sector: string;
  tier: string;
  monthsActive: number;
  totalScope1CO2e: number;
  hasAbatement: boolean;
  abatementEfficiency: number;
  highUncertainty: boolean;
  financialYear: string;
  createdAt: string;
  tierBreakdown: any;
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
};

const TIER_COLORS: Record<string, string> = {
  TIER_1: "bg-green-100 text-green-700",
  TIER_2: "bg-blue-100 text-blue-700",
  TIER_3: "bg-purple-100 text-purple-700",
  TIER_4: "bg-yellow-100 text-yellow-700",
};

const SECTOR_ENTRIES = Object.entries(PROCESS_SECTOR_LABELS);

export default function ProcessEmissionsDashboard() {
  const { company } = useCompany();
  const [records, setRecords] = useState<ProcessRecord[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [financialYear, setFinancialYear] = useState("FY2026");
  const [search, setSearch] = useState("");
  const [activeSector, setActiveSector] = useState("ALL");
  const [editRecord, setEditRecord] = useState<ProcessRecord | null>(null);
  const [showDrafts, setShowDrafts] = useState(false);

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ company });
      if (financialYear) params.set("financialYear", financialYear);
      params.set("isDraft", String(showDrafts));
      const res = await fetch(`/api/ghg/process-emissions?${params}`);
      const data = await res.json();
      if (data.success) {
        setRecords(data.records);
        setSummary(data.summary);
      }
    } catch (err) {
      console.error("Failed to fetch process emissions records", err);
    } finally {
      setLoading(false);
    }
  }, [company, financialYear, showDrafts]);

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this process emissions entry?")) return;
    try {
      const params = new URLSearchParams({ company: company || "", fy: financialYear });
      const res = await fetch(`/api/ghg/process-emissions?${params}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ _action: "delete", id }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || data.error || "Delete failed");
      fetchRecords();
    } catch (err) {
      console.error(err);
      alert("Failed to delete entry.");
    }
  };

  useEffect(() => { if (company) fetchRecords(); }, [company, fetchRecords]);

  const filteredRecords = records.filter((r) => {
    const sectorMatch = activeSector === "ALL" || r.sector === activeSector;
    const searchMatch = r.label?.toLowerCase().includes(search.toLowerCase());
    return sectorMatch && searchMatch;
  });

  const totalEmissions = records.reduce((s, r) => s + (r.totalScope1CO2e || 0), 0);

  const sectorTotals = records.reduce<Record<string, number>>((acc, r) => {
    const sec = r.sector || "Unknown";
    acc[sec] = (acc[sec] || 0) + (r.totalScope1CO2e || 0);
    return acc;
  }, {});
  const sectorEntries = SECTOR_ENTRIES.filter(([k]) => sectorTotals[k] != null).map(([k, v]) => [k, v, sectorTotals[k] || 0] as [string, string, number]);
  const maxSector = sectorEntries.length > 0 ? Math.max(...sectorEntries.map(([, , v]) => v)) : 1;

  const monthlyData = records.reduce<Record<string, number>>((acc, r) => {
    const d = new Date(r.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    acc[key] = (acc[key] || 0) + (r.totalScope1CO2e || 0);
    return acc;
  }, {});
  const monthlyEntries = Object.entries(monthlyData).sort(([a], [b]) => a.localeCompare(b));
  const maxMonthly = monthlyEntries.length > 0 ? Math.max(...monthlyEntries.map(([, v]) => v)) : 1;

  return (
    <div className="p-4 space-y-4">
      {/* ================= Header ================= */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F2F4A]">Process Emissions</h1>
          <p className="text-sm text-gray-500 mt-1">Scope 1 — Greenhouse gases released during manufacturing processes</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowImport(true)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm bg-[#0B8F72] text-white">
            <Upload size={16} />
            Import
          </button>
          <button onClick={() => { setEditRecord(null); setShowForm(true); }} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm bg-[#007a5a] text-white">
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

      {/* ================= Top Cards ================= */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border p-4">
          <div className="flex justify-between items-center mb-3">
            <h2 className="font-semibold text-base text-black">Process Types</h2>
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
          {sectorEntries.length === 0 ? (
            <div className="h-[170px] flex items-center justify-center text-sm text-gray-400">
              No data yet — add entries below
            </div>
          ) : (
            <div className="h-[170px] flex flex-col justify-center gap-3">
              {sectorEntries.map(([key, label, val]) => (
                <div key={key} className="flex items-center gap-3">
                  <div className="w-32 text-xs text-black truncate">{label}</div>
                  <div className="flex-1 bg-gray-100 h-3 rounded-full overflow-hidden">
                    <div
                      className="bg-[#0B8F72] h-3 rounded-full"
                      style={{ width: `${Math.max((val / maxSector) * 100, 2)}%` }}
                    />
                  </div>
                  <div className="w-20 text-xs text-right text-black">{val.toFixed(2)}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border p-4">
          <div className="flex justify-between items-center mb-3">
            <h2 className="font-semibold text-base text-black">Emissions Trend</h2>
            <span className="text-xs text-gray-400">Last 12 months</span>
          </div>
          {monthlyEntries.length === 0 ? (
            <div className="h-[170px] flex items-center justify-center text-sm text-gray-400">
              No data yet — add entries below
            </div>
          ) : (
            <div className="h-[170px] flex items-end justify-between">
              {monthlyEntries.map(([month, val]) => (
                <div key={month} className="flex flex-col items-center flex-1">
                  <div
                    className="w-3 bg-[#0B8F72] rounded-t"
                    style={{ height: `${Math.max((val / maxMonthly) * 150, 4)}px` }}
                  />
                  <span className="text-[10px] mt-2 text-gray-500">{month.slice(5)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ================= Filters ================= */}
      <div className="flex items-center gap-3">
        <select
          value={activeSector}
          onChange={(e) => setActiveSector(e.target.value)}
          className="h-9 px-3 text-sm text-black border border-gray-300 rounded-lg bg-white"
        >
          <option value="ALL">All Sectors</option>
          {SECTOR_ENTRIES.map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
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
        <span className="text-sm text-gray-500 whitespace-nowrap">
          {filteredRecords.length} records ·{" "}
          <span className="font-semibold ml-1">{totalEmissions.toFixed(3)} tCO₂e</span>
        </span>
        <button
          onClick={() => exportCsv(filteredRecords, [
            { label: "Label", value: (r) => r.label || "—" },
            { label: "Sector", value: (r) => PROCESS_SECTOR_LABELS[r.sector] || r.sector },
            { label: "Tier", value: (r) => r.tier?.replace("_", " ") || "—" },
            { label: "Months", value: (r) => r.monthsActive },
            { label: "Scope 1 (tCO₂e)", value: (r) => (r.totalScope1CO2e ?? 0).toFixed(4) },
            { label: "Abatement", value: (r) => (r.hasAbatement ? `${(r.abatementEfficiency * 100).toFixed(0)}%` : "—") },
            { label: "Uncertainty", value: (r) => (r.highUncertainty ? "High" : "Low") },
            { label: "Date", value: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleDateString() : "—") },
          ], "process-emissions.csv")}
          className="flex items-center gap-2 border rounded-lg px-3 py-2 text-sm text-black"
        >
          <Download size={16} />
          Export
        </button>
      </div>

      {/* ================= Data ================= */}
      {loading ? (
        <div className="bg-white rounded-xl border p-8 text-center text-sm text-gray-400">Loading...</div>
      ) : filteredRecords.length === 0 ? (
        <div className="bg-white border border-dashed rounded-xl h-[300px] flex flex-col justify-center items-center">
          <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center mb-5">
            <Plus size={22} className="text-gray-500" />
          </div>
          {showDrafts ? (
            <h3 className="text-xl font-semibold text-black">You don&apos;t have any saved drafts yet.</h3>
          ) : (
            <>
              <h3 className="text-xl font-semibold text-black">No process emissions data yet</h3>
              <p className="text-sm text-gray-500 mt-2">Add cement, steel, ammonia, nitric acid, or glass manufacturing records</p>
              <button onClick={() => setShowForm(true)} className="mt-6 bg-[#0B8F72] text-white px-5 py-2.5 rounded-lg text-sm flex items-center gap-2">
                <Plus size={16} />
                Add Entry
              </button>
            </>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-xl border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr className="text-left">
                <th className="p-3 text-black">Label</th>
                <th className="p-3 text-black">Sector</th>
                <th className="p-3 text-black">Tier</th>
                <th className="p-3 text-black">EF Source</th>
                <th className="p-3 text-black">Months</th>
                <th className="p-3 text-black">Scope 1 (tCO₂e)</th>
                <th className="p-3 text-black">Abatement</th>
                <th className="p-3 text-black">Uncertainty</th>
                <th className="p-3 text-black">Date</th>
                <th className="p-3 text-black text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.map((r) => (
                <tr key={r._id} className={`border-t hover:bg-gray-50 ${r.isDraft ? "opacity-60" : ""}`}>
                  <td className="p-3 text-black font-medium">
                    {r.label || "—"}
                    {r.isDraft && <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-yellow-100 text-yellow-700">Draft</span>}
                  </td>
                  <td className="p-3">
                    <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] text-gray-700">
                      {PROCESS_SECTOR_LABELS[r.sector] || r.sector}
                    </span>
                  </td>
                  <td className="p-3">
                    <span className={`rounded px-1.5 py-0.5 text-[10px] ${TIER_COLORS[r.tier] || "bg-gray-100 text-gray-700"}`}>
                      {r.tier?.replace("_", " ") || "—"}
                    </span>
                  </td>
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
                  <td className="p-3 text-black">{r.monthsActive}/12</td>
                  <td className="p-3 font-semibold text-[#0B8F72]">{r.totalScope1CO2e?.toFixed(4) || "0.0000"}</td>
                  <td className="p-3">
                    {r.hasAbatement ? (
                      <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] text-indigo-700">
                        {(r.abatementEfficiency * 100).toFixed(0)}%
                      </span>
                    ) : (
                      <span className="text-xs text-gray-400">—</span>
                    )}
                  </td>
                  <td className="p-3">
                    {r.highUncertainty ? (
                      <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] text-red-700">High</span>
                    ) : (
                      <span className="text-xs text-gray-400">Low</span>
                    )}
                  </td>
                  <td className="p-3 text-xs text-gray-500">
                    {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : "—"}
                  </td>
                  <td className="p-3 text-right flex items-center justify-end gap-2">
                    <button
                      onClick={() => { setEditRecord(r); setShowForm(true); }}
                      className="text-gray-400 hover:text-[#007a5a]"
                      title="Edit"
                    >
                      <Edit3 size={14} />
                    </button>
                    <button onClick={() => handleDelete(r._id)} className="text-gray-400 hover:text-red-500">
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ================= Import Modal ================= */}
      <ImportProcessEmissionsModal
        open={showImport}
        onClose={() => setShowImport(false)}
        onImportComplete={() => { setShowImport(false); fetchRecords(); }}
      />

      {/* ================= Floating Modal ================= */}
      {showForm && (
        <div className="fixed inset-0 z-[9999] bg-black/40 flex items-center justify-center">
          <div className="bg-white rounded-xl shadow-xl w-[92vw] max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="bg-white border-b px-6 py-4 flex justify-between items-center">
              <h2 className="text-lg font-semibold text-black">{editRecord ? "Edit Process Emission" : "Add Process Emission"}</h2>
              <button onClick={() => { setShowForm(false); setEditRecord(null); }} className="text-xl text-gray-500 hover:text-black">✕</button>
            </div>
            <div className="flex-1 overflow-hidden p-6 flex flex-col min-h-0">
              <ProcessEmissionsGateway
                editRecord={editRecord}
                onComplete={() => { setEditRecord(null); setShowForm(false); fetchRecords(); }}
                onCancel={() => { setEditRecord(null); setShowForm(false); }}
                onClose={() => { setEditRecord(null); setShowForm(false); }}
                onSaved={() => { setEditRecord(null); setShowForm(false); fetchRecords(); }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
