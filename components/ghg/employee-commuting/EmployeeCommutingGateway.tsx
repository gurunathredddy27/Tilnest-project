"use client";

import { useState, useMemo, useEffect } from "react";
import { useCompany } from "@/context/CompanyContext";
import type { CommuteMode, WFHHeatingSource, CommutingTier, CommutingInput } from "@/lib/ghg/employee-commuting";
import { calculateCommuting } from "@/lib/ghg/employee-commuting";
import { buildEfMetadata, type EfMetadata } from "@/lib/ghg/ef-metadata";
import LiveCalcPreview from "@/components/ghg/shared/LiveCalcPreview";
import BaselineStep from "./steps/BaselineStep";
import TierSelection from "./steps/TierSelection";
import EntryStep from "./steps/EntryStep";
import ResultStep from "./steps/ResultStep";

type Step = "baseline" | "tier" | "entry" | "result";
type Props = { onComplete: () => void; onCancel: () => void; onClose?: () => void; onSaved?: () => void; defaultFinancialYear?: string; editRecord?: any | null };

type EmployeeData = {
  id: number;
  commutingDaysPerYear: number;
  transportMode: CommuteMode;
  oneWayDistanceKm: number;
  carpoolOccupants: number;
  wfhDaysPerYear: number;
  homePostcode: string;
  wfhHeatingSource: WFHHeatingSource;
};

const n = (v: any) => Number(v);
const makeEmployee = (): EmployeeData => ({
  id: Date.now() + Math.random(),
  commutingDaysPerYear: 220,
  transportMode: "CAR",
  oneWayDistanceKm: 15,
  carpoolOccupants: 1,
  wfhDaysPerYear: 0,
  homePostcode: "",
  wfhHeatingSource: "NATURAL_GAS",
});

export default function EmployeeCommutingGateway({ onComplete, onCancel, onClose, onSaved, defaultFinancialYear, editRecord }: Props) {
  const { company } = useCompany();
  const isEditing = !!editRecord;
  const [step, setStep] = useState<Step>(isEditing ? "entry" : "baseline");
  const [result, setResult] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [efMetadata, setEfMetadata] = useState<EfMetadata>(buildEfMetadata({}));
  const [previewResult, setPreviewResult] = useState<any>(null);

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
    setLabel(snapshot.label || "");
    setFinancialYear(snapshot.financialYear || defaultFinancialYear || "FY2026");
    setTotalCompanyHeadcount(snapshot.totalCompanyHeadcount ?? editRecord.totalCompanyHeadcount ?? 0);
    setMonthsActive(snapshot.monthsActive ?? editRecord.monthsActive ?? 12);
    setIsFullyRemote(snapshot.isFullyRemote ?? editRecord.isFullyRemote ?? false);
    setTier(snapshot.tier || "");

    const t1 = snapshot.tier1 || {};
    if (t1.employees && Array.isArray(t1.employees)) {
      setEmployees(t1.employees.map((e: any, i: number) => ({
        id: Date.now() + i,
        commutingDaysPerYear: e.commutingDaysPerYear ?? 220,
        transportMode: e.transportMode || "CAR",
        oneWayDistanceKm: e.oneWayDistanceKm ?? 15,
        carpoolOccupants: e.carpoolOccupants ?? 1,
        wfhDaysPerYear: e.wfhDaysPerYear ?? 0,
        homePostcode: e.homePostcode || "",
        wfhHeatingSource: e.wfhHeatingSource || "NATURAL_GAS",
      })));
    }

    const t2 = snapshot.tier2 || {};
    if (t2.facilityRegion) setFacilityRegion(t2.facilityRegion);
    if (t2.assumedWFHPercentage != null) setAssumedWFHPercentage(t2.assumedWFHPercentage);

    const t3 = snapshot.tier3 || {};
    if (t3.countryId) setCountryId(t3.countryId);

    const persistedEf = editRecord.efMetadata || snapshot.efMetadata;
    if (persistedEf) {
      setEfMetadata(buildEfMetadata(persistedEf));
    }
  }, [editRecord]);

  const [label, setLabel] = useState("");
  const [financialYear, setFinancialYear] = useState(defaultFinancialYear || "FY2026");
  const [totalCompanyHeadcount, setTotalCompanyHeadcount] = useState(0);
  const [monthsActive, setMonthsActive] = useState(12);
  const [isFullyRemote, setIsFullyRemote] = useState(false);

  const [tier, setTier] = useState<CommutingTier | "">("");

  const [employees, setEmployees] = useState<EmployeeData[]>([]);

  const addEmployee = () => setEmployees((prev) => [...prev, makeEmployee()]);
  const removeEmployee = (id: number) => setEmployees((prev) => prev.filter((e) => e.id !== id));
  const updateEmployee = (id: number, field: string, value: any) =>
    setEmployees((prev) => prev.map((e) => (e.id === id ? { ...e, [field]: value } : e)));

  const [facilityRegion, setFacilityRegion] = useState("LONDON");
  const [assumedWFHPercentage, setAssumedWFHPercentage] = useState(20);
  const [countryId, setCountryId] = useState("UK");

  const previewInput = useMemo(() => {
    if (step !== "entry") return null;
    const effectiveHeadcount = n(totalCompanyHeadcount);
    const input: any = { company, monthsActive: n(monthsActive), tier, efOverrides };
    if (tier === "TIER_1") {
      input.tier1 = {
        totalCompanyHeadcount: effectiveHeadcount,
        isFullyRemote,
        employees: employees.map((e) => ({
          commutingDaysPerYear: isFullyRemote ? 0 : n(e.commutingDaysPerYear),
          transportMode: isFullyRemote ? "WALK" : e.transportMode,
          oneWayDistanceKm: isFullyRemote ? 0 : n(e.oneWayDistanceKm),
          carpoolOccupants: n(e.carpoolOccupants),
          wfhDaysPerYear: n(e.wfhDaysPerYear),
          homePostcode: e.homePostcode,
          wfhHeatingSource: e.wfhHeatingSource,
        })),
      };
    } else if (tier === "TIER_2") {
      input.tier2 = { totalCompanyHeadcount: effectiveHeadcount, isFullyRemote, facilityRegion, assumedWFHPercentage: n(assumedWFHPercentage) };
    } else if (tier === "TIER_3") {
      input.tier3 = { totalCompanyHeadcount: effectiveHeadcount, isFullyRemote, countryId };
    }
    return input;
  }, [step, tier, totalCompanyHeadcount, isFullyRemote, monthsActive, employees, facilityRegion, assumedWFHPercentage, countryId, efOverrides]);

  useEffect(() => {
    if (step === "entry" && previewInput) {
      calculateCommuting(previewInput).then(setPreviewResult);
    } else {
      setPreviewResult(null);
    }
  }, [previewInput, step]);

  const formula = useMemo(() => {
    if (!tier || !previewResult) return "";
    const hc = n(totalCompanyHeadcount);
    const total = previewResult.scope3CO2e ?? 0;
    const commute = previewResult.totalCommuteEmissions ?? 0;
    const wfh = previewResult.totalWFHEmissions ?? 0;
    const resp = employees.length;
    const rate = previewResult.responseRate ?? 0;
    if (tier === "TIER_1") return `${hc} emp, ${resp} responses (${(rate * 100).toFixed(1)}%): ${commute.toFixed(4)} commute + ${wfh.toFixed(4)} WFH = ${total.toFixed(4)} tCO₂e`;
    if (tier === "TIER_2") return `${hc} emp × ${facilityRegion} avg: ${commute.toFixed(4)} commute + ${wfh.toFixed(4)} WFH = ${total.toFixed(4)} tCO₂e`;
    if (tier === "TIER_3") return `${hc} emp × ${countryId} avg: ${commute.toFixed(4)} commute + ${wfh.toFixed(4)} WFH = ${total.toFixed(4)} tCO₂e`;
    return "";
  }, [tier, previewResult, totalCompanyHeadcount, employees.length, facilityRegion, countryId]);

  const resetForm = () => {
    setStep("baseline");
    setResult(null);
    setLabel("");
    setFinancialYear("FY2026");
    setTotalCompanyHeadcount(0);
    setMonthsActive(12);
    setIsFullyRemote(false);
    setTier("");
    setEmployees([]);
    setFacilityRegion("LONDON");
    setAssumedWFHPercentage(20);
    setCountryId("UK");
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const body: any = {
        ...(isEditing && editRecord?._id ? { id: editRecord._id } : {}),
        company, userEmail: "", financialYear, label,
        monthsActive: n(monthsActive), tier,
        efMetadata, efOverrides,
        inputSnapshot: {},
      };

      const effectiveHeadcount = n(totalCompanyHeadcount);
      if (tier === "TIER_1") {
        body.tier1 = {
          totalCompanyHeadcount: effectiveHeadcount,
          isFullyRemote,
          employees: employees.map((e) => ({
            commutingDaysPerYear: isFullyRemote ? 0 : n(e.commutingDaysPerYear),
            transportMode: isFullyRemote ? "WALK" : e.transportMode,
            oneWayDistanceKm: isFullyRemote ? 0 : n(e.oneWayDistanceKm),
            carpoolOccupants: n(e.carpoolOccupants),
            wfhDaysPerYear: n(e.wfhDaysPerYear),
            homePostcode: e.homePostcode,
            wfhHeatingSource: e.wfhHeatingSource,
          })),
        };
      } else if (tier === "TIER_2") {
        body.tier2 = {
          totalCompanyHeadcount: effectiveHeadcount,
          isFullyRemote,
          facilityRegion,
          assumedWFHPercentage: n(assumedWFHPercentage),
        };
      } else if (tier === "TIER_3") {
        body.tier3 = { totalCompanyHeadcount: effectiveHeadcount, isFullyRemote, countryId };
      }

      body.inputSnapshot = { ...body, inputSnapshot: undefined };

      const params = new URLSearchParams({ company: company || "", fy: financialYear });
      const res = await fetch(`/api/ghg/employee-commuting?${params}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!data.success) {
        alert("Save failed: " + (data.message || "Unknown error"));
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
      alert("Save failed: " + String(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDraft = async () => {
    setSaving(true);
    try {
      const body: any = {
        ...(isEditing && editRecord?._id ? { id: editRecord._id } : {}),
        ...(draftId ? { draftId } : {}),
        company, userEmail: "", financialYear, label,
        monthsActive: n(monthsActive), tier,
        efMetadata, efOverrides,
        isDraft: true,
        inputSnapshot: {},
      };

      const effectiveHeadcount = n(totalCompanyHeadcount);
      if (tier === "TIER_1") {
        body.tier1 = {
          totalCompanyHeadcount: effectiveHeadcount,
          isFullyRemote,
          employees: employees.map((e) => ({
            commutingDaysPerYear: isFullyRemote ? 0 : n(e.commutingDaysPerYear),
            transportMode: isFullyRemote ? "WALK" : e.transportMode,
            oneWayDistanceKm: isFullyRemote ? 0 : n(e.oneWayDistanceKm),
            carpoolOccupants: n(e.carpoolOccupants),
            wfhDaysPerYear: n(e.wfhDaysPerYear),
            homePostcode: e.homePostcode,
            wfhHeatingSource: e.wfhHeatingSource,
          })),
        };
      } else if (tier === "TIER_2") {
        body.tier2 = {
          totalCompanyHeadcount: effectiveHeadcount,
          isFullyRemote,
          facilityRegion,
          assumedWFHPercentage: n(assumedWFHPercentage),
        };
      } else if (tier === "TIER_3") {
        body.tier3 = { totalCompanyHeadcount: effectiveHeadcount, isFullyRemote, countryId };
      }

      body.inputSnapshot = { ...body, inputSnapshot: undefined };

      const params = new URLSearchParams({ company: company || "", fy: financialYear });
      const res = await fetch(`/api/ghg/employee-commuting?${params}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!data.success) {
        alert("Save draft failed: " + (data.message || "Unknown error"));
        return;
      }
      if (data.draftId) setDraftId(data.draftId);
      if (data.updatedId) setDraftId(data.updatedId);
      onComplete?.();
      onClose?.();
    } catch (err) {
      alert("Save draft failed: " + String(err));
    } finally {
      setSaving(false);
    }
  };

  const onTierSelect = (v: any) => {
    setTier(v as CommutingTier);
    setStep("entry");
  };

  if (step === "baseline") {
    return (
      <BaselineStep
        label={label} onLabelChange={setLabel}
        financialYear={financialYear} onFinancialYearChange={setFinancialYear}
        totalCompanyHeadcount={totalCompanyHeadcount} onHeadcountChange={setTotalCompanyHeadcount}
        monthsActive={monthsActive} onMonthsActiveChange={setMonthsActive}
        isFullyRemote={isFullyRemote} onFullyRemoteChange={setIsFullyRemote}
        onContinue={() => setStep("tier")}
        onCancel={onCancel}
      />
    );
  }

  if (step === "tier") {
    return <TierSelection tier={tier} onSelect={onTierSelect} onBack={() => setStep("baseline")} />;
  }

  if (step === "entry") {
    return (
      <EntryStep
        tier={tier}
        isFullyRemote={isFullyRemote}
        totalCompanyHeadcount={totalCompanyHeadcount}
        saving={saving}
        employees={employees}
        facilityRegion={facilityRegion}
        assumedWFHPercentage={assumedWFHPercentage}
        countryId={countryId}
        efMetadata={efMetadata}
        previewResult={previewResult}
        formula={formula}
        onEfMetadataChange={setEfMetadata}
        onAddEmployee={addEmployee}
        onRemoveEmployee={removeEmployee}
        onUpdateEmployee={updateEmployee}
        onRegionChange={setFacilityRegion}
        onWFHPercentageChange={setAssumedWFHPercentage}
        onCountryChange={setCountryId}
        onBack={() => setStep("tier")}
        onCancel={onClose || onCancel}
        onSave={handleSave}
        onSaveDraft={handleSaveDraft}
      />
    );
  }

  if (step === "result" && result) {
    return <ResultStep result={result} onReset={resetForm} onComplete={onComplete} />;
  }

  return null;
}
