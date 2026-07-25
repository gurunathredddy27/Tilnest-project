"use client";

import { useEffect, useState, useCallback } from "react";
import { useCompany } from "@/context/CompanyContext";
import { Plus, Upload, Search, Download, Trash2, Edit3 } from "lucide-react";
import { exportCsv } from "@/lib/ghg/exportCsv";
import { WATER_SOURCE_LABELS, TIER_LABELS } from "@/lib/ghg/water-usage";
import WaterUsageGateway from "./WaterUsageGateway";

type WaterRecord = {
  _id: string;
  label: string;
  source: string;
  tier: string;
  monthsActive: number;
  totalVolumeM3: number;
  totalScope3CO2e: number;
  financialYear: string;
  createdAt: string;
  tierBreakdown: any;
  isDraft?: boolean;
  efMetadata?: any;
  inputSnapshot?: any;
};

const TIER_COLORS: Record<string, string> = {
  TIER_1: "bg-green-100 text-green-700",
  TIER_2: "bg-blue-100 text-blue-700",
  TIER_3: "bg-purple-100 text-purple-700",
};

export default function WaterUsageDashboard() {
  const { company } = useCompany();
  const [records, setRecords] = useState<WaterRecord[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [financialYear, setFinancialYear] = useState("FY2026");
  const [search, setSearch] = useState("");
  const [activeSource, setActiveSource] = useState("ALL");
  const [editRecord, setEditRecord] = useState<WaterRecord | null>(null);
  const [showDrafts, setShowDrafts] = useState(false);

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ company: company, financialYear, isDraft: String(showDrafts) });
      const res = await fetch(`/api/ghg/water-usage?${params}`);
      const data = await res.json();
      if (data.success) {
        setRecords(data.records);
        setSummary(data.summary);
      }
    } finally {
      setLoading(false);
    }
  }, [company, financialYear, showDrafts]);

  useEffect(() => { if (company) fetchRecords(); }, [company, fetchRecords]);

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this water usage record?")) return;
    await fetch("/api/ghg/water-usage", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ _action: "delete", id, company }) });
    fetchRecords();
  };

  const handleEdit = (record: WaterRecord) => {
    setEditRecord(record);
    setShowForm(true);
  };

  const filtered = records.filter((r) => {
    const q = search.toLowerCase();
    if (q && !r.label?.toLowerCase().includes(q) && !r.source?.toLowerCase().includes(q)) return false;
    if (activeSource !== "ALL" && r.source !== activeSource) return false;
    return true;
  });

  const draftRecords = filtered.filter((r) => r.isDraft);
  const finalRecords = filtered.filter((r) => !r.isDraft);
  const displayRecords = showDrafts ? draftRecords : finalRecords;

  const chartData = records.filter(r => !r.isDraft).reduce((acc: any, r) => {
    const month = r.createdAt?.slice(0, 7) || "unknown";
    if (!acc[month]) acc[month] = { month, total: 0 };
    acc[month].total += r.totalScope3CO2e || 0;
    return acc;
  }, {});
  const chartEntries = Object.values(chartData).sort((a: any, b: any) => a.month.localeCompare(b.month));

  return (
    <div className="bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="bg-white border-b px-6 py-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[#0f2f4a]">Water Usage</h1>
            <p className="text-xs text-slate-500">Track water consumption and treatment emissions</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setShowImport(true)} className="btn-secondary text-xs flex items-center gap-1.5"><Upload size={14} />Import</button>
            <button onClick={() => { setEditRecord(null); setShowForm(true); }} className="btn-primary text-xs flex items-center gap-1.5"><Plus size={14} />Add Entry</button>
            <button onClick={() => setShowDrafts(!showDrafts)} className={`btn-secondary text-xs ${showDrafts ? "ring-2 ring-yellow-400" : ""}`}>{showDrafts ? "Viewing Drafts" : "Drafts"}</button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto p-6 space-y-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl p-4 border">
            <div className="text-xs text-slate-500">Total Scope 3 CO₂e</div>
            <div className="text-2xl font-bold text-[#0f2f4a]">{summary?.totalScope3CO2e?.toFixed(2) || "0"}<span className="text-sm font-normal text-slate-500 ml-1">t</span></div>
          </div>
          <div className="bg-white rounded-xl p-4 border">
            <div className="text-xs text-slate-500">Total Water Volume</div>
            <div className="text-2xl font-bold text-[#0f2f4a]">{summary?.totalVolumeM3?.toFixed(0) || "0"}<span className="text-sm font-normal text-slate-500 ml-1">m³</span></div>
          </div>
          <div className="bg-white rounded-xl p-4 border">
            <div className="text-xs text-slate-500">Records</div>
            <div className="text-2xl font-bold text-[#0f2f4a]">{summary?.recordCount || 0}</div>
          </div>
        </div>

        {/* Trend Chart */}
        {chartEntries.length > 0 && (
          <div className="bg-white rounded-xl border p-4">
            <h3 className="text-sm font-semibold text-[#0f2f4a] mb-3">Monthly Trend</h3>
            <div className="flex items-end gap-2 h-24">
              {chartEntries.map((d: any) => {
                const maxVal = Math.max(...chartEntries.map((e: any) => e.total), 1);
                const h = (d.total / maxVal) * 100;
                return (
                  <div key={d.month} className="flex-1 flex flex-col items-center gap-1">
                    <span className="text-[10px] text-slate-500">{d.total.toFixed(2)}</span>
                    <div className="w-full bg-blue-500 rounded-t" style={{ height: `${Math.max(h, 4)}%` }} title={`${d.month}: ${d.total.toFixed(4)} tCO₂e`} />
                    <span className="text-[9px] text-slate-400 truncate w-full text-center">{d.month.slice(5)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Drafts Empty State */}
        {showDrafts && draftRecords.length === 0 && (
          <div className="bg-white border rounded-xl p-8 text-center">
            <p className="font-semibold text-[#0f2f4a]">No Drafts</p>
            <p className="text-xs text-slate-500 mt-1">You don't have any saved drafts yet.</p>
          </div>
        )}

        {/* Search + Filter */}
        {!showDrafts && (
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search records..." className="input pl-9 w-full text-black placeholder:text-gray-500" />
            </div>
            <select value={activeSource} onChange={e => setActiveSource(e.target.value)} className="input w-48 text-black">
              <option value="ALL">All Sources</option>
              {Object.entries(WATER_SOURCE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <button onClick={() => exportCsv(displayRecords, [{ label: "Label", value: (r: WaterRecord) => r.label || "" }, { label: "Source", value: (r: WaterRecord) => r.source }, { label: "Tier", value: (r: WaterRecord) => r.tier }, { label: "Volume_m3", value: (r: WaterRecord) => r.totalVolumeM3?.toFixed(1) || "0" }, { label: "Scope3_CO2e_t", value: (r: WaterRecord) => r.totalScope3CO2e?.toFixed(4) || "0" }], `water-usage-${financialYear}`)} className="btn-secondary text-xs flex items-center gap-1.5"><Download size={14} />Export</button>
          </div>
        )}

        {/* Records Table */}
        {!showDrafts && (
          <div className="bg-white rounded-xl border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="text-left px-4 py-3">Label</th>
                    <th className="text-left px-4 py-3">Source</th>
                    <th className="text-left px-4 py-3">Tier</th>
                    <th className="text-right px-4 py-3">Volume (m³)</th>
                    <th className="text-right px-4 py-3">Scope 3 CO₂e</th>
                    <th className="text-right px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {displayRecords.length === 0 && (
                    <tr><td colSpan={6} className="text-center py-8 text-slate-500">No records found. Click "Add Entry" to create one.</td></tr>
                  )}
                  {displayRecords.map((r) => (
                    <tr key={r._id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium text-[#0f2f4a]">{r.label || "—"}</td>
                      <td className="px-4 py-3">{WATER_SOURCE_LABELS[r.source as keyof typeof WATER_SOURCE_LABELS] || r.source}</td>
                      <td className="px-4 py-3"><span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-medium ${TIER_COLORS[r.tier] || "bg-gray-100 text-gray-600"}`}>{TIER_LABELS[r.tier as keyof typeof TIER_LABELS] || r.tier}</span></td>
                      <td className="px-4 py-3 text-right">{r.totalVolumeM3?.toFixed(1) || "—"}</td>
                      <td className="px-4 py-3 text-right font-medium">{r.totalScope3CO2e?.toFixed(4) || "0"}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => handleEdit(r)} className="p-1.5 hover:bg-gray-100 rounded-lg" title="Edit"><Edit3 size={14} className="text-slate-400" /></button>
                          <button onClick={() => handleDelete(r._id)} className="p-1.5 hover:bg-red-50 rounded-lg" title="Delete"><Trash2 size={14} className="text-red-400" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => { if (!editRecord) { setShowForm(false); setEditRecord(null); } }}>
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-xl" onClick={e => e.stopPropagation()}>
            <WaterUsageGateway
              editRecord={editRecord}
              defaultFinancialYear={financialYear}
              onComplete={() => { setShowForm(false); setEditRecord(null); fetchRecords(); }}
              onCancel={() => { setShowForm(false); setEditRecord(null); }}
              onSaved={() => fetchRecords()}
            />
          </div>
        </div>
      )}
    </div>
  );
}