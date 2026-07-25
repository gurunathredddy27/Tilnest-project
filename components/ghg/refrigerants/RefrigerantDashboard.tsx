"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import { Plus, Search, Upload, Pencil, Trash2 } from "lucide-react";
import { useCompany } from "@/context/CompanyContext";
import { REFRIGERANT_CODES } from "@/lib/ghg/refrigerantGwp";
import RefrigerantsGateway from "./RefrigerantsGateway";
import ImportRefrigerantModal from "./ImportRefrigerantModal";
import { deleteRefrigerant } from "@/lib/api/refrigerant";

type RecordItem = {
  _id: string;
  path: string;
  refrigerantType: string;
  equipmentId: string;
  facilityLocationId: string;
  leakedAmount: number;
  gwpFactor: number;
  scope1CO2e: number;
  highUncertainty: boolean;
  activityDate: string;
  createdAt: string;
  unit: string;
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
  amountAdded?: number;
  equipmentTotalCapacity?: number;
  amountRecovered?: number;
  equipmentCategory?: string;
  monthsActive?: number;
  evidenceUrl?: string;
};

const PATH_OPTIONS = [
  { value: "", label: "All Paths" },
  { value: "A", label: "Routine Maintenance" },
  { value: "B", label: "Equipment Disposal" },
  { value: "C", label: "Annual Estimation" },
];

export default function RefrigerantDashboard() {
  const { company } = useCompany();
  const [records, setRecords] = useState<RecordItem[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [search, setSearch] = useState("");
  const [filterPath, setFilterPath] = useState("");
  const [filterRefrigerant, setFilterRefrigerant] = useState("");
  const [selectedRecord, setSelectedRecord] = useState<RecordItem | null>(null);
  const [showDrafts, setShowDrafts] = useState(false);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ financialYear: "all" });
      if (company) params.set("company", company);
      params.set("isDraft", String(showDrafts));

      const res = await fetch(`/api/ghg/refrigerants?${params}`, {
        cache: "no-store",
      });

      if (!res.ok) {
        const text = await res.text();
        console.error(`[REFRIGERANT] GET returned ${res.status}:`, text.slice(0, 500));
        return;
      }

      const data = await res.json();

      if (data.success) {
        setRecords(data.records || []);
        setSummary(data.summary);
      }
    } catch (err) {
      console.error("Failed to load refrigerant records:", err);
    } finally {
      setLoading(false);
    }
  }, [company, showDrafts]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this refrigerant entry?")) return;

    try {
      await deleteRefrigerant(id);
      loadRecords();
    } catch (err) {
      console.error(err);
      alert("Failed to delete refrigerant entry.");
    }
  };

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      const matchSearch =
        !search ||
        (r.refrigerantType || "")
          .toLowerCase()
          .includes(search.toLowerCase()) ||
        (r.equipmentId || "").toLowerCase().includes(search.toLowerCase()) ||
        (r.facilityLocationId || "")
          .toLowerCase()
          .includes(search.toLowerCase());
      const matchPath = !filterPath || r.path === filterPath;
      const matchRefrigerant =
        !filterRefrigerant ||
        (r.refrigerantType || "").toLowerCase() ===
          filterRefrigerant.toLowerCase();
      return matchSearch && matchPath && matchRefrigerant;
    });
  }, [records, search, filterPath, filterRefrigerant]);

  const pathLabel = (p: string) => {
    if (p === "A") return "Routine Maintenance";
    if (p === "B") return "Equipment Disposal";
    return "Annual Estimation";
  };

  // --- Charts data ---
  const refrigerantBreakdown: Record<string, number> = {};
  records.forEach((r) => {
    const key = r.refrigerantType || "Unknown";
    refrigerantBreakdown[key] =
      (refrigerantBreakdown[key] || 0) + (r.scope1CO2e || 0) / 1000;
  });
  const sortedRefrigerants = Object.entries(refrigerantBreakdown)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 8);

  const monthlyTrend: Record<string, number> = {};
  records.forEach((r) => {
    if (r.activityDate) {
      const d = new Date(r.activityDate);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      monthlyTrend[key] =
        (monthlyTrend[key] || 0) + (r.scope1CO2e || 0) / 1000;
    }
  });
  const sortedMonths = Object.entries(monthlyTrend).sort(([a], [b]) =>
    a.localeCompare(b)
  );
  const maxMonthly = Math.max(...sortedMonths.map(([, v]) => v), 1);

  const maxRefrigerant = Math.max(...sortedRefrigerants.map(([, v]) => v), 1);

  return (
    <div className="p-4 space-y-4">
      {/* ================= Header ================= */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F2F4A]">
            Refrigerants & Fugitive Emissions
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Fugitive emissions from refrigerant gases in owned equipment
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowImport(true)}
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm bg-[#0B8F72] text-white"
          >
            <Upload size={16} />
            Import
          </button>
          <button
            onClick={() => { setSelectedRecord(null); setShowForm(true); }}
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm bg-[#007a5a] text-white"
          >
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

      {/* ================= KPI Cards ================= */}
      {summary && (
        <div className="grid grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border p-4">
            <p className="text-xs text-gray-500">Total Scope 1</p>
            <p className="text-2xl font-bold text-[#007a5a]">
              {(summary.total / 1000).toFixed(4)} tCO₂e
            </p>
          </div>
          <div className="bg-white rounded-xl border p-4">
            <p className="text-xs text-gray-500">Total Records</p>
            <p className="text-2xl font-bold text-[#0f2f4a]">
              {summary.recordCount}
            </p>
          </div>
          <div className="bg-white rounded-xl border p-4">
            <p className="text-xs text-gray-500">Routine Maintenance</p>
            <p className="text-2xl font-bold text-[#0f2f4a]">
              {summary.pathCounts?.A || 0}
            </p>
          </div>
          <div className="bg-white rounded-xl border p-4">
            <p className="text-xs text-gray-500">Annual Estimates</p>
            <p className="text-2xl font-bold text-amber-600">
              {summary.pathCounts?.C || 0}
            </p>
          </div>
        </div>
      )}

      {/* ================= Charts ================= */}
      <div className="grid grid-cols-2 gap-4">
        {/* Refrigerant Breakdown */}
        <div className="bg-white rounded-xl border p-4">
          <div className="flex justify-between items-center mb-3">
            <h2 className="font-semibold text-base text-black">
              Refrigerant Breakdown
            </h2>
          </div>

          {sortedRefrigerants.length === 0 ? (
            <div className="h-[170px] flex items-center justify-center text-sm text-gray-400">
              No data yet — add entries below
            </div>
          ) : (
            <div className="h-[170px] flex flex-col justify-center gap-2">
              {sortedRefrigerants.map(([name, value]) => (
                <div key={name} className="flex items-center gap-3">
                  <div className="w-20 text-xs text-black truncate">
                    {name}
                  </div>
                  <div className="flex-1 bg-gray-100 h-3 rounded-full overflow-hidden">
                    <div
                      className="bg-[#0B8F72] h-3 rounded-full"
                      style={{
                        width: `${Math.max((value / maxRefrigerant) * 100, 2)}%`,
                      }}
                    />
                  </div>
                  <div className="w-20 text-xs text-right text-black">
                    {value.toFixed(4)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Monthly Trend */}
        <div className="bg-white rounded-xl border p-4">
          <div className="flex justify-between items-center mb-3">
            <h2 className="font-semibold text-base text-black">
              Emissions Trend
            </h2>
            <span className="text-xs text-gray-400">
              By activity date
            </span>
          </div>

          {sortedMonths.length === 0 ? (
            <div className="h-[170px] flex items-center justify-center text-sm text-gray-400">
              No data yet — add entries below
            </div>
          ) : (
            <div className="h-[170px] flex items-end justify-between">
              {sortedMonths.map(([month, value]) => (
                <div
                  key={month}
                  className="flex flex-col items-center flex-1"
                >
                  <div
                    className="w-3 bg-[#0B8F72] rounded-t"
                    style={{
                      height: `${Math.max((value / maxMonthly) * 150, 4)}px`,
                    }}
                  />
                  <span className="text-[10px] mt-2 text-gray-500">
                    {month.slice(5)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ================= Filters ================= */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search
            size={16}
            className="absolute left-3 top-2.5 text-gray-400"
          />
          <input
            placeholder="Search by refrigerant, equipment, or facility..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="border rounded-lg pl-9 pr-3 py-2 w-full text-sm text-black"
          />
        </div>

        <select
          value={filterPath}
          onChange={(e) => setFilterPath(e.target.value)}
          className="h-9 min-w-[170px] px-3 text-sm text-black border border-gray-300 rounded-lg bg-white"
        >
          {PATH_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>

        <select
          value={filterRefrigerant}
          onChange={(e) => setFilterRefrigerant(e.target.value)}
          className="h-9 min-w-[170px] px-3 text-sm text-black border border-gray-300 rounded-lg bg-white"
        >
          <option value="">All Refrigerants</option>
          {REFRIGERANT_CODES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>

        <span className="text-sm text-gray-500 whitespace-nowrap">
          {filteredRecords.length} records
        </span>
      </div>

      {/* ================= Table / Empty State ================= */}
      {loading ? (
        <div className="bg-white rounded-xl border p-10 text-center text-sm text-gray-500">
          Loading refrigerant records...
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="bg-white border border-dashed rounded-xl h-[300px] flex flex-col justify-center items-center">
          <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center mb-5">
            <Plus size={22} className="text-gray-500" />
          </div>
          {showDrafts ? (
            <h3 className="text-xl font-semibold text-black">You don&apos;t have any saved drafts yet.</h3>
          ) : (
            <>
              <h3 className="text-xl font-semibold text-black">
                {records.length === 0
                  ? "No refrigerant data yet"
                  : "No records match your filters"}
              </h3>
              <p className="text-sm text-gray-500 mt-2">
                {records.length === 0
                  ? "Add HVAC, chiller, and refrigeration leak records"
                  : "Try adjusting your search or filter criteria"}
              </p>
              {records.length === 0 && (
                <button
                  onClick={() => setShowForm(true)}
                  className="mt-6 bg-[#007a5a] text-white px-5 py-2.5 rounded-lg text-sm flex items-center gap-2"
                >
                  <Plus size={16} />
                  Add Entry
                </button>
              )}
            </>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-xl border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr className="text-left">
                <th className="p-3 text-black">Date</th>
                <th className="p-3 text-black">Path</th>
                <th className="p-3 text-black">Refrigerant</th>
                <th className="p-3 text-black">Equipment</th>
                <th className="p-3 text-black">Facility</th>
                <th className="p-3 text-black">Leaked (kg)</th>
                <th className="p-3 text-black">GWP</th>
                <th className="p-3 text-black">EF Source</th>
                <th className="p-3 text-black">Scope 1 (tCO₂e)</th>
                <th className="p-3 text-black">Flag</th>
                <th className="p-3 text-black text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.map((r) => (
                <tr key={r._id} className={`border-t hover:bg-gray-50 ${r.isDraft ? "opacity-60" : ""}`}>
                  <td className="p-3 text-black">
                    {r.activityDate
                      ? new Date(r.activityDate).toLocaleDateString()
                      : "-"}
                  </td>
                  <td className="p-3 text-black">{pathLabel(r.path)}</td>
                  <td className="p-3 font-medium text-black">
                    {r.refrigerantType}
                    {r.isDraft && <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-yellow-100 text-yellow-700">Draft</span>}
                  </td>
                  <td className="p-3 text-black">{r.equipmentId}</td>
                  <td className="p-3 text-black">{r.facilityLocationId}</td>
                  <td className="p-3 text-black">
                    {r.leakedAmount?.toFixed(4)}
                  </td>
                  <td className="p-3 text-black">{r.gwpFactor}</td>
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
                  <td className="p-3 font-medium text-[#007a5a]">
                    {(r.scope1CO2e / 1000).toFixed(4)}
                  </td>
                  <td className="p-3">
                    {r.highUncertainty ? (
                      <span className="text-[10px] px-2 py-1 rounded-full bg-amber-100 text-amber-700">
                        Estimated
                      </span>
                    ) : (
                      <span className="text-[10px] px-2 py-1 rounded-full bg-green-100 text-green-700">
                        Measured
                      </span>
                    )}
                  </td>
                  <td className="p-3 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => {
                          setSelectedRecord(r);
                          setShowForm(true);
                        }}
                        className="p-2 rounded-lg hover:bg-gray-100"
                        title="Edit"
                      >
                        <Pencil size={16} className="text-blue-600" />
                      </button>
                      <button onClick={() => handleDelete(r._id)} className="text-gray-400 hover:text-red-500">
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

      {/* Add/Edit Entry Modal */}
      {showForm && (
        <div className="fixed inset-0 z-[9999] bg-black/40 flex items-center justify-center">
          <div className="bg-white rounded-xl shadow-xl w-[92vw] max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="bg-white border-b px-6 py-4 flex justify-between items-center">
              <h2 className="text-lg font-semibold text-black">
                {selectedRecord ? "Edit Refrigerant Data" : "Add Refrigerant Data"}
              </h2>
              <button
                onClick={() => {
                  setShowForm(false);
                  setSelectedRecord(null);
                }}
                className="text-xl text-gray-500 hover:text-black"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 overflow-hidden p-6 flex flex-col min-h-0">
              <RefrigerantsGateway
                record={selectedRecord}
                company={company}
                onSaved={loadRecords}
                onClose={() => {
                  setShowForm(false);
                  setSelectedRecord(null);
                }}
                onBack={() => {
                  setShowForm(false);
                  setSelectedRecord(null);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Import Modal */}
      <ImportRefrigerantModal
        open={showImport}
        company={company}
        onClose={() => setShowImport(false)}
        onImported={loadRecords}
      />
    </div>
  );
}
