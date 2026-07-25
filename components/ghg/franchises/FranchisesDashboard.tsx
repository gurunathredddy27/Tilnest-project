"use client";

import { useEffect, useState, useCallback } from "react";
import { useCompany } from "@/context/CompanyContext";
import { Plus, Upload, Search, Download, Edit3, Trash2 } from "lucide-react";
import { exportCsv } from "@/lib/ghg/exportCsv";
import FranchisesGateway from "./FranchisesGateway";
import ImportFranchisesModal from "./ImportFranchisesModal";

type FranchiseRecord = {
  _id: string;
  label: string;
  operator: string;
  routingDestination: string;
  tier: string;
  monthsActive: number;
  totalScope3CO2e: number;
  totalScope1_2CO2e: number;
  financialYear: string;
  createdAt: string;
  isDraft?: boolean;
  inputSnapshot?: any;
  tier1Result?: any;
  tier2Result?: any;
  tier3Result?: any;
};

const DEST_LABELS: Record<string, string> = {
  SCOPE_1_2: "Scope 1 & 2",
  SCOPE_3_CAT_14: "Scope 3 — Cat 14",
};

const DEST_COLORS: Record<string, string> = {
  SCOPE_1_2: "bg-green-100 text-green-700",
  SCOPE_3_CAT_14: "bg-blue-100 text-blue-700",
};

const OPERATOR_LABELS: Record<string, string> = {
  COMPANY_OWNED: "Company-Owned",
  FRANCHISED: "Franchised",
};

export default function FranchisesDashboard() {
  const { company } = useCompany();
  const [records, setRecords] = useState<FranchiseRecord[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [financialYear, setFinancialYear] = useState("FY2026");
  const [search, setSearch] = useState("");
  const [editRecord, setEditRecord] = useState<FranchiseRecord | null>(null);
  const [showDrafts, setShowDrafts] = useState(false);

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        company: company || "",
        financialYear,
      });
      if (showDrafts) params.set("isDraft", "true");
      const res = await fetch(`/api/ghg/franchises?${params}`);
      const data = await res.json();
      if (data.success) {
        setRecords(data.records);
        setSummary(data.summary);
      }
    } catch (err) {
      console.error("Failed to fetch franchise records", err);
    } finally {
      setLoading(false);
    }
  }, [company, financialYear, showDrafts]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const filteredRecords = records.filter((r) =>
    (r.label || "").toLowerCase().includes(search.toLowerCase()),
  );

  const totalScope3 = records.reduce((s, r) => s + (r.totalScope3CO2e || 0), 0);
  const totalScope12 = records.reduce((s, r) => s + (r.totalScope1_2CO2e || 0), 0);

  const destTotals = records.reduce<Record<string, number>>((acc, r) => {
    const d = r.routingDestination || "SCOPE_1_2";
    acc[d] = (acc[d] || 0) + (r.totalScope3CO2e || 0) + (r.totalScope1_2CO2e || 0);
    return acc;
  }, {});
  const maxDest = Math.max(...Object.values(destTotals), 1);

  const monthlyData = records.reduce<Record<string, number>>((acc, r) => {
    const d = new Date(r.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    acc[key] = (acc[key] || 0) + (r.totalScope3CO2e || 0) + (r.totalScope1_2CO2e || 0);
    return acc;
  }, {});
  const monthlyEntries = Object.entries(monthlyData).sort(([a], [b]) => a.localeCompare(b));
  const maxMonthly = monthlyEntries.length > 0 ? Math.max(...monthlyEntries.map(([, v]) => v)) : 1;

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this record?")) return;
    try {
      const params = new URLSearchParams({ company: company || "", fy: financialYear });
      const res = await fetch(`/api/ghg/franchises?${params}`, {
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

  const openEdit = (record: FranchiseRecord) => {
    setEditRecord(record);
    setShowForm(true);
  };

  return (
    <div className="p-4 space-y-4">
      {/* ================= Header ================= */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F2F4A]">Franchises</h1>
          <p className="text-sm text-gray-500 mt-1">Scope 3 — Category 14 (Franchised) and company-owned locations routed to Scope 1 & 2</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowImport(true)} className="flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50">
            <Upload size={16} />
            Import
          </button>
          <button onClick={() => { setEditRecord(null); setShowForm(true); }} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm bg-[#007a5a] text-white">
            <Plus size={16} />
            Add Entry
          </button>
          <button
            onClick={() => setShowDrafts((v) => !v)}
            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm border ${showDrafts ? "bg-gray-100 text-gray-700 border-gray-300" : "border-gray-300 text-gray-600 hover:bg-gray-50"}`}
          >
            {showDrafts ? "Viewing Drafts" : "Drafts"}
          </button>
        </div>
      </div>

      {/* ================= Summary ================= */}
      <div className="flex items-center gap-4 text-sm text-gray-500">
        <span className="text-gray-500">
          <span className="font-medium text-[#0f2f4a]">{summary?.companyOwnedCount ?? 0}</span> Company-Owned
        </span>
        <span className="text-gray-300">|</span>
        <span className="text-gray-500">
          <span className="font-medium text-[#0f2f4a]">{summary?.franchisedCount ?? 0}</span> Franchised
        </span>
      </div>

      {/* ================= Charts ================= */}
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
                  <div className="w-36 text-xs text-black truncate">{DEST_LABELS[d] || d}</div>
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

      {/* ================= Filters ================= */}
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
              { label: "Operator", value: (r) => OPERATOR_LABELS[r.operator] || r.operator },
              { label: "Destination", value: (r) => DEST_LABELS[r.routingDestination] || r.routingDestination },
              { label: "Tier", value: (r) => r.tier?.replace("_", " ") || "—" },
              { label: "Months", value: (r) => r.monthsActive },
              { label: "Scope 3 (tCO₂e)", value: (r) => (r.totalScope3CO2e ?? 0).toFixed(4) },
              { label: "Scope 1&2 (tCO₂e)", value: (r) => (r.totalScope1_2CO2e ?? 0).toFixed(4) },
              { label: "Date", value: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleDateString() : "—") },
            ], "franchises.csv")}
            className="flex items-center gap-2 border rounded-lg px-3 py-2 text-sm text-black"
          >
            <Download size={16} />
            Export
          </button>
        </div>
      </div>

      {/* ================= Data ================= */}
      {loading ? (
        <div className="bg-white rounded-xl border p-8 text-center text-sm text-gray-400">Loading...</div>
      ) : filteredRecords.length === 0 ? (
        showDrafts ? (
          <div className="bg-white border border-dashed rounded-xl h-[300px] flex flex-col justify-center items-center">
            <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center mb-5">
              <Plus size={22} className="text-gray-500" />
            </div>
            <h3 className="text-xl font-semibold text-black">You don't have any saved drafts yet.</h3>
            <p className="text-sm text-gray-500 mt-2">Drafts will appear here when saved from the entry form.</p>
          </div>
        ) : (
          <div className="bg-white border border-dashed rounded-xl h-[300px] flex flex-col justify-center items-center">
            <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center mb-5">
              <Plus size={22} className="text-gray-500" />
            </div>
            <h3 className="text-xl font-semibold text-black">No franchise data yet</h3>
            <p className="text-sm text-gray-500 mt-2">Add company-owned or franchised locations</p>
            <button onClick={() => { setEditRecord(null); setShowForm(true); }} className="mt-6 bg-[#0B8F72] text-white px-5 py-2.5 rounded-lg text-sm flex items-center gap-2">
              <Plus size={16} />
              Add Entry
            </button>
          </div>
        )
      ) : (
        <div className="bg-white rounded-xl border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr className="text-left">
                <th className="p-3 text-black">Label</th>
                <th className="p-3 text-black">Operator</th>
                <th className="p-3 text-black">Destination</th>
                <th className="p-3 text-black">Tier</th>
                <th className="p-3 text-black">EF Source</th>
                <th className="p-3 text-black">Months</th>
                <th className="p-3 text-black">Scope 3 (tCO₂e)</th>
                <th className="p-3 text-black">Scope 1&2 (tCO₂e)</th>
                <th className="p-3 text-black">Date</th>
                <th className="p-3 text-black">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.map((record) => (
                <tr key={record._id} className="border-t hover:bg-gray-50">
                  <td className="p-3 text-black font-medium">{record.label || "—"}</td>
                  <td className="p-3 text-black">{OPERATOR_LABELS[record.operator] || record.operator}</td>
                  <td className="p-3">
                    <span className={`rounded px-1.5 py-0.5 text-[10px] ${DEST_COLORS[record.routingDestination] || "bg-gray-100 text-gray-700"}`}>
                      {DEST_LABELS[record.routingDestination] || record.routingDestination}
                    </span>
                  </td>
                  <td className="p-3 text-black">{record.tier?.replace("_", " ") || "—"}</td>
                  <td className="p-3">
                    {(record as any).efMetadata ? (
                      <div className="flex flex-col gap-0.5">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          (record as any).efMetadata.noDataAvailable
                            ? "bg-gray-100 text-gray-500"
                            : (record as any).efMetadata.isCustomOverride
                            ? "bg-orange-50 text-orange-600"
                            : "bg-green-50 text-green-700"
                        }`}>
                          {(record as any).efMetadata.noDataAvailable
                            ? "No Data"
                            : (record as any).efMetadata.isCustomOverride
                            ? "Custom"
                            : `${(record as any).efMetadata.efSource} ${(record as any).efMetadata.efYear}`}
                        </span>
                        {(record as any).efMetadata.efDatasetVersion && (
                          <span className="text-[10px] text-gray-500" title={(record as any).efMetadata.efCitation || ""}>
                            {(record as any).efMetadata.efDatasetVersion}
                            {(record as any).efMetadata.efCitation && (
                              <span className="ml-1 text-gray-400">· {(record as any).efMetadata.efCitation.length > 40 ? (record as any).efMetadata.efCitation.slice(0, 40) + "…" : (record as any).efMetadata.efCitation}</span>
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
                  <td className="p-3">
                    <div className="flex items-center gap-1">
                      <button onClick={() => openEdit(record)} className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-[#007a5a]" title="Edit">
                        <Edit3 size={14} />
                      </button>
                      <button onClick={() => handleDelete(record._id)} className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-600" title="Delete">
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

      {/* ================= Form Modal ================= */}
      {showForm && (
        <div className="fixed inset-0 z-[9999] bg-black/40 flex items-center justify-center">
          <div className="bg-white rounded-xl shadow-xl w-[92vw] max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="bg-white border-b px-6 py-4 flex justify-between items-center flex-shrink-0">
              <h2 className="text-lg font-semibold text-black">
                {editRecord ? "Edit Franchise Entry" : "Add Franchise Entry"}
              </h2>
              <button onClick={() => { setShowForm(false); setEditRecord(null); }} className="text-xl text-gray-500 hover:text-black">✕</button>
            </div>
            <div className="flex-1 overflow-hidden p-6 flex flex-col min-h-0">
              <FranchisesGateway
                editRecord={editRecord}
                onComplete={() => { setShowForm(false); setEditRecord(null); fetchRecords(); }}
                onCancel={() => { setShowForm(false); setEditRecord(null); }}
                onClose={() => { setShowForm(false); setEditRecord(null); }}
                onSaved={() => fetchRecords()}
              />
            </div>
          </div>
        </div>
      )}

      {/* ================= Import Modal ================= */}
      <ImportFranchisesModal
        open={showImport}
        onClose={() => setShowImport(false)}
        onImportComplete={() => { setShowImport(false); fetchRecords(); }}
      />
    </div>
  );
}
