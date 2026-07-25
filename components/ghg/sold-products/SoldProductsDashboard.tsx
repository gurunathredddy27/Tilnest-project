"use client";

import { useEffect, useState, useCallback } from "react";
import { useCompany } from "@/context/CompanyContext";
import { Plus, Upload, Search, Download, Edit3, Trash2 } from "lucide-react";
import SoldProductsGateway from "./SoldProductsGateway";
import ImportSoldProductsModal from "./ImportSoldProductsModal";

type SoldProductRecord = {
  _id: string;
  productName: string;
  classification: any;
  cat10Enabled: boolean;
  cat11Enabled: boolean;
  cat12Enabled: boolean;
  cat11Pathway: string | null;
  totalScope3CO2e: number;
  financialYear: string;
  createdAt: string;
  isDraft?: boolean;
  cat10Result?: { scope3CO2e: number };
  cat11Result?: { scope3CO2e: number };
  cat12Result?: { scope3CO2e: number };
};

export default function SoldProductsDashboard() {
  const { company } = useCompany();
  const [records, setRecords] = useState<SoldProductRecord[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [financialYear, setFinancialYear] = useState("FY2026");
  const [search, setSearch] = useState("");
  const [editRecord, setEditRecord] = useState<SoldProductRecord | null>(null);
  const [showDrafts, setShowDrafts] = useState(false);

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        company: company || "",
        financialYear,
      });
      if (showDrafts) params.set("isDraft", "true");
      const res = await fetch(`/api/ghg/sold-products?${params}`);
      const data = await res.json();
      if (data.success) {
        setRecords(data.records);
        setSummary(data.summary);
      }
    } catch (err) {
      console.error("Failed to fetch sold products", err);
    } finally {
      setLoading(false);
    }
  }, [company, financialYear, showDrafts]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const filteredRecords = records.filter((r) =>
    r.productName?.toLowerCase().includes(search.toLowerCase())
  );

  const totalEmissions = records.reduce((s, r) => s + (r.totalScope3CO2e || 0), 0);

  // Product breakdown
  const productTotals = records.reduce<Record<string, number>>((acc, r) => {
    const name = r.productName || "Unknown";
    acc[name] = (acc[name] || 0) + (r.totalScope3CO2e || 0);
    return acc;
  }, {});
  const productEntries = Object.entries(productTotals).sort(([, a], [, b]) => b - a);
  const maxProduct = productEntries.length > 0 ? Math.max(...productEntries.map(([, v]) => v)) : 1;

  // Monthly trend
  const monthlyData = records.reduce<Record<string, number>>((acc, r) => {
    const d = new Date(r.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    acc[key] = (acc[key] || 0) + (r.totalScope3CO2e || 0);
    return acc;
  }, {});
  const monthlyEntries = Object.entries(monthlyData).sort(([a], [b]) => a.localeCompare(b));
  const maxMonthly = monthlyEntries.length > 0 ? Math.max(...monthlyEntries.map(([, v]) => v)) : 1;

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this record?")) return;
    try {
      console.log(`[Dashboard] Attempting to delete record with ID: ${id}`);
      const endpoint = "/api/ghg/sold-products";
      const method = "POST";
      const body = JSON.stringify({ _action: "delete", id, company: company }); // Added company to body

      console.log(`[Dashboard] Fetching: ${method} ${endpoint} with body: ${body}`);

      // proxy.ts checks for company & financialYear in query params, not POST body
      const separator = endpoint.includes("?") ? "&" : "?";
      const urlWithCompany = `${endpoint}${separator}company=${encodeURIComponent(company || "")}&financialYear=${encodeURIComponent(financialYear)}`;
      console.log(`[Dashboard] Full URL with company and FY: ${urlWithCompany}`);

      const res = await fetch(urlWithCompany, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: body,
      });
      const data = await res.json();
      console.log(`[Dashboard] API Response Status: ${res.status}`);
      console.log(`[Dashboard] API Response Data:`, data);

      if (data.success) {
        console.log(`[Dashboard] Delete successful for ID: ${id}. Refreshing records.`);
        fetchRecords();
      } else {
        const errorMessage = data.message || "Unknown API error";
        console.error(`[Dashboard] Delete failed for ID: ${id}. Reason: ${errorMessage}`);
        alert(`Delete failed: ${errorMessage}`);
      }
    } catch (err) {
      console.error(`[Dashboard] Fetch error for ID: ${id}:`, err);
      alert("Delete failed: " + String(err));
    }
  };

  const openEdit = (record: SoldProductRecord) => {
    setEditRecord(record);
    setShowForm(true);
  };

  return (
    <div className="p-4 space-y-4">
      {/* ================= Header ================= */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F2F4A]">Sold Products</h1>
          <p className="text-sm text-gray-500 mt-1">Processing (Cat 10), use (Cat 11) and end-of-life treatment (Cat 12) of sold products</p>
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

      {/* ================= Top Cards ================= */}
      <div className="grid grid-cols-2 gap-4">
        {/* Product Lines */}
        <div className="bg-white rounded-xl border p-4 overflow-hidden">
          <div className="flex justify-between items-center mb-3">
            <h2 className="font-semibold text-base text-black">Product Lines</h2>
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
          {productEntries.length === 0 ? (
            <div className="h-[170px] flex items-center justify-center text-sm text-gray-400">
              No data yet — add entries below
            </div>
          ) : (
            <div className="max-h-[170px] flex flex-col gap-2 overflow-y-auto">
              {productEntries.map(([name, val]) => (
                <div key={name} className="flex items-center gap-3 min-w-0">
                  <div className="w-32 shrink-0 text-xs text-black truncate">{name}</div>
                  <div className="flex-1 bg-gray-100 h-3 rounded-full overflow-hidden min-w-0">
                    <div
                      className="bg-[#0B8F72] h-3 rounded-full"
                      style={{ width: `${Math.max((val / maxProduct) * 100, 2)}%` }}
                    />
                  </div>
                  <div className="w-20 shrink-0 text-xs text-right text-black">{val.toFixed(2)}</div>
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

      {/* ================= Filters ================= */}
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <select className="border rounded-lg px-3 py-2 text-sm text-black">
            <option>All Locations</option>
          </select>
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
            {filteredRecords.length} records ·{" "}
            <span className="font-semibold ml-1">{totalEmissions.toFixed(3)} tCO₂e</span>
          </span>
          <button className="flex items-center gap-2 border rounded-lg px-3 py-2 text-sm text-black">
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
            <h3 className="text-xl font-semibold text-black">No sold products data yet</h3>
            <p className="text-sm text-gray-500 mt-2">Processing (Cat 10), use (Cat 11) and end-of-life treatment (Cat 12) of sold products</p>
            <button onClick={() => { setEditRecord(null); setShowForm(true); }} className="mt-6 bg-[#0B8F72] text-white px-5 py-2.5 rounded-lg text-sm flex items-center gap-2">
              <Plus size={16} />
              Add Sold Products
            </button>
          </div>
        )
      ) : (
        <div className="bg-white rounded-xl border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr className="text-left">
                <th className="p-3 text-black">Product</th>
                <th className="p-3 text-black">EF Source</th>
                <th className="p-3 text-black">Financial Year</th>
                <th className="p-3 text-black">Category</th>
                <th className="p-3 text-black">C10 (t)</th>
                <th className="p-3 text-black">C11 (t)</th>
                <th className="p-3 text-black">C12 (t)</th>
                <th className="p-3 text-black">Total (tCO₂e)</th>
                <th className="p-3 text-black">Date</th>
                <th className="p-3 text-black">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.map((record) => (
                <tr key={record._id} className="border-t hover:bg-gray-50">
                  <td className="p-3 text-black font-medium">{record.productName || "—"}</td>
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
                  <td className="p-3 text-black">{record.financialYear}</td>
                  <td className="p-3 text-black">
                    <div className="flex gap-1">
                      {record.cat10Enabled && <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] text-blue-700">C10</span>}
                      {record.cat11Enabled && (
                        <span className="rounded bg-purple-100 px-1.5 py-0.5 text-[10px] text-purple-700">
                          C11{record.cat11Pathway ? `-${record.cat11Pathway}` : ""}
                        </span>
                      )}
                      {record.cat12Enabled && <span className="rounded bg-orange-100 px-1.5 py-0.5 text-[10px] text-orange-700">C12</span>}
                    </div>
                  </td>
                  <td className="p-3 text-black">{record.cat10Result?.scope3CO2e?.toFixed(1) || "—"}</td>
                  <td className="p-3 text-black">{record.cat11Result?.scope3CO2e?.toFixed(1) || "—"}</td>
                  <td className="p-3 text-black">{record.cat12Result?.scope3CO2e?.toFixed(1) || "—"}</td>
                  <td className="p-3 font-semibold text-[#0B8F72]">{record.totalScope3CO2e?.toFixed(2) || "0.00"}</td>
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

      {/* ================= Floating Modal ================= */}
      {showForm && (
        <div className="fixed inset-0 z-[9999] bg-black/40 flex items-center justify-center">
          <div className="bg-white rounded-xl shadow-xl w-[92vw] max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="bg-white border-b px-6 py-4 flex justify-between items-center flex-shrink-0">
              <h2 className="text-lg font-semibold text-black">
                {editRecord ? "Edit Sold Product" : "Add Sold Product Data"}
              </h2>
              <button onClick={() => { setShowForm(false); setEditRecord(null); }} className="text-xl text-gray-500 hover:text-black">✕</button>
            </div>
            <div className="flex-1 overflow-hidden p-6 flex flex-col min-h-0">
              <SoldProductsGateway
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
      <ImportSoldProductsModal
        open={showImport}
        onClose={() => setShowImport(false)}
        onImportComplete={() => { setShowImport(false); fetchRecords(); }}
      />
    </div>
  );
}
