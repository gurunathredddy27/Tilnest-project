"use client";

import { useState, useMemo } from "react";
import { useCompany } from "@/context/CompanyContext";
import { calculateSolution } from "@/lib/transition/solutions";
import type { SolutionCalculationResult, SolutionSource } from "@/lib/transition/solutions";
import CatalogStep from "./steps/CatalogStep";
import DetailsStep from "./steps/DetailsStep";
import EntryStep from "./steps/EntryStep";
import ResultStep from "./steps/ResultStep";

type Step = "catalog" | "details" | "entry" | "result";

type Props = {
  onComplete: () => void;
  onCancel: () => void;
  onClose?: () => void;
  editRecord?: any | null;
  defaultFinancialYear?: string;
};

export default function SolutionsGateway({ onComplete, onCancel, onClose, editRecord, defaultFinancialYear }: Props) {
  const { company } = useCompany();
  const isEditing = !!editRecord;
  const [step, setStep] = useState<Step>(isEditing ? "entry" : "catalog");
  const [result, setResult] = useState<SolutionCalculationResult | null>(null);
  const [saving, setSaving] = useState(false);

  const [label, setLabel] = useState("");
  const [financialYear, setFinancialYear] = useState(defaultFinancialYear || "FY2026");
  const [monthsActive, setMonthsActive] = useState(12);

  const [selectedSolution, setSelectedSolution] = useState<any>(null);
  const [adoptionUnits, setAdoptionUnits] = useState(0);

  useMemo(() => {
    if (!editRecord) return;
    const snap = editRecord.inputSnapshot || editRecord;
    setLabel(snap.label || editRecord.label || "");
    setFinancialYear(snap.financialYear || editRecord.financialYear || "FY2026");
    setMonthsActive(snap.monthsActive ?? editRecord.monthsActive ?? 12);
    setAdoptionUnits(snap.adoptionUnits ?? editRecord.adoptionUnits ?? 0);
    setSelectedSolution({
      solutionName: snap.solutionName || editRecord.solutionName || "",
      source: snap.source || editRecord.source || "PROJECT_DRAWDOWN",
      sector: snap.sector || editRecord.sector || "",
      cluster: snap.cluster || editRecord.cluster || "",
      adoptionUnit: snap.adoptionUnit || editRecord.adoptionUnit || "",
      effectivenessTCO2ePerUnit: snap.effectivenessTCO2ePerUnit ?? editRecord.effectivenessTCO2ePerUnit ?? null,
      effectivenessUnit: snap.effectivenessUnit || editRecord.effectivenessUnit || "tCO₂e/yr",
      costUsdPerTCO2e: snap.costUsdPerTCO2e ?? editRecord.costUsdPerTCO2e ?? null,
      classification: snap.classification || editRecord.classification || "COMING_SOON",
    });
  }, [editRecord]);

  const previewText = useMemo(() => {
    if (!selectedSolution || !adoptionUnits) return null;
    const eff = selectedSolution.effectivenessTCO2ePerUnit;
    if (eff == null) return "No effectiveness factor available — result will be marked as high uncertainty.";
    const annual = adoptionUnits * eff;
    const total = annual * (monthsActive / 12);
    return `${adoptionUnits.toLocaleString()} ${selectedSolution.adoptionUnit || "units"} × ${eff.toLocaleString()} tCO₂e/yr = ${annual.toFixed(2)} tCO₂e/yr (${total.toFixed(2)} tCO₂e over ${monthsActive} mo)`;
  }, [selectedSolution, adoptionUnits, monthsActive]);

  const buildBody = () => {
    if (!selectedSolution) return null;
    return {
      company,
      userEmail: "",
      financialYear,
      label,
      source: selectedSolution.source,
      solutionName: selectedSolution.solutionName,
      adoptionUnits,
      monthsActive,
      sector: selectedSolution.sector,
    };
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const baseBody = buildBody();
      if (!baseBody) return;
      const params = new URLSearchParams({ company: company || "", fy: financialYear });

      const calcResult = await calculateSolution(baseBody);

      let data;
      const body: Record<string, any> = { ...baseBody };
      if (isEditing && editRecord?._id) {
        body.id = editRecord._id;
        const res = await fetch(`/api/transition/solutions/${editRecord._id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        data = await res.json();
      } else {
        const res = await fetch(`/api/ghg/solutions?${params}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        data = await res.json();
      }

      if (!data.success) {
        alert("Save failed: " + (data.message || "Unknown error"));
        return;
      }
      if (isEditing) {
        onComplete?.();
        onClose?.();
        return;
      }
      setResult(calcResult);
      setStep("result");
    } catch (err) {
      alert("Save failed: " + String(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDraft = async () => {
    setSaving(true);
    try {
      const baseBody = buildBody();
      if (!baseBody) return;
      const params = new URLSearchParams({ company: company || "", fy: financialYear });
      const body: Record<string, any> = { ...baseBody, isDraft: true };

      let data;
      if (isEditing && editRecord?._id) {
        const res = await fetch(`/api/transition/solutions/${editRecord._id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        data = await res.json();
      } else {
        const res = await fetch(`/api/ghg/solutions?${params}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        data = await res.json();
      }

      if (!data.success) {
        alert("Draft save failed: " + (data.message || "Unknown error"));
        return;
      }
      onComplete?.();
      onClose?.();
    } catch (err) {
      alert("Draft save failed: " + String(err));
    } finally {
      setSaving(false);
    }
  };

  const onSelectSolution = (sol: any) => {
    setSelectedSolution(sol);
    setStep("details");
  };

  if (step === "catalog") {
    return <CatalogStep onSelect={onSelectSolution} onBack={onCancel} />;
  }

  if (step === "details") {
    return (
      <DetailsStep
        label={label} onLabelChange={setLabel}
        financialYear={financialYear} onFinancialYearChange={setFinancialYear}
        monthsActive={monthsActive} onMonthsActiveChange={setMonthsActive}
        onContinue={() => setStep("entry")}
        onBack={() => setStep("catalog")}
      />
    );
  }

  if (step === "entry") {
    if (!selectedSolution) return null;
    return (
      <EntryStep
        solutionName={selectedSolution.solutionName}
        sector={selectedSolution.sector}
        cluster={selectedSolution.cluster}
        adoptionUnit={selectedSolution.adoptionUnit}
        effectivenessTCO2ePerUnit={selectedSolution.effectivenessTCO2ePerUnit}
        effectivenessUnit={selectedSolution.effectivenessUnit}
        costUsdPerTCO2e={selectedSolution.costUsdPerTCO2e}
        adoptionUnits={adoptionUnits}
        onAdoptionUnitsChange={setAdoptionUnits}
        saving={saving}
        previewResult={previewText}
        onSave={handleSave}
        onSaveDraft={handleSaveDraft}
        onBack={() => setStep("details")}
      />
    );
  }

  if (step === "result" && result) {
    return <ResultStep result={result} onReset={() => { setStep("catalog"); setResult(null); }} onComplete={onComplete} />;
  }

  return null;
}
