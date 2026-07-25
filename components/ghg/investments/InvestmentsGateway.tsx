"use client";

import { useState, useEffect, useMemo } from "react";
import { useCompany } from "@/context/CompanyContext";
import { buildEfMetadata } from "@/lib/ghg/ef-metadata";
import type { EfMetadata } from "@/lib/ghg/ef-metadata";
import { calculateInvestment } from "@/lib/ghg/investments/investmentsEngine";
import type { AssetClass, InsuranceType, DQDataSource, InvestmentInput } from "@/lib/ghg/investments/investmentsEngine";
import LiveCalcPreview from "../shared/LiveCalcPreview";
import EmissionFactorBlock from "../shared/EmissionFactorBlock";
import GatewayFooter from "../shared/GatewayFooter";

type Step = "validation" | "control" | "entry" | "result";

const ASSET_CLASS_OPTIONS: { value: AssetClass; label: string }[] = [
  { value: "LISTED_EQUITY", label: "Listed Equity" },
  { value: "CORP_BONDS", label: "Corporate Bonds" },
  { value: "BUSINESS_LOANS", label: "Business Loans" },
  { value: "UNLISTED_EQUITY", label: "Unlisted Equity" },
  { value: "PROJECT_FINANCE", label: "Project Finance" },
  { value: "CRE", label: "Commercial Real Estate" },
  { value: "MORTGAGES", label: "Mortgages" },
  { value: "MOTOR_VEHICLE", label: "Motor Vehicle Loans" },
  { value: "UOP", label: "Use of Proceeds" },
  { value: "SECURITIZATION", label: "Securitization" },
  { value: "SOVEREIGN", label: "Sovereign Debt" },
  { value: "SUB_SOVEREIGN", label: "Sub-Sovereign Debt" },
];

type Props = {
  onComplete: () => void;
  onCancel: () => void;
  onClose?: () => void;
  onSaved?: () => void;
  editRecord?: any | null;
  defaultFinancialYear?: string;
};

export default function InvestmentsGateway({ onComplete, onCancel, onClose, onSaved, editRecord, defaultFinancialYear }: Props) {
  const { company } = useCompany();
  const isEditing = !!editRecord;
  const [step, setStep] = useState<Step>(isEditing ? "entry" : "validation");
  const [result, setResult] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [efMetadata, setEfMetadata] = useState<EfMetadata>(buildEfMetadata({}));
  const [draftId, setDraftId] = useState<string | null>(null);


  // Validation screen
  const [isCashEquivalent, setIsCashEquivalent] = useState(false);
  const [isShortPosition, setIsShortPosition] = useState(false);
  const [isDerivative, setIsDerivative] = useState(false);

  // Control question
  const [controllingInterest, setControllingInterest] = useState<boolean | null>(null);

  // General fields
  const [investeeName, setInvesteeName] = useState("");
  const [valuationDate, setValuationDate] = useState(new Date().toISOString().slice(0, 10));
  const [financialYear, setFinancialYear] = useState(defaultFinancialYear || "FY2026");
  const [assetClass, setAssetClass] = useState<AssetClass>("LISTED_EQUITY");
  const [sectorCode, setSectorCode] = useState("");
  const [outstandingAmount, setOutstandingAmount] = useState(0);

  // Asset-specific
  const [evic, setEvic] = useState(0);
  const [totalEquityDebt, setTotalEquityDebt] = useState(0);
  const [propertyValue, setPropertyValue] = useState(0);
  const [propertyValueType, setPropertyValueType] = useState<"ORIGINATION" | "LATEST_ASSESSED">("LATEST_ASSESSED");
  const [vehicleValue, setVehicleValue] = useState(0);
  const [uopEquityDebt, setUopEquityDebt] = useState(0);
  const [assetAttributionFactors, setAssetAttributionFactors] = useState<{ factor: number; emissions: number }[]>([]);
  const [collateralEmissions, setCollateralEmissions] = useState(0);
  const [poolAttribution, setPoolAttribution] = useState(1);
  const [trancheAttribution, setTrancheAttribution] = useState(1);
  const [trancheSize, setTrancheSize] = useState(1);
  const [exposure, setExposure] = useState(0);
  const [pppGDP, setPppGDP] = useState(0);
  const [baseYear, setBaseYear] = useState(2024);

  // Investee emissions
  const [scope1, setScope1] = useState(0);
  const [scope2, setScope2] = useState(0);
  const [scope3, setScope3] = useState(0);
  const [buildingEmissions, setBuildingEmissions] = useState(0);
  const [vehicleEmissions, setVehicleEmissions] = useState(0);
  const [projectEmissions, setProjectEmissions] = useState(0);
  const [sovereignProduction, setSovereignProduction] = useState(0);
  const [sovereignConsumption, setSovereignConsumption] = useState(0);

  // Avoided emissions
  const [hasAvoidedEmissions, setHasAvoidedEmissions] = useState(false);
  const [avoidedEmissionsCO2e, setAvoidedEmissionsCO2e] = useState(0);

  // Facilitated
  const [isLeadArranger, setIsLeadArranger] = useState(false);
  const [facilitatedAmount, setFacilitatedAmount] = useState(0);
  const [companyValueFacilitated, setCompanyValueFacilitated] = useState(0);
  const [annualEmissions, setAnnualEmissions] = useState(0);

  // Insurance
  const [insuranceType, setInsuranceType] = useState<InsuranceType | "">("");
  const [premium, setPremium] = useState(0);
  const [customerRevenue, setCustomerRevenue] = useState(0);
  const [companyEmissions, setCompanyEmissions] = useState(0);
  const [totalProjectCost, setTotalProjectCost] = useState(0);
  const [specificPremium, setSpecificPremium] = useState(0);
  const [totalOwnershipCost, setTotalOwnershipCost] = useState(0);
  const [cededPremium, setCededPremium] = useState(0);
  const [grossPremium, setGrossPremium] = useState(0);
  const [cedentIAE, setCedentIAE] = useState(0);
  const [avgSectorRevenue, setAvgSectorRevenue] = useState(0);
  const [avgSectorEF, setAvgSectorEF] = useState(0);

  // DQ
  const [dqSource, setDqSource] = useState<DQDataSource>("VERIFIED_EMISSIONS");

  const n = (v: any) => Number(v);
  const SECTOR_OPTIONS = [
    "", "OIL_GAS", "MINING", "TRANSPORTATION", "CONSTRUCTION", "MATERIALS",
    "AGRICULTURE", "MANUFACTURING", "TECHNOLOGY", "HEALTHCARE", "FINANCE",
    "REAL_ESTATE", "UTILITIES", "CONSUMER_GOODS", "OTHER",
  ];

  const isSovereign = assetClass === "SOVEREIGN" || assetClass === "SUB_SOVEREIGN";
  const isProject = assetClass === "PROJECT_FINANCE";

  // ─── Pre-populate from editRecord ────────────────
  useEffect(() => {
    if (!editRecord) return;
    const snap = editRecord.inputSnapshot || editRecord;
    setIsCashEquivalent(snap.isCashEquivalent ?? false);
    setIsShortPosition(snap.isShortPosition ?? false);
    setIsDerivative(snap.isDerivative ?? false);
    setControllingInterest(snap.controllingInterest ?? null);
    setInvesteeName(snap.investeeName || editRecord.investeeName || "");
    setValuationDate(snap.valuationDate || editRecord.valuationDate || new Date().toISOString().slice(0, 10));
    setFinancialYear(snap.financialYear || editRecord.financialYear || "FY2026");
    setAssetClass(snap.assetClass || editRecord.assetClass || "LISTED_EQUITY");
    setSectorCode(snap.sectorCode || editRecord.investeeSectorCode || "");
    setOutstandingAmount(n(snap.outstandingAmount) || 0);
    setEvic(n(snap.evic) || 0);
    setTotalEquityDebt(n(snap.totalEquityDebt) || 0);
    setPropertyValue(n(snap.propertyValue) || 0);
    setPropertyValueType(snap.propertyValueType || "LATEST_ASSESSED");
    setVehicleValue(n(snap.vehicleValueAtOrigination) || 0);
    setUopEquityDebt(n(snap.uopEquityDebt) || 0);
    setAssetAttributionFactors(snap.assetAttributionFactors || []);
    setCollateralEmissions(n(snap.collateralEmissions) || 0);
    setPoolAttribution(n(snap.poolAttributionFactor) || 1);
    setTrancheAttribution(n(snap.trancheAttributionFactor) || 1);
    setTrancheSize(n(snap.trancheSize) || 1);
    setExposure(n(snap.exposure) || 0);
    setPppGDP(n(snap.pppAdjustedGDP) || 0);
    setBaseYear(n(snap.baseYearOfGDP) || 2024);
    setScope1(n(snap.investeeScope1) || 0);
    setScope2(n(snap.investeeScope2) || 0);
    setScope3(n(snap.investeeScope3) || 0);
    setBuildingEmissions(n(snap.buildingEmissions) || 0);
    setVehicleEmissions(n(snap.vehicleEmissions) || 0);
    setProjectEmissions(n(snap.projectEmissions) || 0);
    setSovereignProduction(n(snap.sovereignProductionEmissions) || 0);
    setSovereignConsumption(n(snap.sovereignConsumptionEmissions) || 0);
    setHasAvoidedEmissions(snap.hasAvoidedEmissions ?? false);
    setAvoidedEmissionsCO2e(n(snap.avoidedEmissionsCO2e) || 0);
    setIsLeadArranger(snap.isLeadArranger ?? false);
    setFacilitatedAmount(n(snap.facilitatedAmount) || 0);
    setCompanyValueFacilitated(n(snap.companyValueForFacilitated) || 0);
    setAnnualEmissions(n(snap.annualEmissions) || 0);
    setInsuranceType(snap.insuranceType || "");
    setPremium(n(snap.premium) || 0);
    setCustomerRevenue(n(snap.customerRevenue) || 0);
    setCompanyEmissions(n(snap.companyEmissions) || 0);
    setTotalProjectCost(n(snap.totalProjectCost) || 0);
    setSpecificPremium(n(snap.specificPremium) || 0);
    setTotalOwnershipCost(n(snap.totalVehicleOwnershipCost) || 0);
    setCededPremium(n(snap.cededPremium) || 0);
    setGrossPremium(n(snap.grossPremium) || 0);
    setCedentIAE(n(snap.cedentIAE) || 0);
    setAvgSectorRevenue(n(snap.averageSectorRevenue) || 0);
    setAvgSectorEF(n(snap.averageSectorEF) || 0);
    setDqSource(snap.dqSource || "VERIFIED_EMISSIONS");
    const persistedEf = editRecord.efMetadata;
    if (persistedEf) {
      setEfMetadata(buildEfMetadata(persistedEf));
    }
  }, [editRecord]);

  // ─── Live preview ────────────────────────────────
  const previewInput = useMemo((): InvestmentInput | null => {
    const hasInput = outstandingAmount > 0 || evic > 0 || totalEquityDebt > 0 ||
      propertyValue > 0 || vehicleValue > 0 || exposure > 0 || pppGDP > 0 ||
      scope1 > 0 || scope2 > 0 || scope3 > 0 || buildingEmissions > 0 ||
      vehicleEmissions > 0 || projectEmissions > 0 || sovereignProduction > 0 ||
      sovereignConsumption > 0 || insuranceType;
    if (!hasInput) return null;
    return {
      valuationDate,
      investeeSectorCode: sectorCode,
      isCashEquivalent,
      isShortPosition,
      isDerivative,
      controllingInterest: controllingInterest ?? false,
      assetClass,
      outstandingAmount: n(outstandingAmount),
      evic: n(evic),
      totalEquityDebt: n(totalEquityDebt),
      propertyValue: n(propertyValue),
      propertyValueType,
      vehicleValueAtOrigination: n(vehicleValue),
      uopEquityDebt: n(uopEquityDebt),
      assetAttributionFactors: assetAttributionFactors.length > 0 ? assetAttributionFactors : undefined,
      collateralEmissions: n(collateralEmissions),
      poolAttributionFactor: n(poolAttribution),
      trancheAttributionFactor: n(trancheAttribution),
      trancheSize: n(trancheSize),
      exposure: n(exposure),
      pppAdjustedGDP: n(pppGDP),
      baseYearOfGDP: n(baseYear),
      investeeScope1: n(scope1),
      investeeScope2: n(scope2),
      investeeScope3: n(scope3),
      buildingEmissions: n(buildingEmissions),
      vehicleEmissions: n(vehicleEmissions),
      projectEmissions: n(projectEmissions),
      sovereignProductionEmissions: n(sovereignProduction),
      sovereignConsumptionEmissions: n(sovereignConsumption),
      hasAvoidedEmissions,
      avoidedEmissionsCO2e: hasAvoidedEmissions ? n(avoidedEmissionsCO2e) : undefined,
      isLeadArranger,
      facilitatedAmount: n(facilitatedAmount),
      companyValueForFacilitated: n(companyValueFacilitated),
      annualEmissions: n(annualEmissions),
      insuranceType: insuranceType || undefined,
      premium: n(premium),
      customerRevenue: n(customerRevenue),
      companyEmissions: n(companyEmissions),
      totalProjectCost: n(totalProjectCost),
      specificPremium: n(specificPremium),
      totalVehicleOwnershipCost: n(totalOwnershipCost),
      cededPremium: n(cededPremium),
      grossPremium: n(grossPremium),
      cedentIAE: n(cedentIAE),
      averageSectorRevenue: n(avgSectorRevenue),
      averageSectorEF: n(avgSectorEF),
      dqSource,
    };
  }, [
    valuationDate, sectorCode, isCashEquivalent, isShortPosition, isDerivative, controllingInterest, assetClass,
    outstandingAmount, evic, totalEquityDebt, propertyValue, propertyValueType, vehicleValue,
    uopEquityDebt, assetAttributionFactors, collateralEmissions, poolAttribution, trancheAttribution,
    trancheSize, exposure, pppGDP, baseYear, scope1, scope2, scope3, buildingEmissions,
    vehicleEmissions, projectEmissions, sovereignProduction, sovereignConsumption,
    hasAvoidedEmissions, avoidedEmissionsCO2e, isLeadArranger, facilitatedAmount,
    companyValueFacilitated, annualEmissions, insuranceType, premium, customerRevenue,
    companyEmissions, totalProjectCost, specificPremium, totalOwnershipCost, cededPremium,
    grossPremium, cedentIAE, avgSectorRevenue, avgSectorEF, dqSource,
  ]);

  const [previewResult, setPreviewResult] = useState<any>(null);

  useEffect(() => {
    if (!previewInput) { setPreviewResult(null); return; }
    const res = calculateInvestment(previewInput);
    setPreviewResult(res);
  }, [previewInput]);

  // ─── Build body ──────────────────────────────────
  const buildBody = (): Record<string, any> => ({
    company,
    userEmail: "",
    financialYear,
    investeeName,
    valuationDate,
    investeeSectorCode: sectorCode,
    assetClass,
    controllingInterest,
    isCashEquivalent,
    isShortPosition,
    isDerivative,
    hasAvoidedEmissions,
    avoidedEmissionsCO2e: hasAvoidedEmissions ? avoidedEmissionsCO2e : undefined,
    isLeadArranger,
    outstandingAmount: n(outstandingAmount),
    evic: n(evic),
    totalEquityDebt: n(totalEquityDebt),
    propertyValue: n(propertyValue),
    propertyValueType,
    vehicleValueAtOrigination: n(vehicleValue),
    uopEquityDebt: n(uopEquityDebt),
    assetAttributionFactors: assetAttributionFactors.length > 0 ? assetAttributionFactors : undefined,
    collateralEmissions: n(collateralEmissions),
    poolAttributionFactor: n(poolAttribution),
    trancheAttributionFactor: n(trancheAttribution),
    investmentAmountInTranche: n(outstandingAmount),
    trancheSize: n(trancheSize),
    exposure: n(exposure),
    pppAdjustedGDP: n(pppGDP),
    baseYearOfGDP: n(baseYear),
    investeeScope1: n(scope1),
    investeeScope2: n(scope2),
    investeeScope3: n(scope3),
    buildingEmissions: n(buildingEmissions),
    vehicleEmissions: n(vehicleEmissions),
    projectEmissions: n(projectEmissions),
    sovereignProductionEmissions: n(sovereignProduction),
    sovereignConsumptionEmissions: n(sovereignConsumption),
    facilitatedAmount: n(facilitatedAmount),
    companyValueForFacilitated: n(companyValueFacilitated),
    annualEmissions: n(annualEmissions),
    insuranceType: insuranceType || undefined,
    premium: n(premium),
    customerRevenue: n(customerRevenue),
    companyEmissions: n(companyEmissions),
    totalProjectCost: n(totalProjectCost),
    specificPremium: n(specificPremium),
    totalVehicleOwnershipCost: n(totalOwnershipCost),
    cededPremium: n(cededPremium),
    grossPremium: n(grossPremium),
    cedentIAE: n(cedentIAE),
    averageSectorRevenue: n(avgSectorRevenue),
    averageSectorEF: n(avgSectorEF),
    dqSource,
    efMetadata,
  });

  // ─── Save ────────────────────────────────────────
  const handleSave = async () => {
    setSaving(true);
    try {
      const body = buildBody();
      if (isEditing && editRecord?._id) {
        body.id = editRecord._id;
      }
      const params = new URLSearchParams({ company: company || "", fy: financialYear });
      const res = await fetch(`/api/ghg/investments?${params}`, {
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
      const res = await fetch(`/api/ghg/investments?${params}`, {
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

  const formula = useMemo(() => {
    if (!previewResult) return "Fill in data to see calculation";
    const fe = previewResult.financedEmissions ?? 0;
    const fae = previewResult.facilitatedEmissions ?? 0;
    const ie = previewResult.insuranceEmissions ?? 0;
    const total = previewResult.totalScope3CO2e ?? 0;
    const att = previewResult.attributionFactor ?? 0;
    const parts: string[] = [];
    if (fe > 0) parts.push(`Financed ${fe.toFixed(4)}`);
    if (fae > 0) parts.push(`Facilitated ${fae.toFixed(4)}`);
    if (ie > 0) parts.push(`Insurance ${ie.toFixed(4)}`);
    return `${assetClass} [AF ${att.toFixed(4)}]: ${parts.length > 0 ? parts.join(" + ") : "—"} = ${total.toFixed(4)} tCO₂e`;
  }, [assetClass, previewResult]);

  const previewInputs = useMemo(() => ({
    investeeName: { label: "Investee", value: investeeName },
    assetClass: { label: "Asset Class", value: assetClass },
    outstandingAmount: { label: "Outstanding", value: outstandingAmount, unit: "$" },
    dqSource: { label: "DQ Source", value: dqSource },
    ...(isSovereign ? {
      exposure: { label: "Exposure", value: exposure, unit: "$" },
      pppGDP: { label: "PPP GDP", value: pppGDP },
    } : {}),
  }), [investeeName, assetClass, outstandingAmount, dqSource, isSovereign, exposure, pppGDP]);

  // Screen 1: Asset Validation
  if (step === "validation") {
    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-[#0f2f4a]">Step 1 — Asset Validation</h2>
        <p className="mb-4 text-sm text-gray-500">Tag assets by type. Cash equivalents = 0 tCO₂e. Short positions & derivatives = Out of Scope.</p>

        <div className="space-y-3">
          <label className="flex items-center gap-3 rounded-lg border border-gray-200 p-3">
            <input type="checkbox" checked={isCashEquivalent} onChange={(e) => setIsCashEquivalent(e.target.checked)} className="h-4 w-4 accent-[#007a5a]" />
            <span className="text-sm text-gray-700">Cash / Cash Equivalents → <strong>0 tCO₂e</strong></span>
          </label>
          <label className="flex items-center gap-3 rounded-lg border border-gray-200 p-3">
            <input type="checkbox" checked={isShortPosition} onChange={(e) => setIsShortPosition(e.target.checked)} className="h-4 w-4 accent-[#007a5a]" />
            <span className="text-sm text-gray-700">Short Position → <strong>Out of Scope per PCAF</strong></span>
          </label>
          <label className="flex items-center gap-3 rounded-lg border border-gray-200 p-3">
            <input type="checkbox" checked={isDerivative} onChange={(e) => setIsDerivative(e.target.checked)} className="h-4 w-4 accent-[#007a5a]" />
            <span className="text-sm text-gray-700">Derivative → <strong>Out of Scope per PCAF</strong></span>
          </label>
        </div>

        <button onClick={() => setStep("control")} className="mt-6 w-full rounded-lg bg-[#007a5a] px-4 py-2 text-sm font-medium text-white hover:bg-[#00694e]">
          Continue
        </button>
      </div>
    );
  }

  // Screen 2: Control Question Gateway
  if (step === "control") {
    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
        <button onClick={() => setStep("validation")} className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1 mb-2">← Back</button>
        <h2 className="mb-4 text-lg font-semibold text-[#0f2f4a]">Step 2 — Control Question</h2>
        <p className="mb-4 text-sm text-gray-500">Does your institution hold a <strong>controlling interest</strong> in this asset or company?</p>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            onClick={() => { setControllingInterest(true); setStep("entry"); }}
            className="rounded-xl border-2 border-gray-200 p-4 text-left transition hover:border-[#007a5a] hover:bg-green-50"
          >
            <span className="block font-medium text-[#0f2f4a]">Yes — Operational/Financial Control</span>
            <span className="text-sm text-gray-500">Bypass PCAF attribution. Input 100% of Scope 1 & 2 into direct corporate inventory.</span>
          </button>
          <button
            onClick={() => { setControllingInterest(false); setStep("entry"); }}
            className="rounded-xl border-2 border-gray-200 p-4 text-left transition hover:border-[#007a5a] hover:bg-green-50"
          >
            <span className="block font-medium text-[#0f2f4a]">No</span>
            <span className="text-sm text-gray-500">Confirm as Scope 3, Category 15 — standard PCAF data entry.</span>
          </button>
        </div>
      </div>
    );
  }

  // Screen 3: Data Entry (with pinned preview + footer)
  if (step === "entry") {
    const showCRE = assetClass === "CRE" || assetClass === "MORTGAGES";
    const showVehicle = assetClass === "MOTOR_VEHICLE";
    const showSovereignDataset = isSovereign;

    return (
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col min-h-0">
        <div className="flex-1 overflow-y-auto min-h-0 space-y-5 pb-3">
          <button onClick={() => setStep("control")} className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1 mb-2">← Back to control question</button>

          <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-[#0f2f4a]">Investment Data Entry</h2>

            {/* General Info */}
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Investee Name</label>
                <input type="text" value={investeeName} onChange={(e) => setInvesteeName(e.target.value)} className="w-full rounded-lg border text-gray-600 border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Financial Year</label>
                <select value={financialYear} onChange={(e) => setFinancialYear(e.target.value)} className="w-full rounded-lg border border-gray-300 text-gray-600 px-3 py-2 text-sm">
                  <option>FY2026</option><option>FY2025</option><option>FY2027</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Valuation Date</label>
                <input type="date" value={valuationDate} onChange={(e) => setValuationDate(e.target.value)} className="w-full rounded-lg border text-gray-600 border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Asset Class</label>
                <select value={assetClass} onChange={(e) => setAssetClass(e.target.value as AssetClass)} className="w-full rounded-lg border border-gray-300 text-gray-600 px-3 py-2 text-sm">
                  {ASSET_CLASS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Sector Code (NACE/GICS)</label>
                <select value={sectorCode} onChange={(e) => setSectorCode(e.target.value)} className="w-full  rounded-lg border border-gray-300 text-gray-600 px-3 py-2 text-sm">
                  {SECTOR_OPTIONS.map((s) => <option key={s} value={s}>{s || "Select..."}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Outstanding Amount ($)</label>
                <input type="number" value={outstandingAmount} onChange={(e) => setOutstandingAmount(n(e.target.value))} className="w-full rounded-lg border text-gray-600 border-gray-300 px-3 py-2 text-sm" />
              </div>
            </div>

            {/* Asset-specific fields */}
            {!isSovereign && !showCRE && !showVehicle && assetClass !== "UOP" && assetClass !== "SECURITIZATION" && (
              <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {(assetClass === "LISTED_EQUITY" || assetClass === "CORP_BONDS") && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Enterprise Value including Cash (EVIC)</label>
                    <input type="number" value={evic} onChange={(e) => setEvic(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 text-gray-600 py-2 text-sm" />
                  </div>
                )}
                {(assetClass === "BUSINESS_LOANS" || assetClass === "UNLISTED_EQUITY" || assetClass === "PROJECT_FINANCE") && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Total Equity + Debt</label>
                    <input type="number" value={totalEquityDebt} onChange={(e) => setTotalEquityDebt(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 text-gray-600 py-2 text-sm" />
                  </div>
                )}
              </div>
            )}

            {/* CRE / Mortgages */}
            {showCRE && (
              <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Property Value ($)</label>
                  <input type="number" value={propertyValue} onChange={(e) => setPropertyValue(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 text-gray-600 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Property Value Type</label>
                  <select value={propertyValueType} onChange={(e) => setPropertyValueType(e.target.value as any)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                    <option value="ORIGINATION">Origination</option>
                    <option value="LATEST_ASSESSED">Latest Assessed</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Building Emissions (tCO₂e)</label>
                  <input type="number" value={buildingEmissions} onChange={(e) => setBuildingEmissions(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 text-gray-600 py-2 text-sm" />
                </div>
              </div>
            )}

            {/* Motor Vehicle */}
            {showVehicle && (
              <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Vehicle Value at Origination ($)</label>
                  <input type="number" value={vehicleValue} onChange={(e) => setVehicleValue(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 text-gray-600 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Vehicle Emissions (tCO₂e)</label>
                  <input type="number" value={vehicleEmissions} onChange={(e) => setVehicleEmissions(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 text-gray-600 py-2 text-sm" />
                </div>
              </div>
            )}

            {/* UoP */}
            {assetClass === "UOP" && (
              <div className="mb-4">
                <div className="mb-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">UoP Equity + Debt</label>
                    <input type="number" value={uopEquityDebt} onChange={(e) => setUopEquityDebt(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 text-gray-600 py-2 text-sm" />
                  </div>
                </div>
                <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-medium text-gray-600">Asset Attribution Factors (double attribution)</span>
                    <button
                      type="button"
                      onClick={() => setAssetAttributionFactors([...assetAttributionFactors, { factor: 0, emissions: 0 }])}
                      className="rounded bg-[#007a5a] px-2 py-1 text-xs text-white"
                    >
                      + Add Asset
                    </button>
                  </div>
                  {assetAttributionFactors.length === 0 && (
                    <p className="text-xs text-gray-400">No assets added — attribution factor will be 0.</p>
                  )}
                  {assetAttributionFactors.map((aaf, i) => (
                    <div key={i} className="mb-2 flex items-center gap-2">
                      <input
                        type="number"
                        step="0.01"
                        placeholder="Factor"
                        value={aaf.factor}
                        onChange={(e) => {
                          const copy = [...assetAttributionFactors];
                          copy[i] = { ...copy[i], factor: n(e.target.value) };
                          setAssetAttributionFactors(copy);
                        }}
                        className="w-24 rounded border border-gray-300 text-gray-600 px-2 py-1 text-sm"
                      />
                      <input
                        type="number"
                        placeholder="Emissions (tCO₂e)"
                        value={aaf.emissions}
                        onChange={(e) => {
                          const copy = [...assetAttributionFactors];
                          copy[i] = { ...copy[i], emissions: n(e.target.value) };
                          setAssetAttributionFactors(copy);
                        }}
                        className="flex-1 rounded border border-gray-300 text-gray-600 px-2 py-1 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setAssetAttributionFactors(assetAttributionFactors.filter((_, j) => j !== i))}
                        className="text-xs text-red-500 hover:text-red-700"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Securitization */}
            {assetClass === "SECURITIZATION" && (
              <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Collateral Emissions</label>
                  <input type="number" value={collateralEmissions} onChange={(e) => setCollateralEmissions(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 text-gray-600 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Pool Attribution</label>
                  <input type="number" step="0.01" value={poolAttribution} onChange={(e) => setPoolAttribution(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 text-gray-600 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Tranche Attribution</label>
                  <input type="number" step="0.01" value={trancheAttribution} onChange={(e) => setTrancheAttribution(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 text-gray-600 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Tranche Size ($)</label>
                  <input type="number" value={trancheSize} onChange={(e) => setTrancheSize(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 text-gray-600 py-2 text-sm" />
                </div>
              </div>
            )}

            {/* Sovereign */}
            {isSovereign && (
              <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Exposure ($)</label>
                  <input type="number" value={exposure} onChange={(e) => setExposure(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 text-gray-600 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">PPP-Adjusted GDP</label>
                  <input type="number" value={pppGDP} onChange={(e) => setPppGDP(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 text-gray-600 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Base Year of GDP</label>
                  <input type="number" value={baseYear} onChange={(e) => setBaseYear(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 text-gray-600 py-2 text-sm" />
                </div>
              </div>
            )}

            {/* Investee Emissions */}
            <div className="mb-6 rounded-lg border border-gray-200 bg-gray-50 p-4">
              <h3 className="mb-3 text-sm font-semibold text-gray-600">Investee Emissions</h3>
              <div className="grid grid-cols-1 gap-4  text-gray-600 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs text-gray-500">Scope 1 (tCO₂e)</label>
                  <input type="number" value={scope1} onChange={(e) => setScope1(n(e.target.value))} className="w-full rounded border border-gray-300 text-gray-600 px-2 py-1.5 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-gray-500">Scope 2 (tCO₂e)</label>
                  <input type="number" value={scope2} onChange={(e) => setScope2(n(e.target.value))} className="w-full rounded border border-gray-300 text-gray-600 px-2 py-1.5 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-gray-500">Scope 3 (tCO₂e)</label>
                  <input type="number" value={scope3} onChange={(e) => setScope3(n(e.target.value))} className="w-full rounded border border-gray-300 text-gray-600 px-2 py-1.5 text-sm" />
                </div>
              </div>
              {showCRE && (
                <div className="mt-3">
                  <label className="mb-1 block text-xs text-gray-500">Building Emissions (tCO₂e)</label>
                  <input type="number" value={buildingEmissions} onChange={(e) => setBuildingEmissions(n(e.target.value))} className="w-full rounded border border-gray-300 text-gray-600 px-2 py-1.5 text-sm" />
                </div>
              )}
              {isSovereign && (
                <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs text-gray-500">Production-Based Emissions</label>
                    <input type="number" value={sovereignProduction} onChange={(e) => setSovereignProduction(n(e.target.value))} className="w-full rounded border border-gray-300 text-gray-600 px-2 py-1.5 text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-gray-500">Consumption-Based Emissions</label>
                    <input type="number" value={sovereignConsumption} onChange={(e) => setSovereignConsumption(n(e.target.value))} className="w-full rounded border border-gray-300 text-gray-600 px-2 py-1.5 text-sm" />
                  </div>
                </div>
              )}
            </div>

            {/* Avoided Emissions (Project Finance) */}
            {isProject && (
              <div className="mb-6 rounded-lg border border-yellow-200 bg-yellow-50 p-4">
                <label className="flex items-center gap-3">
                  <input type="checkbox" checked={hasAvoidedEmissions} onChange={(e) => setHasAvoidedEmissions(e.target.checked)} className="h-4 w-4 accent-[#007a5a]" />
                  <span className="text-sm font-medium text-gray-700">This project calculates Avoided Emissions (e.g., Renewable energy generation)</span>
                </label>
                {hasAvoidedEmissions && (
                  <div className="mt-3">
                    <label className="mb-1 block text-xs text-gray-500">Avoided Emissions (tCO₂e) — will be routed to "Outside of Scopes" if negative</label>
                    <input type="number" value={avoidedEmissionsCO2e} onChange={(e) => setAvoidedEmissionsCO2e(n(e.target.value))} className="w-full rounded border border-gray-300 text-gray-600 px-2 py-1.5 text-sm" />
                  </div>
                )}
              </div>
            )}

            {/* Facilitated Emissions (Capital Markets) */}
            <div className="mb-6 rounded-lg border border-blue-200 bg-blue-50 p-4">
              <label className="flex items-center gap-3">
                <input type="checkbox" checked={isLeadArranger} onChange={(e) => setIsLeadArranger(e.target.checked)} className="h-4 w-4 accent-[#007a5a]" />
                <span className="text-sm font-medium text-gray-700">My institution acted as Lead Arranger or Active Bookrunner</span>
              </label>
              {isLeadArranger && (
                <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs text-gray-500">Facilitated Amount ($)</label>
                    <input type="number" value={facilitatedAmount} onChange={(e) => setFacilitatedAmount(n(e.target.value))} className="w-full rounded border border-gray-300 text-gray-600 px-2 py-1.5 text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-gray-500">Company Value ($)</label>
                    <input type="number" value={companyValueFacilitated} onChange={(e) => setCompanyValueFacilitated(n(e.target.value))} className="w-full rounded border border-gray-300 text-gray-600 px-2 py-1.5 text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-gray-500">Annual Emissions (tCO₂e)</label>
                    <input type="number" value={annualEmissions} onChange={(e) => setAnnualEmissions(n(e.target.value))} className="w-full rounded border border-gray-300 text-gray-600 px-2 py-1.5 text-sm" />
                  </div>
                </div>
              )}
            </div>

            {/* Insurance */}
            <div className="mb-6 rounded-lg border border-purple-200 bg-purple-50 p-4">
              <h3 className="mb-3 text-sm font-semibold text-gray-600">Insurance-Associated Emissions</h3>
              <div className="mb-3">
                <select value={insuranceType} onChange={(e) => setInsuranceType(e.target.value as InsuranceType)} className="w-full rounded-lg border border-gray-300 text-gray-600 px-3 py-2 text-sm">
                  <option value="">None — Skip Insurance</option>
                  <option value="COMMERCIAL_LINES">Commercial Lines</option>
                  <option value="PROJECT_INSURANCE">Project Insurance</option>
                  <option value="PERSONAL_MOTOR">Personal Motor</option>
                  <option value="TREATY_REINSURANCE_A">Treaty Reinsurance — Method A</option>
                  <option value="TREATY_REINSURANCE_B">Treaty Reinsurance — Method B</option>
                </select>
              </div>
              {insuranceType && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs text-gray-500">Premium ($)</label>
                    <input type="number" value={premium} onChange={(e) => setPremium(n(e.target.value))} className="w-full rounded border border-gray-300 text-gray-600 px-2 py-1.5 text-sm" />
                  </div>
                  {insuranceType === "COMMERCIAL_LINES" && (
                    <div>
                      <label className="mb-1 block text-xs text-gray-500">Customer Revenue ($)</label>
                      <input type="number" value={customerRevenue} onChange={(e) => setCustomerRevenue(n(e.target.value))} className="w-full rounded border border-gray-300 text-gray-600 px-2 py-1.5 text-sm" />
                    </div>
                  )}
                  {insuranceType === "COMMERCIAL_LINES" && (
                    <div>
                      <label className="mb-1 block text-xs text-gray-500">Company Emissions (tCO₂e)</label>
                      <input type="number" value={companyEmissions} onChange={(e) => setCompanyEmissions(n(e.target.value))} className="w-full rounded border border-gray-300 text-gray-600 px-2 py-1.5 text-sm" />
                    </div>
                  )}
                  {insuranceType === "PROJECT_INSURANCE" && (
                    <div>
                      <label className="mb-1 block text-xs text-gray-500">Total Project Cost ($)</label>
                      <input type="number" value={totalProjectCost} onChange={(e) => setTotalProjectCost(n(e.target.value))} className="w-full rounded border border-gray-300 text-gray-600 px-2 py-1.5 text-sm" />
                    </div>
                  )}
                  {insuranceType === "PERSONAL_MOTOR" && (
                    <div>
                      <label className="mb-1 block text-xs text-gray-500">Total Vehicle Ownership Cost ($)</label>
                      <input type="number" value={totalOwnershipCost} onChange={(e) => setTotalOwnershipCost(n(e.target.value))} className="w-full rounded border border-gray-300 text-gray-600 px-2 py-1.5 text-sm" />
                    </div>
                  )}
                  {(insuranceType === "TREATY_REINSURANCE_A" || insuranceType === "TREATY_REINSURANCE_B") && (
                    <>
                      <div>
                        <label className="mb-1 block text-xs text-gray-500">Ceded Premium ($)</label>
                        <input type="number" value={cededPremium} onChange={(e) => setCededPremium(n(e.target.value))} className="w-full rounded border border-gray-300 text-gray-600 px-2 py-1.5 text-sm" />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-gray-500">Gross Premium ($)</label>
                        <input type="number" value={grossPremium} onChange={(e) => setGrossPremium(n(e.target.value))} className="w-full rounded border border-gray-300 text-gray-600 px-2 py-1.5 text-sm" />
                      </div>
                    </>
                  )}
                  {insuranceType === "TREATY_REINSURANCE_A" && (
                    <div>
                      <label className="mb-1 block text-xs text-gray-500">Cedent IAE (tCO₂e)</label>
                      <input type="number" value={cedentIAE} onChange={(e) => setCedentIAE(n(e.target.value))} className="w-full rounded border border-gray-300 text-gray-600 px-2 py-1.5 text-sm" />
                    </div>
                  )}
                  {insuranceType === "TREATY_REINSURANCE_B" && (
                    <>
                      <div>
                        <label className="mb-1 block text-xs text-gray-500">Avg Sector Revenue ($)</label>
                        <input type="number" value={avgSectorRevenue} onChange={(e) => setAvgSectorRevenue(n(e.target.value))} className="w-full rounded border border-gray-300 text-gray-600 px-2 py-1.5 text-sm" />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-gray-500">Avg Sector EF (tCO₂e/$)</label>
                        <input type="number" step="0.0001" value={avgSectorEF} onChange={(e) => setAvgSectorEF(n(e.target.value))} className="w-full rounded border border-gray-300 text-gray-600 px-2 py-1.5 text-sm" />
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* DQ Source */}
            <div className="mb-6">
              <label className="mb-1 block text-xs font-medium text-gray-600">Data Quality Source</label>
              <select value={dqSource} onChange={(e) => setDqSource(e.target.value as DQDataSource)} className="w-full text-gray-600 rounded-lg border border-gray-300 px-3 text-gray-600 py-2 text-sm">
                <option value="VERIFIED_EMISSIONS">Score 1 — Verified Emissions</option>
                <option value="METERED_ENERGY">Score 1 — Metered Energy</option>
                <option value="UNVERIFIED_EMISSIONS">Score 2 — Unverified Emissions</option>
                <option value="UNVERIFIED_PRIMARY_ENERGY">Score 2 — Unverified Primary Energy</option>
                <option value="PHYSICAL_OUTPUT">Score 3 — Physical Output × EF</option>
                <option value="REVENUE_EEIO">Score 4 — Revenue / EEIO Sector EF</option>
                <option value="ASSET_EEIO">Score 5 — Asset / Economy-wide EF</option>
              </select>
            </div>

            {/* Emission Factor Source */}
            <EmissionFactorBlock category="EEIO" value={efMetadata} onChange={setEfMetadata} />
          </div>
        </div>

        {/* Pinned bottom: preview + footer */}
        <div className="flex-shrink-0 border-t border-gray-200 bg-[#f7fafc] pt-3 pb-1">
          <LiveCalcPreview
            compact
            efMetadata={efMetadata}
            inputs={previewInputs}
            formula={formula}
            result={previewResult?.totalScope3CO2e ?? 0}
            resultUnit="tCO2e"
          />

          <GatewayFooter
            onCancel={() => setStep("control")}
            onSaveDraft={handleSaveDraft}
            onSave={handleSave}
            saving={saving}
          />
        </div>
      </div>
    );
  }

  // Screen 4: Results
  if (step === "result" && result) {
    const r = result;
    const isSov = r.dualDataset;

    return (
      <div className="mx-auto max-w-3xl space-y-4">
        {/* Widget A — Main Footprint */}
        <div className="rounded-xl border border-green-200 bg-green-50 p-6">
          <h2 className="mb-1 text-sm font-semibold text-gray-500 uppercase tracking-wide">Widget A — PCAF Footprint</h2>

          <div className="mb-4 rounded-lg bg-[#0f2f4a] p-4 text-white">
            <span className="text-3xl font-bold">{r.totalScope3CO2e.toFixed(2)}</span>
            <span className="ml-2 text-sm text-gray-300">tCO₂e Total Scope 3 (Cat 15)</span>
          </div>

          <div className="space-y-2">
            <div className="flex text-gray-600 justify-between rounded bg-white px-3 py-2 text-sm">
              <span>Financed Emissions</span>
              <span className="font-medium">{r.financedEmissions?.toFixed(2)} tCO₂e</span>
            </div>
            <div className="flex text-gray-600 justify-between rounded bg-white px-3 py-2 text-sm">
              <span>Facilitated Emissions</span>
              <span className="font-medium">{r.facilitatedEmissions?.toFixed(2)} tCO₂e</span>
            </div>
            <div className="flex text-gray-600 justify-between rounded bg-white px-3 py-2 text-sm">
              <span>Insurance-Associated Emissions</span>
              <span className="font-medium">{r.insuranceEmissions?.toFixed(2)} tCO₂e</span>
            </div>
          </div>

          {/* DQ Scores — strictly separated */}
          <div className="mt-4 flex gap-4">
            <div className="rounded-lg bg-white px-4 py-2 text-sm shadow-sm">
              <span className="text-gray-500">Scope 1 & 2 DQ: </span>
              <span className="font-bold text-[#007a5a]">{r.dqScores?.scope1_2 || "—"}</span>
            </div>
            <div className="rounded-lg bg-white px-4 py-2 text-sm shadow-sm">
              <span className="text-gray-500">Scope 3 DQ: </span>
              <span className="font-bold text-[#007a5a]">{r.dqScores?.scope3 || "—"}</span>
            </div>
          </div>
        </div>

        {/* Controlling Interest — PCAF bypass */}
        {r.metadata?.bypassPCAF && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-6">
            <h2 className="mb-1 text-sm font-semibold text-gray-500 uppercase tracking-wide">Controlling Interest — PCAF Bypassed</h2>
            <div className="rounded-lg bg-white p-4">
              <p className="text-sm text-amber-700">Reporting entity has controlling interest; emissions reported as direct inventory (Scope 1+2) per PCAF guidance.</p>
              <p className="mt-2 text-lg font-semibold text-amber-800">{r.scope1_2?.toFixed(2)} tCO₂e Scope 1 & 2 (Direct Inventory)</p>
            </div>
          </div>
        )}

        {/* Widget B — Avoided Emissions / Climate Contributions */}
        {r.avoidedEmissions?.hasAvoidedEmissions && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-6">
            <h2 className="mb-1 text-sm font-semibold text-gray-500 uppercase tracking-wide">Widget B — Avoided Emissions</h2>
            <div className="rounded-lg bg-white p-4">
              {r.avoidedEmissions.blocked ? (
                <div>
                  <p className="text-sm text-yellow-700">⚠ Blocked from main footprint per Avoided Emissions Firewall</p>
                  <p className="mt-1 text-lg font-semibold text-blue-700">{r.avoidedEmissions.outsideOfScopesCO2e} tCO₂e routed to "Outside of Scopes"</p>
                </div>
              ) : (
                <p className="text-sm text-gray-600">Avoided emissions within normal range.</p>
              )}
            </div>
          </div>
        )}

        {/* Dual Dataset (Sovereign) */}
        {isSov && (
          <div className="rounded-xl border border-purple-200 bg-purple-50 p-6">
            <h2 className="mb-1 text-sm font-semibold text-gray-500 uppercase tracking-wide">Dual Dataset — Sovereign</h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-lg bg-white p-4 text-center">
                <p className="text-xs text-gray-500">Production-Based</p>
                <p className="text-xl font-bold text-[#0f2f4a]">{r.dualDataset?.productionBased?.toFixed(2)} tCO₂e</p>
              </div>
              <div className="rounded-lg bg-white p-4 text-center">
                <p className="text-xs text-gray-500">Consumption-Based</p>
                <p className="text-xl font-bold text-[#0f2f4a]">{r.dualDataset?.consumptionBased?.toFixed(2)} tCO₂e</p>
              </div>
            </div>
            {r.dualDataset?.baseYear && <p className="mt-2 text-xs text-gray-400">GDP Base Year: {r.dualDataset.baseYear}</p>}
          </div>
        )}

        {/* Asset Validation */}
        {r.assetValidation?.tag !== "STANDARD" && (
          <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm text-gray-600">
            Asset validation: {r.assetValidation.tag} — {r.assetValidation.outOfScopeNote || ""}
          </div>
        )}

        <div className="flex gap-3">
          <button
            onClick={() => { onComplete(); onClose?.(); }}
            className="rounded-lg bg-[#007a5a] px-4 py-2 text-sm font-medium text-white hover:bg-[#00694e]"
          >
            Done
          </button>
        </div>
      </div>
    );
  }

  return null;
}
