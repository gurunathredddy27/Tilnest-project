"use client";

import { useState, useMemo, useEffect } from "react";
import { useCompany } from "@/context/CompanyContext";
import type {
  WasteModule, WasteCategory, TreatmentMethod, TransportMode,
  SolidTier, WastewaterTier, TreatmentType, EffluentType,
} from "@/lib/ghg/wasteEngine";
import { calculateWaste, type WasteInput } from "@/lib/ghg/wasteEngine";
import { buildEfMetadata, type EfMetadata } from "@/lib/ghg/ef-metadata";
import EmissionFactorBlock from "@/components/ghg/shared/EmissionFactorBlock";
import DataExceptions from "@/components/ghg/shared/DataExceptions";
import LiveCalcPreview from "@/components/ghg/shared/LiveCalcPreview";
import GatewayFooter from "@/components/ghg/shared/GatewayFooter";

type Step = "gate" | "details" | "tier" | "entry" | "result";

type Props = { onComplete: () => void; onCancel: () => void; onClose?: () => void; onSaved?: () => void; defaultFinancialYear?: string; editRecord?: any | null };

const WASTE_CATEGORIES: { value: WasteCategory; label: string }[] = [
  { value: "GENERAL_WASTE", label: "General Waste" },
  { value: "RECYCLING", label: "Recycling" },
  { value: "ORGANICS", label: "Organics" },
  { value: "E_WASTE", label: "E-Waste" },
  { value: "HAZARDOUS", label: "Hazardous" },
  { value: "OTHER", label: "Other" },
];

const TREATMENT_OPTIONS: { value: TreatmentMethod; label: string }[] = [
  { value: "LANDFILL", label: "Landfill" },
  { value: "RECYCLED", label: "Recycled" },
  { value: "COMPOSTED", label: "Composted" },
  { value: "INCINERATED_NO_ENERGY", label: "Incinerated (No Energy Recovery)" },
  { value: "INCINERATED_WITH_ENERGY", label: "Incinerated (With Energy Recovery)" },
  { value: "REUSED", label: "Reused" },
];

const TRANSPORT_MODE_OPTIONS: { value: TransportMode; label: string }[] = [
  { value: "ROAD", label: "Road" },
  { value: "RAIL", label: "Rail" },
  { value: "WATER", label: "Water" },
];

const CURRENCY_OPTIONS = ["USD", "EUR", "GBP", "JPY", "CHF", "INR", "SGD", "AED", "BRL", "CAD"];

const n = (v: any) => Number(v);

export default function WasteGateway({ onComplete, onCancel, onClose, onSaved, defaultFinancialYear, editRecord }: Props) {
  const { company } = useCompany();
  const isEditing = !!editRecord;
  const [step, setStep] = useState<Step>(isEditing ? "entry" : "gate");
  const [result, setResult] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [efMetadata, setEfMetadata] = useState<EfMetadata>(buildEfMetadata({}));

  const efOverrides = useMemo(() => {
    if (efMetadata.efSource !== "CUSTOM" && efMetadata.efValue > 0) {
      return { [efMetadata.efCategory]: efMetadata.efValue };
    }
    return undefined;
  }, [efMetadata]);

  // Populate form from editRecord
  useEffect(() => {
    if (!editRecord) return;
    const snapshot = editRecord.inputSnapshot || editRecord;
    setWasteModule(snapshot.module || null);
    setLabel(snapshot.label || "");
    setFinancialYear(snapshot.financialYear || defaultFinancialYear || "FY2026");
    setMonthsActive(snapshot.monthsActive ?? 12);

    const isSW = snapshot.module === "SOLID_WASTE";
    if (isSW) {
      setSolidTier(snapshot.tier || "");
      const t1 = snapshot.tier1 || {};
      setS1CollectionPeriod(t1.collectionPeriod || "");
      setS1ProviderName(t1.providerName || "");
      setS1ProviderCO2e(t1.providerReportedCO2e ?? 0);
      setS1BiogenicCO2(t1.providerReportedBiogenicCO2 ?? 0);
      setS1MethodologyUrl(t1.methodologyUrl || "");

      const t2a = snapshot.tier2a || {};
      setS2aCategory(t2a.wasteCategory || "GENERAL_WASTE");
      setS2aWeight(t2a.weightKg ?? 0);
      setS2aTreatment(t2a.treatmentMethod || "LANDFILL");
      setS2aDistance(t2a.transportDistanceKm ?? 50);
      setS2aMode(t2a.transportMode || "ROAD");

      const t2b = snapshot.tier2b || {};
      setS2bCategory(t2b.wasteCategory || "GENERAL_WASTE");
      setS2bVolume(t2b.binVolumeLiters ?? 0);
      setS2bBins(t2b.numberOfBins ?? 1);
      setS2bFrequency(t2b.collectionFrequencyPerYear ?? 52);
      setS2bPercentFull(t2b.averagePercentFull ?? 100);
      setS2bTreatment(t2b.treatmentMethod || "LANDFILL");
      setS2bDistance(t2b.transportDistanceKm ?? 50);
      setS2bMode(t2b.transportMode || "ROAD");

      const t3 = snapshot.tier3 || {};
      setS3Spend(t3.spendAmount ?? 0);
      setS3Currency(t3.currency || "USD");
      setS3Period(t3.collectionPeriod || "");
    } else {
      setWwTier(snapshot.tier || "");
      const t1 = snapshot.tier1 || {};
      setWw1Period(t1.collectionPeriod || "");
      setWw1Provider(t1.providerName || "");
      setWw1CO2e(t1.providerReportedCO2e ?? 0);
      setWw1EvidenceUrl(t1.evidenceUrl || "");

      const t2 = snapshot.tier2 || {};
      setWw2Volume(t2.volumeKL ?? 0);
      setWw2TreatmentType(t2.treatmentType || "MUNICIPAL");
      setWw2EffluentType(t2.effluentType || "STANDARD_SEWAGE");
      setWw2Cod(t2.codMgPerLiter ?? 0);

      const t3 = snapshot.tier3 || {};
      setWw3Spend(t3.spendAmount ?? 0);
      setWw3Currency(t3.currency || "USD");
      setWw3Period(t3.collectionPeriod || "");
    }

    const persistedEf = editRecord.efMetadata || snapshot.efMetadata;
    if (persistedEf) {
      setEfMetadata(buildEfMetadata(persistedEf));
    }
  }, [editRecord]);

  const [wasteModule, setWasteModule] = useState<WasteModule | null>(null);
  const [label, setLabel] = useState("");
  const [financialYear, setFinancialYear] = useState(defaultFinancialYear || "FY2026");
  const [monthsActive, setMonthsActive] = useState(12);

  const [solidTier, setSolidTier] = useState<SolidTier | "">("");
  const [wwTier, setWwTier] = useState<WastewaterTier | "">("");

  // Solid Tier 1
  const [s1CollectionPeriod, setS1CollectionPeriod] = useState("");
  const [s1ProviderName, setS1ProviderName] = useState("");
  const [s1ProviderCO2e, setS1ProviderCO2e] = useState(0);
  const [s1BiogenicCO2, setS1BiogenicCO2] = useState(0);
  const [s1MethodologyUrl, setS1MethodologyUrl] = useState("");

  // Solid Tier 2A
  const [s2aCategory, setS2aCategory] = useState<WasteCategory>("GENERAL_WASTE");
  const [s2aWeight, setS2aWeight] = useState(0);
  const [s2aTreatment, setS2aTreatment] = useState<TreatmentMethod>("LANDFILL");
  const [s2aDistance, setS2aDistance] = useState(50);
  const [s2aMode, setS2aMode] = useState<TransportMode>("ROAD");

  // Solid Tier 2B
  const [s2bCategory, setS2bCategory] = useState<WasteCategory>("GENERAL_WASTE");
  const [s2bVolume, setS2bVolume] = useState(0);
  const [s2bBins, setS2bBins] = useState(1);
  const [s2bFrequency, setS2bFrequency] = useState(52);
  const [s2bPercentFull, setS2bPercentFull] = useState(100);
  const [s2bTreatment, setS2bTreatment] = useState<TreatmentMethod>("LANDFILL");
  const [s2bDistance, setS2bDistance] = useState(50);
  const [s2bMode, setS2bMode] = useState<TransportMode>("ROAD");

  // Solid Tier 3
  const [s3Spend, setS3Spend] = useState(0);
  const [s3Currency, setS3Currency] = useState("USD");
  const [s3Period, setS3Period] = useState("");

  // Wastewater Tier 1
  const [ww1Period, setWw1Period] = useState("");
  const [ww1Provider, setWw1Provider] = useState("");
  const [ww1CO2e, setWw1CO2e] = useState(0);
  const [ww1EvidenceUrl, setWw1EvidenceUrl] = useState("");

  // Wastewater Tier 2
  const [ww2Volume, setWw2Volume] = useState(0);
  const [ww2TreatmentType, setWw2TreatmentType] = useState<TreatmentType>("MUNICIPAL");
  const [ww2EffluentType, setWw2EffluentType] = useState<EffluentType>("STANDARD_SEWAGE");
  const [ww2Cod, setWw2Cod] = useState(0);

  // Wastewater Tier 3
  const [ww3Spend, setWw3Spend] = useState(0);
  const [ww3Currency, setWw3Currency] = useState("USD");
  const [ww3Period, setWw3Period] = useState("");

  const resetForm = () => {
    setStep("gate");
    setResult(null);
    setWasteModule(null);
    setLabel("");
    setFinancialYear("FY2026");
    setMonthsActive(12);
    setSolidTier("");
    setWwTier("");
    setS1CollectionPeriod("");
    setS1ProviderName("");
    setS1ProviderCO2e(0);
    setS1BiogenicCO2(0);
    setS1MethodologyUrl("");
    setS2aCategory("GENERAL_WASTE");
    setS2aWeight(0);
    setS2aTreatment("LANDFILL");
    setS2aDistance(50);
    setS2aMode("ROAD");
    setS2bCategory("GENERAL_WASTE");
    setS2bVolume(0);
    setS2bBins(1);
    setS2bFrequency(52);
    setS2bPercentFull(100);
    setS2bTreatment("LANDFILL");
    setS2bDistance(50);
    setS2bMode("ROAD");
    setS3Spend(0);
    setS3Currency("USD");
    setS3Period("");
    setWw1Period("");
    setWw1Provider("");
    setWw1CO2e(0);
    setWw1EvidenceUrl("");
    setWw2Volume(0);
    setWw2TreatmentType("MUNICIPAL");
    setWw2EffluentType("STANDARD_SEWAGE");
    setWw2Cod(0);
    setWw3Spend(0);
    setWw3Currency("USD");
    setWw3Period("");
  };

  const previewInput = useMemo(() => {
    if (step !== "entry") return null;
    const isSW = wasteModule === "SOLID_WASTE";
    const tier = isSW ? solidTier : wwTier;
    const tierNum = tier?.replace("TIER_", "T");
    const input: any = { module: wasteModule, tier, monthsActive: n(monthsActive), efOverrides };
    if (isSW && solidTier === "TIER_1") {
      input.tier1 = { collectionPeriod: s1CollectionPeriod, providerName: s1ProviderName, providerReportedCO2e: n(s1ProviderCO2e), providerReportedBiogenicCO2: n(s1BiogenicCO2), methodologyUrl: s1MethodologyUrl };
    }
    if (isSW && solidTier === "TIER_2A") {
      input.tier2a = { wasteCategory: s2aCategory, weightKg: n(s2aWeight), treatmentMethod: s2aTreatment, transportDistanceKm: n(s2aDistance), transportMode: s2aMode };
    }
    if (isSW && solidTier === "TIER_2B") {
      input.tier2b = { wasteCategory: s2bCategory, binVolumeLiters: n(s2bVolume), numberOfBins: n(s2bBins), collectionFrequencyPerYear: n(s2bFrequency), averagePercentFull: n(s2bPercentFull), treatmentMethod: s2bTreatment, transportDistanceKm: n(s2bDistance), transportMode: s2bMode };
    }
    if (isSW && solidTier === "TIER_3") {
      input.tier3 = { spendAmount: n(s3Spend), currency: s3Currency, collectionPeriod: s3Period };
    }
    if (!isSW && wwTier === "TIER_1") {
      input.tier1 = { collectionPeriod: ww1Period, providerName: ww1Provider, providerReportedCO2e: n(ww1CO2e), evidenceUrl: ww1EvidenceUrl };
    }
    if (!isSW && wwTier === "TIER_2") {
      input.tier2 = { volumeKL: n(ww2Volume), treatmentType: ww2TreatmentType, effluentType: ww2EffluentType, codMgPerLiter: ww2EffluentType === "INDUSTRIAL_TRADE_WASTE" ? n(ww2Cod) : undefined };
    }
    if (!isSW && wwTier === "TIER_3") {
      input.tier3 = { spendAmount: n(ww3Spend), currency: ww3Currency, collectionPeriod: ww3Period };
    }
    return input;
  }, [step, wasteModule, solidTier, wwTier, monthsActive, s1CollectionPeriod, s1ProviderName, s1ProviderCO2e, s1BiogenicCO2, s1MethodologyUrl, s2aWeight, s2aCategory, s2aTreatment, s2aDistance, s2aMode, s2bVolume, s2bBins, s2bFrequency, s2bPercentFull, s2bCategory, s2bTreatment, s2bDistance, s2bMode, s3Spend, s3Currency, s3Period, ww1Period, ww1Provider, ww1CO2e, ww1EvidenceUrl, ww2Volume, ww2TreatmentType, ww2EffluentType, ww2Cod, ww3Spend, ww3Currency, ww3Period, efOverrides]);

  const efCategory = useMemo(() => {
    const isSW = wasteModule === "SOLID_WASTE";
    if (isSW) return "TREATMENT" as const;
    return "WASTEWATER" as const;
  }, [wasteModule]);

  const [previewResult, setPreviewResult] = useState<any>(null);

  useEffect(() => {
    if (step === "entry" && previewInput) {
      calculateWaste(previewInput as WasteInput).then(setPreviewResult);
    } else {
      setPreviewResult(null);
    }
  }, [previewInput, step]);

  const formula = useMemo(() => {
    const isSW = wasteModule === "SOLID_WASTE";
    const total = previewResult?.scope3CO2e ?? 0;
    if (!previewResult) return "Fill in data to see calculation";
    if (isSW) {
      if (solidTier === "TIER_1") {
        return `Provider reported: ${n(s1ProviderCO2e).toLocaleString("en-US")} tCO₂e (scope 3) + ${n(s1BiogenicCO2).toLocaleString("en-US")} tCO₂ biogenic = ${total.toFixed(4)} tCO₂e`;
      }
      if (solidTier === "TIER_2A") {
        const kg = n(s2aWeight);
        const km = n(s2aDistance);
        const transport = previewResult?.transportEmissions ?? 0;
        const disposal = previewResult?.disposalEmissions ?? 0;
        return `${kg} kg × ${km} km freight = ${transport.toFixed(4)} + ${kg} kg × treatment = ${disposal.toFixed(4)} = ${total.toFixed(4)} tCO₂e`;
      }
      if (solidTier === "TIER_2B") {
        const transport = previewResult?.transportEmissions ?? 0;
        const disposal = previewResult?.disposalEmissions ?? 0;
        return `${n(s2bVolume)} L × ${n(s2bBins)} bins × ${n(s2bFrequency)}/yr × ${n(s2bPercentFull)}% full → est. weight → transport ${transport.toFixed(4)} + treatment ${disposal.toFixed(4)} = ${total.toFixed(4)} tCO₂e`;
      }
      if (solidTier === "TIER_3") {
        return `$${n(s3Spend)} × EEIO factor = ${total.toFixed(4)} tCO₂e`;
      }
    } else {
      if (wwTier === "TIER_1") {
        return `Provider reported: ${n(ww1CO2e).toLocaleString("en-US")} tCO₂e = ${total.toFixed(4)} tCO₂e`;
      }
      if (wwTier === "TIER_2") {
        const v = n(ww2Volume);
        return `${v} kL × treatment EF = ${total.toFixed(4)} tCO₂e`;
      }
      if (wwTier === "TIER_3") {
        return `$${n(ww3Spend)} × EEIO factor = ${total.toFixed(4)} tCO₂e`;
      }
    }
    return "";
  }, [wasteModule, solidTier, wwTier, s1ProviderCO2e, s1BiogenicCO2, s2aWeight, s2aDistance, s2bVolume, s2bBins, s2bFrequency, s2bPercentFull, s3Spend, ww1CO2e, ww2Volume, ww3Spend, previewResult]);

  const handleSaveDraft = async () => {
    setSaving(true);
    setError("");
    try {
      const isSW = wasteModule === "SOLID_WASTE";
      const body: any = {
        ...(isEditing && editRecord?._id ? { id: editRecord._id } : {}),
        company, userEmail: "", financialYear, label,
        module: wasteModule, monthsActive: n(monthsActive),
        tier: isSW ? solidTier : wwTier,
        efMetadata, efOverrides, isDraft: true,
        inputSnapshot: {},
      };
      if (isSW && solidTier === "TIER_1") {
        body.tier1 = { collectionPeriod: s1CollectionPeriod, providerName: s1ProviderName, providerReportedCO2e: n(s1ProviderCO2e), providerReportedBiogenicCO2: n(s1BiogenicCO2), methodologyUrl: s1MethodologyUrl };
      }
      if (isSW && solidTier === "TIER_2A") {
        body.tier2a = { wasteCategory: s2aCategory, weightKg: n(s2aWeight), treatmentMethod: s2aTreatment, transportDistanceKm: n(s2aDistance), transportMode: s2aMode };
      }
      if (isSW && solidTier === "TIER_2B") {
        body.tier2b = { wasteCategory: s2bCategory, binVolumeLiters: n(s2bVolume), numberOfBins: n(s2bBins), collectionFrequencyPerYear: n(s2bFrequency), averagePercentFull: n(s2bPercentFull), treatmentMethod: s2bTreatment, transportDistanceKm: n(s2bDistance), transportMode: s2bMode };
      }
      if (isSW && solidTier === "TIER_3") {
        body.tier3 = { spendAmount: n(s3Spend), currency: s3Currency, collectionPeriod: s3Period };
      }
      if (!isSW && wwTier === "TIER_1") {
        body.tier1 = { collectionPeriod: ww1Period, providerName: ww1Provider, providerReportedCO2e: n(ww1CO2e), evidenceUrl: ww1EvidenceUrl };
      }
      if (!isSW && wwTier === "TIER_2") {
        body.tier2 = { volumeKL: n(ww2Volume), treatmentType: ww2TreatmentType, effluentType: ww2EffluentType, codMgPerLiter: ww2EffluentType === "INDUSTRIAL_TRADE_WASTE" ? n(ww2Cod) : undefined };
      }
      if (!isSW && wwTier === "TIER_3") {
        body.tier3 = { spendAmount: n(ww3Spend), currency: ww3Currency, collectionPeriod: ww3Period };
      }
      body.inputSnapshot = { ...body, inputSnapshot: undefined };
      const params = new URLSearchParams({ company: company || "", fy: financialYear });
      const res = await fetch(`/api/ghg/waste?${params}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json();
      if (!data.success) { setError(data.message || "Save failed"); return; }
      onComplete?.();
      onClose?.();
    } catch (err) { setError("Draft save error: " + String(err)); }
    finally { setSaving(false); }
  };

  const handleSave = async () => {
    setSaving(true);
    setError("");
    try {
      const isSW = wasteModule === "SOLID_WASTE";
      const body: any = {
        ...(isEditing && editRecord?._id ? { id: editRecord._id } : {}),
        company, userEmail: "", financialYear, label,
        module: wasteModule, monthsActive: n(monthsActive),
        tier: isSW ? solidTier : wwTier,
        efMetadata, efOverrides,
        inputSnapshot: {},
      };

      if (isSW) {
        if (solidTier === "TIER_1") {
          body.tier1 = {
            collectionPeriod: s1CollectionPeriod,
            providerName: s1ProviderName,
            providerReportedCO2e: n(s1ProviderCO2e),
            providerReportedBiogenicCO2: n(s1BiogenicCO2),
            methodologyUrl: s1MethodologyUrl,
          };
        }
        if (solidTier === "TIER_2A") {
          body.tier2a = {
            wasteCategory: s2aCategory,
            weightKg: n(s2aWeight),
            treatmentMethod: s2aTreatment,
            transportDistanceKm: n(s2aDistance),
            transportMode: s2aMode,
          };
        }
        if (solidTier === "TIER_2B") {
          body.tier2b = {
            wasteCategory: s2bCategory,
            binVolumeLiters: n(s2bVolume),
            numberOfBins: n(s2bBins),
            collectionFrequencyPerYear: n(s2bFrequency),
            averagePercentFull: n(s2bPercentFull),
            treatmentMethod: s2bTreatment,
            transportDistanceKm: n(s2bDistance),
            transportMode: s2bMode,
          };
        }
        if (solidTier === "TIER_3") {
          body.tier3 = {
            spendAmount: n(s3Spend),
            currency: s3Currency,
            collectionPeriod: s3Period,
          };
        }
      } else {
        if (wwTier === "TIER_1") {
          body.tier1 = {
            collectionPeriod: ww1Period,
            providerName: ww1Provider,
            providerReportedCO2e: n(ww1CO2e),
            evidenceUrl: ww1EvidenceUrl,
          };
        }
        if (wwTier === "TIER_2") {
          body.tier2 = {
            volumeKL: n(ww2Volume),
            treatmentType: ww2TreatmentType,
            effluentType: ww2EffluentType,
            codMgPerLiter: ww2EffluentType === "INDUSTRIAL_TRADE_WASTE" ? n(ww2Cod) : undefined,
          };
        }
        if (wwTier === "TIER_3") {
          body.tier3 = {
            spendAmount: n(ww3Spend),
            currency: ww3Currency,
            collectionPeriod: ww3Period,
          };
        }
      }

      body.inputSnapshot = { ...body, inputSnapshot: undefined };

      const params = new URLSearchParams({ company: company || "", fy: financialYear });
      const res = await fetch(`/api/ghg/waste?${params}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!data.success) {
        setError(data.message || "Save failed");
        return;
      }
      setResult(data.calculation);
      if (isEditing) {
        onComplete?.();
        onClose?.();
        return;
      }
      setStep("result");
    } catch (err) {
      setError("Save failed: " + String(err));
    } finally {
      setSaving(false);
    }
  };

  // ═══ Gate 1 — Waste Stream Gateway ═══
  if (step === "gate") {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
          <h2 className="mb-1 text-lg font-semibold text-[#0f2f4a]">Waste Stream Gateway</h2>
          <p className="mb-6 text-sm text-gray-500">What type of waste are you recording?</p>

          <div className="grid grid-cols-1 gap-4">
            <button
              onClick={() => setWasteModule("SOLID_WASTE")}
              className={`rounded-xl border-2 p-5 text-left transition hover:border-[#007a5a] hover:bg-green-50 ${wasteModule === "SOLID_WASTE" ? "border-[#007a5a] bg-green-50" : "border-gray-200"}`}
            >
              <span className="text-2xl">🗑</span>
              <span className="ml-2 block text-lg font-medium text-[#0f2f4a]">Solid Waste</span>
              <span className="text-sm text-gray-500">General garbage, recycling, organics, e-waste, and hazardous materials.</span>
            </button>
            <button
              onClick={() => setWasteModule("WASTEWATER")}
              className={`rounded-xl border-2 p-5 text-left transition hover:border-[#007a5a] hover:bg-green-50 ${wasteModule === "WASTEWATER" ? "border-[#007a5a] bg-green-50" : "border-gray-200"}`}
            >
              <span className="text-2xl">💧</span>
              <span className="ml-2 block text-lg font-medium text-[#0f2f4a]">Wastewater &amp; Effluent</span>
              <span className="text-sm text-gray-500">Sewage, trade waste, or greywater sent to a treatment facility.</span>
            </button>
          </div>

          <div className="mt-6 flex justify-between">
            <button onClick={onCancel} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600">Cancel</button>
            <button onClick={() => setStep("details")} disabled={!wasteModule}
              className="rounded-lg bg-[#007a5a] px-6 py-2 text-sm font-medium text-white hover:bg-[#00694e] disabled:opacity-50">
              Continue
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ═══ Details ═══
  if (step === "details") {
    const isSW = wasteModule === "SOLID_WASTE";
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
          <div className="mb-4">
            <span className="inline-block rounded bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
              {isSW ? "Solid Waste" : "Wastewater & Effluent"} — Scope 3, Cat 5
            </span>
          </div>

          <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Entry Label</label>
              <input type="text" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Office waste collection" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Financial Year</label>
              <select value={financialYear} onChange={(e) => setFinancialYear(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                <option>FY2026</option><option>FY2025</option><option>FY2027</option>
              </select>
            </div>
          </div>

          <div className="mb-6">
            <label className="mb-1 block text-xs font-medium text-gray-600">Months active in reporting year</label>
            <input type="number" min={1} max={12} value={monthsActive} onChange={(e) => setMonthsActive(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
            <p className="mt-1 text-xs text-gray-400">Proration factor: {(monthsActive / 12).toFixed(3)} — applied to Tier 2 and Tier 3 calculations.</p>
          </div>

          <div className="flex justify-between">
            <button onClick={() => setStep("gate")} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600">Back</button>
            <button onClick={() => setStep("tier")} className="rounded-lg bg-[#007a5a] px-6 py-2 text-sm font-medium text-white hover:bg-[#00694e]">Continue to Tier</button>
          </div>
        </div>
      </div>
    );
  }

  // ═══ Tier Selection ═══
  if (step === "tier") {
    const isSW = wasteModule === "SOLID_WASTE";
    return (
      <div className="mx-auto max-w-2xl">
        <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
          <div className="mb-4">
            <span className="inline-block rounded bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
              {isSW ? "Solid Waste" : "Wastewater & Effluent"} — Scope 3, Cat 5
            </span>
          </div>
          <h2 className="mb-1 text-lg font-semibold text-[#0f2f4a]">Select Calculation Tier</h2>
          <p className="mb-4 text-sm text-gray-500">Choose data quality for this waste entry.</p>
          <div className="space-y-3">
            {isSW ? (
              <>
                <TierButton
                  value="TIER_1" label="Tier 1 — Verified Provider Report"
                  desc="Provider-reported CO₂e and biogenic CO₂ with methodology evidence"
                  selected={solidTier} onSelect={(v) => { setSolidTier(v); setStep("entry"); }}
                />
                <TierButton
                  value="TIER_2A" label="Tier 2A — Weighbridge Data (Exact)"
                  desc="Actual weight-by-category with treatment method and transport distance"
                  selected={solidTier} onSelect={(v) => { setSolidTier(v); setStep("entry"); }}
                />
                <TierButton
                  value="TIER_2B" label="Tier 2B — Bin Capacity Estimate"
                  desc="Bin volume, frequency, and fill-percent converted to weight via density factors"
                  selected={solidTier} onSelect={(v) => { setSolidTier(v); setStep("entry"); }}
                />
                <TierButton
                  value="TIER_3" label="Tier 3 — Spend-Based"
                  desc="Waste collection spend deflated × EEIO factor (high uncertainty)"
                  selected={solidTier} onSelect={(v) => { setSolidTier(v); setStep("entry"); }}
                />
              </>
            ) : (
              <>
                <TierButton
                  value="TIER_1" label="Tier 1 — Verified Provider Report"
                  desc="Utility/provider-reported CO₂e with evidence URL"
                  selected={wwTier} onSelect={(v) => { setWwTier(v); setStep("entry"); }}
                />
                <TierButton
                  value="TIER_2" label="Tier 2 — Volume & Treatment"
                  desc="Volume × treatment EF or COD-based methane for industrial trade waste"
                  selected={wwTier} onSelect={(v) => { setWwTier(v); setStep("entry"); }}
                />
                <TierButton
                  value="TIER_3" label="Tier 3 — Spend-Based"
                  desc="Water & sewer spend deflated × EEIO factor (high uncertainty)"
                  selected={wwTier} onSelect={(v) => { setWwTier(v); setStep("entry"); }}
                />
              </>
            )}
          </div>
          <div className="mt-6 flex justify-between">
            <button onClick={() => setStep("details")} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600">Back</button>
          </div>
        </div>
      </div>
    );
  }

  // ═══ Entry Form ═══
  if (step === "entry") {
    const isSW = wasteModule === "SOLID_WASTE";

    return (
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col min-h-0">
        {/* Scrollable form area */}
        <div className="flex-1 overflow-y-auto min-h-0 space-y-4 pb-3">
          <button onClick={() => setStep("tier")} className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1 mb-2">← Back to tier selection</button>
            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-[#0f2f4a]">
                  {isEditing ? "Edit " : ""}{isSW ? "Solid Waste" : "Wastewater & Effluent"} — {isSW ? solidTier.replace("_", " ") : wwTier.replace("_", " ")}
                </h2>
                <span className="rounded bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">Scope 3, Cat 5</span>
              </div>

              {/* ─── SOLID TIER 1 ─── */}
              {isSW && solidTier === "TIER_1" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">Collection Period</label>
                      <input type="text" value={s1CollectionPeriod} onChange={(e) => setS1CollectionPeriod(e.target.value)} placeholder="e.g. Jan–Dec 2026" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black" />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">Provider Name</label>
                      <input type="text" value={s1ProviderName} onChange={(e) => setS1ProviderName(e.target.value)} placeholder="e.g. Waste Management Inc." className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black" />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">Provider Reported CO₂e (t)</label>
                      <input type="number" step="0.01" value={s1ProviderCO2e} onChange={(e) => setS1ProviderCO2e(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black" />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">Provider Reported Biogenic CO₂ (t)</label>
                      <input type="number" step="0.01" value={s1BiogenicCO2} onChange={(e) => setS1BiogenicCO2(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black" />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">Methodology URL</label>
                      <input type="text" value={s1MethodologyUrl} onChange={(e) => setS1MethodologyUrl(e.target.value)} placeholder="https://..." className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black" />
                    </div>
                  </div>
                  <div className="rounded-lg border border-green-200 bg-green-50 p-3">
                    <p className="text-xs text-green-700">Provider-reported CO₂e is logged directly to Scope 3.5. Biogenic CO₂ is tracked separately in the Outside of Scopes memo.</p>
                  </div>
                </div>
              )}

              {/* ─── SOLID TIER 2A ─── */}
              {isSW && solidTier === "TIER_2A" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">Waste Category</label>
                      <select value={s2aCategory} onChange={(e) => setS2aCategory(e.target.value as WasteCategory)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                        {WASTE_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">Weight (kg)</label>
                      <input type="number" value={s2aWeight} onChange={(e) => setS2aWeight(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black" />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">Treatment Method</label>
                      <select value={s2aTreatment} onChange={(e) => setS2aTreatment(e.target.value as TreatmentMethod)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                        {TREATMENT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">Transport Distance (km)</label>
                      <input type="number" value={s2aDistance} onChange={(e) => setS2aDistance(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black" />
                      <p className="mt-1 text-xs text-gray-400">If unknown, industry default is 50 km.</p>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">Transport Mode</label>
                      <select value={s2aMode} onChange={(e) => setS2aMode(e.target.value as TransportMode)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                        {TRANSPORT_MODE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="rounded-lg bg-blue-50 p-3">
                    <p className="text-xs text-blue-700">Transport: (kg/1000) × km × freight EF. Treatment: kg × treatment EF. If Recycled/Reused, treatment EF = 0 but transport is still calculated.</p>
                  </div>
                </div>
              )}

              {/* ─── SOLID TIER 2B ─── */}
              {isSW && solidTier === "TIER_2B" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">Waste Category</label>
                      <select value={s2bCategory} onChange={(e) => setS2bCategory(e.target.value as WasteCategory)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                        {WASTE_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">Bin Volume (Liters)</label>
                      <input type="number" value={s2bVolume} onChange={(e) => setS2bVolume(n(e.target.value))} placeholder="e.g. 240" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black" />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">Number of Bins</label>
                      <input type="number" value={s2bBins} onChange={(e) => setS2bBins(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black" />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">Collections per Year</label>
                      <input type="number" value={s2bFrequency} onChange={(e) => setS2bFrequency(n(e.target.value))} placeholder="e.g. 52 (weekly)" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black" />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">Average % Full</label>
                      <input type="number" min={0} max={100} value={s2bPercentFull} onChange={(e) => setS2bPercentFull(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black" />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">Treatment Method</label>
                      <select value={s2bTreatment} onChange={(e) => setS2bTreatment(e.target.value as TreatmentMethod)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                        {TREATMENT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">Transport Distance (km)</label>
                      <input type="number" value={s2bDistance} onChange={(e) => setS2bDistance(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black" />
                      <p className="mt-1 text-xs text-gray-400">Default 50 km if left at 0.</p>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">Transport Mode</label>
                      <select value={s2bMode} onChange={(e) => setS2bMode(e.target.value as TransportMode)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                        {TRANSPORT_MODE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="rounded-lg bg-blue-50 p-3">
                    <p className="text-xs text-blue-700">Estimated Weight = Volume × Bins × Frequency × %Full × Density Factor. Result feeds into the standard transport + treatment pipeline.</p>
                  </div>
                </div>
              )}

              {/* ─── SOLID TIER 3 ─── */}
              {isSW && solidTier === "TIER_3" && (
                <div className="space-y-4">
                  <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4 mb-4">
                    <p className="text-sm text-yellow-700">Spend-based calculation — high uncertainty. Default category: Waste Collection Services.</p>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">Spend Amount ($)</label>
                      <input type="number" step="0.01" value={s3Spend} onChange={(e) => setS3Spend(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black" />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">Currency</label>
                      <select value={s3Currency} onChange={(e) => setS3Currency(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                        {CURRENCY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">Collection Period</label>
                      <input type="text" value={s3Period} onChange={(e) => setS3Period(e.target.value)} placeholder="e.g. FY2026" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black" />
                    </div>
                  </div>
                </div>
              )}

              {/* ─── WASTEWATER TIER 1 ─── */}
              {!isSW && wwTier === "TIER_1" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">Collection Period</label>
                      <input type="text" value={ww1Period} onChange={(e) => setWw1Period(e.target.value)} placeholder="e.g. Jan–Dec 2026" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black" />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">Utility / Provider Name</label>
                      <input type="text" value={ww1Provider} onChange={(e) => setWw1Provider(e.target.value)} placeholder="e.g. City Water Utility" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black" />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">Provider Reported CO₂e (t)</label>
                      <input type="number" step="0.01" value={ww1CO2e} onChange={(e) => setWw1CO2e(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black" />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">Evidence URL</label>
                      <input type="text" value={ww1EvidenceUrl} onChange={(e) => setWw1EvidenceUrl(e.target.value)} placeholder="https://..." className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black" />
                    </div>
                  </div>
                  <div className="rounded-lg border border-green-200 bg-green-50 p-3">
                    <p className="text-xs text-green-700">Our water utility or treatment facility provided a specific carbon footprint report for processing our effluent.</p>
                  </div>
                </div>
              )}

              {/* ─── WASTEWATER TIER 2 ─── */}
              {!isSW && wwTier === "TIER_2" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">Wastewater Volume (kL)</label>
                      <input type="number" value={ww2Volume} onChange={(e) => setWw2Volume(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black" />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">Treatment Type</label>
                      <select value={ww2TreatmentType} onChange={(e) => setWw2TreatmentType(e.target.value as TreatmentType)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                        <option value="MUNICIPAL">Municipal</option>
                        <option value="ONSITE">On-Site</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Effluent Type</label>
                    <select value={ww2EffluentType} onChange={(e) => setWw2EffluentType(e.target.value as EffluentType)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                      <option value="STANDARD_SEWAGE">Standard Municipal Sewage</option>
                      <option value="INDUSTRIAL_TRADE_WASTE">Industrial Trade Waste</option>
                    </select>
                  </div>
                  {ww2EffluentType === "INDUSTRIAL_TRADE_WASTE" && (
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">COD (mg/L)</label>
                      <input type="number" value={ww2Cod} onChange={(e) => setWw2Cod(n(e.target.value))} placeholder="e.g. 500" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black" />
                      <p className="mt-1 text-xs text-gray-400">Chemical Oxygen Demand — used for methane emissions calculation.</p>
                    </div>
                  )}
                  <div className="rounded-lg bg-blue-50 p-3">
                    <p className="text-xs text-blue-700">Standard sewage: Volume × treatment EF. Industrial trade waste: Volume × COD × MCF × CH₄ potential × GWP.</p>
                  </div>
                </div>
              )}

              {/* ─── WASTEWATER TIER 3 ─── */}
              {!isSW && wwTier === "TIER_3" && (
                <div className="space-y-4">
                  <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4 mb-4">
                    <p className="text-sm text-yellow-700">Spend-based calculation — high uncertainty. Default category: Water &amp; Sewer Utilities.</p>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">Spend Amount ($)</label>
                      <input type="number" step="0.01" value={ww3Spend} onChange={(e) => setWw3Spend(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black" />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">Currency</label>
                      <select value={ww3Currency} onChange={(e) => setWw3Currency(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                        {CURRENCY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">Collection Period</label>
                      <input type="text" value={ww3Period} onChange={(e) => setWw3Period(e.target.value)} placeholder="e.g. FY2026" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black" />
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-6 space-y-4">
                <EmissionFactorBlock category={efCategory} value={efMetadata} onChange={setEfMetadata} />
                <DataExceptions value={efMetadata} onChange={setEfMetadata} />
              </div>

              {error && (
                <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>
              )}
            </div>
          </div>

        {/* Pinned bottom: preview + footer */}
        <div className="flex-shrink-0 border-t border-gray-200 bg-[#f7fafc] pt-3 pb-1">
          <LiveCalcPreview
            compact
            efMetadata={efMetadata}
            inputs={(() => {
              const map: Record<string, { label: string; value: string | number; unit?: string }> = {};
              if (isSW) {
                if (solidTier === "TIER_2A") {
                  map.weight = { label: "Weight", value: n(s2aWeight).toLocaleString("en-US"), unit: "kg" };
                  map.distance = { label: "Distance", value: n(s2aDistance), unit: "km" };
                }
                if (solidTier === "TIER_2B") {
                  map.estWeight = { label: "Est. Weight", value: "—", unit: "kg" };
                }
                if (solidTier === "TIER_3") {
                  map.spend = { label: "Spend", value: n(s3Spend).toLocaleString("en-US"), unit: s3Currency };
                }
              } else {
                if (wwTier === "TIER_2") {
                  map.volume = { label: "Volume", value: n(ww2Volume).toLocaleString("en-US"), unit: "kL" };
                }
                if (wwTier === "TIER_3") {
                  map.spend = { label: "Spend", value: n(ww3Spend).toLocaleString("en-US"), unit: ww3Currency };
                }
              }
              return map;
            })()}
            formula={formula}
            result={(previewResult?.scope3CO2e ?? 0) * 1000}
          />
          <GatewayFooter
            onCancel={onClose || onCancel}
            onSaveDraft={handleSaveDraft}
            onSave={handleSave}
            saving={saving}
          />
        </div>
      </div>
    );
  }

  // ═══ Result ═══
  if (step === "result" && result) {
    const r = result;
    const isSW = r.module === "SOLID_WASTE";
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="rounded-xl border border-green-200 bg-green-50 p-6">
          <div className="mb-2 flex items-center gap-3">
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
              {isSW ? "Solid Waste" : "Wastewater & Effluent"} — Scope 3, Cat 5
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-lg bg-[#0f2f4a] p-4 text-white">
              <span className="text-3xl font-bold">{r.scope3CO2e.toFixed(4)}</span>
              <span className="ml-2 text-sm text-gray-300">tCO₂e — Scope 3</span>
            </div>
            <div className="rounded-lg bg-[#2d4a5f] p-4 text-white">
              <span className="text-3xl font-bold">{r.biogenicCO2.toFixed(4)}</span>
              <span className="ml-2 text-sm text-gray-300">tCO₂e — Biogenic (Memo)</span>
            </div>
          </div>

          {r.tier === "TIER_1" && <span className="inline-block rounded bg-green-100 px-2 py-0.5 text-xs text-green-700">Tier 1 — Provider Report</span>}
          {r.tier === "TIER_2A" && <span className="inline-block rounded bg-blue-100 px-2 py-0.5 text-xs text-blue-700">Tier 2A — Weighbridge Data</span>}
          {r.tier === "TIER_2B" && <span className="inline-block rounded bg-purple-100 px-2 py-0.5 text-xs text-purple-700">Tier 2B — Bin Capacity Estimate</span>}
          {r.tier === "TIER_2" && <span className="inline-block rounded bg-blue-100 px-2 py-0.5 text-xs text-blue-700">Tier 2 — Volume & Treatment</span>}
          {r.tier === "TIER_3" && <span className="inline-block rounded bg-yellow-100 px-2 py-0.5 text-xs text-yellow-700">Tier 3 — Spend-Based (High Uncertainty)</span>}
          {r.tier !== "TIER_1" && (
            <span className="ml-2 inline-block rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-600">Proration: {r.monthsActive}/12</span>
          )}
        </div>

        {isSW && r.solidTier1Result && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Provider Report</h3>
            <div className="mt-3 grid grid-cols-2 gap-4">
              <div className="rounded-lg bg-white p-3 text-center">
                <p className="text-xs text-gray-500">Provider Reported CO₂e</p>
                <p className="text-lg font-bold text-[#0f2f4a]">{r.solidTier1Result.scope3CO2e.toFixed(4)} t</p>
              </div>
              <div className="rounded-lg bg-white p-3 text-center">
                <p className="text-xs text-gray-500">Biogenic CO₂ (Memo)</p>
                <p className="text-lg font-bold text-[#0f2f4a]">{r.solidTier1Result.biogenicCO2.toFixed(4)} t</p>
              </div>
            </div>
          </div>
        )}

        {isSW && r.solidTier2AResult && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Weighbridge Breakdown</h3>
            <div className="mt-3 grid grid-cols-3 gap-4">
              {r.solidTier2AResult.transportEmissions > 0 && (
                <div className="rounded-lg bg-white p-3 text-center">
                  <p className="text-xs text-gray-500">Transport</p>
                  <p className="text-lg font-bold text-[#0f2f4a]">{r.solidTier2AResult.transportEmissions.toFixed(4)} t</p>
                </div>
              )}
              {r.solidTier2AResult.treatmentEmissions > 0 && (
                <div className="rounded-lg bg-white p-3 text-center">
                  <p className="text-xs text-gray-500">Treatment</p>
                  <p className="text-lg font-bold text-[#0f2f4a]">{r.solidTier2AResult.treatmentEmissions.toFixed(4)} t</p>
                </div>
              )}
              <div className="rounded-lg bg-white p-3 text-center">
                <p className="text-xs text-gray-500">Weight</p>
                <p className="text-lg font-bold text-[#0f2f4a]">{r.solidTier2AResult.estimatedWeightKg.toFixed(1)} kg</p>
              </div>
            </div>
            {r.solidTier2AResult.biogenicCO2 > 0 && (
              <div className="mt-3 rounded-lg bg-yellow-50 p-3 text-center">
                <p className="text-xs text-yellow-700">Biogenic (Memo): {r.solidTier2AResult.biogenicCO2.toFixed(4)} tCO₂</p>
              </div>
            )}
          </div>
        )}

        {isSW && r.solidTier2BResult && (
          <div className="rounded-xl border border-purple-200 bg-purple-50 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Bin Capacity Breakdown</h3>
            <div className="mt-3 grid grid-cols-3 gap-4">
              <div className="rounded-lg bg-white p-3 text-center">
                <p className="text-xs text-gray-500">Est. Weight</p>
                <p className="text-lg font-bold text-[#0f2f4a]">{r.solidTier2BResult.estimatedWeightKg.toFixed(1)} kg</p>
              </div>
              {r.solidTier2BResult.transportEmissions > 0 && (
                <div className="rounded-lg bg-white p-3 text-center">
                  <p className="text-xs text-gray-500">Transport</p>
                  <p className="text-lg font-bold text-[#0f2f4a]">{r.solidTier2BResult.transportEmissions.toFixed(4)} t</p>
                </div>
              )}
              {r.solidTier2BResult.treatmentEmissions > 0 && (
                <div className="rounded-lg bg-white p-3 text-center">
                  <p className="text-xs text-gray-500">Treatment</p>
                  <p className="text-lg font-bold text-[#0f2f4a]">{r.solidTier2BResult.treatmentEmissions.toFixed(4)} t</p>
                </div>
              )}
            </div>
            {r.solidTier2BResult.biogenicCO2 > 0 && (
              <div className="mt-3 rounded-lg bg-yellow-50 p-3 text-center">
                <p className="text-xs text-yellow-700">Biogenic (Memo): {r.solidTier2BResult.biogenicCO2.toFixed(4)} tCO₂</p>
              </div>
            )}
          </div>
        )}

        {isSW && r.solidTier3Result && (
          <div className="rounded-xl border border-yellow-200 bg-yellow-50 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Spend Estimate</h3>
            <div className="mt-3 grid grid-cols-2 gap-4">
              <div className="rounded-lg bg-white p-3 text-center">
                <p className="text-xs text-gray-500">Deflated Spend</p>
                <p className="text-lg font-bold text-[#0f2f4a]">{r.solidTier3Result.deflatedSpend.toFixed(2)}</p>
              </div>
              <div className="rounded-lg bg-white p-3 text-center">
                <p className="text-xs text-gray-500">EEIO Factor</p>
                <p className="text-lg font-bold text-[#0f2f4a]">{r.solidTier3Result.eeioFactor}</p>
              </div>
            </div>
          </div>
        )}

        {!isSW && r.wastewaterTier1Result && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Provider Report</h3>
            <div className="mt-3 rounded-lg bg-white p-3 text-center">
              <p className="text-xs text-gray-500">Provider Reported CO₂e</p>
              <p className="text-lg font-bold text-[#0f2f4a]">{r.wastewaterTier1Result.scope3CO2e.toFixed(4)} t</p>
            </div>
          </div>
        )}

        {!isSW && r.wastewaterTier2Result && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Treatment Breakdown</h3>
            <div className="mt-3 grid grid-cols-2 gap-4">
              <div className="rounded-lg bg-white p-3 text-center">
                <p className="text-xs text-gray-500">Scope 3 (Cat 5)</p>
                <p className="text-lg font-bold text-[#0f2f4a]">{r.wastewaterTier2Result.scope3CO2e.toFixed(4)} t</p>
              </div>
              {r.wastewaterTier2Result.methaneEmissions > 0 && (
                <div className="rounded-lg bg-white p-3 text-center">
                  <p className="text-xs text-gray-500">Methane (CH₄)</p>
                  <p className="text-lg font-bold text-[#0f2f4a]">{r.wastewaterTier2Result.methaneEmissions.toFixed(4)} tCO₂e</p>
                </div>
              )}
            </div>
          </div>
        )}

        {!isSW && r.wastewaterTier3Result && (
          <div className="rounded-xl border border-yellow-200 bg-yellow-50 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Spend Estimate</h3>
            <div className="mt-3 grid grid-cols-2 gap-4">
              <div className="rounded-lg bg-white p-3 text-center">
                <p className="text-xs text-gray-500">Deflated Spend</p>
                <p className="text-lg font-bold text-[#0f2f4a]">{r.wastewaterTier3Result.deflatedSpend.toFixed(2)}</p>
              </div>
              <div className="rounded-lg bg-white p-3 text-center">
                <p className="text-xs text-gray-500">EEIO Factor</p>
                <p className="text-lg font-bold text-[#0f2f4a]">{r.wastewaterTier3Result.eeioFactor}</p>
              </div>
            </div>
          </div>
        )}

        {(r.solidTier3Result?.highUncertainty || r.wastewaterTier3Result?.highUncertainty) && (
          <div className="rounded-xl border border-yellow-200 bg-yellow-50 p-4">
            <p className="text-sm text-yellow-700">⚠ Spend-based calculation — high uncertainty.</p>
          </div>
        )}

        <div className="flex gap-3">
          <button onClick={resetForm} className="rounded-lg bg-[#007a5a] px-4 py-2 text-sm font-medium text-white hover:bg-[#00694e]">Add Another</button>
          <button onClick={onComplete} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600">Back to Dashboard</button>
        </div>
      </div>
    );
  }

  return null;
}

function TierButton({ value, label, desc, selected, onSelect }: {
  value: string; label: string; desc: string; selected: string; onSelect: (v: any) => void;
}) {
  return (
    <button onClick={() => onSelect(value)}
      className={`w-full rounded-xl border-2 p-4 text-left transition hover:border-[#007a5a] hover:bg-green-50 ${selected === value ? "border-[#007a5a] bg-green-50" : "border-gray-200"}`}>
      <span className="block font-medium text-[#0f2f4a]">{label}</span>
      <span className="text-sm text-gray-500">{desc}</span>
    </button>
  );
}
