"use client";

import { useState, useMemo, useEffect } from "react";
import { useCompany } from "@/context/CompanyContext";
import type { ProcessSector, ProcessTier, GasType, MassUnit, GwpVersion } from "@/lib/ghg/process-emissions";
import { buildEfMetadata, type EfMetadata } from "@/lib/ghg/ef-metadata";
import { calculateProcessEmissions } from "@/lib/ghg/process-emissions";
import DetailsStep from "./steps/DetailsStep";
import TierSelection from "./steps/TierSelection";
import EntryStep from "./steps/EntryStep";
import ResultStep from "./steps/ResultStep";

type Step = "details" | "tier" | "entry" | "result";
type Props = {
  onComplete: () => void;
  onCancel: () => void;
  onClose?: () => void;
  onSaved?: () => void;
  editRecord?: any | null;
  defaultFinancialYear?: string;
};

const n = (v: any) => Number(v);

export default function ProcessEmissionsGateway({ onComplete, onCancel, onClose, onSaved, editRecord, defaultFinancialYear }: Props) {
  const { company } = useCompany();
  const isEditing = !!editRecord;
  const [step, setStep] = useState<Step>(isEditing ? "entry" : "details");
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
  const [sector, setSector] = useState<ProcessSector | null>(null);
  const [monthsActive, setMonthsActive] = useState(12);
  const [tier, setTier] = useState<ProcessTier | "">("");

  const [t1GasType, setT1GasType] = useState<GasType>("CO2");
  const [t1MeasuredMass, setT1MeasuredMass] = useState(0);
  const [t1MassUnit, setT1MassUnit] = useState<MassUnit>("KG");
  const [t1GwpVersion, setT1GwpVersion] = useState<GwpVersion>("AR5");

  const [t2MaterialType, setT2MaterialType] = useState("");
  const [t2InputWeightKg, setT2InputWeightKg] = useState(0);
  const [t2PurityFraction, setT2PurityFraction] = useState(1);
  const [t2FractionReacted, setT2FractionReacted] = useState(1);
  const [t2GasType, setT2GasType] = useState<GasType>("CO2");
  const [t2HasAbatement, setT2HasAbatement] = useState(false);
  const [t2AbatementEfficiency, setT2AbatementEfficiency] = useState(0);

  const [t3ProductType, setT3ProductType] = useState("");
  const [t3OutputWeightKg, setT3OutputWeightKg] = useState(0);
  const [t3GasType, setT3GasType] = useState<GasType>("CO2");
  const [t3HasAbatement, setT3HasAbatement] = useState(false);
  const [t3AbatementEfficiency, setT3AbatementEfficiency] = useState(0);

  const [t4MaterialType, setT4MaterialType] = useState("");
  const [t4FinancialSpend, setT4FinancialSpend] = useState(0);
  const [t4Currency, setT4Currency] = useState("USD");
  const [t4GasType, setT4GasType] = useState<GasType>("CO2");
  const [t4HasAbatement, setT4HasAbatement] = useState(false);
  const [t4AbatementEfficiency, setT4AbatementEfficiency] = useState(0);

  useEffect(() => {
    if (!editRecord) return;
    const snap = editRecord.inputSnapshot || editRecord;
    setLabel(snap.label || editRecord.label || "");
    setFinancialYear(snap.financialYear || editRecord.financialYear || "FY2026");
    setSector(snap.sector || editRecord.sector || null);
    setMonthsActive(snap.monthsActive ?? editRecord.monthsActive ?? 12);
    setTier(snap.tier || editRecord.tier || "");

    if (snap.tier1 || editRecord.tierBreakdown?.tier1) {
      const t1 = snap.tier1 || editRecord.tierBreakdown?.tier1 || {};
      setT1GasType(t1.gasType || "CO2");
      setT1MeasuredMass(t1.measuredMass ?? 0);
      setT1MassUnit(t1.massUnit || "KG");
      setT1GwpVersion(t1.gwpVersion || "AR5");
    }
    if (snap.tier2 || editRecord.tierBreakdown?.tier2) {
      const t2 = snap.tier2 || editRecord.tierBreakdown?.tier2 || {};
      setT2MaterialType(t2.materialType || "");
      setT2InputWeightKg(t2.inputWeightKg ?? 0);
      setT2PurityFraction(t2.purityFraction ?? 1);
      setT2FractionReacted(t2.fractionReacted ?? 1);
      setT2GasType(t2.gasType || "CO2");
      setT2HasAbatement(t2.hasAbatement ?? false);
      setT2AbatementEfficiency(t2.abatementEfficiency ?? 0);
    }
    if (snap.tier3 || editRecord.tierBreakdown?.tier3) {
      const t3 = snap.tier3 || editRecord.tierBreakdown?.tier3 || {};
      setT3ProductType(t3.productType || "");
      setT3OutputWeightKg(t3.outputWeightKg ?? 0);
      setT3GasType(t3.gasType || "CO2");
      setT3HasAbatement(t3.hasAbatement ?? false);
      setT3AbatementEfficiency(t3.abatementEfficiency ?? 0);
    }
    if (snap.tier4 || editRecord.tierBreakdown?.tier4) {
      const t4 = snap.tier4 || editRecord.tierBreakdown?.tier4 || {};
      setT4MaterialType(t4.materialType || "");
      setT4FinancialSpend(t4.financialSpend ?? 0);
      setT4Currency(t4.currency || "USD");
      setT4GasType(t4.gasType || "CO2");
      setT4HasAbatement(t4.hasAbatement ?? false);
      setT4AbatementEfficiency(t4.abatementEfficiency ?? 0);
    }

    const persistedEf = editRecord.efMetadata;
    if (persistedEf) {
      setEfMetadata(buildEfMetadata(persistedEf));
    }
  }, [editRecord]);

  const previewInput = useMemo(() => {
    if (step !== "entry" || !tier || !sector) return null;
    const base: any = { sector, tier, monthsActive: n(monthsActive), efOverrides, efMetadata };
    if (tier === "TIER_1") base.tier1 = { gasType: t1GasType, measuredMass: n(t1MeasuredMass), massUnit: t1MassUnit, gwpVersion: t1GwpVersion };
    if (tier === "TIER_2") base.tier2 = { materialType: t2MaterialType, inputWeightKg: n(t2InputWeightKg), purityFraction: n(t2PurityFraction), fractionReacted: n(t2FractionReacted), gasType: t2GasType, hasAbatement: t2HasAbatement, abatementEfficiency: n(t2AbatementEfficiency) };
    if (tier === "TIER_3") base.tier3 = { productType: t3ProductType, outputWeightKg: n(t3OutputWeightKg), gasType: t3GasType, hasAbatement: t3HasAbatement, abatementEfficiency: n(t3AbatementEfficiency) };
    if (tier === "TIER_4") base.tier4 = { materialType: t4MaterialType, financialSpend: n(t4FinancialSpend), currency: t4Currency, gasType: t4GasType, hasAbatement: t4HasAbatement, abatementEfficiency: n(t4AbatementEfficiency) };
    return base;
  }, [step, tier, sector, monthsActive, t1GasType, t1MeasuredMass, t1MassUnit, t1GwpVersion, t2MaterialType, t2InputWeightKg, t2PurityFraction, t2FractionReacted, t2GasType, t2HasAbatement, t2AbatementEfficiency, t3ProductType, t3OutputWeightKg, t3GasType, t3HasAbatement, t3AbatementEfficiency, t4MaterialType, t4FinancialSpend, t4Currency, t4GasType, t4HasAbatement, t4AbatementEfficiency, efOverrides, efMetadata]);

  const [previewResult, setPreviewResult] = useState<any>(null);

  useEffect(() => {
    if (!previewInput) { setPreviewResult(null); return; }
    let cancelled = false;
    calculateProcessEmissions(previewInput).then((res) => {
      if (!cancelled) setPreviewResult(res);
    }).catch(() => {
      if (!cancelled) setPreviewResult(null);
    });
    return () => { cancelled = true; };
  }, [previewInput]);

  const formula = useMemo(() => {
    if (!tier || !previewResult) return "";
    const tb = previewResult.tierBreakdown || {};
    const total = previewResult.scope1CO2e ?? 0;
    if (tier === "TIER_1") {
      const mass = n(t1MeasuredMass);
      const unit = t1MassUnit;
      const gwp = tb.gwpUsed ?? 1;
      return `${mass} ${unit} × ${gwp} GWP / 1000 = ${total.toFixed(4)} tCO₂e`;
    }
    if (tier === "TIER_2") {
      const input = n(t2InputWeightKg);
      const purity = n(t2PurityFraction);
      const reacted = n(t2FractionReacted);
      const mwr = tb.molecularWeightRatio ?? 1;
      const gwp = tb.gwpUsed ?? 1;
      const abatement = t2HasAbatement && n(t2AbatementEfficiency) > 0 ? ` × (1 - ${n(t2AbatementEfficiency) / 100})` : "";
      return `${input} kg × ${purity} purity × ${reacted} reacted × ${mwr} MWR × ${gwp} GWP${abatement} / 1000 = ${total.toFixed(4)} tCO₂e`;
    }
    if (tier === "TIER_3") {
      const output = n(t3OutputWeightKg);
      const factor = tb.industryFactor ?? 0;
      const gwp = tb.gwpUsed ?? 1;
      const abatement = t3HasAbatement && n(t3AbatementEfficiency) > 0 ? ` × (1 - ${n(t3AbatementEfficiency) / 100})` : "";
      return `${(output / 1000).toFixed(4)} tonnes × ${(factor / 1000).toFixed(6)} tCO₂e/t × ${gwp} GWP${abatement} = ${total.toFixed(4)} tCO₂e`;
    }
    if (tier === "TIER_4") {
      const spend = n(t4FinancialSpend);
      const gwp = tb.gwpUsed ?? 1;
      const abatement = t4HasAbatement && n(t4AbatementEfficiency) > 0 ? ` × (1 - ${n(t4AbatementEfficiency) / 100})` : "";
      return `$${spend} ÷ market price → est. weight${abatement} = ${total.toFixed(4)} tCO₂e`;
    }
    return "";
  }, [tier, previewResult, t1MeasuredMass, t1MassUnit, t2InputWeightKg, t2PurityFraction, t2FractionReacted, t2HasAbatement, t2AbatementEfficiency, t3OutputWeightKg, t3HasAbatement, t3AbatementEfficiency, t4FinancialSpend, t4HasAbatement, t4AbatementEfficiency]);

  const buildBody = () => {
    const body: any = {
      company,
      userEmail: "",
      financialYear,
      label,
      sector,
      tier,
      monthsActive: n(monthsActive),
      efOverrides,
      efMetadata: {
        efSource: efMetadata.efSource,
        efDatasetVersion: efMetadata.efDatasetVersion,
        efYear: efMetadata.efYear,
        efCitation: efMetadata.efCitation,
        efValue: efMetadata.efValue,
        efUnit: efMetadata.efUnit,
        efCategory: efMetadata.efCategory,
        isCustomOverride: efMetadata.isCustomOverride,
        customOverrideJustification: efMetadata.customOverrideJustification,
        noDataAvailable: efMetadata.noDataAvailable,
        highUncertainty: efMetadata.highUncertainty,
      },
    };
    if (tier === "TIER_1") body.tier1 = { gasType: t1GasType, measuredMass: n(t1MeasuredMass), massUnit: t1MassUnit, gwpVersion: t1GwpVersion };
    else if (tier === "TIER_2") body.tier2 = { materialType: t2MaterialType, inputWeightKg: n(t2InputWeightKg), purityFraction: n(t2PurityFraction), fractionReacted: n(t2FractionReacted), gasType: t2GasType, hasAbatement: t2HasAbatement, abatementEfficiency: n(t2AbatementEfficiency) };
    else if (tier === "TIER_3") body.tier3 = { productType: t3ProductType, outputWeightKg: n(t3OutputWeightKg), gasType: t3GasType, hasAbatement: t3HasAbatement, abatementEfficiency: n(t3AbatementEfficiency) };
    else if (tier === "TIER_4") body.tier4 = { materialType: t4MaterialType, financialSpend: n(t4FinancialSpend), currency: t4Currency, gasType: t4GasType, hasAbatement: t4HasAbatement, abatementEfficiency: n(t4AbatementEfficiency) };
    return body;
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const body = buildBody();
      const params = new URLSearchParams({ company: company || "", fy: financialYear });
      let data;

      if (isEditing && editRecord?._id) {
        if (editRecord.isDraft) {
          body.draftId = editRecord._id;
          const res = await fetch(`/api/ghg/process-emissions?${params}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          data = await res.json();
        } else {
          const res = await fetch(`/api/ghg/process-emissions/${editRecord._id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          data = await res.json();
        }
      } else {
        const res = await fetch(`/api/ghg/process-emissions?${params}`, {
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
      setResult(data.calculation);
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
      const body = buildBody();
      body.isDraft = true;
      const params = new URLSearchParams({ company: company || "", fy: financialYear });
      let data;

      if (isEditing && editRecord?._id) {
        const res = await fetch(`/api/ghg/process-emissions/${editRecord._id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        data = await res.json();
      } else {
        const res = await fetch(`/api/ghg/process-emissions?${params}`, {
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

  const onTierSelect = (v: any) => {
    setTier(v as ProcessTier);
    setStep("entry");
  };

  if (step === "details") {
    return (
      <DetailsStep
        label={label} onLabelChange={setLabel}
        financialYear={financialYear} onFinancialYearChange={setFinancialYear}
        sector={sector} onSectorChange={setSector}
        monthsActive={monthsActive} onMonthsActiveChange={setMonthsActive}
        onContinue={() => setStep("tier")}
        onCancel={onCancel}
      />
    );
  }

  if (step === "tier") {
    return <TierSelection tier={tier} onSelect={onTierSelect} onBack={() => setStep("details")} />;
  }

  if (step === "entry") {
    return (
      <EntryStep
        tier={tier}
        sector={sector || undefined}
        saving={saving}
        efMetadata={efMetadata}
        onEfMetadataChange={setEfMetadata}
        onSaveDraft={handleSaveDraft}
        previewResult={previewResult}
        formula={formula}
        tier1Props={{
          gasType: t1GasType, onGasTypeChange: setT1GasType,
          measuredMass: t1MeasuredMass, onMeasuredMassChange: setT1MeasuredMass,
          massUnit: t1MassUnit, onMassUnitChange: setT1MassUnit,
          gwpVersion: t1GwpVersion, onGwpVersionChange: setT1GwpVersion,
        }}
        tier2Props={{
          materialType: t2MaterialType, onMaterialTypeChange: setT2MaterialType,
          inputWeightKg: t2InputWeightKg, onInputWeightKgChange: setT2InputWeightKg,
          purityFraction: t2PurityFraction, onPurityFractionChange: setT2PurityFraction,
          fractionReacted: t2FractionReacted, onFractionReactedChange: setT2FractionReacted,
          gasType: t2GasType, onGasTypeChange: setT2GasType,
          hasAbatement: t2HasAbatement, onHasAbatementChange: setT2HasAbatement,
          abatementEfficiency: t2AbatementEfficiency, onAbatementEfficiencyChange: setT2AbatementEfficiency,
        }}
        tier3Props={{
          productType: t3ProductType, onProductTypeChange: setT3ProductType,
          outputWeightKg: t3OutputWeightKg, onOutputWeightKgChange: setT3OutputWeightKg,
          gasType: t3GasType, onGasTypeChange: setT3GasType,
          hasAbatement: t3HasAbatement, onHasAbatementChange: setT3HasAbatement,
          abatementEfficiency: t3AbatementEfficiency, onAbatementEfficiencyChange: setT3AbatementEfficiency,
        }}
        tier4Props={{
          materialType: t4MaterialType, onMaterialTypeChange: setT4MaterialType,
          financialSpend: t4FinancialSpend, onFinancialSpendChange: setT4FinancialSpend,
          currency: t4Currency, onCurrencyChange: setT4Currency,
          gasType: t4GasType, onGasTypeChange: setT4GasType,
          hasAbatement: t4HasAbatement, onHasAbatementChange: setT4HasAbatement,
          abatementEfficiency: t4AbatementEfficiency, onAbatementEfficiencyChange: setT4AbatementEfficiency,
        }}
        onBack={() => setStep("tier")}
        onSave={handleSave}
      />
    );
  }

  if (step === "result" && result) {
    return <ResultStep result={result} onReset={() => { setStep("details"); setResult(null); }} onComplete={onComplete} />;
  }

  return null;
}
