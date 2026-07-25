"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import type {
  Activity,
  StakeholderGroup,
  IRORegisterEntry,
  ScoringEntry,
  SurveyRatingScale,
  MaterialityCategory,
} from "@/lib/materiality";
import {
  computeScoringEntry,
  requiresDeviationJustification,
  requiresDivergenceJustification,
  isRowLocked,
  IRO_TYPE_OPTIONS,
} from "@/lib/materiality";
import { computeBaselines } from "@/lib/materiality";
import StepFooter from "../widgets/StepFooter";

let scCounter = 0;
const nextScId = () => `sc_${Date.now()}_${scCounter++}`;

type Props = {
  assessmentId: string;
  activities: Activity[];
  stakeholders: StakeholderGroup[];
  iroEntries: IRORegisterEntry[];
  scoringEntries: ScoringEntry[];
  onScoringEntriesChange: (entries: ScoringEntry[]) => void;
  onContinue: () => void;
  onBack: () => void;
  isFirstStep: boolean;
};

/* ─── Slider ─── */
function Slider({
  value,
  onChange,
  disabled,
  min = 1,
  max = 5,
}: {
  value: number;
  onChange: (v: number) => void;
  disabled?: boolean;
  min?: number;
  max?: number;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="flex items-center gap-2">
      <div className="relative flex-1">
        <div
          className="absolute inset-y-0 left-0 flex items-center pointer-events-none"
          style={{ width: `${pct}%` }}
        >
          <div className="h-1.5 w-full bg-[#0B8F72] rounded-l-full" />
        </div>
        <input
          type="range"
          min={min}
          max={max}
          step={1}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          disabled={disabled}
          className="relative z-10 w-full h-1.5 bg-gray-200 rounded-full appearance-none cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#0B8F72] [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:cursor-pointer [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-[#0B8F72] [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:shadow-md [&::-moz-range-thumb]:cursor-pointer"
        />
      </div>
      <span className="text-xs font-bold text-[#0F2F4A] w-5 text-center tabular-nums">
        {value}
      </span>
    </div>
  );
}

/* ─── Category Badge ─── */
function CategoryBadge({ category }: { category?: MaterialityCategory }) {
  if (!category) return <span className="text-xs text-gray-400">—</span>;
  const map: Record<string, { label: string; cls: string }> = {
    HIGHLY_MATERIAL: {
      label: "Highly Material",
      cls: "bg-red-50 text-red-700 ring-1 ring-red-200",
    },
    MATERIAL: {
      label: "Material",
      cls: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
    },
    MODERATELY_MATERIAL: {
      label: "Moderately Material",
      cls: "bg-blue-50 text-blue-700 ring-1 ring-blue-200",
    },
    LOW_MATERIALITY: {
      label: "Low Materiality",
      cls: "bg-gray-100 text-gray-500 ring-1 ring-gray-200",
    },
  };
  const { label, cls } = map[category] || {
    label: category,
    cls: "bg-gray-100 text-gray-500 ring-1 ring-gray-200",
  };
  return (
    <span className={`inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-full ${cls}`}>
      {label}
    </span>
  );
}

/* ─── Score Pill ─── */
function ScorePill({ score, max = 25 }: { score: number; max?: number }) {
  const pct = (score / max) * 100;
  let color = "text-gray-500 bg-gray-100";
  if (pct >= 60) color = "text-red-700 bg-red-50";
  else if (pct >= 32) color = "text-amber-700 bg-amber-50";
  else if (pct >= 20) color = "text-blue-700 bg-blue-50";
  return (
    <span className={`inline-flex items-center text-xs font-bold px-2 py-0.5 rounded-md tabular-nums ${color}`}>
      {score}
    </span>
  );
}

/* ─── Read-only baseline chip ─── */
function BaselineChip({ label, value }: { label: string; value?: number }) {
  return (
    <div className="flex flex-col items-center">
      <span className="text-[9px] text-gray-400 uppercase tracking-wider mb-0.5">{label}</span>
      <span className="text-xs font-semibold text-gray-500 bg-gray-100 rounded-md px-2 py-0.5 tabular-nums min-w-[36px] text-center">
        {value ?? "—"}
      </span>
    </div>
  );
}

export default function ScoringStep({
  assessmentId,
  activities,
  stakeholders,
  iroEntries,
  scoringEntries,
  onScoringEntriesChange,
  onContinue,
  onBack,
  isFirstStep,
}: Props) {
  const [rbacMode, setRbacMode] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [baselines, setBaselines] = useState<any[]>([]);

  useEffect(() => {
    setUserRole(localStorage.getItem("userRole"));
  }, []);

  useEffect(() => {
    if (!assessmentId) return;
    const fetchBaselines = async () => {
      try {
        const res = await fetch(`/api/survey/responses?assessmentId=${assessmentId}`);
        const data = await res.json();
        const responses = data.success ? data.responses : [];
        const result = computeBaselines(activities, stakeholders, responses);
        setBaselines(result.activities);
      } catch {
        setBaselines([]);
      }
    };
    fetchBaselines();
  }, [assessmentId, activities, stakeholders]);

  useEffect(() => {
    if (scoringEntries.length === 0 && iroEntries.length > 0) {
      onScoringEntriesChange(
        iroEntries.map((iro) => {
          const bl = baselines.find((b) => b.activityId === iro.topicId);
          return {
            id: nextScId(),
            topicId: iro.topicId,
            topicLabel: iro.topicLabel,
            topicSegment: iro.topicSegment,
            iroType: iro.type,
            iroStatus: iro.status,
            assignedRole: iro.assignedRole,
            baselineScale: bl?.impactScale || undefined,
            baselineScope: bl?.impactScope || undefined,
            baselineIrremediability: bl?.impactIrremediability || undefined,
            baselineFinancialScore: bl ? (bl.financialStrategicRisk + bl.financialEnterpriseValue) / 2 : undefined,
            finalScale: 3,
            finalScope: 3,
            finalIrremediability: 3,
            likelihood: iro.status === "ACTUAL" ? 5 : 3,
            financialMagnitude: 3,
            financialLikelihood: 3,
          } as ScoringEntry;
        })
      );
    }
  }, [iroEntries, scoringEntries.length, onScoringEntriesChange, baselines]);

  const computedEntries = useMemo(() => {
    return scoringEntries.map((e) => computeScoringEntry(e)) as ScoringEntry[];
  }, [scoringEntries]);

  const updateEntry = useCallback(
    (id: string, patch: Partial<ScoringEntry>) => {
      onScoringEntriesChange(scoringEntries.map((e) => (e.id === id ? { ...e, ...patch } : e)));
    },
    [scoringEntries, onScoringEntriesChange]
  );

  if (iroEntries.length === 0) {
    return (
      <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
        <p className="text-gray-500">No IRO entries defined. Complete the IRO Register first.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* ── Header + RBAC ── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-[#0F2F4A]">Scoring Matrix</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Rate each topic&apos;s materiality based on SME expertise
          </p>
        </div>
        <div className="flex items-center gap-3 bg-white border border-gray-200 rounded-xl px-3 py-2 shadow-sm">
          <div className="text-right">
            <p className="text-[11px] font-semibold text-[#0F2F4A]">Role-Based Access</p>
            <p className="text-[9px] text-gray-400 mt-0.5">
              {rbacMode ? "Rows locked to assigned roles" : "Off — all rows editable"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRbacMode(!rbacMode)}
            className={`relative w-9 h-5 rounded-full transition-colors duration-200 ${rbacMode ? "bg-[#0B8F72]" : "bg-gray-300"}`}
          >
            <span
              className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow-sm transition-transform duration-200 ${rbacMode ? "translate-x-4" : ""}`}
            />
          </button>
          {rbacMode && (
            <select
              value={userRole || ""}
              onChange={(e) => {
                const role = e.target.value || null;
                setUserRole(role);
                if (role) localStorage.setItem("userRole", role);
                else localStorage.removeItem("userRole");
              }}
              className="border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs text-[#0F2F4A] bg-white outline-none focus:border-[#0B8F72] focus:ring-1 focus:ring-[#0B8F72]/20 cursor-pointer"
            >
              <option value="">Select role…</option>
              <option value="impact_sme">Impact SME</option>
              <option value="finance_sme">Finance SME / CFO</option>
              <option value="esg_manager">ESG Manager</option>
              <option value="operations">Operations</option>
            </select>
          )}
          {rbacMode && userRole && (
            <span className="text-[10px] text-[#0B8F72] font-semibold bg-[#0B8F72]/10 px-2.5 py-1 rounded-full">
              Role: {userRole}
            </span>
          )}
        </div>
      </div>

      {/* ══════════ Impact Materiality ══════════ */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xs font-bold text-[#0F2F4A]">Impact Materiality Scoring</h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-gray-400 uppercase tracking-wider">Scale 1–25</span>
            </div>
          </div>
        </div>

        <div className="divide-y divide-gray-100">
          {computedEntries.map((entry) => {
            const locked = isRowLocked(entry, userRole, rbacMode);
            const showDeviation = requiresDeviationJustification(entry);

            return (
              <div key={entry.id} className="px-4 py-3 hover:bg-gray-50/50 transition-colors">
                {/* ── Row top: topic + scores ── */}
                <div className="flex items-center justify-between gap-4 mb-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#0F2F4A] truncate">
                        {entry.topicLabel}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] text-gray-400 uppercase">{entry.topicSegment}</span>
                        <span className="text-[10px] text-gray-300">|</span>
                        <span className="text-[10px] text-gray-500">
                          {IRO_TYPE_OPTIONS.find((o) => o.value === entry.iroType)?.label || entry.iroType}
                        </span>
                        {entry.iroStatus === "ACTUAL" && (
                          <span className="text-[10px] text-[#0B8F72] font-medium bg-[#0B8F72]/10 px-1.5 py-0.5 rounded">
                            Actual
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <CategoryBadge category={entry.materialityCategory} />
                    <ScorePill score={entry.finalImpactScore ?? 0} />
                  </div>
                </div>

                {/* ── Row middle: baseline vs SME input ── */}
                <div className="grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-4">
                  {/* Baseline reference */}
                  <div className="flex items-center gap-3 bg-gray-50 rounded-lg px-3 py-2 lg:min-w-[240px]">
                    <span className="text-[9px] text-gray-400 uppercase tracking-wider shrink-0">Stakeholder Baseline</span>
                    <div className="flex items-center gap-3">
                      <BaselineChip label="Scale" value={entry.baselineScale} />
                      <BaselineChip label="Scope" value={entry.baselineScope} />
                      <BaselineChip label="Irremed." value={entry.baselineIrremediability} />
                    </div>
                  </div>

                  {/* SME Sliders */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
                    <div>
                      <label className="text-[9px] text-gray-400 uppercase tracking-wider block mb-1">Scale</label>
                      <Slider
                        value={entry.finalScale ?? 3}
                        onChange={(v) => updateEntry(entry.id, { finalScale: v as SurveyRatingScale })}
                        disabled={locked}
                      />
                    </div>
                    <div>
                      <label className="text-[9px] text-gray-400 uppercase tracking-wider block mb-1">Scope</label>
                      <Slider
                        value={entry.finalScope ?? 3}
                        onChange={(v) => updateEntry(entry.id, { finalScope: v as SurveyRatingScale })}
                        disabled={locked}
                      />
                    </div>
                    <div>
                      <label className="text-[9px] text-gray-400 uppercase tracking-wider block mb-1">
                        Irremediability
                        {entry.iroType === "IMPACT_POSITIVE" && (
                          <span className="text-gray-300 normal-case tracking-normal ml-1">(ignored for positive)</span>
                        )}
                      </label>
                      <Slider
                        value={entry.finalIrremediability ?? 3}
                        onChange={(v) => updateEntry(entry.id, { finalIrremediability: v as SurveyRatingScale })}
                        disabled={locked || entry.iroType === "IMPACT_POSITIVE"}
                      />
                    </div>
                    <div>
                      <label className="text-[9px] text-gray-400 uppercase tracking-wider block mb-1">
                        Likelihood
                        {entry.iroStatus === "ACTUAL" && (
                          <span className="text-[#0B8F72] normal-case tracking-normal ml-1">(locked = 5)</span>
                        )}
                      </label>
                      {entry.iroStatus === "ACTUAL" ? (
                        <div className="flex items-center gap-2 h-[24px]">
                          <span className="text-xs font-bold text-[#0B8F72] bg-[#0B8F72]/10 rounded-lg px-2.5 py-0.5">5</span>
                          <span className="text-[10px] text-gray-400 italic">Actual — auto-set</span>
                        </div>
                      ) : (
                        <Slider
                          value={entry.likelihood ?? 3}
                          onChange={(v) => updateEntry(entry.id, { likelihood: v as SurveyRatingScale })}
                          disabled={locked}
                        />
                      )}
                    </div>
                  </div>
                </div>

                {/* ── Deviation justification ── */}
                {showDeviation && (
                  <div className="mt-3 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    <p className="text-[10px] font-medium text-amber-700 mb-1.5">
                      Deviation from stakeholder consensus detected
                    </p>
                    <textarea
                      value={entry.deviationJustification || ""}
                      onChange={(e) => updateEntry(entry.id, { deviationJustification: e.target.value })}
                      placeholder="Please justify the deviation from stakeholder consensus."
                      rows={1}
                      disabled={locked}
                      className="w-full border border-amber-300 rounded-lg px-3 py-2 text-xs text-black placeholder:text-amber-400/70 outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400/30 resize-none bg-white transition-all"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ══════════ Financial Materiality ══════════ */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xs font-bold text-[#0F2F4A]">Financial Materiality Scoring</h2>
              <p className="text-xs text-gray-400 mt-0.5">
                Score = Financial Magnitude &times; Financial Likelihood
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-gray-400 uppercase tracking-wider">Scale 1–25</span>
            </div>
          </div>
        </div>

        <div className="divide-y divide-gray-100">
          {computedEntries.map((entry) => {
            const locked = isRowLocked(entry, userRole, rbacMode);
            const showDivergence = requiresDivergenceJustification(entry);
            const baselineBL = entry.baselineFinancialScore ?? 0;
            const divLocked = baselineBL >= 4.0 && (entry.finalFinancialScore ?? 0) <= 8;

            return (
              <div key={entry.id} className="px-4 py-3 hover:bg-gray-50/50 transition-colors">
                {/* ── Row top ── */}
                <div className="flex items-center justify-between gap-4 mb-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#0F2F4A] truncate">
                      {entry.topicLabel}
                    </div>
                    <span className="text-[10px] text-gray-400 uppercase">{entry.topicSegment}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <CategoryBadge category={entry.materialityCategory} />
                    <ScorePill score={entry.finalFinancialScore ?? 0} />
                  </div>
                </div>

                {/* ── Row middle ── */}
                <div className="grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-4">
                  {/* Baseline */}
                  <div className="flex items-center gap-3 bg-gray-50 rounded-lg px-3 py-2 lg:min-w-[240px]">
                    <span className="text-[9px] text-gray-400 uppercase tracking-wider shrink-0">Investor Baseline</span>
                    <BaselineChip label="Score" value={baselineBL > 0 ? Math.round(baselineBL) : undefined} />
                  </div>

                  {/* Sliders */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
                    <div>
                      <label className="text-[9px] text-gray-400 uppercase tracking-wider block mb-1">Financial Magnitude</label>
                      <Slider
                        value={entry.financialMagnitude ?? 3}
                        onChange={(v) => updateEntry(entry.id, { financialMagnitude: v as SurveyRatingScale })}
                        disabled={locked || divLocked}
                      />
                    </div>
                    <div>
                      <label className="text-[9px] text-gray-400 uppercase tracking-wider block mb-1">Financial Likelihood</label>
                      <Slider
                        value={entry.financialLikelihood ?? 3}
                        onChange={(v) => updateEntry(entry.id, { financialLikelihood: v as SurveyRatingScale })}
                        disabled={locked || divLocked}
                      />
                    </div>
                  </div>
                </div>

                {/* ── Divergence justification ── */}
                {showDivergence && (
                  <div className="mt-3 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    <p className="text-[10px] font-medium text-red-700 mb-1.5">
                      Divergence detected — Investors flagged high strategic risk but internal financial score is low
                    </p>
                    <textarea
                      value={entry.divergenceJustification || ""}
                      onChange={(e) => updateEntry(entry.id, { divergenceJustification: e.target.value })}
                      placeholder="Divergence detected. Investors flagged this as a high strategic risk. Please justify the low internal financial assessment."
                      rows={1}
                      disabled={locked}
                      className="w-full border border-red-300 rounded-lg px-3 py-2 text-xs text-black placeholder:text-red-400/70 outline-none focus:border-red-400 focus:ring-1 focus:ring-red-400/30 resize-none bg-white transition-all"
                    />
                  </div>
                )}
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
