"use client";

import { useState, useEffect, useMemo } from "react";
import { useCompany } from "@/context/CompanyContext";
import { buildEfMetadata } from "@/lib/ghg/ef-metadata";
import type { EfMetadata } from "@/lib/ghg/ef-metadata";
import {
  calculateFranchise,
  type FranchiseOperator, type Tier, type FranchiseType, type FranchiseSector,
} from "@/lib/ghg/franchisesEngine";
import EmissionFactorBlock from "../shared/EmissionFactorBlock";
import LiveCalcPreview from "../shared/LiveCalcPreview";
import GatewayFooter from "../shared/GatewayFooter";

type Step = "routing" | "details" | "tier" | "entry" | "result";

type Props = {
  onComplete: () => void;
  onCancel: () => void;
  onClose?: () => void;
  onSaved?: () => void;
  editRecord?: any | null;
  defaultFinancialYear?: string;
};

const FRANCHISE_TYPE_OPTIONS: { value: FranchiseType; label: string }[] = [
  { value: "RETAIL_DRY_GOODS", label: "Retail - Dry Goods" },
  { value: "FOOD_SERVICE_QSR", label: "Food Service - Quick Service Restaurant" },
  { value: "SERVICES_GYM", label: "Services - Gym" },
  { value: "OTHER", label: "Other" },
];

const SECTOR_OPTIONS: { value: FranchiseSector; label: string }[] = [
  { value: "FOOD_SERVICE", label: "Food Service" },
  { value: "RETAIL", label: "Retail" },
  { value: "HEALTH_FITNESS", label: "Health & Fitness" },
  { value: "BUSINESS_SERVICES", label: "Business Services" },
  { value: "OTHER", label: "Other" },
];

const CURRENCY_OPTIONS = ["USD", "EUR", "GBP", "JPY", "CHF", "INR", "SGD", "AED", "BRL", "CAD"];

const n = (v: any) => Number(v);

export default function FranchisesGateway({ onComplete, onCancel, onClose, onSaved, editRecord, defaultFinancialYear }: Props) {
  const { company } = useCompany();
  const isEditing = !!editRecord;
  const [step, setStep] = useState<Step>(isEditing ? "entry" : "routing");
  const [result, setResult] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  const [operator, setOperator] = useState<FranchiseOperator | null>(null);
  const [label, setLabel] = useState("");
  const [financialYear, setFinancialYear] = useState(defaultFinancialYear || "FY2026");
  const [monthsActive, setMonthsActive] = useState(12);
  const [tier, setTier] = useState<Tier | null>(null);

  const [energyKWh, setEnergyKWh] = useState(0);
  const [gridEF, setGridEF] = useState(0.4);
  const [gasKWh, setGasKWh] = useState(0);
  const [gasEF, setGasEF] = useState(0.2);
  const [fleetFuelLitres, setFleetFuelLitres] = useState(0);
  const [fleetFuelEF, setFleetFuelEF] = useState(2.68);
  const [refrigerantKg, setRefrigerantKg] = useState(0);
  const [gwp, setGwp] = useState(0);
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [reportedScope3, setReportedScope3] = useState(0);

  const [franchisePostcode, setFranchisePostcode] = useState("");
  const [floorAreaSqm, setFloorAreaSqm] = useState(0);
  const [deliveryVehicleCount, setDeliveryVehicleCount] = useState(0);
  const [franchiseType, setFranchiseType] = useState<FranchiseType>("RETAIL_DRY_GOODS");

  const [grossRevenue, setGrossRevenue] = useState(0);
  const [currency, setCurrency] = useState("USD");
  const [spendYear, setSpendYear] = useState(2026);
  const [sector, setSector] = useState<FranchiseSector>("FOOD_SERVICE");

  const [efMetadata, setEfMetadata] = useState<EfMetadata>(buildEfMetadata({}));

  const efOverrides = useMemo(() => {
    if (efMetadata.efSource !== "CUSTOM" && efMetadata.efValue > 0) {
      return { [efMetadata.efCategory]: efMetadata.efValue };
    }
    return undefined;
  }, [efMetadata]);

  const [draftId, setDraftId] = useState<string | null>(null);

  // ─── Pre-populate from editRecord ─────────────────
  useEffect(() => {
    if (!editRecord) return;
    const snap = editRecord.inputSnapshot || editRecord;
    setOperator(snap.operator ?? editRecord.operator ?? null);
    setLabel(snap.label ?? editRecord.label ?? "");
    setFinancialYear(snap.financialYear ?? editRecord.financialYear ?? "FY2026");
    setMonthsActive(snap.monthsActive ?? editRecord.monthsActive ?? 12);
    setTier(snap.tier ?? editRecord.tier ?? null);
    setEnergyKWh(snap.energyKWh ?? editRecord.energyKWh ?? 0);
    setGridEF(snap.gridEF ?? editRecord.gridEF ?? 0.4);
    setGasKWh(snap.gasKWh ?? editRecord.gasKWh ?? 0);
    setGasEF(snap.gasEF ?? editRecord.gasEF ?? 0.2);
    setFleetFuelLitres(snap.fleetFuelLitres ?? editRecord.fleetFuelLitres ?? 0);
    setFleetFuelEF(snap.fleetFuelEF ?? editRecord.fleetFuelEF ?? 2.68);
    setRefrigerantKg(snap.refrigerantKg ?? editRecord.refrigerantKg ?? 0);
    setGwp(snap.gwp ?? editRecord.gwp ?? 0);
    setEvidenceUrl(snap.evidenceUrl ?? editRecord.evidenceUrl ?? "");
    setReportedScope3(snap.reportedScope3 ?? editRecord.reportedScope3 ?? 0);
    setFranchisePostcode(snap.franchisePostcode ?? editRecord.franchisePostcode ?? "");
    setFloorAreaSqm(snap.floorAreaSqm ?? editRecord.floorAreaSqm ?? 0);
    setDeliveryVehicleCount(snap.deliveryVehicleCount ?? editRecord.deliveryVehicleCount ?? 0);
    setFranchiseType(snap.franchiseType ?? editRecord.franchiseType ?? "RETAIL_DRY_GOODS");
    setGrossRevenue(snap.grossRevenue ?? editRecord.grossRevenue ?? 0);
    setCurrency(snap.currency ?? editRecord.currency ?? "USD");
    setSpendYear(snap.spendYear ?? editRecord.spendYear ?? 2026);
    setSector(snap.sector ?? editRecord.sector ?? "FOOD_SERVICE");
    const persistedEf = editRecord.efMetadata;
    if (persistedEf) {
      setEfMetadata(buildEfMetadata(persistedEf));
    }
  }, [editRecord]);

  // ─── Live preview ────────────────────────────────
  const previewInput = useMemo(() => {
    if (!operator || !tier) return null;
    return {
      operator,
      monthsActive: n(monthsActive),
      tier,
      energyKWh: n(energyKWh),
      gridEF: n(gridEF),
      gasKWh: n(gasKWh),
      gasEF: n(gasEF),
      fleetFuelLitres: n(fleetFuelLitres),
      fleetFuelEF: n(fleetFuelEF),
      refrigerantKg: n(refrigerantKg),
      gwp: n(gwp),
      evidenceUrl,
      reportedScope3: n(reportedScope3),
      franchisePostcode,
      floorAreaSqm: n(floorAreaSqm),
      deliveryVehicleCount: n(deliveryVehicleCount),
      franchiseType,
      grossRevenue: n(grossRevenue),
      currency,
      spendYear: n(spendYear),
      sector,
      efOverrides,
    };
  }, [operator, tier, monthsActive, energyKWh, gridEF, gasKWh, gasEF, fleetFuelLitres, fleetFuelEF, refrigerantKg, gwp, evidenceUrl, reportedScope3, franchisePostcode, floorAreaSqm, deliveryVehicleCount, franchiseType, grossRevenue, currency, spendYear, sector, efOverrides]);

  const [previewResult, setPreviewResult] = useState<any>(null);

  useEffect(() => {
    if (!previewInput) { setPreviewResult(null); return; }
    let cancelled = false;
    calculateFranchise(previewInput).then((res) => {
      if (!cancelled) setPreviewResult(res);
    }).catch(() => {
      if (!cancelled) setPreviewResult(null);
    });
    return () => { cancelled = true; };
  }, [previewInput]);

  const formula = useMemo(() => {
    if (!tier || !previewResult) return "Fill in data to see calculation";
    const total = (previewResult.scope3CO2e ?? 0) + (previewResult.scope1_2CO2e ?? 0);
    const pr = previewResult.prorationMultiplier ?? 1;
    if (tier === "TIER_1") {
      const t1 = previewResult.tier1Result;
      const metered = t1?.meteredEmissions ?? 0;
      const reported = t1?.reportedScope3Added ?? 0;
      return `Metered ${metered.toFixed(4)} + Reported ${reported.toFixed(4)} = ${total.toFixed(4)} tCO₂e × pr ${pr.toFixed(2)}`;
    }
    if (tier === "TIER_2") {
      const t2 = previewResult.tier2Result;
      const fac = t2?.facilityEmissions ?? 0;
      const fleet = t2?.fleetEmissions ?? 0;
      const fug = t2?.fugitiveEmissions ?? 0;
      return `Facility ${fac.toFixed(4)} + Fleet ${fleet.toFixed(4)} + Fugitive ${fug.toFixed(4)} = ${total.toFixed(4)} tCO₂e × pr ${pr.toFixed(2)}`;
    }
    if (tier === "TIER_3") {
      const t3 = previewResult.tier3Result;
      const rev = t3?.deflatedRevenue ?? 0;
      const ef = t3?.eeioFactor ?? 0;
      return `$${rev.toFixed(2)} × ${ef.toFixed(6)} tCO₂e/$ × pr ${pr.toFixed(2)} = ${total.toFixed(4)} tCO₂e`;
    }
    return "";
  }, [tier, previewResult]);

  const isScope12 = operator === "COMPANY_OWNED";
  const routingLabel = operator === null ? "" :
    isScope12 ? "Scope 1 & 2 (Company-Owned)" : "Scope 3, Cat 14 (Franchised)";

  // ─── Build body ──────────────────────────────────
  const buildBody = (): Record<string, any> => {
    const body: any = {
      company,
      userEmail: "",
      financialYear,
      label,
      operator,
      monthsActive: n(monthsActive),
      tier,
    };

    if (tier === "TIER_1") {
      body.energyKWh = n(energyKWh);
      body.gridEF = n(gridEF);
      body.gasKWh = n(gasKWh);
      body.gasEF = n(gasEF);
      body.fleetFuelLitres = n(fleetFuelLitres);
      body.fleetFuelEF = n(fleetFuelEF);
      body.refrigerantKg = n(refrigerantKg);
      body.gwp = n(gwp);
      body.evidenceUrl = evidenceUrl;
      body.reportedScope3 = n(reportedScope3);
    }

    if (tier === "TIER_2") {
      body.franchisePostcode = franchisePostcode;
      body.floorAreaSqm = n(floorAreaSqm);
      body.deliveryVehicleCount = n(deliveryVehicleCount);
      body.franchiseType = franchiseType;
    }

    if (tier === "TIER_3") {
      body.grossRevenue = n(grossRevenue);
      body.currency = currency;
      body.spendYear = n(spendYear);
      body.sector = sector;
    }

    body.efMetadata = efMetadata;
    body.efOverrides = efOverrides;

    return body;
  };

  const resetForm = () => {
    setStep("routing");
    setResult(null);
    setOperator(null);
    setLabel("");
    setFinancialYear("FY2026");
    setMonthsActive(12);
    setTier(null);
    setEnergyKWh(0);
    setGridEF(0.4);
    setGasKWh(0);
    setGasEF(0.2);
    setFleetFuelLitres(0);
    setFleetFuelEF(2.68);
    setRefrigerantKg(0);
    setGwp(0);
    setEvidenceUrl("");
    setReportedScope3(0);
    setFranchisePostcode("");
    setFloorAreaSqm(0);
    setDeliveryVehicleCount(0);
    setFranchiseType("RETAIL_DRY_GOODS");
    setGrossRevenue(0);
    setCurrency("USD");
    setSpendYear(2026);
    setSector("FOOD_SERVICE");
  };

  // ─── Save ────────────────────────────────────────
  const handleSave = async () => {
    setSaving(true);
    try {
      const body = buildBody();
      if (isEditing && editRecord?._id) {
        body.id = editRecord._id;
      }
      const params = new URLSearchParams({ company: company || "", fy: financialYear });
      const res = await fetch(`/api/ghg/franchises?${params}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();

      if (!data.success) {
        alert("Save failed: " + (data.message || "Unknown error"));
        return;
      }
      if (isEditing) {
        onSaved?.();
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
      if (isEditing && editRecord?._id) {
        body.id = editRecord._id;
      }
      const params = new URLSearchParams({ company: company || "", fy: financialYear });
      const res = await fetch(`/api/ghg/franchises?${params}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();

      if (data.success) {
        onSaved?.();
        onComplete?.();
        onClose?.();
      } else {
        alert("Draft save failed: " + (data.message || "Unknown error"));
      }
    } catch (err) {
      alert("Draft save failed: " + String(err));
    } finally {
      setSaving(false);
    }
  };

  // ─── Routing step ────────────────────────────────
  if (step === "routing") {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
          <h2 className="mb-1 text-lg font-semibold text-[#0f2f4a]">Boundary Routing Gateway</h2>
          <p className="mb-6 text-sm text-gray-500">Determine who operates this location for GHG Protocol boundary mapping.</p>

          <div className="mb-6">
            <label className="mb-3 block text-sm font-medium text-gray-700">Who operates this specific location?</label>
            <div className="grid grid-cols-1 gap-3">
              <button onClick={() => setOperator("COMPANY_OWNED")}
                className={`rounded-xl border-2 p-4 text-left transition hover:border-[#007a5a] hover:bg-green-50 ${operator === "COMPANY_OWNED" ? "border-[#007a5a] bg-green-50" : "border-gray-200"}`}>
                <span className="block text-lg font-medium text-[#0f2f4a]">Company-Owned Location</span>
                <span className="text-sm text-gray-500">We operate this site directly and pay the utility bills.</span>
              </button>
              <button onClick={() => setOperator("FRANCHISED")}
                className={`rounded-xl border-2 p-4 text-left transition hover:border-[#007a5a] hover:bg-green-50 ${operator === "FRANCHISED" ? "border-[#007a5a] bg-green-50" : "border-gray-200"}`}>
                <span className="block text-lg font-medium text-[#0f2f4a]">Franchised Location</span>
                <span className="text-sm text-gray-500">An independent franchisee operates this site under our license.</span>
              </button>
            </div>
          </div>

          {operator && (
            <div className={`mb-6 rounded-lg p-4 ${isScope12 ? "bg-green-50 border border-green-200" : "bg-blue-50 border border-blue-200"}`}>
              <p className={`text-sm font-medium ${isScope12 ? "text-green-700" : "text-blue-700"}`}>
                {isScope12 ? "This location will route to Scope 1 & 2" : "This location will route to Scope 3, Category 14"}
              </p>
            </div>
          )}

          <div className="flex justify-between">
            <button onClick={onCancel} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600">Cancel</button>
            <button onClick={() => setStep("details")} disabled={!operator}
              className="rounded-lg bg-[#007a5a] px-6 py-2 text-sm font-medium text-white hover:bg-[#00694e] disabled:opacity-50">
              Continue
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─── Details step ────────────────────────────────
  if (step === "details") {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
          <div className="mb-4">
            <span className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${isScope12 ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"}`}>
              {routingLabel}
            </span>
          </div>

          <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Entry Label</label>
              <input type="text" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Downtown franchise" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black" />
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

          <h2 className="mb-3 text-lg font-semibold text-[#0f2f4a]">Entry Details</h2>
          <div className="flex justify-between">
            <button onClick={() => setStep("routing")} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600">Back</button>
            <button onClick={() => setStep("tier")} className="rounded-lg bg-[#007a5a] px-6 py-2 text-sm font-medium text-white hover:bg-[#00694e]">Continue to Tier</button>
          </div>
        </div>
      </div>
    );
  }

  // ─── Tier step ───────────────────────────────────
  if (step === "tier") {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
          <div className="mb-4">
            <span className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${isScope12 ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"}`}>
              {routingLabel}
            </span>
          </div>
          <h2 className="mb-1 text-lg font-semibold text-[#0f2f4a]">Select Calculation Tier</h2>
          <p className="mb-4 text-sm text-gray-500">Choose data quality for this franchise entry.</p>
          <div className="space-y-3">
            <TierButton value="TIER_1" label="Tier 1 — Metered / Reported Data" desc="Actual electricity, gas, fleet fuel, and refrigerant data" selected={tier} onSelect={(v) => { setTier(v); setStep("entry"); }} />
            <TierButton value="TIER_2" label="Tier 2 — Physical Estimate" desc="Floor area × industry intensity + fleet + refrigerant proxy" selected={tier} onSelect={(v) => { setTier(v); setStep("entry"); }} />
            <TierButton value="TIER_3" label="Tier 3 — Revenue Estimate" desc="Gross revenue × sector EEIO factor (high uncertainty)" selected={tier} onSelect={(v) => { setTier(v); setStep("entry"); }} />
          </div>
          <div className="mt-6 flex justify-between">
            <button onClick={() => setStep("details")} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600">Back</button>
          </div>
        </div>
      </div>
    );
  }

  // ─── Entry step (with pinned preview + footer) ───
  if (step === "entry") {
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col min-h-0">
        <div className="flex-1 overflow-y-auto min-h-0 space-y-5 pb-3">
          <button onClick={() => setStep("tier")} className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1 mb-2">← Back to tier selection</button>

          <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#0f2f4a]">
                {tier === "TIER_1" ? "Tier 1 — Metered / Reported Data" : tier === "TIER_2" ? "Tier 2 — Physical Estimate" : "Tier 3 — Revenue Estimate"}
              </h2>
              <span className={`rounded px-2 py-0.5 text-xs font-medium ${isScope12 ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"}`}>
                {routingLabel}
              </span>
            </div>

            {tier === "TIER_1" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Electricity (kWh)</label>
                    <input type="number" value={energyKWh} onChange={(e) => setEnergyKWh(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Grid EF (kg CO₂e/kWh)</label>
                    <input type="number" step="0.01" value={gridEF} onChange={(e) => setGridEF(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Natural Gas (kWh)</label>
                    <input type="number" value={gasKWh} onChange={(e) => setGasKWh(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                  </div>
                </div>
                <EmissionFactorBlock
                  category="GRID_EF"
                  value={efMetadata}
                  onChange={setEfMetadata}
                />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Gas EF (kg CO₂e/kWh)</label>
                    <input type="number" step="0.01" value={gasEF} onChange={(e) => setGasEF(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Fleet Fuel (litres)</label>
                    <input type="number" value={fleetFuelLitres} onChange={(e) => setFleetFuelLitres(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Fleet Fuel EF (kg CO₂e/L)</label>
                    <input type="number" step="0.01" value={fleetFuelEF} onChange={(e) => setFleetFuelEF(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Refrigerant Leak (kg)</label>
                    <input type="number" step="0.01" value={refrigerantKg} onChange={(e) => setRefrigerantKg(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Refrigerant GWP</label>
                    <input type="number" step="0.1" value={gwp} onChange={(e) => setGwp(n(e.target.value))} placeholder="e.g. 1430 for R-410A" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Evidence Document URL</label>
                    <input type="text" value={evidenceUrl} onChange={(e) => setEvidenceUrl(e.target.value)} placeholder="https://..." className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                  </div>
                </div>
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Reported Franchisee Scope 3 Emissions (tCO₂e)</label>
                    <input type="number" step="0.01" value={reportedScope3} onChange={(e) => setReportedScope3(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                    <p className="mt-1 text-xs text-amber-700">Ensure this excludes goods purchased directly from the franchisor to avoid double-counting.</p>
                  </div>
                </div>
              </div>
            )}

            {tier === "TIER_2" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Franchise Postcode</label>
                    <input type="text" value={franchisePostcode} onChange={(e) => setFranchisePostcode(e.target.value)} placeholder="e.g. EC4A 1AB" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Franchise Type</label>
                    <select value={franchiseType} onChange={(e) => setFranchiseType(e.target.value as FranchiseType)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                      {FRANCHISE_TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Floor Area (m²)</label>
                    <input type="number" value={floorAreaSqm} onChange={(e) => setFloorAreaSqm(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Estimated Delivery Vehicles</label>
                    <input type="number" value={deliveryVehicleCount} onChange={(e) => setDeliveryVehicleCount(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                  </div>
                </div>
                {franchiseType === "FOOD_SERVICE_QSR" && (
                  <div className="rounded-lg border border-purple-200 bg-purple-50 p-4">
                    <p className="text-xs font-medium text-purple-700">
                      QSR Detected — Fugitive refrigerant emissions will be automatically calculated:
                      Floor Area × 0.12 kg/m² × 25% leak rate × 2,088 GWP (R-404A proxy)
                    </p>
                  </div>
                )}
                <div className="rounded-lg bg-blue-50 p-3">
                  <p className="text-xs text-blue-700">Emissions = (Facility + Fleet + Fugitive) × Proration ({monthsActive}/12). Facility uses industry intensity benchmarks by franchise type.</p>
                </div>
              </div>
            )}

            {tier === "TIER_3" && (
              <div className="space-y-4">
                <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4 mb-4">
                  <p className="text-sm text-yellow-700">Must be 100% of store sales, NOT just the royalty fee collected by the franchisor.</p>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Franchise Sector</label>
                    <select value={sector} onChange={(e) => setSector(e.target.value as FranchiseSector)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                      {SECTOR_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Total Franchise Gross Revenue ($)</label>
                    <input type="number" value={grossRevenue} onChange={(e) => setGrossRevenue(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Currency</label>
                    <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                      {CURRENCY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Spend Year</label>
                    <select value={spendYear} onChange={(e) => setSpendYear(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                      {[2026, 2025, 2024, 2023, 2022, 2021, 2020].map((y) => <option key={y} value={y}>{y}</option>)}
                    </select>
                  </div>
                </div>
              </div>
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
              map.operator = { label: "Operator", value: operator || "—" };
              map.tier = { label: "Tier", value: tier || "—" };
              map.monthsActive = { label: "Months", value: monthsActive, unit: "mo" };
              if (tier === "TIER_1") {
                map.energyKWh = { label: "Electricity", value: energyKWh, unit: "kWh" };
                map.gridEF = { label: "Grid EF", value: gridEF, unit: "kgCO2e/kWh" };
                map.gasKWh = { label: "Gas", value: gasKWh, unit: "kWh" };
                map.gasEF = { label: "Gas EF", value: gasEF, unit: "kgCO2e/kWh" };
                map.fleetFuelLitres = { label: "Fleet Fuel", value: fleetFuelLitres, unit: "L" };
                map.fleetFuelEF = { label: "Fleet EF", value: fleetFuelEF, unit: "kgCO2e/L" };
                map.refrigerantKg = { label: "Refrigerant", value: refrigerantKg, unit: "kg" };
                map.gwp = { label: "GWP", value: gwp };
              } else if (tier === "TIER_2") {
                map.floorAreaSqm = { label: "Floor Area", value: floorAreaSqm, unit: "m²" };
                map.franchiseType = { label: "Type", value: franchiseType };
                map.deliveryVehicleCount = { label: "Vehicles", value: deliveryVehicleCount };
              } else if (tier === "TIER_3") {
                map.grossRevenue = { label: "Revenue", value: grossRevenue, unit: currency };
                map.sector = { label: "Sector", value: sector };
                map.spendYear = { label: "Spend Year", value: spendYear };
              }
              return map;
            })()}
            formula={formula}
            result={previewResult ? (previewResult.scope3CO2e + previewResult.scope1_2CO2e) : 0}
            resultUnit="tCO₂e"
          />

          <GatewayFooter
            onCancel={() => setStep("tier")}
            onSaveDraft={handleSaveDraft}
            onSave={handleSave}
            saving={saving}
          />
        </div>
      </div>
    );
  }

  // ─── Result step ─────────────────────────────────
  if (step === "result" && result) {
    const r = result;
    const destLabel = r.routingDestination === "SCOPE_1_2" ? "Scope 1 & 2" : "Scope 3, Cat 14 (Franchised)";

    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="rounded-xl border border-green-200 bg-green-50 p-6">
          <div className="mb-2 flex items-center gap-3">
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">{destLabel}</h2>
            <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${r.routingDestination === "SCOPE_1_2" ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"}`}>
              {r.routingDestination}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-lg bg-[#0f2f4a] p-4 text-white">
              <span className="text-3xl font-bold">{r.scope3CO2e.toFixed(4)}</span>
              <span className="ml-2 text-sm text-gray-300">tCO₂e — Scope 3</span>
            </div>
            <div className="rounded-lg bg-[#2d4a5f] p-4 text-white">
              <span className="text-3xl font-bold">{r.scope1_2CO2e.toFixed(4)}</span>
              <span className="ml-2 text-sm text-gray-300">tCO₂e — Scope 1 & 2</span>
            </div>
          </div>

          {r.tier === "TIER_1" && <span className="inline-block rounded bg-green-100 px-2 py-0.5 text-xs text-green-700">Tier 1 — Metered Data</span>}
          {r.tier === "TIER_2" && <span className="inline-block rounded bg-blue-100 px-2 py-0.5 text-xs text-blue-700">Tier 2 — Physical Estimate</span>}
          {r.tier === "TIER_3" && <span className="inline-block rounded bg-yellow-100 px-2 py-0.5 text-xs text-yellow-700">Tier 3 — Revenue Estimate (High Uncertainty)</span>}
          <span className="ml-2 inline-block rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-600">Proration: {r.monthsActive}/12</span>
        </div>

        {r.tier1Result && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Metered Breakdown</h3>
            <div className="mt-3 grid grid-cols-2 gap-4">
              {r.tier1Result.meteredEmissions > 0 && (
                <div className="rounded-lg bg-white p-3 text-center">
                  <p className="text-xs text-gray-500">Metered Emissions</p>
                  <p className="text-lg font-bold text-[#0f2f4a]">{r.tier1Result.meteredEmissions.toFixed(4)} tCO₂e</p>
                </div>
              )}
              {r.tier1Result.reportedScope3Added > 0 && (
                <div className="rounded-lg bg-white p-3 text-center">
                  <p className="text-xs text-gray-500">Reported Scope 3 Added</p>
                  <p className="text-lg font-bold text-[#0f2f4a]">{r.tier1Result.reportedScope3Added.toFixed(4)} tCO₂e</p>
                </div>
              )}
            </div>
          </div>
        )}

        {r.tier2Result && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Physical Estimate Breakdown</h3>
            <div className="mt-3 grid grid-cols-3 gap-4">
              {r.tier2Result.facilityEmissions > 0 && (
                <div className="rounded-lg bg-white p-3 text-center">
                  <p className="text-xs text-gray-500">Facility</p>
                  <p className="text-lg font-bold text-[#0f2f4a]">{r.tier2Result.facilityEmissions.toFixed(4)} tCO₂e</p>
                </div>
              )}
              {r.tier2Result.fleetEmissions > 0 && (
                <div className="rounded-lg bg-white p-3 text-center">
                  <p className="text-xs text-gray-500">Fleet</p>
                  <p className="text-lg font-bold text-[#0f2f4a]">{r.tier2Result.fleetEmissions.toFixed(4)} tCO₂e</p>
                </div>
              )}
              {r.tier2Result.fugitiveEmissions > 0 && (
                <div className="rounded-lg bg-white p-3 text-center">
                  <p className="text-xs text-gray-500">Fugitive (Refrigerant)</p>
                  <p className="text-lg font-bold text-[#0f2f4a]">{r.tier2Result.fugitiveEmissions.toFixed(4)} tCO₂e</p>
                </div>
              )}
            </div>
          </div>
        )}

        {r.tier3Result && (
          <div className="rounded-xl border border-yellow-200 bg-yellow-50 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Revenue Estimate</h3>
            <div className="mt-3 grid grid-cols-2 gap-4">
              <div className="rounded-lg bg-white p-3 text-center">
                <p className="text-xs text-gray-500">Deflated Revenue</p>
                <p className="text-lg font-bold text-[#0f2f4a]">{r.tier3Result.deflatedRevenue.toFixed(2)}</p>
              </div>
              <div className="rounded-lg bg-white p-3 text-center">
                <p className="text-xs text-gray-500">EEIO Factor</p>
                <p className="text-lg font-bold text-[#0f2f4a]">{r.tier3Result.eeioFactor}</p>
              </div>
            </div>
            <div className="mt-3 rounded-lg bg-yellow-100 p-3 text-center">
              <p className="text-xs text-yellow-700">⚠ Spend-based calculation — high uncertainty.</p>
            </div>
          </div>
        )}

        <div className="flex gap-3">
          <button onClick={resetForm} className="rounded-lg bg-[#007a5a] px-4 py-2 text-sm font-medium text-white hover:bg-[#00694e]">Add Another</button>
          <button onClick={() => { onComplete(); onClose?.(); }} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600">Back to Dashboard</button>
        </div>
      </div>
    );
  }

  return null;
}

function TierButton({ value, label, desc, selected, onSelect }: {
  value: Tier; label: string; desc: string; selected: Tier | null; onSelect: (v: Tier) => void;
}) {
  return (
    <button onClick={() => onSelect(value)}
      className={`w-full rounded-xl border-2 p-4 text-left transition hover:border-[#007a5a] hover:bg-green-50 ${selected === value ? "border-[#007a5a] bg-green-50" : "border-gray-200"}`}>
      <span className="block font-medium text-[#0f2f4a]">{label}</span>
      <span className="text-sm text-gray-500">{desc}</span>
    </button>
  );
}
