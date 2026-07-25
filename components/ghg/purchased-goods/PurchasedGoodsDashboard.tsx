"use client";

import { useEffect, useState, useCallback } from "react";
import { useCompany } from "@/context/CompanyContext";
import { Plus, Upload, Search, Download, Trash2, Pencil } from "lucide-react";
import { exportCsv } from "@/lib/ghg/exportCsv";
import { ghgFetch } from "@/lib/ghg/api-client";
import PurchasedGoodsGateway from "./PurchasedGoodsGateway";
import PurchasedGoodsFormModal from "./PurchasedGoodsFormModal";

type RecordType = {
  _id: string;
  label: string;
  supplierName: string;
  itemCategory: string;
  itemType: string;
  tier: string;
  incoterm: string;
  emissionsKgCO2e: number;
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

const TIER_BADGES: Record<string, string> = {
  TIER_1: "bg-green-100 text-green-700",
  TIER_2: "bg-blue-100 text-blue-700",
  TIER_3: "bg-purple-100 text-purple-700",
  TIER_4: "bg-yellow-100 text-yellow-700",
};

export default function PurchasedGoodsDashboard() {
  const { company } = useCompany();
  const [records, setRecords] = useState<RecordType[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editRecord, setEditRecord] = useState<RecordType | null>(null);
  const [showDrafts, setShowDrafts] = useState(false);
  const [financialYear, setFinancialYear] = useState("FY2026");
  const [search, setSearch] = useState("");
  const [activeType, setActiveType] = useState("ALL");

  const openEditForm = (record: RecordType) => {
    setEditRecord(record);
    setShowForm(true);
  };

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ company, financialYear });
      params.set("isDraft", String(showDrafts));
      const res = await fetch(`/api/ghg/cat-1-2?${params}`);
      const data = await res.json();
      if (data.success) {
        setRecords(data.entries || []);
      }
    } catch (err) {
      console.error("Failed to fetch purchased goods records", err);
    } finally {
      setLoading(false);
    }
  }, [company, financialYear, showDrafts]);

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this entry?")) return;
    try {
      const res = await ghgFetch(
        `/api/ghg/cat-1-2`,
        {
          method: "POST",
          body: JSON.stringify({ _action: "delete", id }),
        },
        company,
        financialYear
      );
      const data = await res.json();
      if (!data.success) throw new Error(data.message || "Delete failed");
      fetchRecords();
    } catch (err) {
      console.error(err);
      alert("Failed to delete entry.");
    }
  };

  useEffect(() => { if (company) fetchRecords(); }, [company, fetchRecords]);

  const filteredRecords = records.filter((r) => {
    const typeMatch = activeType === "ALL" || r.itemType === activeType;
    const searchMatch = (r.supplierName || r.itemCategory || "").toLowerCase().includes(search.toLowerCase());
    return typeMatch && searchMatch;
  });

  const totalEmissions = records.reduce((s, r) => s + (r.emissionsKgCO2e || 0), 0);
  const physicalCount = records.filter((r) => r.itemType === "PHYSICAL_GOOD").length;
  const serviceCount = records.filter((r) => r.itemType === "SERVICE_DIGITAL").length;
  const recordCount = records.length;

  // Monthly trend
  const monthlyData = records.reduce<Record<string, number>>((acc, r) => {
    const d = new Date(r.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    acc[key] = (acc[key] || 0) + (r.emissionsKgCO2e || 0);
    return acc;
  }, {});
  const monthlyEntries = Object.entries(monthlyData).sort(([a], [b]) => a.localeCompare(b));
  const maxMonthly = monthlyEntries.length > 0 ? Math.max(...monthlyEntries.map(([, v]) => v)) : 1;

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F2F4A]">Purchased Goods & Capital Goods</h1>
          <p className="text-sm text-gray-500 mt-1">Scope 3 — Categories 1 & 2</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => { setEditRecord(null); setShowForm(true); }} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm bg-[#0B8F72] text-white">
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

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border p-4">
          <p className="text-xs text-gray-500">Total Emissions</p>
          <p className="text-xl font-bold text-black">{(totalEmissions / 1000).toFixed(2)} tCO₂e</p>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <p className="text-xs text-gray-500">Physical Goods</p>
          <p className="text-xl font-bold text-black">{physicalCount} entries</p>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <p className="text-xs text-gray-500">Services / Digital</p>
          <p className="text-xl font-bold text-black">{serviceCount} entries</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border p-4">
          <div className="flex justify-between items-center mb-3">
            <h2 className="font-semibold text-base text-black">Monthly Trend</h2>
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
          {monthlyEntries.length === 0 ? (
            <div className="h-[170px] flex items-center justify-center text-sm text-gray-400">
              No data yet
            </div>
          ) : (
            <div className="flex items-end justify-between gap-1 h-[170px]">
              {monthlyEntries.map(([key, value]) => (
                <div key={key} className="flex flex-col items-center gap-1 flex-1">
                  <span className="text-[10px] text-gray-400">
                    {value >= 1000 ? `${(value / 1000).toFixed(1)}t` : `${value.toFixed(0)}kg`}
                  </span>
                  <div className="h-[140px] flex items-end">
                    <div
                      className="w-8 bg-[#0B8F72] rounded-t"
                      style={{ height: `${Math.max(4, (value / maxMonthly) * 138)}px` }}
                    />
                  </div>
                  <span className="text-[10px] text-gray-500">{key.split("-")[1]}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border p-4">
          <h2 className="font-semibold text-base text-black mb-3">Item Types</h2>
            <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-black">Physical Goods</span>
              <span className="font-medium">{physicalCount}</span>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-2">
              <div className="bg-[#0B8F72] h-2 rounded-full" style={{ width: `${recordCount ? (physicalCount / recordCount) * 100 : 0}%` }} />
            </div>
            <div className="flex justify-between text-sm mt-3">
              <span className="text-black">Services / Digital</span>
              <span className="font-medium">{serviceCount}</span>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-2">
              <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${recordCount ? (serviceCount / recordCount) * 100 : 0}%` }} />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border p-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-base text-black">Entries</h2>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search supplier or category..."
                className="w-56 border rounded-md pl-8 pr-3 py-1.5 text-sm text-black"
              />
            </div>
            <select
              value={activeType}
              onChange={(e) => setActiveType(e.target.value)}
              className="border rounded-md px-2 py-1.5 text-sm text-black"
            >
              <option value="ALL">All Types</option>
              <option value="PHYSICAL_GOOD">Physical Goods</option>
              <option value="SERVICE_DIGITAL">Services</option>
            </select>
            <button
              onClick={() => exportCsv(filteredRecords, [
                { label: "Supplier", value: (r: RecordType) => r.supplierName || "" },
                { label: "Category", value: (r: RecordType) => r.itemCategory || "" },
                { label: "Type", value: (r: RecordType) => r.itemType },
                { label: "Tier", value: (r: RecordType) => r.tier },
                { label: "EF Source", value: (r: RecordType) => r.efMetadata?.noDataAvailable ? "No Data" : r.efMetadata?.isCustomOverride ? "Custom" : r.efMetadata ? `${r.efMetadata.efSource} ${r.efMetadata.efYear}` : "" },
                { label: "Incoterm", value: (r: RecordType) => r.incoterm || "" },
                { label: "Draft", value: (r: RecordType) => r.isDraft ? "Yes" : "No" },
                { label: "Emissions kgCO2e", value: (r: RecordType) => r.emissionsKgCO2e || 0 },
              ], `purchased-goods-${financialYear}`)}
              className="flex items-center gap-1 text-sm text-gray-500 hover:text-black"
            >
              <Download size={14} /> Export CSV
            </button>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-8 text-sm text-gray-400">Loading...</div>
        ) : filteredRecords.length === 0 ? (
          <div className="bg-white border border-dashed rounded-xl h-[300px] flex flex-col justify-center items-center">
            {showDrafts ? (
              <h3 className="text-xl font-semibold text-black">You don&apos;t have any saved drafts yet.</h3>
            ) : (
              <>
                <h3 className="text-xl font-semibold text-black">No entries found</h3>
                <p className="text-sm text-gray-500 mt-2">Add purchased goods or capital goods entries</p>
                <button onClick={() => { setEditRecord(null); setShowForm(true); }} className="mt-6 bg-[#0B8F72] text-white px-5 py-2.5 rounded-lg text-sm flex items-center gap-2">
                  <Plus size={16} />
                  Add Entry
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-gray-500">
                  <th className="pb-2 font-medium">Supplier</th>
                  <th className="pb-2 font-medium">Category</th>
                  <th className="pb-2 font-medium">Type</th>
                  <th className="pb-2 font-medium">Tier</th>
                  <th className="pb-2 font-medium">EF Source</th>
                  <th className="pb-2 font-medium">Incoterm</th>
                  <th className="pb-2 font-medium text-right">Emissions</th>
                  <th className="pb-2 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.map((r) => (
                  <tr key={r._id} className={`border-b hover:bg-gray-50 ${r.isDraft ? "opacity-60" : ""}`}>
                    <td className="py-2.5 text-black">
                      {r.supplierName || "-"}
                      {r.isDraft && <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-yellow-100 text-yellow-700">Draft</span>}
                    </td>
                    <td className="py-2.5 text-black">{r.itemCategory || "-"}</td>
                    <td className="py-2.5">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${r.itemType === "PHYSICAL_GOOD" ? "bg-gray-100 text-gray-700" : "bg-blue-50 text-blue-600"}`}>
                        {r.itemType === "PHYSICAL_GOOD" ? "Physical" : "Service"}
                      </span>
                    </td>
                    <td className="py-2.5">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${TIER_BADGES[r.tier] || "bg-gray-100"}`}>
                        {r.tier?.replace("_", " ")}
                      </span>
                    </td>
                    <td className="py-2.5">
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
                    <td className="py-2.5 text-gray-500 text-xs">{r.incoterm || "-"}</td>
                    <td className="py-2.5 text-right text-black font-medium">
                      {(r.emissionsKgCO2e / 1000).toFixed(4)} tCO₂e
                    </td>
                    <td className="py-2.5 text-right flex items-center justify-end gap-1">
                      <button onClick={() => openEditForm(r)} className="text-gray-400 hover:text-blue-500 transition-colors p-1" title="Edit entry">
                        <Pencil size={14} />
                      </button>
                      <button onClick={() => handleDelete(r._id)} className="text-gray-400 hover:text-red-500 transition-colors p-1" title="Delete entry">
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showForm && (
        <PurchasedGoodsFormModal
          open={showForm}
          defaultFinancialYear={financialYear}
          editRecord={editRecord}
          onClose={() => { setEditRecord(null); setShowForm(false); }}
          onSaved={() => { setEditRecord(null); setShowForm(false); fetchRecords(); }}
          onComplete={() => { setEditRecord(null); setShowForm(false); fetchRecords(); }}
        />
      )}
    </div>
  );
}
