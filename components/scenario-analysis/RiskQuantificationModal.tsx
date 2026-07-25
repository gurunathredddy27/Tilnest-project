"use client";

import { useState, useEffect, useCallback } from "react";
import type {
  TransitionRisk,
  RiskQuantification,
  TimeHorizonLabel,
  TimeHorizonQuantification,
  Likelihood,
  Severity,
  TimeHorizon,
} from "@/lib/ghg/scenario-analysis/types";
import {
  LIKELIHOOD_OPTIONS,
  SEVERITY_OPTIONS,
  RISK_LEVEL_COLORS,
  EMPTY_HORIZON,
  computeRiskLevel,
  computeRiskScore,
  autoFillFromMatrix,
  getTimeHorizonLabel,
  getTimeHorizonYears,
  TRANSITION_RISK_CATEGORY_LABELS,
  TRANSITION_RISK_CATEGORY_COLORS,
} from "@/lib/ghg/scenario-analysis/constants";
import { X, ChevronDown, ChevronUp, AlertTriangle, Info } from "lucide-react";

type Props = {
  risk: TransitionRisk;
  existing?: RiskQuantification;
  timeHorizons?: TimeHorizon[];
  onSave: (quant: RiskQuantification) => void;
  onClose: () => void;
};

const HORIZON_ORDER: TimeHorizonLabel[] = ["SHORT", "MEDIUM", "LONG"];

type HorizonErrors = {
  likelihood?: string;
  severity?: string;
  impactAmount?: string;
  impactRange?: string;
  probability?: string;
  probabilityRange?: string;
};

type ValidationErrors = {
  SHORT?: HorizonErrors;
  MEDIUM?: HorizonErrors;
  LONG?: HorizonErrors;
};

function validateHorizon(h: TimeHorizonQuantification): HorizonErrors {
  const errors: HorizonErrors = {};
  if (!h.likelihood) errors.likelihood = "Required";
  if (!h.severity) errors.severity = "Required";

  if (h.impactMode === "EXACT") {
    if (h.exactAmount === "" || Number(h.exactAmount) <= 0) errors.impactAmount = "Enter a valid amount";
  } else {
    if (h.minAmount === "" || h.maxAmount === "") errors.impactRange = "Enter both min and max";
    else if (Number(h.minAmount) >= Number(h.maxAmount)) errors.impactRange = "Min must be less than max";
  }

  if (h.probabilityMode === "EXACT") {
    if (h.probabilityExact === "") errors.probability = "Enter a probability";
    else if (Number(h.probabilityExact) < 0 || Number(h.probabilityExact) > 100) errors.probability = "Must be 0–100%";
  } else {
    if (h.probabilityMin === "" || h.probabilityMax === "") errors.probabilityRange = "Enter both min and max";
    else if (Number(h.probabilityMin) >= Number(h.probabilityMax)) errors.probabilityRange = "Min must be less than max";
    else if (Number(h.probabilityMin) < 0 || Number(h.probabilityMax) > 100) errors.probabilityRange = "Values must be 0–100%";
  }

  return errors;
}

function HorizonSection({
  horizonKey,
  label,
  yearRange,
  data,
  onChange,
  expanded,
  onToggle,
  errors,
}: {
  horizonKey: TimeHorizonLabel;
  label: string;
  yearRange: string;
  data: TimeHorizonQuantification;
  onChange: (d: TimeHorizonQuantification) => void;
  expanded: boolean;
  onToggle: () => void;
  errors: HorizonErrors;
}) {
  const hasBoth = data.likelihood && data.severity;
  const riskLevel = hasBoth ? computeRiskLevel(data.likelihood as Likelihood, data.severity as Severity) : null;
  const rl = riskLevel ? RISK_LEVEL_COLORS[riskLevel] : null;
  const riskScore = hasBoth ? computeRiskScore(data.likelihood as Likelihood, data.severity as Severity) : null;
  const hasErrors = Object.keys(errors).length > 0;

  const handleLikelihoodChange = (val: Likelihood) => {
    const next = { ...data, likelihood: val };
    if (val && data.severity) {
      const suggestion = autoFillFromMatrix(val, data.severity as Severity);
      if (data.exactAmount === "" && data.minAmount === "") {
        next.impactMode = "EXACT";
        next.exactAmount = suggestion.impactExact;
        next.minAmount = "";
        next.maxAmount = "";
      }
      if (data.probabilityExact === "" && data.probabilityMin === "") {
        next.probabilityMode = "EXACT";
        next.probabilityExact = suggestion.probabilityExact;
        next.probabilityMin = "";
        next.probabilityMax = "";
      }
    }
    onChange(next);
  };

  const handleSeverityChange = (val: Severity) => {
    const next = { ...data, severity: val };
    if (data.likelihood && val) {
      const suggestion = autoFillFromMatrix(data.likelihood as Likelihood, val);
      if (data.exactAmount === "" && data.minAmount === "") {
        next.impactMode = "EXACT";
        next.exactAmount = suggestion.impactExact;
        next.minAmount = "";
        next.maxAmount = "";
      }
      if (data.probabilityExact === "" && data.probabilityMin === "") {
        next.probabilityMode = "EXACT";
        next.probabilityExact = suggestion.probabilityExact;
        next.probabilityMin = "";
        next.probabilityMax = "";
      }
    }
    onChange(next);
  };

  return (
    <div className="border rounded-xl overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between px-5 py-4 bg-gray-50 hover:bg-gray-100 transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-[#0f2f4a]">{label}</span>
          <span className="text-[10px] text-gray-400">{yearRange}</span>
          {rl && (
            <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium ${rl.bg} ${rl.text}`}>
              Risk: {rl.label}
            </span>
          )}
          {riskScore !== null && (
            <span className="text-[10px] text-gray-400">Score: {riskScore}/25</span>
          )}
          {!hasBoth && (
            <span className="text-[10px] text-gray-400 italic">Not assessed</span>
          )}
          {hasErrors && (
            <span className="text-[10px] text-red-500 font-medium">Has errors</span>
          )}
        </div>
        {expanded ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
      </button>

      {expanded && (
        <div className="p-5 space-y-5">
          {/* Likelihood */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-2">Likelihood</label>
            <select
              value={data.likelihood}
              onChange={(e) => handleLikelihoodChange(e.target.value as Likelihood)}
              className="w-full border rounded-lg px-3 py-2 text-sm text-black bg-white focus:outline-none focus:ring-1 focus:ring-[#007a5a]/30 focus:border-[#007a5a]"
            >
              <option value="">Select likelihood...</option>
              {LIKELIHOOD_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            {errors.likelihood && <p className="text-[10px] text-red-500 mt-1">{errors.likelihood}</p>}
          </div>

          {/* Severity */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-2">Severity</label>
            <select
              value={data.severity}
              onChange={(e) => handleSeverityChange(e.target.value as Severity)}
              className="w-full border rounded-lg px-3 py-2 text-sm text-black bg-white focus:outline-none focus:ring-1 focus:ring-[#007a5a]/30 focus:border-[#007a5a]"
            >
              <option value="">Select severity...</option>
              {SEVERITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            {errors.severity && <p className="text-[10px] text-red-500 mt-1">{errors.severity}</p>}
          </div>

          {/* Auto-fill info */}
          {data.likelihood && data.severity && data.exactAmount !== "" && (
            <div className="flex items-start gap-2 bg-blue-50 rounded-lg px-3 py-2 border border-blue-100">
              <Info size={14} className="text-blue-500 mt-0.5 shrink-0" />
              <p className="text-[10px] text-blue-700">
                Values auto-filled from Risk Matrix. You can override them manually below.
              </p>
            </div>
          )}

          {/* Financial Impact */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-2">Financial Impact (USD)</label>
            <div className="flex gap-4 mb-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name={`impactMode-${horizonKey}`}
                  checked={data.impactMode === "EXACT"}
                  onChange={() => onChange({ ...data, impactMode: "EXACT", minAmount: "", maxAmount: "" })}
                  className="accent-[#007a5a]"
                />
                <span className="text-xs text-gray-700">Exact Amount</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name={`impactMode-${horizonKey}`}
                  checked={data.impactMode === "RANGE"}
                  onChange={() => onChange({ ...data, impactMode: "RANGE", exactAmount: "" })}
                  className="accent-[#007a5a]"
                />
                <span className="text-xs text-gray-700">Range</span>
              </label>
            </div>

            {data.impactMode === "EXACT" ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-400">$</span>
                <input
                  type="number"
                  value={data.exactAmount}
                  onChange={(e) => onChange({ ...data, exactAmount: e.target.value === "" ? "" : Number(e.target.value) })}
                  placeholder="e.g. 500000"
                  min={0}
                  className="flex-1 border rounded-lg px-3 py-2 text-sm text-black placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-[#007a5a]/30 focus:border-[#007a5a]"
                />
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-400">$</span>
                <input
                  type="number"
                  value={data.minAmount}
                  onChange={(e) => onChange({ ...data, minAmount: e.target.value === "" ? "" : Number(e.target.value) })}
                  placeholder="Min"
                  min={0}
                  className="flex-1 border rounded-lg px-3 py-2 text-sm text-black placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-[#007a5a]/30 focus:border-[#007a5a]"
                />
                <span className="text-xs text-gray-400">to</span>
                <input
                  type="number"
                  value={data.maxAmount}
                  onChange={(e) => onChange({ ...data, maxAmount: e.target.value === "" ? "" : Number(e.target.value) })}
                  placeholder="Max"
                  min={0}
                  className="flex-1 border rounded-lg px-3 py-2 text-sm text-black placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-[#007a5a]/30 focus:border-[#007a5a]"
                />
              </div>
            )}
            {errors.impactAmount && <p className="text-[10px] text-red-500 mt-1">{errors.impactAmount}</p>}
            {errors.impactRange && <p className="text-[10px] text-red-500 mt-1">{errors.impactRange}</p>}
          </div>

          {/* Probability */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-2">Likelihood of the Risk Materialising</label>
            <div className="flex gap-4 mb-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name={`probMode-${horizonKey}`}
                  checked={data.probabilityMode === "EXACT"}
                  onChange={() => onChange({ ...data, probabilityMode: "EXACT", probabilityMin: "", probabilityMax: "" })}
                  className="accent-[#007a5a]"
                />
                <span className="text-xs text-gray-700">Exact %</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name={`probMode-${horizonKey}`}
                  checked={data.probabilityMode === "RANGE"}
                  onChange={() => onChange({ ...data, probabilityMode: "RANGE", probabilityExact: "" })}
                  className="accent-[#007a5a]"
                />
                <span className="text-xs text-gray-700">Range %</span>
              </label>
            </div>

            {data.probabilityMode === "EXACT" ? (
              <div className="flex items-center gap-2 max-w-xs">
                <input
                  type="number"
                  value={data.probabilityExact}
                  onChange={(e) => {
                    const v = e.target.value === "" ? "" : Math.min(100, Math.max(0, Number(e.target.value)));
                    onChange({ ...data, probabilityExact: v });
                  }}
                  placeholder="e.g. 60"
                  min={0}
                  max={100}
                  className="flex-1 border rounded-lg px-3 py-2 text-sm text-black placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-[#007a5a]/30 focus:border-[#007a5a]"
                />
                <span className="text-xs text-gray-400">%</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 max-w-sm">
                <input
                  type="number"
                  value={data.probabilityMin}
                  onChange={(e) => {
                    const v = e.target.value === "" ? "" : Math.min(100, Math.max(0, Number(e.target.value)));
                    onChange({ ...data, probabilityMin: v });
                  }}
                  placeholder="Min %"
                  min={0}
                  max={100}
                  className="flex-1 border rounded-lg px-3 py-2 text-sm text-black placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-[#007a5a]/30 focus:border-[#007a5a]"
                />
                <span className="text-xs text-gray-400">to</span>
                <input
                  type="number"
                  value={data.probabilityMax}
                  onChange={(e) => {
                    const v = e.target.value === "" ? "" : Math.min(100, Math.max(0, Number(e.target.value)));
                    onChange({ ...data, probabilityMax: v });
                  }}
                  placeholder="Max %"
                  min={0}
                  max={100}
                  className="flex-1 border rounded-lg px-3 py-2 text-sm text-black placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-[#007a5a]/30 focus:border-[#007a5a]"
                />
                <span className="text-xs text-gray-400">%</span>
              </div>
            )}
            {errors.probability && <p className="text-[10px] text-red-500 mt-1">{errors.probability}</p>}
            {errors.probabilityRange && <p className="text-[10px] text-red-500 mt-1">{errors.probabilityRange}</p>}
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-2">Notes</label>
            <textarea
              value={data.notes}
              onChange={(e) => onChange({ ...data, notes: e.target.value })}
              rows={2}
              placeholder="Optional commentary..."
              className="w-full border rounded-lg px-3 py-2 text-sm text-black placeholder:text-gray-400 resize-none focus:outline-none focus:ring-1 focus:ring-[#007a5a]/30 focus:border-[#007a5a]"
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default function RiskQuantificationModal({ risk, existing, timeHorizons, onSave, onClose }: Props) {
  const [horizons, setHorizons] = useState<Record<TimeHorizonLabel, TimeHorizonQuantification>>({
    SHORT: { ...EMPTY_HORIZON },
    MEDIUM: { ...EMPTY_HORIZON },
    LONG: { ...EMPTY_HORIZON },
  });
  const [expandedHorizon, setExpandedHorizon] = useState<TimeHorizonLabel>("SHORT");
  const [showErrors, setShowErrors] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    if (existing) {
      setHorizons(existing.horizons);
    }
  }, [existing]);

  const updateHorizon = useCallback((key: TimeHorizonLabel, data: TimeHorizonQuantification) => {
    setHorizons((prev) => ({ ...prev, [key]: data }));
  }, []);

  const errors: ValidationErrors = {
    SHORT: validateHorizon(horizons.SHORT),
    MEDIUM: validateHorizon(horizons.MEDIUM),
    LONG: validateHorizon(horizons.LONG),
  };

  const totalErrors = Object.values(errors).reduce((sum, h) => sum + Object.keys(h).length, 0);

  const handleSave = () => {
    if (totalErrors > 0) {
      setShowErrors(true);
      return;
    }
    const quant: RiskQuantification = {
      ...(existing || {}),
      company: risk.company,
      financialYear: risk.financialYear,
      riskId: risk.riskId,
      riskName: risk.name,
      category: risk.category,
      horizons,
      createdAt: existing?.createdAt || new Date(),
      updatedAt: new Date(),
    };
    onSave(quant);
  };

  const handleClose = () => {
    setIsClosing(true);
    setTimeout(onClose, 200);
  };

  const catColor = TRANSITION_RISK_CATEGORY_COLORS[risk.category];

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black/30 z-[9998] transition-opacity duration-200 ${isClosing ? "opacity-0" : "opacity-100"}`}
        onClick={handleClose}
      />

      {/* Drawer */}
      <div
        className={`fixed top-0 right-0 h-full w-full max-w-2xl bg-white z-[9999] shadow-2xl flex flex-col transition-transform duration-300 ease-out ${
          isClosing ? "translate-x-full" : "translate-x-0"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b shrink-0">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${catColor.bg} ${catColor.text}`}>
                {TRANSITION_RISK_CATEGORY_LABELS[risk.category]}
              </span>
              {risk.isCustom && (
                <span className="rounded-full px-1.5 py-0.5 text-[9px] font-medium bg-gray-100 text-gray-500">
                  Custom
                </span>
              )}
            </div>
            <h3 className="text-lg font-semibold text-[#0f2f4a] truncate">{risk.name}</h3>
            <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{risk.description}</p>
          </div>
          <button onClick={handleClose} className="text-gray-400 hover:text-gray-600 ml-3 shrink-0">
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {showErrors && totalErrors > 0 && (
            <div className="flex items-start gap-2 bg-red-50 rounded-lg px-4 py-3 border border-red-200">
              <AlertTriangle size={16} className="text-red-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-medium text-red-700">Please fix {totalErrors} validation error{totalErrors !== 1 ? "s" : ""} before saving.</p>
                <p className="text-[10px] text-red-500 mt-0.5">Expand each section to see specific errors.</p>
              </div>
            </div>
          )}

          {HORIZON_ORDER.map((hKey) => (
            <HorizonSection
              key={hKey}
              horizonKey={hKey}
              label={getTimeHorizonLabel(hKey, timeHorizons)}
              yearRange={getTimeHorizonYears(hKey, timeHorizons)}
              data={horizons[hKey]}
              onChange={(d) => updateHorizon(hKey, d)}
              expanded={expandedHorizon === hKey}
              onToggle={() => setExpandedHorizon(expandedHorizon === hKey ? ("" as TimeHorizonLabel) : hKey)}
              errors={showErrors ? (errors[hKey] ?? {}) : {}}
            />
          ))}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t bg-gray-50 shrink-0">
          <p className="text-[10px] text-gray-400">Assess each time horizon independently</p>
          <div className="flex gap-2">
            <button
              onClick={handleClose}
              className="border rounded-lg px-4 py-2 text-sm text-gray-600 hover:bg-white transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="bg-[#007a5a] text-white rounded-lg px-5 py-2 text-sm font-medium hover:bg-[#00694d] transition-colors"
            >
              Save Analysis
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
