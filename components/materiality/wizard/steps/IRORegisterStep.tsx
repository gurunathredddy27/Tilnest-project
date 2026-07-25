"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import type { Activity, StakeholderGroup, IRORegisterEntry, IROType, IROStatus, TimeHorizon, ValueChainSegment } from "@/lib/materiality";
import { IRO_TYPE_OPTIONS, STATUS_OPTIONS, TIME_HORIZON_OPTIONS, getReferencesForStandard } from "@/lib/materiality";

const ROLE_OPTIONS = [
  { value: "impact_sme", label: "Impact SME" },
  { value: "finance_sme", label: "Finance SME / CFO" },
  { value: "esg_manager", label: "ESG Manager" },
  { value: "operations", label: "Operations" },
];
import { computeBaselines } from "@/lib/materiality";
import type { SurveyResponse } from "@/lib/materiality";
import StepFooter from "../widgets/StepFooter";

let iroCounter = 0;
const nextIroId = () => `iro_${Date.now()}_${iroCounter++}`;

const TYPE_COLORS: Record<string, string> = {
  IMPACT_POSITIVE: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  IMPACT_NEGATIVE: "bg-red-50 text-red-700 ring-red-200",
  RISK: "bg-amber-50 text-amber-700 ring-amber-200",
  OPPORTUNITY: "bg-blue-50 text-blue-700 ring-blue-200",
};

const SEGMENT_COLORS: Record<string, string> = {
  UPSTREAM: "border-l-amber-400",
  OPERATIONS: "border-l-blue-400",
  DOWNSTREAM: "border-l-emerald-400",
};

type Props = {
  assessmentId: string;
  activities: Activity[];
  stakeholders: StakeholderGroup[];
  iroEntries: IRORegisterEntry[];
  onIroEntriesChange: (entries: IRORegisterEntry[]) => void;
  onContinue: () => void;
  onBack: () => void;
  isFirstStep: boolean;
  standard: string;
};

function EsrsTagCell({
  selected,
  onChange,
  standard,
}: {
  selected: string[];
  onChange: (tags: string[]) => void;
  standard: string;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const refs = getReferencesForStandard(standard);

  return (
    <>
      <div className="flex items-center gap-2">
        {selected.length === 0 ? (
          <span className="text-xs text-gray-400">No references</span>
        ) : (
          <span className="text-xs text-gray-600 truncate max-w-[160px]">
            {selected[0]}
            {selected.length > 1 && <span className="text-gray-400"> +{selected.length - 1}</span>}
          </span>
        )}
        <button
          onClick={() => setModalOpen(true)}
          className="shrink-0 text-[10px] text-[#0B8F72] hover:text-[#0B8F72]/80 font-medium border border-[#0B8F72]/30 rounded px-1.5 py-0.5 hover:bg-[#0B8F72]/5 transition-colors"
        >
          {selected.length === 0 ? "Select" : "Manage"}
        </button>
      </div>

      {modalOpen && (
        <EsrsTagModal
          selected={selected}
          onChange={onChange}
          refs={refs}
          onClose={() => setModalOpen(false)}
        />
      )}
    </>
  );
}

function EsrsTagModal({
  selected,
  onChange,
  refs,
  onClose,
}: {
  selected: string[];
  onChange: (tags: string[]) => void;
  refs: { code: string; label: string; category: string }[];
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<string[]>(selected);
  const [search, setSearch] = useState("");

  const grouped = useMemo(() => {
    const filtered = search.trim()
      ? refs.filter(
          (r) =>
            r.code.toLowerCase().includes(search.toLowerCase()) ||
            r.label.toLowerCase().includes(search.toLowerCase()) ||
            r.category.toLowerCase().includes(search.toLowerCase())
        )
      : refs;

    const map = new Map<string, typeof refs>();
    for (const ref of filtered) {
      const cat = ref.category || "Other";
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat)!.push(ref);
    }
    return Array.from(map.entries());
  }, [refs, search]);

  const toggle = (code: string) => {
    setDraft((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const remove = (code: string) => {
    setDraft((prev) => prev.filter((c) => c !== code));
  };

  const apply = () => {
    onChange(draft);
    onClose();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 flex flex-col max-h-[85vh]">
        <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between shrink-0">
          <div>
            <h3 className="text-sm font-semibold text-[#0F2F4A]">Manage References</h3>
            <p className="text-xs text-gray-400 mt-0.5">Select compliance references for this topic</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-1">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {draft.length > 0 && (
          <div className="px-4 py-2 border-b border-gray-100 bg-gray-50/50 shrink-0">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">
                Selected ({draft.length})
              </span>
              <button
                onClick={() => setDraft([])}
                className="text-[10px] text-red-500 hover:text-red-600 font-medium"
              >
                Clear all
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {draft.map((code) => {
                const ref = refs.find((r) => r.code === code);
                return (
                  <span
                    key={code}
                    className="inline-flex items-center gap-1 bg-[#0B8F72]/10 text-[#0B8F72] text-[11px] font-medium px-2 py-1 rounded-full"
                  >
                    {code}
                    <span className="text-[#0B8F72]/50 text-[10px]">{ref?.label}</span>
                    <button
                      onClick={() => remove(code)}
                      className="ml-0.5 hover:text-red-500 cursor-pointer leading-none"
                    >
                      &times;
                    </button>
                  </span>
                );
              })}
            </div>
          </div>
        )}

        <div className="px-4 py-2 border-b border-gray-100 shrink-0">
          <div className="relative">
            <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search by code, name, or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full border border-gray-200 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-black placeholder:text-gray-400 outline-none focus:border-[#0B8F72] focus:ring-1 focus:ring-[#0B8F72]/20"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-2 min-h-0">
          {grouped.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">No matches found</p>
          ) : (
            grouped.map(([category, items]) => (
              <div key={category} className="mb-4">
                <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-2">
                  {category}
                </p>
                <div className="space-y-0.5">
                  {items.map((ref) => {
                    const isChecked = draft.includes(ref.code);
                    return (
                      <button
                        key={ref.code}
                        onClick={() => toggle(ref.code)}
                        className={`w-full text-left px-3 py-2.5 rounded-lg text-sm flex items-center gap-3 transition-colors ${
                          isChecked
                            ? "bg-[#0B8F72]/5"
                            : "hover:bg-gray-50"
                        }`}
                      >
                        <span
                          className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                            isChecked
                              ? "bg-[#0B8F72] border-[#0B8F72]"
                              : "border-gray-300"
                          }`}
                        >
                          {isChecked && (
                            <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                            </svg>
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <span className="font-medium text-[#0F2F4A] text-xs">{ref.code}</span>
                          <span className="text-gray-400 text-xs ml-2">{ref.label}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-end gap-3 shrink-0">
          <button
            onClick={onClose}
            className="text-sm text-gray-500 hover:text-gray-700 font-medium px-4 py-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={apply}
            className="text-sm text-white bg-[#0B8F72] hover:bg-[#0B8F72]/90 font-medium px-4 py-1.5 rounded-lg transition-colors"
          >
            Apply{draft.length > 0 ? ` (${draft.length})` : ""}
          </button>
        </div>
      </div>
    </div>
  );
}

function SelectDropdown({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full border border-gray-200 rounded-md px-2.5 py-1.5 text-xs text-black bg-white outline-none focus:border-[#0B8F72] focus:ring-1 focus:ring-[#0B8F72]/20 transition-all cursor-pointer"
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>{opt.label}</option>
      ))}
    </select>
  );
}

export default function IRORegisterStep({
  assessmentId,
  activities,
  stakeholders,
  iroEntries,
  onIroEntriesChange,
  onContinue,
  onBack,
  isFirstStep,
  standard,
}: Props) {
  const [baselines, setBaselines] = useState<{
    activities: any[];
    overallImpactScore: number;
    overallFinancialScore: number;
    respondentCount: number;
  } | null>(null);
  const [loadingBaseline, setLoadingBaseline] = useState(true);

  useEffect(() => {
    if (iroEntries.length === 0 && activities.length > 0) {
      onIroEntriesChange(
        activities.map((a) => ({
          id: nextIroId(),
          topicId: a.id,
          topicLabel: a.label,
          topicSegment: a.segment,
          type: "IMPACT_NEGATIVE" as IROType,
          valueChainMapping: a.segment,
          status: "POTENTIAL" as IROStatus,
          timeHorizon: "MEDIUM_TERM" as TimeHorizon,
          esrsReferences: [],
        }))
      );
    }
  }, [activities, iroEntries.length, onIroEntriesChange]);

  useEffect(() => {
    if (!assessmentId) {
      setLoadingBaseline(false);
      return;
    }

    const fetchBaselines = async () => {
      try {
        const res = await fetch(`/api/materiality?company=${encodeURIComponent("default-company")}`);
        const data = await res.json();
        if (!data.success || !data.records) {
          setLoadingBaseline(false);
          return;
        }

        const assessment = data.records.find((r: any) => r._id === assessmentId);
        if (!assessment) {
          setLoadingBaseline(false);
          return;
        }

        const stkhs: StakeholderGroup[] = assessment.stakeholders || [];

        const surveyRes = await fetch(`/api/survey/responses?assessmentId=${assessmentId}`);
        const surveyData = await surveyRes.json();
        const responses: SurveyResponse[] = surveyData.success ? surveyData.responses : [];

        const result = computeBaselines(activities, stkhs, responses);
        setBaselines(result);
      } catch {
        setBaselines(null);
      } finally {
        setLoadingBaseline(false);
      }
    };

    fetchBaselines();
  }, [assessmentId, activities]);

  const updateEntry = useCallback(
    (id: string, patch: Partial<IRORegisterEntry>) => {
      onIroEntriesChange(iroEntries.map((e) => (e.id === id ? { ...e, ...patch } : e)));
    },
    [iroEntries, onIroEntriesChange]
  );

  const activeBaselines = useMemo(() => {
    if (!baselines) return [];
    return baselines.activities;
  }, [baselines]);

  if (activities.length === 0) {
    return (
      <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white border border-gray-200 rounded-xl p-12 text-center space-y-4">
          <p className="text-gray-500">No activities defined. Complete Company Profile first.</p>
          <button
            onClick={onBack}
            className="border border-gray-300 text-gray-600 rounded-lg px-5 py-2.5 text-sm font-medium hover:bg-gray-50 transition-colors"
          >
            Back to Company Profile
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-5">
      {/* Page Header */}
      <div>
        <h1 className="text-lg font-bold text-[#0F2F4A]">Baseline Aggregation & IRO Register</h1>
        <p className="text-xs text-gray-500 mt-0.5">
          Review stakeholder baselines and classify each topic as an Impact, Risk, or Opportunity
        </p>
      </div>

      {/* ============ Baseline Summary ============ */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100">
          <h2 className="text-xs font-semibold text-[#0F2F4A]">Baseline Aggregation</h2>
          <p className="text-[11px] text-gray-500 mt-0.5">Weighted averages from stakeholder survey responses (read-only)</p>
        </div>

        {loadingBaseline ? (
          <div className="p-6 flex items-center gap-3">
            <div className="w-5 h-5 border-2 border-[#0B8F72] border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-gray-500">Loading survey responses...</p>
          </div>
        ) : (
          <div className="p-4 space-y-4">
            {/* KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-gradient-to-br from-[#0B8F72]/5 to-[#0B8F72]/10 rounded-lg p-3 border border-[#0B8F72]/10">
                <p className="text-[10px] font-medium text-gray-500 uppercase tracking-wider">Impact Baseline</p>
                <p className="text-xl font-bold text-[#0B8F72] mt-1">{baselines?.overallImpactScore ?? "—"}</p>
                <p className="text-[9px] text-gray-400 mt-0.5">Weighted avg across topics</p>
              </div>
              <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 rounded-lg p-3 border border-blue-100">
                <p className="text-[10px] font-medium text-gray-500 uppercase tracking-wider">Financial Baseline</p>
                <p className="text-xl font-bold text-blue-600 mt-1">{baselines?.overallFinancialScore ?? "—"}</p>
                <p className="text-[9px] text-gray-400 mt-0.5">Weighted avg across topics</p>
              </div>
              <div className="bg-gradient-to-br from-gray-50 to-gray-100/50 rounded-lg p-3 border border-gray-100">
                <p className="text-[10px] font-medium text-gray-500 uppercase tracking-wider">Topics</p>
                <p className="text-xl font-bold text-[#0F2F4A] mt-1">{activities.length}</p>
                <p className="text-[9px] text-gray-400 mt-0.5">Active topics</p>
              </div>
              <div className="bg-gradient-to-br from-amber-50 to-amber-100/50 rounded-lg p-3 border border-amber-100">
                <p className="text-[10px] font-medium text-gray-500 uppercase tracking-wider">Respondents</p>
                <p className="text-xl font-bold text-amber-600 mt-1">{baselines?.respondentCount ?? 0}</p>
                <p className="text-[9px] text-gray-400 mt-0.5">Survey submissions</p>
              </div>
            </div>

            {/* Per-Activity Baseline Table */}
            {activeBaselines.length > 0 && (
              <div>
                <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider mb-2">Per-Activity Baselines</p>
                <div className="overflow-x-auto rounded-lg border border-gray-100">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-gray-50 text-left">
                        <th className="px-2.5 py-2 text-gray-600 font-medium">Topic</th>
                        <th className="px-2.5 py-2 text-gray-600 font-medium text-center">Scale</th>
                        <th className="px-2.5 py-2 text-gray-600 font-medium text-center">Scope</th>
                        <th className="px-2.5 py-2 text-gray-600 font-medium text-center">Irremed.</th>
                        <th className="px-2.5 py-2 text-gray-600 font-medium text-center">Strat. Risk</th>
                        <th className="px-2.5 py-2 text-gray-600 font-medium text-center">Ent. Value</th>
                        <th className="px-2.5 py-2 text-gray-600 font-medium text-center">Resp.</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeBaselines.map((b: any) => (
                        <tr key={b.activityId} className="border-t border-gray-100 hover:bg-gray-50/50 transition-colors">
                          <td className="px-2.5 py-2">
                            <span className="text-gray-700 font-medium">{b.activityLabel}</span>
                          </td>
                          <td className="px-2.5 py-2 text-center tabular-nums">{b.impactScale > 0 ? <span className="text-[#0B8F72] font-semibold">{b.impactScale}</span> : <span className="text-gray-300">—</span>}</td>
                          <td className="px-2.5 py-2 text-center tabular-nums">{b.impactScope > 0 ? <span className="text-[#0B8F72] font-semibold">{b.impactScope}</span> : <span className="text-gray-300">—</span>}</td>
                          <td className="px-2.5 py-2 text-center tabular-nums">{b.impactIrremediability > 0 ? <span className="text-[#0B8F72] font-semibold">{b.impactIrremediability}</span> : <span className="text-gray-300">—</span>}</td>
                          <td className="px-2.5 py-2 text-center tabular-nums">{b.financialStrategicRisk > 0 ? <span className="text-blue-600 font-semibold">{b.financialStrategicRisk}</span> : <span className="text-gray-300">—</span>}</td>
                          <td className="px-2.5 py-2 text-center tabular-nums">{b.financialEnterpriseValue > 0 ? <span className="text-blue-600 font-semibold">{b.financialEnterpriseValue}</span> : <span className="text-gray-300">—</span>}</td>
                          <td className="px-2.5 py-2 text-center text-gray-400 tabular-nums">{b.respondentCount || <span className="text-gray-300">—</span>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ============ IRO Register Grid ============ */}
      <div className="space-y-3">
        <div>
          <h2 className="text-base font-semibold text-[#0F2F4A]">IRO Register</h2>
          <p className="text-[11px] text-gray-500 mt-0.5">Classify each topic as an Impact, Risk, or Opportunity for your materiality assessment</p>
        </div>

        <div className="space-y-3">
          {iroEntries.map((entry) => {
            const typeKey = entry.type;
            const typeColor = TYPE_COLORS[typeKey] || "bg-gray-50 text-gray-700 ring-gray-200";
            const segColor = SEGMENT_COLORS[entry.topicSegment] || "border-l-gray-300";
            const typeLabel = IRO_TYPE_OPTIONS.find((o) => o.value === entry.type)?.label || entry.type;

            return (
              <div
                key={entry.id}
                className={`bg-white rounded-lg border border-gray-200 shadow-sm p-4 transition-all hover:shadow-md border-l-4 ${segColor}`}
              >
                {/* Card Header */}
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[#0F2F4A]">{entry.topicLabel}</h3>
                    <span className="text-[10px] text-gray-400 uppercase tracking-wider">{entry.topicSegment}</span>
                  </div>
                  <span className={`shrink-0 inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold ring-1 ${typeColor}`}>
                    {typeLabel}
                  </span>
                </div>

                {/* Classification Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-gray-500 mb-1">Type</label>
                    <SelectDropdown
                      value={entry.type}
                      onChange={(v) => updateEntry(entry.id, { type: v as IROType })}
                      options={IRO_TYPE_OPTIONS}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-gray-500 mb-1">Value Chain Mapping</label>
                    <SelectDropdown
                      value={entry.valueChainMapping}
                      onChange={(v) => updateEntry(entry.id, { valueChainMapping: v as ValueChainSegment })}
                      options={[
                        { value: "UPSTREAM", label: "Upstream" },
                        { value: "OPERATIONS", label: "Operations" },
                        { value: "DOWNSTREAM", label: "Downstream" },
                      ]}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-gray-500 mb-1">Status</label>
                    <SelectDropdown
                      value={entry.status}
                      onChange={(v) => updateEntry(entry.id, { status: v as IROStatus })}
                      options={STATUS_OPTIONS}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-gray-500 mb-1">Time Horizon</label>
                    <SelectDropdown
                      value={entry.timeHorizon}
                      onChange={(v) => updateEntry(entry.id, { timeHorizon: v as TimeHorizon })}
                      options={TIME_HORIZON_OPTIONS}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-gray-500 mb-1">Assigned Role</label>
                    <SelectDropdown
                      value={entry.assignedRole || ""}
                      onChange={(v) => updateEntry(entry.id, { assignedRole: v || undefined })}
                      options={[{ value: "", label: "Unassigned" }, ...ROLE_OPTIONS]}
                    />
                  </div>
                </div>

                {/* ESRS References */}
                <div className="mt-3 pt-2 border-t border-gray-100">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-medium text-gray-500">ESRS / Regulatory References</label>
                    <EsrsTagCell
                      selected={entry.esrsReferences}
                      onChange={(tags) => updateEntry(entry.id, { esrsReferences: tags })}
                      standard={standard}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Save & Continue */}
      <StepFooter onBack={onBack} onContinue={onContinue} isFirstStep={isFirstStep} />
    </div>
  );
}
