"use client";

import { useState, useMemo, useCallback, useRef } from "react";
import type { StakeholderGroup, Campaign, CampaignRecipient } from "@/lib/materiality";

type Props = {
  assessmentId: string;
  stakeholders: StakeholderGroup[];
  onSelectRecipients: (recipients: CampaignRecipient[]) => void;
  onViewCampaign: (campaign: Campaign) => void;
  campaigns: Campaign[];
};

type RowEdit = { email: string; organization: string };

type ManualRow = {
  id: string;
  name: string;
  email: string;
  organization: string;
  category: string;
  impactBucket: boolean;
  financialBucket: boolean;
};

const BUCKET_BADGES: Record<string, { label: string; cls: string }> = {
  both: { label: "Both", cls: "bg-purple-50 text-purple-700 ring-purple-200" },
  impact: { label: "Impact", cls: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  financial: { label: "Financial", cls: "bg-blue-50 text-blue-700 ring-blue-200" },
};

function scoreBadge(score: number) {
  if (score >= 90) return { label: `${score}`, cls: "bg-emerald-50 text-emerald-700 ring-emerald-200" };
  if (score >= 80) return { label: `${score}`, cls: "bg-amber-50 text-amber-700 ring-amber-200" };
  return { label: `${score}`, cls: "bg-gray-100 text-gray-600 ring-gray-200" };
}

let manualCounter = 0;
const nextManualId = () => `manual_${Date.now()}_${manualCounter++}`;

function parseCsv(text: string): ManualRow[] {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
  const nameIdx = headers.findIndex((h) => h === "name" || h === "stakeholder" || h === "stakeholder name");
  const emailIdx = headers.findIndex((h) => h === "email" || h === "email address");
  const orgIdx = headers.findIndex((h) => h === "organization" || h === "org" || h === "company");
  const bucketIdx = headers.findIndex((h) => h === "bucket" || h === "assigned bucket" || h === "bucket type");
  if (nameIdx === -1) return [];
  return lines.slice(1).filter((l) => l.trim()).map((line) => {
    const cols = line.split(",").map((c) => c.trim());
    const name = cols[nameIdx] || "";
    if (!name) return null;
    const email = emailIdx >= 0 ? cols[emailIdx] || "" : "";
    const organization = orgIdx >= 0 ? cols[orgIdx] || "" : "";
    const bucketRaw = bucketIdx >= 0 ? (cols[bucketIdx] || "").toLowerCase() : "";
    const impactBucket = bucketRaw === "impact" || bucketRaw === "both";
    const financialBucket = bucketRaw === "financial" || bucketRaw === "both";
    return { id: nextManualId(), name, email, organization, category: "OTHER", impactBucket, financialBucket };
  }).filter(Boolean) as ManualRow[];
}

export default function DirectoryScreen({
  stakeholders,
  onSelectRecipients,
  onViewCampaign,
  campaigns,
}: Props) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [bucketFilter, setBucketFilter] = useState<"all" | "impact" | "financial" | "both">("all");
  const [scoreFilter, setScoreFilter] = useState<"all" | "80" | "90">("all");
  const [edits, setEdits] = useState<Record<string, RowEdit>>({});
  const [manualRows, setManualRows] = useState<ManualRow[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState({ name: "", email: "", organization: "", bucket: "both" as "impact" | "financial" | "both" });
  const fileRef = useRef<HTMLInputElement>(null);

  const rows = useMemo(() => {
    const assessmentRows = stakeholders.map((g) => {
      const impactScore = g.impactBucket ? (g.vulnerability ?? 3) * (g.proximity ?? 3) : 0;
      const financialScore = g.financialBucket ? (g.influence ?? 3) * (g.interest ?? 3) : 0;
      const maxScore = Math.max(impactScore, financialScore);
      const normalizedScore = Math.round((maxScore / 25) * 100);
      const bucketType: CampaignRecipient["bucketType"] =
        g.impactBucket && g.financialBucket ? "both"
        : g.impactBucket ? "impact"
        : "financial";
      return { ...g, impactScore, financialScore, maxScore, normalizedScore, bucketType };
    });
    const addedRows = manualRows.map((m) => ({
      ...m,
      impactScore: 0,
      financialScore: 0,
      maxScore: 0,
      normalizedScore: 0,
      bucketType: m.impactBucket && m.financialBucket ? "both" : m.impactBucket ? "impact" : "financial" as CampaignRecipient["bucketType"],
    }));
    return [...assessmentRows, ...addedRows];
  }, [stakeholders, manualRows]);

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (search) {
        const q = search.toLowerCase();
        const e = edits[r.id];
        if (
          !r.name.toLowerCase().includes(q) &&
          !(e?.email ?? "").toLowerCase().includes(q) &&
          !(e?.organization ?? "").toLowerCase().includes(q) &&
          !(r.email ?? "").toLowerCase().includes(q) &&
          !(r.organization ?? "").toLowerCase().includes(q)
        ) return false;
      }
      if (bucketFilter !== "all" && r.bucketType !== bucketFilter) return false;
      if (scoreFilter === "80" && r.normalizedScore < 80) return false;
      if (scoreFilter === "90" && r.normalizedScore < 90) return false;
      return true;
    });
  }, [rows, search, bucketFilter, scoreFilter, edits]);

  const allSelected = filtered.length > 0 && filtered.every((r) => selected.has(r.id));

  const toggleAll = useCallback(() => {
    if (allSelected) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filtered.map((r) => r.id)));
    }
  }, [allSelected, filtered]);

  const toggleOne = useCallback((id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const updateEdit = useCallback((id: string, field: keyof RowEdit, value: string) => {
    setEdits((prev) => ({
      ...prev,
      [id]: { ...(prev[id] ?? { email: "", organization: "" }), [field]: value },
    }));
  }, []);

  const handleCsvImport = useCallback(() => {
    fileRef.current?.click();
  }, []);

  const handleCsvFile = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const parsed = parseCsv(text);
      if (parsed.length === 0) {
        alert("No valid rows found. CSV must have a 'name' column.");
        return;
      }
      setManualRows((prev) => [...prev, ...parsed]);
    };
    reader.readAsText(file);
    e.target.value = "";
  }, []);

  const handleAddIndividual = useCallback(() => {
    if (!addForm.name.trim()) return;
    const id = nextManualId();
    const impactBucket = addForm.bucket === "impact" || addForm.bucket === "both";
    const financialBucket = addForm.bucket === "financial" || addForm.bucket === "both";
    setManualRows((prev) => [
      ...prev,
      { id, name: addForm.name.trim(), email: addForm.email.trim(), organization: addForm.organization.trim(), category: "OTHER", impactBucket, financialBucket },
    ]);
    setAddForm({ name: "", email: "", organization: "", bucket: "both" });
    setShowAddModal(false);
  }, [addForm]);

  const handleProceed = useCallback(() => {
    const recipients: CampaignRecipient[] = rows
      .filter((r) => selected.has(r.id))
      .map((r) => {
        const e = edits[r.id];
        return {
          stakeholderGroupId: r.id,
          stakeholderGroupName: r.name,
          category: r.category,
          bucketType: r.bucketType,
          email: e?.email ?? r.email ?? "",
          organization: e?.organization ?? r.organization ?? "",
          status: "pending" as const,
        };
      });
    onSelectRecipients(recipients);
  }, [rows, selected, edits, onSelectRecipients]);

  return (
    <div className="space-y-3">
      <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={handleCsvFile} />

      {/* Toolbar */}
      <div className="bg-white border border-gray-200 rounded-xl px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-1">
            <div className="relative flex-1 max-w-xs">
              <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, email, or org..."
                className="w-full border border-gray-200 rounded-lg pl-8 pr-3 py-1.5 text-xs text-black placeholder:text-gray-400 outline-none focus:border-[#0B8F72] focus:ring-1 focus:ring-[#0B8F72]/20 transition-all"
              />
            </div>
            <button className="p-1.5 rounded-lg border border-gray-200 text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-colors">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
              </svg>
            </button>
            <select
              value={bucketFilter}
              onChange={(e) => setBucketFilter(e.target.value as any)}
              className="border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs text-gray-700 bg-white outline-none focus:border-[#0B8F72] transition-colors"
            >
              <option value="all">All Buckets</option>
              <option value="impact">Impact Only</option>
              <option value="financial">Financial Only</option>
              <option value="both">Both</option>
            </select>
            <select
              value={scoreFilter}
              onChange={(e) => setScoreFilter(e.target.value as any)}
              className="border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs text-gray-700 bg-white outline-none focus:border-[#0B8F72] transition-colors"
            >
              <option value="all">All Scores</option>
              <option value="80">Score 80+</option>
              <option value="90">Score 90+</option>
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleCsvImport}
              className="flex items-center gap-1.5 border border-gray-200 text-gray-700 rounded-lg px-3 py-1.5 text-xs font-medium hover:bg-gray-50 transition-colors"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              Import CSV
            </button>
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-1.5 bg-[#0B8F72] text-white rounded-lg px-3 py-1.5 text-xs font-medium hover:bg-[#0B8F72]/90 transition-colors"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Add Individual
            </button>
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-gray-50/80 border-b border-gray-200">
              <th className="w-10 px-4 py-2.5">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  className="w-3.5 h-3.5 rounded border-gray-300 text-[#0B8F72] focus:ring-[#0B8F72]"
                />
              </th>
              <th className="text-left font-semibold text-gray-500 uppercase tracking-wider px-4 py-2.5">Stakeholder Name</th>
              <th className="text-left font-semibold text-gray-500 uppercase tracking-wider px-4 py-2.5">Email Address</th>
              <th className="text-left font-semibold text-gray-500 uppercase tracking-wider px-4 py-2.5">Organization</th>
              <th className="text-center font-semibold text-gray-500 uppercase tracking-wider px-4 py-2.5">Assigned Bucket</th>
              <th className="text-center font-semibold text-gray-500 uppercase tracking-wider px-4 py-2.5">Score</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center">
                  <div className="flex flex-col items-center gap-1.5">
                    <svg className="w-8 h-8 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <p className="text-xs text-gray-400">No stakeholders match the current filters.</p>
                  </div>
                </td>
              </tr>
            ) : (
              filtered.map((row) => {
                const badge = scoreBadge(row.normalizedScore);
                const bucketBadge = BUCKET_BADGES[row.bucketType];
                const isSelected = selected.has(row.id);
                const edit = edits[row.id];
                return (
                  <tr
                    key={row.id}
                    className={`transition-colors ${
                      isSelected ? "bg-[#0B8F72]/[0.03]" : "hover:bg-gray-50/80"
                    }`}
                  >
                    <td className="px-4 py-2.5">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => { e.stopPropagation(); toggleOne(row.id); }}
                        className="w-3.5 h-3.5 rounded border-gray-300 text-[#0B8F72] focus:ring-[#0B8F72]"
                      />
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center text-[10px] font-semibold text-gray-500 shrink-0">
                          {row.name.split(" ").map((w: string) => w[0]).join("").substring(0, 2).toUpperCase()}
                        </div>
                        <span className="font-medium text-[#0F2F4A]">{row.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <input
                        type="email"
                        value={edit?.email ?? row.email ?? ""}
                        onChange={(e) => { e.stopPropagation(); updateEdit(row.id, "email", e.target.value); }}
                        onClick={(e) => e.stopPropagation()}
                        placeholder="Enter email..."
                        className="w-full border border-gray-200 rounded-md px-2 py-1 text-[11px] text-black placeholder:text-gray-400 outline-none focus:border-[#0B8F72] focus:ring-1 focus:ring-[#0B8F72]/20 transition-all bg-transparent hover:bg-gray-50 focus:bg-white"
                      />
                    </td>
                    <td className="px-4 py-2.5">
                      <input
                        type="text"
                        value={edit?.organization ?? row.organization ?? ""}
                        onChange={(e) => { e.stopPropagation(); updateEdit(row.id, "organization", e.target.value); }}
                        onClick={(e) => e.stopPropagation()}
                        placeholder="Enter organization..."
                        className="w-full border border-gray-200 rounded-md px-2 py-1 text-[11px] text-black placeholder:text-gray-400 outline-none focus:border-[#0B8F72] focus:ring-1 focus:ring-[#0B8F72]/20 transition-all bg-transparent hover:bg-gray-50 focus:bg-white"
                      />
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      <span className={`inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-full ring-1 ${bucketBadge.cls}`}>
                        {bucketBadge.label}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      <span className={`inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-full ring-1 ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
        {/* Pagination Footer */}
        {filtered.length > 0 && (
          <div className="border-t border-gray-100 px-4 py-2 flex items-center justify-between bg-gray-50/50">
            <p className="text-[11px] text-gray-500">
              Showing <span className="font-semibold text-gray-700">{filtered.length}</span> of{" "}
              <span className="font-semibold text-gray-700">{rows.length}</span> contacts
            </p>
            {selected.size > 0 && (
              <button
                onClick={handleProceed}
                className="bg-[#0B8F72] text-white rounded-lg px-4 py-1.5 text-xs font-medium hover:bg-[#0B8F72]/90 transition-colors"
              >
                Next: Draft Campaign ({selected.size})
              </button>
            )}
          </div>
        )}
      </div>

      {/* Previous Campaigns */}
      {campaigns.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100">
            <h3 className="text-xs font-semibold text-[#0F2F4A]">Previous Campaigns</h3>
          </div>
          <div className="divide-y divide-gray-100">
            {campaigns.map((c) => (
              <div
                key={c._id}
                className="flex items-center justify-between px-4 py-2.5 hover:bg-gray-50/80 transition-colors cursor-pointer"
                onClick={() => onViewCampaign(c)}
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center">
                    <svg className="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-[#0F2F4A]">{c.campaignName}</p>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      {c.recipients.length} recipients · {new Date(c.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                  c.status === "active"
                    ? "bg-emerald-50 text-emerald-700"
                    : c.status === "completed"
                    ? "bg-blue-50 text-blue-700"
                    : "bg-gray-100 text-gray-500"
                }`}>
                  {c.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Individual Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setShowAddModal(false)}>
          <div
            className="bg-white rounded-xl border border-gray-200 shadow-xl w-full max-w-md p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-xs font-semibold text-[#0F2F4A] uppercase tracking-wider mb-4">Add Individual Contact</h3>
            <div className="space-y-3">
              <div>
                <label className="text-[11px] text-gray-500 uppercase tracking-wider block mb-1">Name *</label>
                <input
                  value={addForm.name}
                  onChange={(e) => setAddForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Maria Fischer"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs text-black placeholder:text-gray-400 outline-none focus:border-[#0B8F72] focus:ring-1 focus:ring-[#0B8F72]/20 transition-all"
                  autoFocus
                />
              </div>
              <div>
                <label className="text-[11px] text-gray-500 uppercase tracking-wider block mb-1">Email Address</label>
                <input
                  type="email"
                  value={addForm.email}
                  onChange={(e) => setAddForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="e.g. m.fischer@example.com"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs text-black placeholder:text-gray-400 outline-none focus:border-[#0B8F72] focus:ring-1 focus:ring-[#0B8F72]/20 transition-all"
                />
              </div>
              <div>
                <label className="text-[11px] text-gray-500 uppercase tracking-wider block mb-1">Organization</label>
                <input
                  value={addForm.organization}
                  onChange={(e) => setAddForm((f) => ({ ...f, organization: e.target.value }))}
                  placeholder="e.g. Bayerische RE"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs text-black placeholder:text-gray-400 outline-none focus:border-[#0B8F72] focus:ring-1 focus:ring-[#0B8F72]/20 transition-all"
                />
              </div>
              <div>
                <label className="text-[11px] text-gray-500 uppercase tracking-wider block mb-1">Assigned Bucket</label>
                <select
                  value={addForm.bucket}
                  onChange={(e) => setAddForm((f) => ({ ...f, bucket: e.target.value as any }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs text-black bg-white outline-none focus:border-[#0B8F72] focus:ring-1 focus:ring-[#0B8F72]/20 transition-all"
                >
                  <option value="both">Both</option>
                  <option value="impact">Impact</option>
                  <option value="financial">Financial</option>
                </select>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 mt-5">
              <button
                onClick={() => setShowAddModal(false)}
                className="border border-gray-200 text-gray-600 rounded-lg px-4 py-1.5 text-xs font-medium hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleAddIndividual}
                disabled={!addForm.name.trim()}
                className="bg-[#0B8F72] text-white rounded-lg px-4 py-1.5 text-xs font-medium hover:bg-[#0B8F72]/90 disabled:opacity-40 transition-colors"
              >
                Add Contact
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
