"use client";

import { useState, useMemo, useEffect } from "react";
import { useCompany } from "@/context/CompanyContext";
import { buildEfMetadata } from "@/lib/ghg/ef-metadata";
import type { EfMetadata } from "@/lib/ghg/ef-metadata";
import type { AgriculturalTier, AnimalType, AmendmentType, ClimateRegion, ManureSystem, LandUseType, Tier4Category } from "@/lib/ghg/agricultural-emissions";
import { calculateAgriculturalEmissions } from "@/lib/ghg/agricultural-emissions";
import DetailsStep from "./steps/DetailsStep";
import TierSelection from "./steps/TierSelection";
import EntryStep from "./steps/EntryStep";
import ResultStep from "./steps/ResultStep";

type Step = "details" | "tier" | "entry" | "result";
type Props = { onComplete: () => void; onCancel: () => void; onClose?: () => void; onSaved?: () => void; editRecord?: any | null };

const n = (v: any) => Number(v);

export default function AgriculturalEmissionsGateway({ onComplete, onCancel, onClose, onSaved, editRecord }: Props) {
  const { company } = useCompany();
  const isEditing = !!editRecord;
  const [step, setStep] = useState<Step>(isEditing ? "entry" : "details");
  const [result, setResult] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  const [label, setLabel] = useState("");
  const [financialYear, setFinancialYear] = useState("FY2026");
  const [monthsActive, setMonthsActive] = useState(12);
  const [tier, setTier] = useState<AgriculturalTier | "">("");

  const [t1ActivityDate, setT1ActivityDate] = useState("");
  const [t1MeasuredCO2e, setT1MeasuredCO2e] = useState(0);
  const [t1EvidenceUrl, setT1EvidenceUrl] = useState("");

  const [t2LAnimalType, setT2LAnimalType] = useState<AnimalType>("DAIRY_CATTLE");
  const [t2LHeadCount, setT2LHeadCount] = useState(0);
  const [t2LClimateRegion, setT2LClimateRegion] = useState<ClimateRegion>("TEMPERATE");
  const [t2LManureSystem, setT2LManureSystem] = useState<ManureSystem>("PASTURE");

  const [t2CAmendmentType, setT2CAmendmentType] = useState<AmendmentType>("SYNTHETIC_NITROGEN");
  const [t2CAppliedMassKg, setT2CAppliedMassKg] = useState(0);
  const [t2CNitrogenFraction, setT2CNitrogenFraction] = useState(0);

  const [t3LandUseType, setT3LandUseType] = useState<LandUseType>("CROPLAND");
  const [t3Hectares, setT3Hectares] = useState(0);
  const [t3ClimateRegion, setT3ClimateRegion] = useState<ClimateRegion>("TEMPERATE");

  const [t4SpendAmount, setT4SpendAmount] = useState(0);
  const [t4Currency, setT4Currency] = useState("USD");
  const [t4Category, setT4Category] = useState<Tier4Category>("LIVESTOCK");
  const [t4AnimalType, setT4AnimalType] = useState<AnimalType>("DAIRY_CATTLE");
  const [t4AmendmentType, setT4AmendmentType] = useState<AmendmentType>("SYNTHETIC_NITROGEN");
  const [t4ClimateRegion, setT4ClimateRegion] = useState<ClimateRegion>("TEMPERATE");
  const [t4ManureSystem, setT4ManureSystem] = useState<ManureSystem>("PASTURE");

  const [efMetadata, setEfMetadata] = useState<EfMetadata>(buildEfMetadata({}));

  const efOverrides = useMemo(() => {
    if (efMetadata.efSource !== "CUSTOM" && efMetadata.efValue > 0) {
      return { [efMetadata.efCategory]: efMetadata.efValue };
    }
    return undefined;
  }, [efMetadata]);

  useEffect(() => {
    if (!editRecord) return;
    const snap = editRecord.inputSnapshot || editRecord;
    setLabel(snap.label || editRecord.label || "");
    setFinancialYear(snap.financialYear || editRecord.financialYear || "FY2026");
    setMonthsActive(snap.monthsActive ?? editRecord.monthsActive ?? 12);
    setTier(snap.tier || editRecord.tier || "");

    if (snap.tier1 || editRecord.tierBreakdown?.tier1) {
      const t1 = snap.tier1 || editRecord.tierBreakdown?.tier1 || {};
      setT1ActivityDate(t1.activityDate || "");
      setT1MeasuredCO2e(t1.measuredCO2e ?? 0);
      setT1EvidenceUrl(t1.evidenceUrl || "");
    }
    if (snap.tier2Livestock || editRecord.tierBreakdown?.tier2Livestock) {
      const t2l = snap.tier2Livestock || editRecord.tierBreakdown?.tier2Livestock || {};
      setT2LAnimalType(t2l.animalType || "DAIRY_CATTLE");
      setT2LHeadCount(t2l.headCount ?? 0);
      setT2LClimateRegion(t2l.climateRegion || "TEMPERATE");
      setT2LManureSystem(t2l.manureSystem || "PASTURE");
    }
    if (snap.tier2Crop || editRecord.tierBreakdown?.tier2Crop) {
      const t2c = snap.tier2Crop || editRecord.tierBreakdown?.tier2Crop || {};
      setT2CAmendmentType(t2c.amendmentType || "SYNTHETIC_NITROGEN");
      setT2CAppliedMassKg(t2c.appliedMassKg ?? 0);
      setT2CNitrogenFraction(t2c.nitrogenFraction ?? 0);
    }
    if (snap.tier3 || editRecord.tierBreakdown?.tier3) {
      const t3 = snap.tier3 || editRecord.tierBreakdown?.tier3 || {};
      setT3LandUseType(t3.landUseType || "CROPLAND");
      setT3Hectares(t3.hectares ?? 0);
      setT3ClimateRegion(t3.climateRegion || "TEMPERATE");
    }
    if (snap.tier4 || editRecord.tierBreakdown?.tier4) {
      const t4 = snap.tier4 || editRecord.tierBreakdown?.tier4 || {};
      setT4SpendAmount(t4.spendAmount ?? 0);
      setT4Currency(t4.currency || "USD");
      setT4Category(t4.category || "LIVESTOCK");
      setT4AnimalType(t4.animalType || "DAIRY_CATTLE");
      setT4AmendmentType(t4.amendmentType || "SYNTHETIC_NITROGEN");
      setT4ClimateRegion(t4.climateRegion || "TEMPERATE");
      setT4ManureSystem(t4.manureSystem || "PASTURE");
    }

    const persistedEf = editRecord.efMetadata;
    if (persistedEf) {
      setEfMetadata(buildEfMetadata(persistedEf));
    }
  }, [editRecord]);

  const previewInput = useMemo(() => {
    if (step !== "entry" || !tier) return null;
    const base: any = { tier, monthsActive: n(monthsActive), efOverrides };
    if (tier === "TIER_1") base.tier1 = { activityDate: t1ActivityDate, measuredCO2e: n(t1MeasuredCO2e), evidenceUrl: t1EvidenceUrl };
    if (tier === "TIER_2_LIVESTOCK") base.tier2Livestock = { animalType: t2LAnimalType, headCount: n(t2LHeadCount), climateRegion: t2LClimateRegion, manureSystem: t2LManureSystem };
    if (tier === "TIER_2_CROP") base.tier2Crop = { amendmentType: t2CAmendmentType, appliedMassKg: n(t2CAppliedMassKg), nitrogenFraction: n(t2CNitrogenFraction) };
    if (tier === "TIER_3") base.tier3 = { landUseType: t3LandUseType, hectares: n(t3Hectares), climateRegion: t3ClimateRegion };
    if (tier === "TIER_4") base.tier4 = { spendAmount: n(t4SpendAmount), currency: t4Currency, category: t4Category, animalType: t4AnimalType, amendmentType: t4AmendmentType, climateRegion: t4ClimateRegion, manureSystem: t4ManureSystem };
    return base;
  }, [step, tier, monthsActive, t1ActivityDate, t1MeasuredCO2e, t1EvidenceUrl, t2LAnimalType, t2LHeadCount, t2LClimateRegion, t2LManureSystem, t2CAmendmentType, t2CAppliedMassKg, t2CNitrogenFraction, t3LandUseType, t3Hectares, t3ClimateRegion, t4SpendAmount, t4Currency, t4Category, t4AnimalType, t4AmendmentType, t4ClimateRegion, t4ManureSystem, efOverrides]);

  const [previewResult, setPreviewResult] = useState<any>(null);

  useEffect(() => {
    if (!previewInput) { setPreviewResult(null); return; }
    let cancelled = false;
    calculateAgriculturalEmissions(previewInput).then((res) => {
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
    if (tier === "TIER_1") return `Direct measurement: ${n(t1MeasuredCO2e)} tCO₂e = ${total.toFixed(4)} tCO₂e`;
    if (tier === "TIER_2_LIVESTOCK") {
      const enteric = tb.entericCO2e ?? 0;
      const manure = tb.manureCO2e ?? 0;
      return `${n(t2LHeadCount)} heads: enteric ${enteric.toFixed(4)} + manure ${manure.toFixed(4)} = ${total.toFixed(4)} tCO₂e`;
    }
    if (tier === "TIER_2_CROP") return `${n(t2CAppliedMassKg)} kg × ${n(t2CNitrogenFraction)}% N × EF / 1000 = ${total.toFixed(4)} tCO₂e`;
    if (tier === "TIER_3") return `${n(t3Hectares)} ha × ${(tb.landFactor ?? 0).toFixed(4)} tCO₂e/ha = ${total.toFixed(4)} tCO₂e`;
    if (tier === "TIER_4") return `$${n(t4SpendAmount)} ÷ market price → est. activity × EF = ${total.toFixed(4)} tCO₂e (high uncertainty)`;
    return "";
  }, [tier, previewResult, t1MeasuredCO2e, t2LHeadCount, t2CAppliedMassKg, t2CNitrogenFraction, t3Hectares, t4SpendAmount]);

  const resetForm = () => {
    setStep("details");
    setResult(null);
    setLabel("");
    setFinancialYear("FY2026");
    setMonthsActive(12);
    setTier("");
    setT1ActivityDate("");
    setT1MeasuredCO2e(0);
    setT1EvidenceUrl("");
    setT2LAnimalType("DAIRY_CATTLE");
    setT2LHeadCount(0);
    setT2LClimateRegion("TEMPERATE");
    setT2LManureSystem("PASTURE");
    setT2CAmendmentType("SYNTHETIC_NITROGEN");
    setT2CAppliedMassKg(0);
    setT2CNitrogenFraction(0);
    setT3LandUseType("CROPLAND");
    setT3Hectares(0);
    setT3ClimateRegion("TEMPERATE");
    setT4SpendAmount(0);
    setT4Currency("USD");
    setT4Category("LIVESTOCK");
    setT4AnimalType("DAIRY_CATTLE");
    setT4AmendmentType("SYNTHETIC_NITROGEN");
    setT4ClimateRegion("TEMPERATE");
    setT4ManureSystem("PASTURE");
    setEfMetadata(buildEfMetadata({}));
  };

  const buildBody = () => {
    const body: any = {
      company,
      userEmail: "",
      financialYear,
      label,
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
    if (tier === "TIER_1") body.tier1 = { activityDate: t1ActivityDate, measuredCO2e: n(t1MeasuredCO2e), evidenceUrl: t1EvidenceUrl };
    else if (tier === "TIER_2_LIVESTOCK") body.tier2Livestock = { animalType: t2LAnimalType, headCount: n(t2LHeadCount), climateRegion: t2LClimateRegion, manureSystem: t2LManureSystem };
    else if (tier === "TIER_2_CROP") body.tier2Crop = { amendmentType: t2CAmendmentType, appliedMassKg: n(t2CAppliedMassKg), nitrogenFraction: n(t2CNitrogenFraction) };
    else if (tier === "TIER_3") body.tier3 = { landUseType: t3LandUseType, hectares: n(t3Hectares), climateRegion: t3ClimateRegion };
    else if (tier === "TIER_4") body.tier4 = { spendAmount: n(t4SpendAmount), currency: t4Currency, category: t4Category, animalType: t4AnimalType, amendmentType: t4AmendmentType, climateRegion: t4ClimateRegion, manureSystem: t4ManureSystem };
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
          const res = await fetch(`/api/ghg/agricultural-emissions?${params}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          data = await res.json();
        } else {
          const res = await fetch(`/api/ghg/agricultural-emissions/${editRecord._id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          data = await res.json();
        }
      } else {
        const res = await fetch(`/api/ghg/agricultural-emissions?${params}`, {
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
        const res = await fetch(`/api/ghg/agricultural-emissions/${editRecord._id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        data = await res.json();
      } else {
        const res = await fetch(`/api/ghg/agricultural-emissions?${params}`, {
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
    setTier(v as AgriculturalTier);
    setStep("entry");
  };

  if (step === "details") {
    return (
      <DetailsStep
        label={label} onLabelChange={setLabel}
        financialYear={financialYear} onFinancialYearChange={setFinancialYear}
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
        saving={saving}
        efMetadata={efMetadata}
        onEfMetadataChange={setEfMetadata}
        onSaveDraft={handleSaveDraft}
        previewResult={previewResult}
        formula={formula}
        tier1Props={{
          activityDate: t1ActivityDate, onActivityDateChange: setT1ActivityDate,
          measuredCO2e: t1MeasuredCO2e, onMeasuredCO2eChange: setT1MeasuredCO2e,
          evidenceUrl: t1EvidenceUrl, onEvidenceUrlChange: setT1EvidenceUrl,
        }}
        tier2LivestockProps={{
          animalType: t2LAnimalType, onAnimalTypeChange: setT2LAnimalType,
          headCount: t2LHeadCount, onHeadCountChange: setT2LHeadCount,
          climateRegion: t2LClimateRegion, onClimateRegionChange: setT2LClimateRegion,
          manureSystem: t2LManureSystem, onManureSystemChange: setT2LManureSystem,
        }}
        tier2CropProps={{
          amendmentType: t2CAmendmentType, onAmendmentTypeChange: setT2CAmendmentType,
          appliedMassKg: t2CAppliedMassKg, onAppliedMassKgChange: setT2CAppliedMassKg,
          nitrogenFraction: t2CNitrogenFraction, onNitrogenFractionChange: setT2CNitrogenFraction,
        }}
        tier3Props={{
          landUseType: t3LandUseType, onLandUseTypeChange: setT3LandUseType,
          hectares: t3Hectares, onHectaresChange: setT3Hectares,
          climateRegion: t3ClimateRegion, onClimateRegionChange: setT3ClimateRegion,
        }}
        tier4Props={{
          spendAmount: t4SpendAmount, onSpendAmountChange: setT4SpendAmount,
          currency: t4Currency, onCurrencyChange: setT4Currency,
          category: t4Category, onCategoryChange: setT4Category,
          animalType: t4AnimalType, onAnimalTypeChange: setT4AnimalType,
          amendmentType: t4AmendmentType, onAmendmentTypeChange: setT4AmendmentType,
          climateRegion: t4ClimateRegion, onClimateRegionChange: setT4ClimateRegion,
          manureSystem: t4ManureSystem, onManureSystemChange: setT4ManureSystem,
        }}
        onBack={() => setStep("tier")}
        monthsActive={monthsActive}
        onSave={handleSave}
      />
    );
  }

  if (step === "result" && result) {
    return <ResultStep result={result} onReset={resetForm} onComplete={onComplete} />;
  }

  return null;
}
