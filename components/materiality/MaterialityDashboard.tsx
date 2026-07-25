"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useCompany } from "@/context/CompanyContext";
import { Plus, Search, Download, Pencil, Trash2 } from "lucide-react";
import type { Assessment } from "@/lib/materiality";

type AssessmentRecord = {
  _id: string;
  standard: string;
  approach: string;
  industryCode: string;
  industryDescription: string;
  geography: string;
  activities: number;
  status: string;
  financialYear: string;
  createdAt: string;
};

const STANDARD_LABELS: Record<string, string> = {
  GRI: "GRI",
  ISSB: "ISSB",
  ESRS: "ESRS",
};

const APPROACH_LABELS: Record<string, string> = {
  DOUBLE: "Double",
  SINGLE_IMPACT: "Impact Only",
  SINGLE_FINANCIAL: "Financial Only",
};

export default function MaterialityDashboard() {
  const { company } = useCompany();
  const router = useRouter();
  const [records, setRecords] = useState<AssessmentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ company });
      const res = await fetch(`/api/materiality?${params}`);
      const data = await res.json();
      if (data.success) setRecords(data.records);
    } catch (err) {
      console.error("Failed to fetch materiality assessments", err);
    } finally {
      setLoading(false);
    }
  }, [company]);

  useEffect(() => {
    if (company) fetchRecords();
  }, [company, fetchRecords]);

  const handleDelete = useCallback(async (id: string) => {
    if (!confirm("Delete this assessment?")) return;
    try {
      const params = new URLSearchParams({ company });
      const res = await fetch(`/api/materiality?${params}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ _action: "delete", id }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || "Delete failed");
      fetchRecords();
    } catch (err) {
      console.error(err);
      alert("Failed to delete assessment.");
    }
  }, [company, fetchRecords]);

  const handleEdit = useCallback((record: Assessment) => {
    if (record.status === "approved") return;
    router.push(`/dashboard/materiality/assess?id=${record._id}`);
  }, [router]);

  const filteredRecords = records.filter((r) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      r.industryDescription?.toLowerCase().includes(q) ||
      r.industryCode?.toLowerCase().includes(q) ||
      r.standard?.toLowerCase().includes(q)
    );
  });

  return (
    <>
      {loading ? (
        <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
          <div className="text-center">
            <div className="w-8 h-8 border-2 border-[#0B8F72] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm text-gray-500">Loading assessments...</p>
          </div>
        </div>
      ) : records.length === 0 ? (
        /* ── Empty State — no assessments exist ── */
        <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center px-4 -mt-16">
          <div className="text-center max-w-xs">
            <div className="w-12 h-12 rounded-full bg-[#0B8F72]/10 flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6 text-[#0B8F72]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 20A7 7 0 0 1 9.8 6.9C15.5 4.9 17 3.5 17 3.5s1.5 2 2.5 3.5A10 10 0 0 1 11 20Z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 20v-7.5" />
              </svg>
            </div>
            <h2 className="text-base font-semibold text-[#0F2F4A] mb-2">
              Start Your First Assessment
            </h2>
            <p className="text-xs text-gray-500 leading-relaxed mb-5">
              Create a materiality assessment to identify and prioritize your
              most significant ESG topics using industry best practices.
            </p>
            <button
              onClick={() => router.push("/dashboard/materiality/assess")}
              className="inline-flex items-center gap-2 bg-[#0B8F72] text-white rounded-xl px-5 py-2.5 text-xs font-semibold hover:bg-[#0B8F72]/90 transition-colors"
            >
              <Plus size={16} />
              Create Assessment
            </button>
          </div>
        </div>
      ) : (
        /* ── Records View ── */
        <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
          {/* Search + Export */}
          <div className="flex items-center justify-between gap-4">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-2.5 text-gray-400" />
              <input
                placeholder="Search assessments..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="border border-gray-200 rounded-xl pl-9 pr-3 py-2.5 w-72 text-sm text-black outline-none focus:border-[#0B8F72] bg-white transition-colors"
              />
            </div>
            <button
              onClick={() => {
                if (filteredRecords.length === 0) return;
                const headers = ["Standard", "Approach", "Industry Code", "Industry Description", "Geography", "Activities", "Year", "Status", "Created"];
                const rows = filteredRecords.map((r) => [
                  r.standard,
                  APPROACH_LABELS[r.approach] || r.approach,
                  r.industryCode || "",
                  r.industryDescription || "",
                  r.geography || "",
                  String(Array.isArray(r.activities) ? r.activities.length : (r.activities || 0)),
                  r.financialYear,
                  r.status,
                  r.createdAt ? new Date(r.createdAt).toLocaleDateString() : "",
                ]);
                const csv = [headers, ...rows].map((row) => row.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
                const blob = new Blob([csv], { type: "text/csv" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `materiality-assessments-${new Date().toISOString().slice(0, 10)}.csv`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="flex items-center gap-2 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-700 bg-white hover:bg-gray-50 transition-colors"
            >
              <Download size={16} />
              Export
            </button>
          </div>

          {/* Table */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr className="text-left">
                  <th className="p-3.5 text-black font-medium">Standard</th>
                  <th className="p-3.5 text-black font-medium">Approach</th>
                  <th className="p-3.5 text-black font-medium">Industry</th>
                  <th className="p-3.5 text-black font-medium">Geography</th>
                  <th className="p-3.5 text-black font-medium">Activities</th>
                  <th className="p-3.5 text-black font-medium">Year</th>
                  <th className="p-3.5 text-black font-medium">Status</th>
                  <th className="p-3.5 text-black font-medium">Date</th>
                  <th className="p-3.5 text-black font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-sm text-gray-400">
                      No assessments match &ldquo;{search}&rdquo;. Try a different search term.
                    </td>
                  </tr>
                ) : filteredRecords.map((r) => (
                  <tr key={r._id} className="border-t border-gray-100 hover:bg-gray-50 transition-colors">
                    <td className="p-3.5">
                      <span className="rounded-lg bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700">
                        {STANDARD_LABELS[r.standard] || r.standard}
                      </span>
                    </td>
                    <td className="p-3.5 text-xs text-gray-600">
                      {APPROACH_LABELS[r.approach] || r.approach}
                    </td>
                    <td className="p-3.5">
                      <div className="text-sm text-black font-medium">{r.industryCode || "—"}</div>
                      <div className="text-xs text-gray-500 truncate max-w-[200px]">
                        {r.industryDescription || ""}
                      </div>
                    </td>
                    <td className="p-3.5 text-sm text-gray-600">{r.geography || "—"}</td>
                    <td className="p-3.5 text-sm text-gray-600">{Array.isArray(r.activities) ? r.activities.length : (r.activities || 0)}</td>
                    <td className="p-3.5 text-sm text-gray-600">{r.financialYear}</td>
                    <td className="p-3.5">
                      <span
                        className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                          r.status === "completed"
                            ? "bg-green-100 text-green-700"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {r.status === "completed" ? "Completed" : "Draft"}
                      </span>
                    </td>
                    <td className="p-3.5 text-xs text-gray-500">
                      {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : "—"}
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => handleEdit(r as unknown as Assessment)}
                          disabled={r.status === "approved"}
                          className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                          title={r.status === "approved" ? "Approved — cannot edit" : "Edit"}
                        >
                          <Pencil size={15} className="text-blue-600" />
                        </button>
                        <button
                          onClick={() => handleDelete(r._id)}
                          disabled={r.status === "approved"}
                          className="p-2 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                          title={r.status === "approved" ? "Approved — cannot delete" : "Delete"}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
