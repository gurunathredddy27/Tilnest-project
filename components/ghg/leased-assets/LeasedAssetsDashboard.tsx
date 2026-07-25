"use client";

import { useEffect, useState, useCallback } from "react";
import { useCompany } from "@/context/CompanyContext";
import { Plus, Upload, Search, Download, Trash2, Edit3, Building2, Wrench } from "lucide-react";
import { exportCsv } from "@/lib/ghg/exportCsv";
import LeasedAssetsGateway from "./LeasedAssetsGateway";
import ImportLeasedAssetsModal from "./ImportLeasedAssetsModal";

type LeasedRecord = {
  _id: string;
  label: string;
  assetCategory: string;
  assetDirection: string;
  routingDestination: string;
  controlMethod: string;
  tier: string;
  monthsActive: number;
  totalScope3CO2e: number;
  totalScope1_2CO2e: number;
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
  realEstateResult?: any;
  vehiclesEquipmentResult?: any;
};

const CAT_LABELS: Record<string, string> = {
  SCOPE_1_2: "Scope 1 & 2",
  SCOPE_3_CAT_8: "Scope 3 — Cat 8",
  SCOPE_3_CAT_13: "Scope 3 — Cat 13",
};

const CAT_COLORS: Record<string, string> = {
  SCOPE_1_2: "bg-green-100 text-green-700",
  SCOPE_3_CAT_8: "bg-blue-100 text-blue-700",
  SCOPE_3_CAT_13: "bg-orange-100 text-orange-700",
};

const DIRECTION_LABELS: Record<string, string> = {
  UPSTREAM: "Upstream",
  DOWNSTREAM: "Downstream",
};

export default function LeasedAssetsDashboard() {
  const { company } = useCompany();
  const [records, setRecords] = useState<LeasedRecord[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [financialYear, setFinancialYear] = useState("FY2026");
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"REAL_ESTATE" | "VEHICLES_EQUIPMENT">("REAL_ESTATE");
  const [editRecord, setEditRecord] = useState<LeasedRecord | null>(null);
  const [showDrafts, setShowDrafts] = useState(false);

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ company: company || "", financialYear });
      params.set("isDraft", String(showDrafts));
      const res = await fetch(`/api/ghg/leased-assets?${params}`);
      const data = await res.json();
      if (data.success) {
        setRecords(data.records);
        setSummary(data.summary);
      }
    } catch (err) {
      console.error("Failed to fetch leased asset records", err);
    } finally {
      setLoading(false);
    }
  }, [company, financialYear, showDrafts]);

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this leased asset entry?")) return;
    try {
      const params = new URLSearchParams({ company: company || "", fy: financialYear });
      const res = await fetch(`/api/ghg/leased-assets?${params}`, {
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

  const tabRecords = records.filter((r) => r.assetCategory === activeTab);

  const filteredRecords = tabRecords.filter((r) =>
    (r.label || "").toLowerCase().includes(search.toLowerCase()),
  );

  const totalScope3 = tabRecords.reduce((s, r) => s + (r.totalScope3CO2e || 0), 0);
  const totalScope12 = tabRecords.reduce((s, r) => s + (r.totalScope1_2CO2e || 0), 0);

  const destTotals = tabRecords.reduce<Record<string, number>>((acc, r) => {
    const d = r.routingDestination || "SCOPE_1_2";
    acc[d] = (acc[d] || 0) + (r.totalScope3CO2e || 0) + (r.totalScope1_2CO2e || 0);
    return acc;
  }, {});
  const maxDest = Math.max(...Object.values(destTotals), 1);

  const monthlyData = tabRecords.reduce<Record<string, number>>((acc, r) => {
    const d = new Date(r.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    acc[key] = (acc[key] || 0) + (r.totalScope3CO2e || 0) + (r.totalScope1_2CO2e || 0);
    return acc;
  }, {});
  const monthlyEntries = Object.entries(monthlyData).sort(([a], [b]) => a.localeCompare(b));
  const maxMonthly = monthlyEntries.length > 0 ? Math.max(...monthlyEntries.map(([, v]) => v)) : 1;

  return (
    <div className="p-4 space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F2F4A]">Leased Assets</h1>
          <p className="text-sm text-gray-500 mt-1">Scope 3 — Upstream (Cat 8) and Downstream (Cat 13) leased assets, plus boundary-routed Scope 1 & 2</p>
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

      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-200">
        <button onClick={() => setActiveTab("REAL_ESTATE")}
          className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition ${activeTab === "REAL_ESTATE" ? "border-[#007a5a] text-[#007a5a]" : "border-transparent text-gray-500 hover:text-gray-700"}`}>
          <Building2 size={16} />
          Real Estate
          {summary?.realEstateCount > 0 && <span className="ml-1 text-xs text-gray-400">({summary.realEstateCount})</span>}
        </button>
        <button onClick={() => setActiveTab("VEHICLES_EQUIPMENT")}
          className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition ${activeTab === "VEHICLES_EQUIPMENT" ? "border-[#007a5a] text-[#007a5a]" : "border-transparent text-gray-500 hover:text-gray-700"}`}>
          <Wrench size={16} />
          Vehicles & Equipment
          {summary?.vehiclesEquipmentCount > 0 && <span className="ml-1 text-xs text-gray-400">({summary.vehiclesEquipmentCount})</span>}
        </button>
      </div>

      {/* Top Cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border p-4">
          <div className="flex justify-between items-center mb-3">
            <h2 className="font-semibold text-base text-black">By Destination</h2>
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
          {Object.keys(destTotals).length === 0 ? (
            <div className="h-[170px] flex items-center justify-center text-sm text-gray-400">No data yet</div>
          ) : (
            <div className="h-[170px] flex flex-col justify-center gap-3">
              {Object.entries(destTotals).map(([d, val]) => (
                <div key={d} className="flex items-center gap-3">
                  <div className="w-36 text-xs text-black truncate">{CAT_LABELS[d] || d}</div>
                  <div className="flex-1 bg-gray-100 h-3 rounded-full overflow-hidden">
                    <div className="bg-[#0B8F72] h-3 rounded-full" style={{ width: `${Math.max((val / maxDest) * 100, 2)}%` }} />
                  </div>
                  <div className="w-20 text-xs text-right text-black">{val.toFixed(4)}</div>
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
      </div>

      {/* Summary row */}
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
            <span className="ml-2 font-semibold text-[#2d4a5f]">{totalScope12.toFixed(4)} tCO₂e Scope 1 & 2</span>
          </span>
          <button
            onClick={() => exportCsv(filteredRecords, [
              { label: "Label", value: (r) => r.label || "—" },
              { label: "Direction", value: (r) => DIRECTION_LABELS[r.assetDirection] || r.assetDirection },
              { label: "Destination", value: (r) => CAT_LABELS[r.routingDestination] || r.routingDestination },
              { label: "Tier", value: (r) => r.tier?.replace("_", " ") || "—" },
              { label: "Months", value: (r) => r.monthsActive },
              { label: "Scope 3 (tCO₂e)", value: (r) => (r.totalScope3CO2e ?? 0).toFixed(4) },
              { label: "Scope 1&2 (tCO₂e)", value: (r) => (r.totalScope1_2CO2e ?? 0).toFixed(4) },
              { label: "Date", value: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleDateString() : "—") },
            ], `leased-assets-${activeTab.toLowerCase()}.csv`)}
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
            {activeTab === "REAL_ESTATE" ? <Building2 size={22} className="text-gray-500" /> : <Wrench size={22} className="text-gray-500" />}
          </div>
          {showDrafts ? (
            <h3 className="text-xl font-semibold text-black">You don&apos;t have any saved drafts yet.</h3>
          ) : (
            <>
              <h3 className="text-xl font-semibold text-black">
                No {activeTab === "REAL_ESTATE" ? "real estate" : "vehicles & equipment"} data yet
              </h3>
              <p className="text-sm text-gray-500 mt-2">
                {activeTab === "REAL_ESTATE" ? "Add leased offices, warehouses, or industrial space" : "Add leased fleet vehicles, servers, or machinery"}
              </p>
              <button onClick={() => setShowForm(true)} className="mt-6 bg-[#0B8F72] text-white px-5 py-2.5 rounded-lg text-sm flex items-center gap-2">
                <Plus size={16} />
                Add Entry
              </button>
            </>
          )}
        </div>
      ) : activeTab === "REAL_ESTATE" ? (
        <div className="bg-white rounded-xl border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr className="text-left">
                <th className="p-3 text-black">Label</th>
                <th className="p-3 text-black">Direction</th>
                <th className="p-3 text-black">Destination</th>
                <th className="p-3 text-black">Tier</th>
                <th className="p-3 text-black">EF Source</th>
                <th className="p-3 text-black">Months</th>
                <th className="p-3 text-black">Scope 3 (tCO₂e)</th>
                <th className="p-3 text-black">Scope 1&2 (tCO₂e)</th>
                <th className="p-3 text-black">Date</th>
                <th className="p-3 text-black text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.map((record) => (
                <tr key={record._id} className={`border-t hover:bg-gray-50 ${record.isDraft ? "opacity-60" : ""}`}>
                  <td className="p-3 text-black font-medium">
                    {record.label || "—"}
                    {record.isDraft && <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-yellow-100 text-yellow-700">Draft</span>}
                  </td>
                  <td className="p-3 text-black">{DIRECTION_LABELS[record.assetDirection] || record.assetDirection}</td>
                  <td className="p-3">
                    <span className={`rounded px-1.5 py-0.5 text-[10px] ${CAT_COLORS[record.routingDestination] || "bg-gray-100 text-gray-700"}`}>
                      {CAT_LABELS[record.routingDestination] || record.routingDestination}
                    </span>
                  </td>
                  <td className="p-3 text-black">{record.tier?.replace("_", " ") || "—"}</td>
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
                  <td className="p-3 font-semibold text-[#2d4a5f]">{record.totalScope1_2CO2e?.toFixed(4) || "0.0000"}</td>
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
      ) : (
        <div className="bg-white rounded-xl border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr className="text-left">
                <th className="p-3 text-black">Label</th>
                <th className="p-3 text-black">Direction</th>
                <th className="p-3 text-black">Destination</th>
                <th className="p-3 text-black">Tier</th>
                <th className="p-3 text-black">EF Source</th>
                <th className="p-3 text-black">Months</th>
                <th className="p-3 text-black">Scope 3 (tCO₂e)</th>
                <th className="p-3 text-black">Scope 1&2 (tCO₂e)</th>
                <th className="p-3 text-black">Date</th>
                <th className="p-3 text-black text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.map((record) => (
                <tr key={record._id} className={`border-t hover:bg-gray-50 ${record.isDraft ? "opacity-60" : ""}`}>
                  <td className="p-3 text-black font-medium">
                    {record.label || "—"}
                    {record.isDraft && <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-yellow-100 text-yellow-700">Draft</span>}
                  </td>
                  <td className="p-3 text-black">{DIRECTION_LABELS[record.assetDirection] || record.assetDirection}</td>
                  <td className="p-3">
                    <span className={`rounded px-1.5 py-0.5 text-[10px] ${CAT_COLORS[record.routingDestination] || "bg-gray-100 text-gray-700"}`}>
                      {CAT_LABELS[record.routingDestination] || record.routingDestination}
                    </span>
                  </td>
                  <td className="p-3 text-black">{record.tier?.replace("_", " ") || "—"}</td>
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
                  <td className="p-3 font-semibold text-[#2d4a5f]">{record.totalScope1_2CO2e?.toFixed(4) || "0.0000"}</td>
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
      <ImportLeasedAssetsModal
        open={showImport}
        onClose={() => setShowImport(false)}
        onImportComplete={() => { setShowImport(false); fetchRecords(); }}
      />

      {/* Gateway Modal */}
      {showForm && (
        <div className="fixed inset-0 z-[9999] bg-black/40 flex items-center justify-center">
          <div className="bg-white rounded-xl shadow-xl w-[92vw] max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="bg-white border-b px-6 py-4 flex justify-between items-center">
              <h2 className="text-lg font-semibold text-black">{editRecord ? "Edit Leased Asset Entry" : "Add Leased Asset Entry"}</h2>
              <button onClick={() => { setShowForm(false); setEditRecord(null); }} className="text-xl text-gray-500 hover:text-black">✕</button>
            </div>
            <div className="flex-1 overflow-hidden p-6 flex flex-col min-h-0">
              <LeasedAssetsGateway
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
