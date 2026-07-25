"use client";

import { useEffect, useState, useCallback } from "react";
import { useCompany } from "@/context/CompanyContext";
import { Plus, Search, Trash2, Edit3, Upload } from "lucide-react";
import SolutionsGateway from "./SolutionsGateway";

type SolutionRecord = {
  _id: string;
  label: string;
  source: string;
  solutionName: string;
  sector: string;
  cluster: string;
  adoptionUnit: string;
  adoptionUnits: number;
  monthsActive: number;
  annualReductionTCO2e: number;
  totalReductionTCO2e: number;
  effectivenessTCO2ePerUnit: number | null;
  costUsdPerTCO2e: number | null;
  classification: string;
  highUncertainty: boolean;
  financialYear: string;
  createdAt: string;
  isDraft?: boolean;
};

const CLASS_BADGES: Record<string, string> = {
  HIGHLY_RECOMMENDED: "bg-green-100 text-green-700",
  WORTHWHILE: "bg-blue-100 text-blue-700",
  KEEP_WATCHING: "bg-yellow-100 text-yellow-700",
  NOT_RECOMMENDED: "bg-red-100 text-red-700",
  COMING_SOON: "bg-gray-100 text-gray-500",
};

export default function SolutionsDashboard() {
  const { company } = useCompany();
  const [records, setRecords] = useState<SolutionRecord[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [financialYear, setFinancialYear] = useState("FY2026");
  const [search, setSearch] = useState("");
  const [activeSector, setActiveSector] = useState("ALL");
  const [editRecord, setEditRecord] = useState<SolutionRecord | null>(null);
  const [showDrafts, setShowDrafts] = useState(false);

  const sectors = [...new Set(records.map((r) => r.sector).filter(Boolean))].sort();

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ company });
      if (financialYear) params.set("financialYear", financialYear);
      params.set("isDraft", String(showDrafts));
      const res = await fetch(`/api/transition/solutions?${params}`);
      const data = await res.json();
      if (data.success) {
        setRecords(data.records);
        setSummary(data.summary);
      }
    } catch (err) {
      console.error("Failed to fetch solutions records", err);
    } finally {
      setLoading(false);
    }
  }, [company, financialYear, showDrafts]);

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this solution entry?")) return;
    try {
      const params = new URLSearchParams({ company: company || "", fy: financialYear });
      const res = await fetch(`/api/transition/solutions?${params}`, {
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
    const searchMatch = r.label?.toLowerCase().includes(search.toLowerCase()) ||
      r.solutionName?.toLowerCase().includes(search.toLowerCase());
    return sectorMatch && searchMatch;
  });

  const totalReduction = records.reduce((s, r) => s + (r.totalReductionTCO2e || 0), 0);
  const totalAnnualReduction = records.reduce((s, r) => s + (r.annualReductionTCO2e || 0), 0);

  const sectorTotals = records.reduce<Record<string, number>>((acc, r) => {
    const sec = r.sector || "Unknown";
    acc[sec] = (acc[sec] || 0) + (r.annualReductionTCO2e || 0);
    return acc;
  }, {});
  const sectorEntries = Object.entries(sectorTotals);
  const maxSector = sectorEntries.length > 0 ? Math.max(...sectorEntries.map(([, v]) => v)) : 1;

  const monthlyData = records.reduce<Record<string, number>>((acc, r) => {
    const d = new Date(r.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    acc[key] = (acc[key] || 0) + (r.annualReductionTCO2e || 0);
    return acc;
  }, {});
  const monthlyEntries = Object.entries(monthlyData).sort(([a], [b]) => a.localeCompare(b));
  const maxMonthly = monthlyEntries.length > 0 ? Math.max(...monthlyEntries.map(([, v]) => v)) : 1;

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F2F4A]">Climate Solutions</h1>
          <p className="text-sm text-gray-500 mt-1">Project Drawdown &mdash; adoption-based emissions reduction tracking</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowDrafts(!showDrafts)}
            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm border ${showDrafts ? "bg-yellow-50 border-yellow-300 text-yellow-700" : "border-gray-300 text-gray-600 hover:bg-gray-50"}`}
          >
            {showDrafts ? "Viewing Drafts" : "Drafts"}
          </button>
          <button onClick={() => { setEditRecord(null); setShowForm(true); }} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm bg-[#007a5a] text-white">
            <Plus size={16} />
            Add Solution
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border p-4">
          <div className="text-xs text-gray-500">Total Annual Reduction</div>
          <div className="text-2xl font-bold text-[#007a5a]">{totalAnnualReduction.toFixed(2)}</div>
          <div className="text-xs text-gray-400">tCO₂e / yr</div>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <div className="text-xs text-gray-500">Total Lifecycle Reduction</div>
          <div className="text-2xl font-bold text-[#0f2f4a]">{totalReduction.toFixed(2)}</div>
          <div className="text-xs text-gray-400">tCO₂e</div>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <div className="text-xs text-gray-500">Solutions Tracked</div>
          <div className="text-2xl font-bold text-[#0f2f4a]">{records.length}</div>
          <div className="text-xs text-gray-400">entries</div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border p-4">
          <div className="flex justify-between items-center mb-3">
            <h2 className="font-semibold text-base text-black">Reduction by Sector</h2>
          </div>
          {sectorEntries.length === 0 ? (
            <div className="h-[170px] flex items-center justify-center text-sm text-gray-400">No data yet</div>
          ) : (
            <div className="h-[170px] flex flex-col justify-center gap-3">
              {sectorEntries.map(([key, val]) => (
                <div key={key} className="flex items-center gap-3">
                  <div className="w-32 text-xs text-black truncate">{key}</div>
                  <div className="flex-1 bg-gray-100 h-3 rounded-full overflow-hidden">
                    <div className="bg-[#0B8F72] h-3 rounded-full" style={{ width: `${Math.max((val / maxSector) * 100, 2)}%` }} />
                  </div>
                  <div className="w-20 text-xs text-right text-black">{val.toFixed(2)}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border p-4">
          <div className="flex justify-between items-center mb-3">
            <h2 className="font-semibold text-base text-black">Monthly Trend</h2>
            <span className="text-xs text-gray-400">Annual reduction</span>
          </div>
          {monthlyEntries.length === 0 ? (
            <div className="h-[170px] flex items-center justify-center text-sm text-gray-400">No data yet</div>
          ) : (
            <div className="h-[170px] flex items-end justify-between">
              {monthlyEntries.map(([month, val]) => (
                <div key={month} className="flex flex-col items-center flex-1">
                  <div className="text-[10px] text-gray-400 mb-1">{val.toFixed(0)}</div>
                  <div className="w-full mx-0.5 bg-[#0B8F72] rounded-t" style={{ height: `${Math.max((val / maxMonthly) * 140, 4)}px` }} />
                  <div className="text-[10px] text-gray-400 mt-1">{month.slice(-2)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl border p-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-base text-black">Solution Records</h2>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search..." className="rounded-lg border border-gray-300 pl-9 pr-3 py-2 text-sm w-60 text-black" />
            </div>
            <select value={activeSector} onChange={(e) => setActiveSector(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
              <option value="ALL">All Sectors</option>
              {sectors.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="py-8 text-center text-sm text-gray-400">Loading...</div>
        ) : filteredRecords.length === 0 ? (
          <div className="py-8 text-center text-sm text-gray-400">
            {showDrafts ? "No drafts saved yet." : "No entries yet. Add your first solution above."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-xs text-gray-500 text-left">
                  <th className="pb-2 pr-4">Label</th>
                  <th className="pb-2 pr-4">Solution</th>
                  <th className="pb-2 pr-4">Sector</th>
                  <th className="pb-2 pr-4">Adoption</th>
                  <th className="pb-2 pr-4">Annual (tCO₂e)</th>
                  <th className="pb-2 pr-4">Total (tCO₂e)</th>
                  <th className="pb-2 pr-4">Classification</th>
                  <th className="pb-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.map((r) => (
                  <tr key={r._id} className="border-b border-gray-100 text-black hover:bg-gray-50">
                    <td className="py-3 pr-4">{r.label || "—"}</td>
                    <td className="py-3 pr-4 font-medium">{r.solutionName}</td>
                    <td className="py-3 pr-4 text-xs text-gray-500">{r.sector}</td>
                    <td className="py-3 pr-4">{r.adoptionUnits?.toLocaleString()} {r.adoptionUnit ? r.adoptionUnit.slice(0, 20) : ""}</td>
                    <td className="py-3 pr-4">{r.annualReductionTCO2e?.toFixed(2)}</td>
                    <td className="py-3 pr-4">{r.totalReductionTCO2e?.toFixed(2)}</td>
                    <td className="py-3 pr-4">
                      <span className={`rounded px-2 py-0.5 text-[10px] font-medium ${CLASS_BADGES[r.classification] || "bg-gray-100 text-gray-600"}`}>
                        {r.classification?.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="py-3">
                      <div className="flex items-center gap-1">
                        <button onClick={() => { setEditRecord(r); setShowForm(true); }} className="rounded p-1 hover:bg-gray-100 text-gray-400 hover:text-blue-600">
                          <Edit3 size={14} />
                        </button>
                        <button onClick={() => handleDelete(r._id)} className="rounded p-1 hover:bg-gray-100 text-gray-400 hover:text-red-600">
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
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 pt-12" onClick={() => { if (!editRecord) { setShowForm(false); } }} >
          <div className="w-full max-w-2xl bg-white rounded-xl shadow-xl mx-4 max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h2 className="text-lg font-semibold text-[#0f2f4a]">{editRecord ? "Edit Solution" : "New Solution"}</h2>
              <button onClick={() => { setShowForm(false); setEditRecord(null); }} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
            </div>
            <div className="p-6">
              <SolutionsGateway
                onComplete={() => { setShowForm(false); setEditRecord(null); fetchRecords(); }}
                onCancel={() => { setShowForm(false); setEditRecord(null); }}
                onClose={() => { setShowForm(false); setEditRecord(null); }}
                editRecord={editRecord}
                defaultFinancialYear={financialYear}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
