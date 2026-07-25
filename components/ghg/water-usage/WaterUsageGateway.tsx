"use client";

import { useState, useMemo, useEffect } from "react";
import { useCompany } from "@/context/CompanyContext";
import type { WaterSource, WaterTier } from "@/lib/ghg/water-usage";
import { WATER_SOURCE_LABELS, TIER_LABELS, TIER_DESCRIPTIONS } from "@/lib/ghg/water-usage";
import { calculateWaterUsage } from "@/lib/ghg/water-usage";
import { buildEfMetadata, type EfMetadata } from "@/lib/ghg/ef-metadata";
import { ArrowLeft } from "lucide-react";

type Step = "source" | "tier" | "entry" | "result";
type Props = {
  onComplete: () => void;
  onCancel: () => void;
  onClose?: () => void;
  onSaved?: () => void;
  editRecord?: any | null;
  defaultFinancialYear?: string;
};

const n = (v: any) => Number(v);

export default function WaterUsageGateway({ onComplete, onCancel, onClose, onSaved, editRecord, defaultFinancialYear }: Props) {
  const { company } = useCompany();
  const isEditing = !!editRecord;
  const [step, setStep] = useState<Step>(isEditing ? "entry" : "source");
  const [result, setResult] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [efMetadata, setEfMetadata] = useState<EfMetadata>(buildEfMetadata({}));

  const efOverrides = useMemo(() => {
    if (efMetadata.efSource !== "CUSTOM" && efMetadata.efValue > 0) {
      return { [efMetadata.efCategory]: efMetadata.efValue };
    }
    return undefined;
  }, [efMetadata]);

  const [label, setLabel] = useState("");
  const [financialYear, setFinancialYear] = useState(defaultFinancialYear || "FY2026");
  const [source, setSource] = useState<WaterSource | "">("");
  const [monthsActive, setMonthsActive] = useState(12);
  const [tier, setTier] = useState<WaterTier | "">("");

  const [t1ProviderName, setT1ProviderName] = useState("");
  const [t1TotalVolume, setT1TotalVolume] = useState(0);
  const [t1ReportedCO2e, setT1ReportedCO2e] = useState(0);
  const [t1EvidenceUrl, setT1EvidenceUrl] = useState("");

  const [t2TotalVolume, setT2TotalVolume] = useState(0);
  const [t2Discharged, setT2Discharged] = useState(0);

  const [t3TotalSpend, setT3TotalSpend] = useState(0);
  const [t3Currency, setT3Currency] = useState("USD");
  const [t3Period, setT3Period] = useState(12);

  useEffect(() => {
    if (editRecord) {
      const snap = editRecord.inputSnapshot || editRecord;
      setLabel(snap.label || "");
      setFinancialYear(snap.financialYear || defaultFinancialYear || "FY2026");
      setSource(snap.source || "");
      setMonthsActive(snap.monthsActive || 12);
      setTier(snap.tier || "");
      setT1ProviderName(snap.tier1?.providerName || "");
      setT1TotalVolume(snap.tier1?.totalVolumeM3 || snap.totalVolumeM3 || 0);
      setT1ReportedCO2e(snap.tier1?.providerReportedCO2e || 0);
      setT1EvidenceUrl(snap.tier1?.evidenceUrl || "");
      setT2TotalVolume(snap.tier2?.totalVolumeM3 || snap.totalVolumeM3 || 0);
      setT2Discharged(snap.tier2?.waterDischargedM3 || 0);
      setT3TotalSpend(snap.tier3?.totalSpend || 0);
      setT3Currency(snap.tier3?.currency || "USD");
      setT3Period(snap.tier3?.spendPeriodMonths || 12);
    }
  }, [editRecord, defaultFinancialYear]);

  const previewResult = useMemo(async () => {
    if (step !== "entry" || !tier) return null;
    const body: any = { company: company, financialYear, tier, monthsActive, source, efOverrides };
    if (tier === "TIER_1") body.tier1 = { providerName: t1ProviderName, totalVolumeM3: n(t1TotalVolume), providerReportedCO2e: n(t1ReportedCO2e), evidenceUrl: t1EvidenceUrl };
    if (tier === "TIER_2") body.tier2 = { totalVolumeM3: n(t2TotalVolume), waterDischargedM3: n(t2Discharged) };
    if (tier === "TIER_3") body.tier3 = { totalSpend: n(t3TotalSpend), currency: t3Currency, spendPeriodMonths: n(t3Period) };
    try {
      const res = await calculateWaterUsage(body);
      return res;
    } catch {
      return null;
    }
  }, [step, tier, t1ProviderName, t1TotalVolume, t1ReportedCO2e, t1EvidenceUrl, t2TotalVolume, t2Discharged, t3TotalSpend, t3Currency, t3Period, source, efOverrides, company, financialYear, monthsActive]);
  const [preview, setPreview] = useState<any>(null);
  useEffect(() => { previewResult.then(setPreview); }, [previewResult]);

  const handleSave = async (isDraft = false) => {
    setSaving(true);
    const body: any = {
      _action: isDraft ? "save_draft" : undefined,
      company: company,
      financialYear,
      label: label || `${WATER_SOURCE_LABELS[source as WaterSource] || ""} - ${tier}`,
      source,
      tier,
      monthsActive,
      efMetadata,
      efOverrides,
      isDraft,
      inputSnapshot: { source, tier, monthsActive, t1ProviderName, t1TotalVolume, t1ReportedCO2e, t1EvidenceUrl, t2TotalVolume, t2Discharged, t3TotalSpend, t3Currency, t3Period, efOverrides, efMetadata },
    };
    if (tier === "TIER_1") body.tier1 = { providerName: t1ProviderName, totalVolumeM3: n(t1TotalVolume), providerReportedCO2e: n(t1ReportedCO2e), evidenceUrl: t1EvidenceUrl };
    if (tier === "TIER_2") body.tier2 = { totalVolumeM3: n(t2TotalVolume), waterDischargedM3: n(t2Discharged) };
    if (tier === "TIER_3") body.tier3 = { totalSpend: n(t3TotalSpend), currency: t3Currency, spendPeriodMonths: n(t3Period) };

    if (editRecord) {
      body.id = editRecord._id;
      if (isDraft && editRecord.isDraft) body.draftId = editRecord._id;
    }

    try {
      const res = await fetch("/api/ghg/water-usage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.success) {
        setResult(data.calculation);
        setStep("result");
        onSaved?.();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDraft = () => handleSave(true);

  const canProgress = (s: Step): boolean => {
    if (s === "source") return !!source;
    if (s === "tier") return !!tier;
    return true;
  };

  return (
    <div className="flex flex-col min-h-0">
      {/* Header */}
      <div className="flex items-center gap-3 px-6 py-4 border-b shrink-0">
        {isEditing && step !== "result" && (
          <button onClick={onCancel} className="p-1.5 hover:bg-gray-100 rounded-lg"><ArrowLeft size={18} /></button>
        )}
        <div>
          <h2 className="text-lg font-bold text-[#0f2f4a]">{isEditing ? "Edit Water Usage" : "Water Usage"}</h2>
          <p className="text-xs text-slate-500">{step === "source" ? "Select water source" : step === "tier" ? "Select calculation method" : step === "entry" ? "Enter water data" : "Results"}</p>
        </div>
      </div>

      {/* Steps */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {/* Step 1: Source */}
        {step === "source" && (
          <div>
            <label className="text-sm font-medium text-[#0f2f4a]">Water Source</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
              {(Object.entries(WATER_SOURCE_LABELS) as [WaterSource, string][]).map(([key, label]) => (
                <button key={key} onClick={() => { setSource(key); }} className={`p-3 rounded-xl border text-left transition ${source === key ? "border-blue-500 bg-blue-50 ring-1 ring-blue-500" : "border-gray-200 hover:border-gray-300 bg-white"}`}>
                  <div className="text-sm font-medium text-[#0f2f4a]">{label}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Tier */}
        {step === "tier" && (
          <div>
            <label className="text-sm font-medium text-[#0f2f4a]">Calculation Method</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-2">
              {(Object.entries(TIER_LABELS) as [WaterTier, string][]).map(([key, label]) => (
                <button key={key} onClick={() => { setTier(key); }} className={`p-4 rounded-xl border text-left transition ${tier === key ? "border-blue-500 bg-blue-50 ring-1 ring-blue-500" : "border-gray-200 hover:border-gray-300 bg-white"}`}>
                  <div className="text-sm font-semibold text-[#0f2f4a]">{label}</div>
                  <div className="text-xs text-slate-500 mt-1">{TIER_DESCRIPTIONS[key]}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 3: Entry */}
        {step === "entry" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-[#0f2f4a]">Label (optional)</label>
                <input value={label} onChange={e => setLabel(e.target.value)} placeholder="e.g. Sydney Office" className="input" />
              </div>
              <div>
                <label className="text-sm font-medium text-[#0f2f4a]">Months Active</label>
                <input type="number" value={monthsActive} onChange={e => setMonthsActive(Number(e.target.value))} min={1} max={12} className="input" />
              </div>
            </div>

            {tier === "TIER_1" && (
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-[#0f2f4a]">Tier 1 — Provider-Reported</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div><label className="text-xs text-slate-500">Provider Name</label><input value={t1ProviderName} onChange={e => setT1ProviderName(e.target.value)} placeholder="e.g. Sydney Water" className="input text-black placeholder:text-gray-500" /></div>
                  <div><label className="text-xs text-slate-500">Total Volume (m³)</label><input type="number" value={t1TotalVolume} onChange={e => setT1TotalVolume(Number(e.target.value))} className="input text-black" /></div>
                  <div><label className="text-xs text-slate-500">Provider-Reported CO₂e (t)</label><input type="number" value={t1ReportedCO2e} onChange={e => setT1ReportedCO2e(Number(e.target.value))} className="input text-black" /></div>
                  <div><label className="text-xs text-slate-500">Evidence URL</label><input value={t1EvidenceUrl} onChange={e => setT1EvidenceUrl(e.target.value)} placeholder="https://..." className="input text-black placeholder:text-gray-500" /></div>
                </div>
              </div>
            )}

            {tier === "TIER_2" && (
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-[#0f2f4a]">Tier 2 — Volume-Based</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div><label className="text-xs text-slate-500">Total Water Volume (m³)</label><input type="number" value={t2TotalVolume} onChange={e => setT2TotalVolume(Number(e.target.value))} className="input text-black" /></div>
                  <div><label className="text-xs text-slate-500">Volume Discharged to Sewer (m³)</label><input type="number" value={t2Discharged} onChange={e => setT2Discharged(Number(e.target.value))} className="input text-black" placeholder="Defaults to 80% of supply" /></div>
                </div>
                {preview && (
                  <div className="bg-gray-50 rounded-xl p-4 text-sm space-y-1">
                    <div className="flex justify-between"><span>Supply emissions:</span><span className="font-medium">{preview.tierBreakdown?.supply?.toFixed(4) || "—"} tCO₂e</span></div>
                    <div className="flex justify-between"><span>Treatment emissions:</span><span className="font-medium">{preview.tierBreakdown?.treatment?.toFixed(4) || "—"} tCO₂e</span></div>
                    <div className="flex justify-between border-t pt-1 font-semibold"><span>Total:</span><span>{preview.scope3CO2e?.toFixed(4) || "0"} tCO₂e</span></div>
                  </div>
                )}
              </div>
            )}

            {tier === "TIER_3" && (
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-[#0f2f4a]">Tier 3 — Spend-Based</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div><label className="text-xs text-slate-500">Total Water Spend</label><input type="number" value={t3TotalSpend} onChange={e => setT3TotalSpend(Number(e.target.value))} className="input text-black" /></div>
                  <div>
                    <label className="text-xs text-slate-500">Currency</label>
                    <select value={t3Currency} onChange={e => setT3Currency(e.target.value)} className="input text-black"><option value="USD">USD</option><option value="EUR">EUR</option><option value="GBP">GBP</option><option value="AUD">AUD</option><option value="JPY">JPY</option></select>
                  </div>
                  <div><label className="text-xs text-slate-500">Spend Period (months)</label><input type="number" value={t3Period} onChange={e => setT3Period(Number(e.target.value))} min={1} max={12} className="input text-black" /></div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 4: Result */}
        {step === "result" && result && (
          <div className="space-y-4">
            <div className="bg-green-50 border border-green-200 rounded-xl p-4">
              <p className="text-sm font-semibold text-green-800">Entry Saved</p>
              <p className="text-xs text-green-600 mt-1">Water usage record has been saved successfully.</p>
            </div>
            <div className="bg-white border rounded-xl p-4 space-y-2">
              <h3 className="text-sm font-semibold text-[#0f2f4a]">Calculation Result</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><span className="text-slate-500">Source:</span><span className="ml-2 font-medium">{WATER_SOURCE_LABELS[source as WaterSource] || source}</span></div>
                <div><span className="text-slate-500">Tier:</span><span className="ml-2 font-medium">{TIER_LABELS[tier as WaterTier] || tier}</span></div>
                <div><span className="text-slate-500">Volume:</span><span className="ml-2 font-medium">{result.totalVolumeM3?.toFixed(1) || "—"} m³</span></div>
                <div><span className="text-slate-500">Scope 3 CO₂e:</span><span className="ml-2 font-medium">{result.scope3CO2e?.toFixed(4) || "0"} t</span></div>
              </div>
              {result.tierBreakdown && (
                <div className="border-t pt-2 mt-2">
                  <h4 className="text-xs font-medium text-slate-500 mb-1">Breakdown</h4>
                  {Object.entries(result.tierBreakdown).filter(([_, v]) => (v as number) > 0).map(([k, v]) => (
                    <div key={k} className="flex justify-between text-xs"><span className="text-slate-500">{k}</span><span>{(v as number).toFixed(4)} tCO₂e</span></div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between px-6 py-4 border-t shrink-0 bg-white">
        <div>
          {step !== "source" && step !== "result" && (
            <button onClick={() => setStep(step === "tier" ? "source" : "tier")} className="text-sm text-slate-500 hover:text-[#0f2f4a]">← Back</button>
          )}
        </div>
        <div className="flex gap-2">
          {step === "source" && <button onClick={() => canProgress("source") && setStep("tier")} disabled={!canProgress("source")} className="btn-primary">Next</button>}
          {step === "tier" && <button onClick={() => canProgress("tier") && setStep("entry")} disabled={!canProgress("tier")} className="btn-primary">Next</button>}
          {step === "entry" && (
            <>
              <button onClick={handleSaveDraft} disabled={saving} className="btn-secondary">Save as Draft</button>
              <button onClick={() => handleSave(false)} disabled={saving} className="btn-primary">{saving ? "Saving..." : isEditing ? "Update" : "Save Entry"}</button>
            </>
          )}
          {step === "result" && <button onClick={() => { setStep("source"); setResult(null); }} className="btn-primary">Add Another</button>}
        </div>
      </div>
    </div>
  );
}