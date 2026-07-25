"use client";

import { useState, useMemo, useCallback } from "react";
import type {
  ScoringEntry,
  ThresholdConfig,
  SignOff,
  MatrixPoint,
} from "@/lib/materiality";
import {
  getActionCategory,
  requiresThresholdJustification,
  getMaterialityCategory,
  DEFAULT_THRESHOLD,
} from "@/lib/materiality";

type ResultsTab = "thresholds" | "matrix" | "audit";

const TABS: { key: ResultsTab; label: string }[] = [
  { key: "thresholds", label: "Thresholds" },
  { key: "matrix", label: "Materiality Matrix" },
  { key: "audit", label: "Audit Trail" },
];

const LEGEND_CARDS = [
  {
    category: "HIGHLY_MATERIAL" as const,
    label: "Critical Priority",
    action: "Disclosure Required",
    dotColor: "#ef4444",
    bgClass: "bg-red-50",
    borderClass: "border-red-200",
    textClass: "text-red-700",
  },
  {
    category: "MATERIAL" as const,
    label: "High Priority",
    action: "Disclosure Required",
    dotColor: "#f97316",
    bgClass: "bg-orange-50",
    borderClass: "border-orange-200",
    textClass: "text-orange-700",
  },
  {
    category: "MODERATELY_MATERIAL" as const,
    label: "Medium Priority",
    action: "Monitor for Disclosure",
    dotColor: "#eab308",
    bgClass: "bg-yellow-50",
    borderClass: "border-yellow-200",
    textClass: "text-yellow-700",
  },
  {
    category: "LOW_MATERIALITY" as const,
    label: "Low Priority",
    action: "Not Required",
    dotColor: "#22c55e",
    bgClass: "bg-green-50",
    borderClass: "border-green-200",
    textClass: "text-green-700",
  },
];

type Props = {
  assessmentId: string;
  userEmail: string;
  company: string;
  standard: string;
  approach: string;
  iroEntries: { topicId: string; topicLabel: string; esrsReferences: string[] }[];
  createdAt?: string;
  scoringEntries: ScoringEntry[];
  thresholdConfig?: ThresholdConfig;
  signOff?: SignOff;
  onThresholdChange: (config: ThresholdConfig) => void;
  onSignOff: (config?: ThresholdConfig) => Promise<void>;
  saving: boolean;
};

function ThresholdSlider({
  label,
  axisLabel,
  value,
  onChange,
  justification,
  onJustificationChange,
  color,
}: {
  label: string;
  axisLabel: string;
  value: number;
  onChange: (v: number) => void;
  justification?: string;
  onJustificationChange: (v: string) => void;
  color: string;
}) {
  const needsJustification = requiresThresholdJustification(value);
  const pct = ((value - 1) / 24) * 100;
  return (
    <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 space-y-3">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-[#0F2F4A]">{label}</p>
          <p className="text-[9px] text-gray-400 mt-0.5 uppercase tracking-wider">{axisLabel}</p>
        </div>
        <div className="text-right">
          <span className="text-lg font-bold text-[#0F2F4A]">{value}</span>
          <span className="text-xs text-gray-400 ml-1">/ 25</span>
        </div>
      </div>

      <div className="relative pt-1">
        <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-150"
            style={{ width: `${pct}%`, backgroundColor: color }}
          />
        </div>
        <input
          type="range"
          min={1}
          max={25}
          step={1}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="absolute inset-0 w-full h-2 opacity-0 cursor-pointer"
        />
        <div
          className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 bg-white border-2 rounded-full shadow-sm pointer-events-none transition-all duration-150"
          style={{ left: `calc(${pct}% - 8px)`, borderColor: color }}
        />
      </div>

      <div className="flex items-center justify-between text-[10px] text-gray-400">
        <span>1 — Low</span>
        <span className="bg-gray-200 text-gray-500 px-1.5 py-0.5 rounded font-medium">Default: {DEFAULT_THRESHOLD}</span>
        <span>25 — High</span>
      </div>

      {needsJustification && (
        <div className="bg-amber-50 border border-amber-200 rounded-md p-2 space-y-1">
          <p className="text-[10px] font-semibold text-amber-700 uppercase tracking-wider">Justification Required</p>
          <textarea
            value={justification || ""}
            onChange={(e) => onJustificationChange(e.target.value)}
            placeholder={`Justify why the threshold deviates from the default (${DEFAULT_THRESHOLD}). This will be included in the audit trail.`}
            className="w-full text-xs border border-amber-300 rounded-md px-2.5 py-1.5 bg-white text-black placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent resize-none"
            rows={2}
          />
        </div>
      )}
    </div>
  );
}

function ScatterPlot({
  points,
  impactThreshold,
  financialThreshold,
}: {
  points: MatrixPoint[];
  impactThreshold: number;
  financialThreshold: number;
}) {
  const W = 750;
  const H = 460;
  const PAD = { top: 20, right: 30, bottom: 40, left: 50 };
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;

  const toX = (v: number) => PAD.left + (v / 25) * plotW;
  const toY = (v: number) => PAD.top + plotH - (v / 25) * plotH;

  const ticks = Array.from({ length: 6 }, (_, i) => i * 5 || 1);

  const PRIORITY_COLORS = [
    { category: "HIGHLY_MATERIAL" as const, color: "#ef4444", label: "Critical Priority" },
    { category: "MATERIAL" as const, color: "#f97316", label: "High Priority" },
    { category: "MODERATELY_MATERIAL" as const, color: "#eab308", label: "Medium Priority" },
    { category: "LOW_MATERIALITY" as const, color: "#22c55e", label: "Low Priority" },
  ];

  const getPointColor = (score: number) => {
    const { category } = getMaterialityCategory(score);
    const match = PRIORITY_COLORS.find((p) => p.category === category);
    return match?.color ?? "#6b7280";
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-3 overflow-x-auto">
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="mx-auto">
        {ticks.map((t) => (
          <g key={`gx-${t}`}>
            <line
              x1={toX(t)} y1={PAD.top} x2={toX(t)} y2={PAD.top + plotH}
              stroke="#e5e7eb" strokeWidth={1}
            />
            <text x={toX(t)} y={PAD.top + plotH + 16} textAnchor="middle" fontSize={10} fill="#9ca3af">
              {t}
            </text>
          </g>
        ))}
        {ticks.map((t) => (
          <g key={`gy-${t}`}>
            <line
              x1={PAD.left} y1={toY(t)} x2={PAD.left + plotW} y2={toY(t)}
              stroke="#e5e7eb" strokeWidth={1}
            />
            <text x={PAD.left - 8} y={toY(t) + 3} textAnchor="end" fontSize={10} fill="#9ca3af">
              {t}
            </text>
          </g>
        ))}

        <text x={PAD.left + plotW / 2} y={H - 4} textAnchor="middle" fontSize={11} fill="#6b7280" fontWeight={600}>
          Financial Score
        </text>
        <text x={14} y={PAD.top + plotH / 2} textAnchor="middle" fontSize={11} fill="#6b7280" fontWeight={600}
          transform={`rotate(-90, 14, ${PAD.top + plotH / 2})`}>
          Impact Score
        </text>

        <line x1={PAD.left} y1={toY(impactThreshold)} x2={PAD.left + plotW} y2={toY(impactThreshold)}
          stroke="#ef4444" strokeWidth={2} strokeDasharray="5,3" />
        <line x1={toX(financialThreshold)} y1={PAD.top} x2={toX(financialThreshold)} y2={PAD.top + plotH}
          stroke="#3b82f6" strokeWidth={2} strokeDasharray="5,3" />

        <text x={toX(1) + 4} y={toY(25) - 4} fontSize={9} fill="#d1d5db" fontStyle="italic">
          Internal Monitoring
        </text>
        <text x={toX(22)} y={toY(25) - 4} fontSize={9} fill="#d1d5db" fontStyle="italic">
          Disclosure Required
        </text>
        <text x={toX(1) + 4} y={toY(1) + 12} fontSize={9} fill="#d1d5db" fontStyle="italic">
          Internal Monitoring
        </text>
        <text x={toX(22)} y={toY(1) + 12} fontSize={9} fill="#d1d5db" fontStyle="italic">
          Internal Monitoring
        </text>

        {points.map((p, i) => (
          <g key={p.topicId || i}>
            <circle
              cx={toX(p.x)} cy={toY(p.y)} r={6}
              fill={getPointColor(p.score)}
              opacity={0.85}
              stroke="#fff" strokeWidth={1.5}
            />
            <title>{p.topicLabel} (I:{p.y}, F:{p.x}, Score:{p.score})</title>
          </g>
        ))}
      </svg>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
        {PRIORITY_COLORS.map((p) => {
          const count = points.filter((pt) => {
            const { category } = getMaterialityCategory(pt.score);
            return category === p.category;
          }).length;
          return (
            <div key={p.category} className="flex items-center gap-1.5 text-xs text-gray-600">
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
              <span>{p.label}</span>
              <span className="text-gray-400">({count})</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function ResultsStep({
  assessmentId,
  userEmail,
  company,
  standard,
  approach,
  iroEntries,
  createdAt,
  scoringEntries,
  thresholdConfig: initialThreshold,
  signOff,
  onThresholdChange,
  onSignOff,
  saving,
}: Props) {
  const [activeTab, setActiveTab] = useState<ResultsTab>("thresholds");
  const [impactThreshold, setImpactThreshold] = useState(
    initialThreshold?.impactThreshold ?? DEFAULT_THRESHOLD
  );
  const [financialThreshold, setFinancialThreshold] = useState(
    initialThreshold?.financialThreshold ?? DEFAULT_THRESHOLD
  );
  const [impactJustification, setImpactJustification] = useState(
    initialThreshold?.impactJustification ?? ""
  );
  const [financialJustification, setFinancialJustification] = useState(
    initialThreshold?.financialJustification ?? ""
  );
  const [signingOff, setSigningOff] = useState(false);
  const isApproved = signOff?.signedBy != null;

  const syncThreshold = useCallback(
    (imp: number, fin: number, impJ: string, finJ: string) => {
      onThresholdChange({
        impactThreshold: imp,
        financialThreshold: fin,
        impactJustification: impJ || undefined,
        financialJustification: finJ || undefined,
      });
    },
    [onThresholdChange]
  );

  const handleImpactChange = useCallback(
    (v: number) => {
      setImpactThreshold(v);
      syncThreshold(v, financialThreshold, impactJustification, financialJustification);
    },
    [financialThreshold, impactJustification, financialJustification, syncThreshold]
  );

  const handleFinancialChange = useCallback(
    (v: number) => {
      setFinancialThreshold(v);
      syncThreshold(impactThreshold, v, impactJustification, financialJustification);
    },
    [impactThreshold, impactJustification, financialJustification, syncThreshold]
  );

  const handleImpactJustification = useCallback(
    (v: string) => {
      setImpactJustification(v);
      syncThreshold(impactThreshold, financialThreshold, v, financialJustification);
    },
    [impactThreshold, financialThreshold, financialJustification, syncThreshold]
  );

  const handleFinancialJustification = useCallback(
    (v: string) => {
      setFinancialJustification(v);
      syncThreshold(impactThreshold, financialThreshold, impactJustification, v);
    },
    [impactThreshold, financialThreshold, impactJustification, syncThreshold]
  );

  const matrixPoints: MatrixPoint[] = useMemo(
    () =>
      scoringEntries
        .filter((e) => e.finalImpactScore != null && e.finalFinancialScore != null)
        .map((e) => ({
          topicId: e.topicId,
          topicLabel: e.topicLabel,
          x: e.finalFinancialScore!,
          y: e.finalImpactScore!,
          score: Math.round(((e.finalImpactScore! + e.finalFinancialScore!) / 2) * 10) / 10,
          actionCategory: getActionCategory(
            e.finalImpactScore!,
            e.finalFinancialScore!,
            impactThreshold,
            financialThreshold
          ),
        })),
    [scoringEntries, impactThreshold, financialThreshold]
  );

  const actionGroups = useMemo(() => {
    const disclosure: MatrixPoint[] = [];
    const monitor: MatrixPoint[] = [];
    for (const p of matrixPoints) {
      if (p.actionCategory === "DISCLOSURE_REQUIRED") disclosure.push(p);
      else monitor.push(p);
    }
    return { disclosure, monitor };
  }, [matrixPoints]);

  const totalIros = scoringEntries.length;
  const disclosureRequiredCount = actionGroups.disclosure.length;
  const materialTopicsCount = scoringEntries.filter(
    (e) => e.materialityCategory === "HIGHLY_MATERIAL" || e.materialityCategory === "MATERIAL"
  ).length;

  const disclosureRows = useMemo(
    () =>
      scoringEntries
        .filter((e) => e.finalImpactScore != null && e.finalFinancialScore != null)
        .map((e) => {
          const esrsEntry = iroEntries.find((i) => i.topicId === e.topicId);
          const composite = ((e.finalImpactScore! + e.finalFinancialScore!) / 2).toFixed(1);
          const isDisclosure = getActionCategory(
            e.finalImpactScore!,
            e.finalFinancialScore!,
            impactThreshold,
            financialThreshold
          ) === "DISCLOSURE_REQUIRED";
          return {
            topicLabel: e.topicLabel,
            impactScore: e.finalImpactScore!,
            financialScore: e.finalFinancialScore!,
            composite,
            esrsReferences: esrsEntry?.esrsReferences ?? [],
            disclosureDecision: isDisclosure ? "Disclosure Required" : "Internal Monitoring",
            isDisclosure,
          };
        }),
    [scoringEntries, iroEntries, impactThreshold, financialThreshold]
  );

  const handleSignOff = useCallback(async () => {
    if (!userEmail) {
      alert("User email not found. Please ensure you are logged in.");
      return;
    }
    setSigningOff(true);
    try {
      const config: ThresholdConfig = {
        impactThreshold,
        financialThreshold,
        impactJustification: impactJustification || undefined,
        financialJustification: financialJustification || undefined,
      };
      onSignOff(config);
    } finally {
      setSigningOff(false);
    }
  }, [
    userEmail, impactThreshold, financialThreshold,
    impactJustification, financialJustification,
    onSignOff,
  ]);

  const canFinalize = !signingOff && !saving && !(
    (requiresThresholdJustification(impactThreshold) && !impactJustification.trim()) ||
    (requiresThresholdJustification(financialThreshold) && !financialJustification.trim())
  );

  const finalizeDisabled = !canFinalize;

  if (scoringEntries.length === 0) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg p-8 text-center">
        <p className="text-gray-500">No scoring data available. Complete the Scoring step first.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-[#0F2F4A]">Results & Sign-Off</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Review thresholds, visualise the matrix, and finalise the assessment.
          </p>
        </div>
        {isApproved && (
          <div className="bg-green-50 border border-green-200 rounded-lg px-4 py-2 text-sm">
            <span className="text-green-700 font-medium">Approved</span>
            <span className="text-green-600 ml-2">
              by {signOff.signedBy} on {new Date(signOff.signedAt).toLocaleDateString()}
            </span>
          </div>
        )}
      </div>

      {/* Tab Buttons */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-1 -mb-px">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`px-4 py-2 text-xs font-medium rounded-t-lg -mb-px transition-all ${
                  isActive
                    ? "bg-white border border-gray-200 border-b-white text-[#0B8F72]"
                    : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab: Thresholds */}
      {activeTab === "thresholds" && (
        <div className="space-y-4">
          <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-4">
            <h2 className="text-sm font-semibold text-[#0F2F4A]">Materiality Thresholds</h2>
            <p className="text-xs text-gray-500">
              Adjust the cutoff points for the Impact (Y-axis) and Financial (X-axis) dimensions independently.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <ThresholdSlider
                label="Impact Threshold"
                axisLabel="Controls the Y-axis cutoff on the materiality matrix"
                value={impactThreshold}
                onChange={handleImpactChange}
                justification={impactJustification}
                onJustificationChange={handleImpactJustification}
                color="#0B8F72"
              />
              <ThresholdSlider
                label="Financial Threshold"
                axisLabel="Controls the X-axis cutoff on the materiality matrix"
                value={financialThreshold}
                onChange={handleFinancialChange}
                justification={financialJustification}
                onJustificationChange={handleFinancialJustification}
                color="#0B8F72"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={() => setActiveTab("matrix")}
              className="bg-[#0B8F72] text-white rounded-lg px-5 py-2 text-xs font-medium hover:bg-[#0B8F72]/90 transition-colors"
            >
              View Materiality Matrix
            </button>
          </div>
        </div>
      )}

      {/* Tab: Materiality Matrix */}
      {activeTab === "matrix" && (
        <div className="space-y-3">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-[#0F2F4A]">Materiality Matrix</h2>
            <p className="text-xs text-gray-500">
              Each dot represents an IRO. Red dashed lines show your threshold cutoffs.
            </p>
          </div>
          <ScatterPlot
            points={matrixPoints}
            impactThreshold={impactThreshold}
            financialThreshold={financialThreshold}
          />

          {/* Legend Panel */}
          <div className="bg-white border border-gray-200 rounded-lg p-3 space-y-2">
            <h2 className="text-sm font-semibold text-[#0F2F4A]">Classification Legend</h2>
            <p className="text-xs text-gray-500">
              Topics grouped by priority level and disclosure action, matching the scatter plot colors.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {LEGEND_CARDS.map((card) => {
                const topics = matrixPoints.filter((pt) => {
                  const { category } = getMaterialityCategory(pt.score);
                  return category === card.category;
                });
                return (
                  <div
                    key={card.category}
                    className={`rounded-lg border p-3 space-y-2 ${card.borderClass} ${card.bgClass}`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: card.dotColor }}
                      />
                      <span className={`text-xs font-semibold ${card.textClass}`}>
                        {card.label}
                      </span>
                    </div>
                    <span className="inline-block text-[9px] font-medium tracking-wide uppercase px-1.5 py-0.5 rounded-full bg-white/70 border border-current/10 text-gray-500">
                      {card.action}
                    </span>
                    <div className="space-y-1">
                      {topics.length === 0 ? (
                        <p className="text-xs text-gray-400 italic">No topics</p>
                      ) : (
                        topics.map((pt) => (
                          <div
                            key={pt.topicId}
                            className="flex items-center justify-between text-[11px] px-2 py-0.5 rounded-md bg-white/60"
                          >
                            <span className="text-gray-700 font-medium truncate mr-2">
                              {pt.topicLabel}
                            </span>
                            <span className="text-gray-400 shrink-0">
                              {pt.score.toFixed(1)}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                    <p className="text-[10px] text-gray-400">
                      {topics.length} {topics.length === 1 ? "Topic" : "Topics"}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Export Data */}
          <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-2">
            <h2 className="text-sm font-semibold text-[#0F2F4A]">Export</h2>
            <p className="text-sm text-gray-500">
              Download the matrix data as JSON for Power BI or external analysis.
            </p>
            <button
              onClick={async () => {
                if (!assessmentId) {
                  alert("Save the assessment first before exporting.");
                  return;
                }
                try {
                  const res = await fetch(`/api/materiality/matrix/${assessmentId}`);
                  const data = await res.json();
                  if (!data.success) {
                    alert("Export failed: " + (data.message || "Unknown error"));
                    return;
                  }
                  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `materiality-matrix-${new Date().toISOString().slice(0, 10)}.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                } catch {
                  alert("Export failed. Please try again.");
                }
              }}
              className="text-xs bg-gray-100 text-gray-700 rounded-lg px-3 py-1.5 hover:bg-gray-200 transition-colors"
            >
              Export JSON
            </button>
          </div>

          <div className="flex items-center justify-between">
            <button
              onClick={() => setActiveTab("thresholds")}
              className="border border-gray-300 text-gray-700 rounded-lg px-5 py-2 text-xs font-medium hover:bg-gray-50 transition-colors"
            >
              Back
            </button>
            <button
              onClick={() => setActiveTab("audit")}
              className="bg-[#0B8F72] text-white rounded-lg px-5 py-2 text-xs font-medium hover:bg-[#0B8F72]/90 transition-colors"
            >
              View Audit Trail
            </button>
          </div>
        </div>
      )}

      {/* Tab: Audit Trail */}
      {activeTab === "audit" && (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-white border border-gray-200 rounded-lg p-3 text-center">
              <p className="text-2xl font-bold text-[#0F2F4A]">{totalIros}</p>
              <p className="text-[11px] text-gray-500 font-medium mt-0.5">Total IROs Assessed</p>
            </div>
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-center">
              <p className="text-2xl font-bold text-red-600">{disclosureRequiredCount}</p>
              <p className="text-[11px] text-red-500 font-medium mt-0.5">Disclosure Required</p>
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-center">
              <p className="text-2xl font-bold text-amber-600">{materialTopicsCount}</p>
              <p className="text-[11px] text-amber-500 font-medium mt-0.5">Material Topics</p>
            </div>
          </div>

          {/* Assessment Metadata */}
          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <h2 className="text-sm font-semibold text-[#0F2F4A] mb-3">Assessment Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3 text-xs">
              <div>
                <p className="text-gray-400 text-xs uppercase tracking-wider">Company</p>
                <p className="text-[#0F2F4A] font-medium mt-0.5">{company || "—"}</p>
              </div>
              <div>
                <p className="text-gray-400 text-xs uppercase tracking-wider">Framework</p>
                <p className="text-[#0F2F4A] font-medium mt-0.5">{standard}</p>
              </div>
              <div>
                <p className="text-gray-400 text-xs uppercase tracking-wider">Creator</p>
                <p className="text-[#0F2F4A] font-medium mt-0.5">{userEmail || "—"}</p>
              </div>
              <div>
                <p className="text-gray-400 text-xs uppercase tracking-wider">Approval Approach</p>
                <p className="text-[#0F2F4A] font-medium mt-0.5">
                  {approach === "DOUBLE" ? "Double Materiality" : "Impact Materiality Only"}
                </p>
              </div>
              <div>
                <p className="text-gray-400 text-xs uppercase tracking-wider">Impact Threshold</p>
                <p className="text-[#0F2F4A] font-medium mt-0.5">{impactThreshold} / 25</p>
              </div>
              <div>
                <p className="text-gray-400 text-xs uppercase tracking-wider">Financial Threshold</p>
                <p className="text-[#0F2F4A] font-medium mt-0.5">{financialThreshold} / 25</p>
              </div>
              <div>
                <p className="text-gray-400 text-xs uppercase tracking-wider">Created Date</p>
                <p className="text-[#0F2F4A] font-medium mt-0.5">
                  {createdAt ? new Date(createdAt).toLocaleDateString() : "—"}
                </p>
              </div>
              <div>
                <p className="text-gray-400 text-xs uppercase tracking-wider">Status</p>
                <p className={`font-medium mt-0.5 ${isApproved ? "text-green-600" : "text-amber-600"}`}>
                  {isApproved ? "Approved" : "Draft"}
                </p>
              </div>
            </div>
          </div>

          {/* Finalized Disclosure Matrix */}
          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
            <div className="p-6 pb-3">
              <h2 className="text-lg font-semibold text-[#0F2F4A]">Disclosure Matrix</h2>
              <p className="text-xs text-gray-500 mt-1">
                Final classification of each IRO based on the configured thresholds.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-y border-gray-200">
                    <th className="text-left text-xs font-semibold text-gray-600 uppercase px-4 py-2">Topic</th>
                    <th className="text-center text-xs font-semibold text-gray-600 uppercase px-4 py-3">Impact</th>
                    <th className="text-center text-xs font-semibold text-gray-600 uppercase px-4 py-3">Financial</th>
                    <th className="text-center text-xs font-semibold text-gray-600 uppercase px-4 py-3">Composite</th>
                    <th className="text-left text-xs font-semibold text-gray-600 uppercase px-4 py-3">ESRS</th>
                    <th className="text-center text-xs font-semibold text-gray-600 uppercase px-4 py-3">Decision</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {disclosureRows.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-gray-400 text-sm">
                        No scored topics available.
                      </td>
                    </tr>
                  ) : (
                    disclosureRows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-2 font-medium text-[#0F2F4A]">{row.topicLabel}</td>
                        <td className="px-4 py-3 text-center">
                          <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#0B8F72]/10 text-[#0B8F72] text-[11px] font-bold">
                            {row.impactScore}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#0F2F4A]/10 text-[#0F2F4A] text-[11px] font-bold">
                            {row.financialScore}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="text-sm font-semibold text-[#0F2F4A]">{row.composite}</span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {row.esrsReferences.length === 0 ? (
                              <span className="text-gray-400 text-xs">—</span>
                            ) : (
                              row.esrsReferences.map((ref) => (
                                <span key={ref} className="bg-blue-50 text-blue-700 text-[10px] font-medium px-1.5 py-0.5 rounded">
                                  {ref}
                                </span>
                              ))
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          {row.isDisclosure ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-full px-2.5 py-0.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                              Disclosure Required
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-gray-600 bg-gray-100 border border-gray-200 rounded-full px-2.5 py-0.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
                              Internal Monitoring
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Board Sign-Off / Approval */}
          {!isApproved ? (
            <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-3">
              <h2 className="text-sm font-semibold text-[#0F2F4A]">Board Sign-Off</h2>
              <p className="text-xs text-gray-500">
                Lock all assessment data and generate an immutable audit trail. This action cannot be undone
                without administrator privileges.
              </p>
              <div className="bg-amber-50 border border-amber-200 rounded-md p-2 text-xs text-amber-700">
                By approving, you confirm that the materiality assessment is complete, thresholds have been
                reviewed, and the data reflects the organisation&apos;s current understanding of its sustainability
                risks and impacts.
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setActiveTab("matrix")}
                  className="border border-gray-300 text-gray-700 rounded-lg px-4 py-1.5 text-xs font-medium hover:bg-gray-50 transition-colors"
                >
                  Back
                </button>
                <button
                  onClick={handleSignOff}
                  disabled={finalizeDisabled}
                  className="bg-[#0F2F4A] text-white rounded-lg px-6 py-1.5 text-xs font-medium hover:bg-[#0F2F4A]/90 disabled:opacity-50 transition-colors"
                >
                  {signingOff ? "Finalising..." : "Finalize & Approve"}
                </button>
              </div>
              {requiresThresholdJustification(impactThreshold) && !impactJustification.trim() && (
                <p className="text-xs text-red-600 mt-1">Justification required for Impact threshold deviation.</p>
              )}
              {requiresThresholdJustification(financialThreshold) && !financialJustification.trim() && (
                <p className="text-xs text-red-600 mt-1">Justification required for Financial threshold deviation.</p>
              )}
            </div>
          ) : (
            <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-3">
              <h2 className="text-sm font-semibold text-[#0F2F4A]">Approval Record</h2>
              <div className="bg-green-50 border border-green-200 rounded-lg p-3 space-y-2">
                <div className="flex items-center gap-2 mb-2">
                  <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="text-green-700 font-semibold text-xs">Assessment Approved &amp; Locked</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-green-600/70 text-xs uppercase tracking-wider">Approved By</p>
                    <p className="text-green-700 font-medium">{signOff.signedBy}</p>
                  </div>
                  <div>
                    <p className="text-green-600/70 text-xs uppercase tracking-wider">Approval Date</p>
                    <p className="text-green-700 font-medium">{new Date(signOff.signedAt).toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-green-600/70 text-xs uppercase tracking-wider">Impact Threshold</p>
                    <p className="text-green-700 font-medium">{impactThreshold} / 25</p>
                  </div>
                  <div>
                    <p className="text-green-600/70 text-xs uppercase tracking-wider">Financial Threshold</p>
                    <p className="text-green-700 font-medium">{financialThreshold} / 25</p>
                  </div>
                </div>
              </div>
              <p className="text-xs text-gray-500">
                This assessment has been finalised and locked. No further edits are permitted without administrator privileges.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
