"use client";

import { useEffect, useState, useCallback } from "react";
import { useCompany } from "@/context/CompanyContext";
import { Plus, Upload, Search, Trash2, Pencil } from "lucide-react";
import { ghgFetch } from "@/lib/ghg/api-client";
import BusinessTravelGateway from "./BusinessTravelGateway";
import ImportBusinessTravelModal from "./ImportBusinessTravelModal";

type BusinessTravelRecord = {
  _id: string;
  label: string;
  bucket: string;
  tier: string;
  totalScope3CO2e: number;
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
  airTravelResult?: any;
  roadRailResult?: any;
  accommodationResult?: any;
  eventSpaceResult?: any;
};

const BUCKET_LABELS: Record<string, string> = {
  AIR_TRAVEL: "Air Travel",
  ROAD_RAIL: "Road & Rail",
  ACCOMMODATION: "Accommodation",
  EVENT_SPACE: "Event Spaces",
};

const BUCKET_COLORS: Record<string, string> = {
  AIR_TRAVEL: "bg-blue-100 text-blue-700",
  ROAD_RAIL: "bg-green-100 text-green-700",
  ACCOMMODATION: "bg-purple-100 text-purple-700",
  EVENT_SPACE: "bg-orange-100 text-orange-700",
};

export default function BusinessTravelDashboard() {
  const { company } = useCompany();
  const [records, setRecords] = useState<BusinessTravelRecord[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editRecord, setEditRecord] = useState<BusinessTravelRecord | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [financialYear, setFinancialYear] = useState("FY2026");
  const [search, setSearch] = useState("");
  const [bucketFilter, setBucketFilter] = useState("ALL");
  const [showDrafts, setShowDrafts] = useState(false);

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/ghg/business-travel?company=${encodeURIComponent(company)}&financialYear=${financialYear}&isDraft=${showDrafts}`);
      const data = await res.json();
      if (data.success) {
        setRecords(data.records);
        setSummary(data.summary);
      }
    } catch (err) {
      console.error("Failed to fetch business travel records", err);
    } finally {
      setLoading(false);
    }
  }, [company, financialYear, showDrafts]);

  const openEditForm = (record: BusinessTravelRecord) => {
    setEditRecord(record);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this entry?")) return;
    try {
      const res = await ghgFetch(
        `/api/ghg/business-travel`,
        { method: "POST", body: JSON.stringify({ _action: "delete", id }) },
        company,
        financialYear
      );
      const data = await res.json();
      if (!data.success) throw new Error(data.message || data.error || "Delete failed");
      fetchRecords();
    } catch (err) {
      console.error("Delete error:", err);
      alert("Failed to delete entry.");
    }
  };

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const filteredRecords = records.filter((r) => {
    const matchesSearch = (r.label || "").toLowerCase().includes(search.toLowerCase());
    const matchesBucket = bucketFilter === "ALL" || r.bucket === bucketFilter;
    return matchesSearch && matchesBucket;
  });

  const totalEmissions = records.reduce((s, r) => s + (r.totalScope3CO2e || 0), 0);
  const bucketTotals = records.reduce<Record<string, number>>((acc, r) => {
    const b = r.bucket || "unknown";
    acc[b] = (acc[b] || 0) + (r.totalScope3CO2e || 0);
    return acc;
  }, {});
  const maxBucket = Math.max(...Object.values(bucketTotals), 1);

  const monthlyData = records.reduce<Record<string, number>>((acc, r) => {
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
          <h1 className="text-2xl font-bold text-[#0F2F4A]">Business Travel & Events</h1>
          <p className="text-sm text-gray-500 mt-1">Scope 3, Category 6 — Air Travel, Road & Rail, Accommodation, Event Spaces</p>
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
        {/* Bucket Breakdown */}
        <div className="bg-white rounded-xl border p-4">
          <div className="flex justify-between items-center mb-3">
            <h2 className="font-semibold text-base text-black">By Category</h2>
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
          {Object.keys(bucketTotals).length === 0 ? (
            <div className="h-[170px] flex items-center justify-center text-sm text-gray-400">
              No data yet — add entries below
            </div>
          ) : (
            <div className="h-[170px] flex flex-col justify-center gap-3">
              {Object.entries(bucketTotals).map(([b, val]) => (
                <div key={b} className="flex items-center gap-3">
                  <div className="w-32 text-xs text-black truncate">{BUCKET_LABELS[b] || b}</div>
                  <div className="flex-1 bg-gray-100 h-3 rounded-full overflow-hidden">
                    <div
                      className="bg-[#0B8F72] h-3 rounded-full"
                      style={{ width: `${Math.max((val / maxBucket) * 100, 2)}%` }}
                    />
                  </div>
                  <div className="w-20 text-xs text-right text-black">{val.toFixed(4)}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Emissions Trend */}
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

      {/* Filters */}
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <select
            value={bucketFilter}
            onChange={(e) => setBucketFilter(e.target.value)}
            className="border rounded-lg px-3 py-2 text-sm text-black"
          >
            <option value="ALL">All Categories</option>
            {Object.entries(BUCKET_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
          <div className="re  lative">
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
            {filteredRecords.length} records ·{" "}
            <span className="font-semibold ml-1">{totalEmissions.toFixed(4)} tCO₂e</span>
          </span>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="bg-white rounded-xl border p-8 text-center text-sm text-gray-400">Loading...</div>
      ) : filteredRecords.length === 0 ? (
        <div className="bg-white border border-dashed rounded-xl h-[300px] flex flex-col justify-center items-center">
          <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center mb-5">
            <Plus size={22} className="text-gray-500" />
          </div>
          <h3 className="text-xl font-semibold text-black">No business travel data yet</h3>
          <p className="text-sm text-gray-500 mt-2">Add Air Travel, Road & Rail, Accommodation, or Event Space entries</p>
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
                <th className="p-3 text-black">Category</th>
                <th className="p-3 text-black">Tier</th>
                <th className="p-3 text-black">EF Source</th>
                <th className="p-3 text-black">FY</th>
                <th className="p-3 text-black">Total (tCO₂e)</th>
                <th className="p-3 text-black">Date</th>
                <th className="p-3"></th>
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
                    <span className={`rounded px-1.5 py-0.5 text-[10px] ${BUCKET_COLORS[record.bucket] || "bg-gray-100 text-gray-700"}`}>
                      {BUCKET_LABELS[record.bucket] || record.bucket}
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
                  <td className="p-3 text-black">{record.financialYear}</td>
                  <td className="p-3 font-semibold text-[#0B8F72]">{record.totalScope3CO2e?.toFixed(4) || "0.0000"}</td>
                  <td className="p-3 text-xs text-gray-500">{record.createdAt ? new Date(record.createdAt).toLocaleDateString() : "—"}</td>
                  <td className="p-3 text-right flex items-center justify-end gap-1">
                    <button
                      onClick={() => openEditForm(record)}
                      className="text-gray-400 hover:text-blue-500 transition-colors p-1"
                      title="Edit entry"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => handleDelete(record._id)}
                      className="text-gray-400 hover:text-red-500 transition-colors p-1"
                      title="Delete entry"
                    >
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
      <ImportBusinessTravelModal
        open={showImport}
        onClose={() => setShowImport(false)}
        onImportComplete={() => { setShowImport(false); fetchRecords(); }}
      />

      {/* Gateway Modal */}
      {showForm && (
        <div className="fixed inset-0 z-[9999] bg-black/40 flex items-center justify-center">
          <div className="bg-white rounded-xl shadow-xl w-[92vw] max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="bg-white border-b px-6 py-4 flex justify-between items-center">
              <h2 className="text-lg font-semibold text-black">{editRecord ? "Edit Business Travel Entry" : "Add Business Travel Entry"}</h2>
              <button onClick={() => setShowForm(false)} className="text-xl text-gray-500 hover:text-black">✕</button>
            </div>
            <div className="flex-1 overflow-hidden p-6 flex flex-col min-h-0">
              <BusinessTravelGateway
                editRecord={editRecord}
                onComplete={() => { setEditRecord(null); setShowForm(false); fetchRecords(); }}
                onCancel={() => { setEditRecord(null); setShowForm(false); }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
