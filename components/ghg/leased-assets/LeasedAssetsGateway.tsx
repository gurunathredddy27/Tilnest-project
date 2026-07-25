"use client";

import { useState, useEffect, useMemo } from "react";
import { useCompany } from "@/context/CompanyContext";
import type {
  ControlMethod, AssetDirection, LeaseType, AssetCategory, Tier,
  SubMeterScope, BuildingType, EquipmentCategory,
} from "@/lib/ghg/leasedAssetsEngine";
import { calculateLeasedAsset } from "@/lib/ghg/leasedAssetsEngine";
import { buildEfMetadata, type EfMetadata } from "@/lib/ghg/ef-metadata";
import EmissionFactorBlock from "@/components/ghg/shared/EmissionFactorBlock";
import DataExceptions from "@/components/ghg/shared/DataExceptions";
import LiveCalcPreview from "@/components/ghg/shared/LiveCalcPreview";
import GatewayFooter from "@/components/ghg/shared/GatewayFooter";

type Step = "routing" | "details" | "tier" | "entry" | "result";

type Props = {
  onComplete: () => void;
  onCancel: () => void;
  onClose?: () => void;
  onSaved?: () => void;
  editRecord?: any | null;
  defaultFinancialYear?: string;
};

const BUILDING_OPTIONS: { value: BuildingType; label: string }[] = [
  { value: "OFFICE", label: "Office" },
  { value: "WAREHOUSE", label: "Warehouse" },
  { value: "INDUSTRIAL", label: "Industrial" },
  { value: "RETAIL", label: "Retail" },
  { value: "OTHER", label: "Other" },
];

const EQUIPMENT_OPTIONS: { value: EquipmentCategory; label: string }[] = [
  { value: "IT_EQUIPMENT", label: "IT Equipment" },
  { value: "HEAVY_MACHINERY", label: "Heavy Machinery" },
  { value: "FLEET_VEHICLES", label: "Fleet Vehicles" },
  { value: "SERVERS", label: "Servers" },
  { value: "OTHER", label: "Other" },
];

const CURRENCY_OPTIONS = ["USD", "EUR", "GBP", "JPY", "CHF", "INR", "SGD", "AED", "BRL", "CAD"];

const n = (v: any) => Number(v);

export default function LeasedAssetsGateway({ onComplete, onCancel, onClose, onSaved, editRecord, defaultFinancialYear }: Props) {
  const { company } = useCompany();
  const isEditing = !!editRecord;
  const [step, setStep] = useState<Step>(isEditing ? "entry" : "routing");
  const [result, setResult] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [efMetadata, setEfMetadata] = useState<EfMetadata>(buildEfMetadata({}));

  // Routing
  const [controlMethod, setControlMethod] = useState<ControlMethod | null>(null);
  const [assetDirection, setAssetDirection] = useState<AssetDirection | null>(null);
  const [hasOperationalControl, setHasOperationalControl] = useState<boolean | null>(null);
  const [leaseType, setLeaseType] = useState<LeaseType | null>(null);

  // Details
  const [label, setLabel] = useState("");
  const [financialYear, setFinancialYear] = useState(defaultFinancialYear || "FY2026");
  const [assetCategory, setAssetCategory] = useState<AssetCategory | null>(null);
  const [monthsActive, setMonthsActive] = useState(12);

  // Tier
  const [tier, setTier] = useState<Tier | null>(null);

  // ─── Real Estate ──────────────────────────────────
  const [energyKWh, setEnergyKWh] = useState(0);
  const [gridEF, setGridEF] = useState(0.4);
  const [refrigerantKg, setRefrigerantKg] = useState(0);
  const [gwp, setGwp] = useState(0);
  const [subMeterScope, setSubMeterScope] = useState<SubMeterScope>("FULL_BUILDING");
  const [leasedAreaSqm, setLeasedAreaSqm] = useState(0);
  const [totalBuildingAreaSqm, setTotalBuildingAreaSqm] = useState(0);
  const [buildingType, setBuildingType] = useState<BuildingType>("OFFICE");
  const [facilityPostcode, setFacilityPostcode] = useState("");
  const [annualLeaseCostRE, setAnnualLeaseCostRE] = useState(0);
  const [currencyRE, setCurrencyRE] = useState("USD");
  const [taxIncludedRE, setTaxIncludedRE] = useState(false);
  const [spendYearRE, setSpendYearRE] = useState(2026);

  // ─── Vehicles & Equipment ─────────────────────────
  const [fuelVolume, setFuelVolume] = useState(0);
  const [fuelType, setFuelType] = useState("DIESEL");
  const [kWh, setKwh] = useState(0);
  const [annualOperatingHours, setAnnualOperatingHours] = useState(0);
  const [powerSizeKW, setPowerSizeKW] = useState(0);
  const [equipCategory, setEquipCategory] = useState<EquipmentCategory>("IT_EQUIPMENT");
  const [annualLeaseCostVE, setAnnualLeaseCostVE] = useState(0);
  const [currencyVE, setCurrencyVE] = useState("USD");
  const [taxIncludedVE, setTaxIncludedVE] = useState(false);
  const [spendYearVE, setSpendYearVE] = useState(2026);
  const [veEquipCategory, setVeEquipCategory] = useState<EquipmentCategory>("IT_EQUIPMENT");

  // ─── EF overrides — composite keys matching engine expectations ───
  const efOverrides = useMemo(() => {
    if (efMetadata.efSource === "CUSTOM" || efMetadata.efValue <= 0) return undefined;
    const v = efMetadata.efValue;
    if (!assetCategory || !tier) return undefined;

    if (assetCategory === "REAL_ESTATE") {
      if (tier === "TIER_1") return { "GRID_EF": v };
      if (tier === "TIER_2") return { [`BUILDING_INTENSITY:${buildingType}_TENANT`]: v, [`BUILDING_INTENSITY:${buildingType}_BASE`]: v };
      if (tier === "TIER_3") return { "EEIO:REAL_ESTATE": v };
    }
    if (assetCategory === "VEHICLES_EQUIPMENT") {
      if (tier === "TIER_1" || tier === "TIER_2") return { [`FUEL_COMBUSTION:${fuelType}`]: v };
      if (tier === "TIER_3") return { [`EEIO:${veEquipCategory}`]: v };
    }
    return undefined;
  }, [efMetadata, assetCategory, tier, buildingType, fuelType, veEquipCategory]);

  // Determine which EF category to show based on assetCategory + tier
  const efBlockCategory = useMemo(() => {
    if (!assetCategory || !tier) return "GRID_EF";
    if (assetCategory === "REAL_ESTATE") {
      if (tier === "TIER_1") return "GRID_EF";
      if (tier === "TIER_2") return "BUILDING_INTENSITY";
      return "EEIO";
    }
    if (tier === "TIER_3") return "EEIO";
    return "FUEL_COMBUSTION";
  }, [assetCategory, tier]);

  // When user changes the EF in the EmissionFactorBlock, propagate to form fields
  const handleEfMetadataChange = (next: EfMetadata) => {
    setEfMetadata(next);
    if (assetCategory === "REAL_ESTATE" && tier === "TIER_1" && next.efValue > 0) {
      setGridEF(next.efValue);
    }
  };

  // ─── Routing helpers ──────────────────────────────
  const isScope12 =
    (controlMethod === "OPERATIONAL_CONTROL" && hasOperationalControl === true) ||
    (controlMethod === "FINANCIAL_CONTROL" && leaseType === "CAPITAL_FINANCE");

  const routingLabel = !assetDirection ? "" :
    isScope12 ? "Scope 1 & 2" :
    assetDirection === "UPSTREAM" ? "Scope 3, Cat 8 (Upstream)" :
    "Scope 3, Cat 13 (Downstream)";

  // ─── Pre-populate from editRecord ────────────────
  useEffect(() => {
    if (!editRecord) return;
    const snap = editRecord.inputSnapshot || editRecord;
    setLabel(snap.label || editRecord.label || "");
    setFinancialYear(snap.financialYear || editRecord.financialYear || "FY2026");
    setControlMethod(snap.controlMethod || editRecord.controlMethod || null);
    setAssetDirection(snap.assetDirection || editRecord.assetDirection || null);
    setHasOperationalControl(snap.hasOperationalControl ?? editRecord.hasOperationalControl ?? null);
    setLeaseType(snap.leaseType || editRecord.leaseType || null);
    setAssetCategory(snap.assetCategory || editRecord.assetCategory || null);
    setMonthsActive(snap.monthsActive ?? editRecord.monthsActive ?? 12);
    setTier(snap.tier || editRecord.tier || null);

    if (snap.assetCategory === "REAL_ESTATE" && snap.realEstate) {
      const re = snap.realEstate;
      setEnergyKWh(re.energyKWh ?? 0);
      setGridEF(re.gridEF ?? 0.4);
      setRefrigerantKg(re.refrigerantKg ?? 0);
      setGwp(re.gwp ?? 0);
      setSubMeterScope(re.subMeterScope || "FULL_BUILDING");
      setLeasedAreaSqm(re.leasedAreaSqm ?? 0);
      setTotalBuildingAreaSqm(re.totalBuildingAreaSqm ?? 0);
      setBuildingType(re.buildingType || "OFFICE");
      setFacilityPostcode(re.facilityPostcode || "");
      setAnnualLeaseCostRE(re.annualLeaseCost ?? 0);
      setCurrencyRE(re.currency || "USD");
      setTaxIncludedRE(re.taxIncluded ?? false);
      setSpendYearRE(re.spendYear ?? 2026);
    }

    if (snap.assetCategory === "VEHICLES_EQUIPMENT" && snap.vehiclesEquipment) {
      const ve = snap.vehiclesEquipment;
      setFuelVolume(ve.fuelVolume ?? 0);
      setFuelType(ve.fuelType || "DIESEL");
      setKwh(ve.kWh ?? 0);
      setAnnualOperatingHours(ve.annualOperatingHours ?? 0);
      setPowerSizeKW(ve.powerSizeKW ?? 0);
      setEquipCategory(ve.equipmentCategory || "IT_EQUIPMENT");
      setAnnualLeaseCostVE(ve.annualLeaseCost ?? 0);
      setCurrencyVE(ve.currency || "USD");
      setTaxIncludedVE(ve.taxIncluded ?? false);
      setSpendYearVE(ve.spendYear ?? 2026);
      setVeEquipCategory(ve.category || "IT_EQUIPMENT");
    }

    const persistedEf = editRecord.efMetadata;
    if (persistedEf) {
      setEfMetadata(buildEfMetadata(persistedEf));
    }
  }, [editRecord]);

  // ─── Live preview ────────────────────────────────
  const previewInput = useMemo(() => {
    if (step !== "entry" || !controlMethod || !assetDirection || !assetCategory || !tier) return null;
    const base: any = {
      controlMethod, assetDirection, monthsActive: n(monthsActive),
      assetCategory, tier, efOverrides,
    };
    if (controlMethod === "OPERATIONAL_CONTROL") {
      base.hasOperationalControl = hasOperationalControl;
    } else {
      base.leaseType = leaseType;
    }
    if (assetCategory === "REAL_ESTATE") {
      base.realEstate = { subMeterScope, buildingType };
      if (tier === "TIER_1") {
        base.realEstate.energyKWh = n(energyKWh);
        base.realEstate.gridEF = n(gridEF);
        base.realEstate.refrigerantKg = n(refrigerantKg);
        base.realEstate.gwp = n(gwp);
        if (subMeterScope === "TENANT_ONLY") {
          base.realEstate.leasedAreaSqm = n(leasedAreaSqm);
          base.realEstate.totalBuildingAreaSqm = n(totalBuildingAreaSqm);
        }
      }
      if (tier === "TIER_2") {
        base.realEstate.facilityPostcode = facilityPostcode;
        base.realEstate.leasedAreaSqm = n(leasedAreaSqm);
        base.realEstate.totalBuildingAreaSqm = n(totalBuildingAreaSqm);
      }
      if (tier === "TIER_3") {
        base.realEstate.annualLeaseCost = n(annualLeaseCostRE);
        base.realEstate.currency = currencyRE;
        base.realEstate.taxIncluded = taxIncludedRE;
        base.realEstate.spendYear = n(spendYearRE);
      }
    }
    if (assetCategory === "VEHICLES_EQUIPMENT") {
      base.vehiclesEquipment = {};
      if (tier === "TIER_1") {
        base.vehiclesEquipment.fuelVolume = n(fuelVolume);
        base.vehiclesEquipment.fuelType = fuelType;
        base.vehiclesEquipment.kWh = n(kWh);
      }
      if (tier === "TIER_2") {
        base.vehiclesEquipment.annualOperatingHours = n(annualOperatingHours);
        base.vehiclesEquipment.powerSizeKW = n(powerSizeKW);
        base.vehiclesEquipment.equipmentCategory = equipCategory;
      }
      if (tier === "TIER_3") {
        base.vehiclesEquipment.annualLeaseCost = n(annualLeaseCostVE);
        base.vehiclesEquipment.currency = currencyVE;
        base.vehiclesEquipment.taxIncluded = taxIncludedVE;
        base.vehiclesEquipment.spendYear = n(spendYearVE);
        base.vehiclesEquipment.category = veEquipCategory;
      }
    }
    return base;
  }, [step, controlMethod, assetDirection, hasOperationalControl, leaseType, assetCategory, tier, monthsActive,
    energyKWh, gridEF, refrigerantKg, gwp, subMeterScope, leasedAreaSqm, totalBuildingAreaSqm, buildingType,
    facilityPostcode, annualLeaseCostRE, currencyRE, taxIncludedRE, spendYearRE,
    fuelVolume, fuelType, kWh, annualOperatingHours, powerSizeKW, equipCategory,
    annualLeaseCostVE, currencyVE, taxIncludedVE, spendYearVE, veEquipCategory, efOverrides]);

  const [previewResult, setPreviewResult] = useState<any>(null);

  useEffect(() => {
    if (!previewInput) { setPreviewResult(null); return; }
    let cancelled = false;
    calculateLeasedAsset(previewInput).then((res) => {
      if (!cancelled) setPreviewResult(res);
    }).catch(() => {
      if (!cancelled) setPreviewResult(null);
    });
    return () => { cancelled = true; };
  }, [previewInput]);

  const formula = useMemo(() => {
    if (!assetCategory || !tier || !previewResult) return "Fill in data to see calculation";
    const isRE = assetCategory === "REAL_ESTATE";
    const total = (previewResult.scope3CO2e ?? 0) + (previewResult.scope1_2CO2e ?? 0);
    const pr = previewResult.prorationMultiplier ?? 1;
    if (isRE) {
      const meta = previewResult.realEstateResult?.metadata;
      if (tier === "TIER_1") {
        const ekWh = meta?.energyKWh ?? energyKWh;
        const gEF = meta?.gridEF ?? gridEF;
        const rKg = meta?.refrigerantKg ?? refrigerantKg;
        const gwpVal = meta?.gwp ?? gwp;
        return `${ekWh} kWh × ${(gEF / 1000).toFixed(4)} tCO₂e/kWh + ${rKg} kg × ${gwpVal} GWP = ${total.toFixed(4)} tCO₂e`;
      }
      if (tier === "TIER_2") {
        const la = meta?.leasedAreaSqm ?? leasedAreaSqm;
        const te = meta?.tenantIntensityFactor ?? 0;
        const ba = meta?.baseIntensityFactor ?? 0;
        return `${la} m² × (${te.toFixed(4)} + ${ba.toFixed(4)}) EF × pr ${pr.toFixed(2)} = ${total.toFixed(4)} tCO₂e`;
      }
      if (tier === "TIER_3") {
        const sc = meta?.baseCost ?? annualLeaseCostRE;
        const ef = meta?.eeioFactor ?? 0;
        return `$${sc} × ${(ef / 1000).toFixed(6)} tCO₂e/$ × pr ${pr.toFixed(2)} = ${total.toFixed(4)} tCO₂e`;
      }
    } else {
      const meta = previewResult.vehiclesEquipmentResult?.metadata;
      if (tier === "TIER_1") {
        const fv = meta?.fuelVolume ?? fuelVolume;
        const ft = meta?.fuelType ?? fuelType;
        const ekWh = meta?.kWh ?? kWh;
        return `${fv} L ${ft} + ${ekWh} kWh × EF = ${total.toFixed(4)} tCO₂e`;
      }
      if (tier === "TIER_2") {
        const h = meta?.annualOperatingHours ?? annualOperatingHours;
        const kw = meta?.powerSizeKW ?? powerSizeKW;
        const lf = meta?.loadFactor ?? 0.5;
        return `${h} h × ${kw} kW × ${lf} LF × EF × pr ${pr.toFixed(2)} = ${total.toFixed(4)} tCO₂e`;
      }
      if (tier === "TIER_3") {
        const sc = meta?.baseCost ?? annualLeaseCostVE;
        const ef = meta?.eeioFactor ?? 0;
        return `$${sc} × ${(ef / 1000).toFixed(6)} tCO₂e/$ × pr ${pr.toFixed(2)} = ${total.toFixed(4)} tCO₂e`;
      }
    }
    return "";
  }, [assetCategory, tier, previewResult, energyKWh, gridEF, refrigerantKg, gwp, leasedAreaSqm, annualLeaseCostRE, fuelVolume, fuelType, kWh, annualOperatingHours, powerSizeKW, annualLeaseCostVE]);

  // ─── Build body ──────────────────────────────────
  const buildBody = () => {
    const body: any = {
      company, userEmail: "", financialYear, label,
      controlMethod, assetDirection,
      monthsActive: n(monthsActive),
      assetCategory, tier,
      efMetadata,
      efOverrides,
    };
    if (controlMethod === "OPERATIONAL_CONTROL") {
      body.hasOperationalControl = hasOperationalControl;
    } else {
      body.leaseType = leaseType;
    }
    if (assetCategory === "REAL_ESTATE") {
      body.realEstate = { subMeterScope, buildingType };
      if (tier === "TIER_1") {
        body.realEstate.energyKWh = n(energyKWh);
        body.realEstate.gridEF = n(gridEF);
        body.realEstate.refrigerantKg = n(refrigerantKg);
        body.realEstate.gwp = n(gwp);
        if (subMeterScope === "TENANT_ONLY") {
          body.realEstate.leasedAreaSqm = n(leasedAreaSqm);
          body.realEstate.totalBuildingAreaSqm = n(totalBuildingAreaSqm);
        }
      }
      if (tier === "TIER_2") {
        body.realEstate.facilityPostcode = facilityPostcode;
        body.realEstate.leasedAreaSqm = n(leasedAreaSqm);
        body.realEstate.totalBuildingAreaSqm = n(totalBuildingAreaSqm);
      }
      if (tier === "TIER_3") {
        body.realEstate.annualLeaseCost = n(annualLeaseCostRE);
        body.realEstate.currency = currencyRE;
        body.realEstate.taxIncluded = taxIncludedRE;
        body.realEstate.spendYear = n(spendYearRE);
      }
    }
    if (assetCategory === "VEHICLES_EQUIPMENT") {
      body.vehiclesEquipment = {};
      if (tier === "TIER_1") {
        body.vehiclesEquipment.fuelVolume = n(fuelVolume);
        body.vehiclesEquipment.fuelType = fuelType;
        body.vehiclesEquipment.kWh = n(kWh);
      }
      if (tier === "TIER_2") {
        body.vehiclesEquipment.annualOperatingHours = n(annualOperatingHours);
        body.vehiclesEquipment.powerSizeKW = n(powerSizeKW);
        body.vehiclesEquipment.equipmentCategory = equipCategory;
      }
      if (tier === "TIER_3") {
        body.vehiclesEquipment.annualLeaseCost = n(annualLeaseCostVE);
        body.vehiclesEquipment.currency = currencyVE;
        body.vehiclesEquipment.taxIncluded = taxIncludedVE;
        body.vehiclesEquipment.spendYear = n(spendYearVE);
        body.vehiclesEquipment.category = veEquipCategory;
      }
    }
    return body;
  };

  // ─── Save ────────────────────────────────────────
  const handleSave = async () => {
    setSaving(true);
    try {
      const body = buildBody();
      const params = new URLSearchParams({ company: company || "", fy: financialYear });
      let data;

      if (isEditing && editRecord?._id) {
        if (editRecord.isDraft) {
          body.draftId = editRecord._id;
          const res = await fetch(`/api/ghg/leased-assets?${params}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          data = await res.json();
        } else {
          const res = await fetch(`/api/ghg/leased-assets/${editRecord._id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          data = await res.json();
        }
      } else {
        const res = await fetch(`/api/ghg/leased-assets?${params}`, {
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
      const params = new URLSearchParams({ company: company || "", fy: financialYear });
      let data;

      if (isEditing && editRecord?._id) {
        const res = await fetch(`/api/ghg/leased-assets/${editRecord._id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        data = await res.json();
      } else {
        const res = await fetch(`/api/ghg/leased-assets?${params}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        data = await res.json();
      }

      if (data.success) {
        if (data.draftId) setDraftId(data.draftId);
        onSaved?.();
        onComplete?.();
        onClose?.();
      } else {
        alert("Save draft failed: " + (data.message || "Unknown error"));
      }
    } catch (err) {
      alert("Save draft failed: " + String(err));
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setStep("routing");
    setResult(null);
    setControlMethod(null);
    setAssetDirection(null);
    setHasOperationalControl(null);
    setLeaseType(null);
    setLabel("");
    setFinancialYear("FY2026");
    setAssetCategory(null);
    setMonthsActive(12);
    setTier(null);
    setEnergyKWh(0);
    setGridEF(0.4);
    setRefrigerantKg(0);
    setGwp(0);
    setSubMeterScope("FULL_BUILDING");
    setLeasedAreaSqm(0);
    setTotalBuildingAreaSqm(0);
    setBuildingType("OFFICE");
    setFacilityPostcode("");
    setAnnualLeaseCostRE(0);
    setCurrencyRE("USD");
    setTaxIncludedRE(false);
    setSpendYearRE(2026);
    setFuelVolume(0);
    setFuelType("DIESEL");
    setKwh(0);
    setAnnualOperatingHours(0);
    setPowerSizeKW(0);
    setEquipCategory("IT_EQUIPMENT");
    setAnnualLeaseCostVE(0);
    setCurrencyVE("USD");
    setTaxIncludedVE(false);
    setSpendYearVE(2026);
    setVeEquipCategory("IT_EQUIPMENT");
  };

  // ══════════════ Step 1 — Routing ══════════════════
  if (step === "routing") {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
          <h2 className="mb-1 text-lg font-semibold text-[#0f2f4a]">Boundary Routing Gatekeeper</h2>
          <p className="mb-6 text-sm text-gray-500">Determine how this leased asset is classified under GHG Protocol boundary rules.</p>

          <div className="mb-6">
            <label className="mb-3 block text-sm font-medium text-gray-700">Your consolidation approach</label>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => { setControlMethod("OPERATIONAL_CONTROL"); setHasOperationalControl(null); }}
                className={`rounded-xl border-2 p-4 text-center transition hover:border-[#007a5a] hover:bg-green-50 ${controlMethod === "OPERATIONAL_CONTROL" ? "border-[#007a5a] bg-green-50" : "border-gray-200"}`}>
                <span className="block text-lg font-medium text-[#0f2f4a]">Operational Control</span>
                <span className="text-xs text-gray-500">You control operations &amp; H&S</span>
              </button>
              <button onClick={() => { setControlMethod("FINANCIAL_CONTROL"); setLeaseType(null); }}
                className={`rounded-xl border-2 p-4 text-center transition hover:border-[#007a5a] hover:bg-green-50 ${controlMethod === "FINANCIAL_CONTROL" ? "border-[#007a5a] bg-green-50" : "border-gray-200"}`}>
                <span className="block text-lg font-medium text-[#0f2f4a]">Financial Control</span>
                <span className="text-xs text-gray-500">You control financial &amp; operating policies</span>
              </button>
            </div>
          </div>

          <div className="mb-6">
            <label className="mb-3 block text-sm font-medium text-gray-700">Asset direction</label>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => setAssetDirection("UPSTREAM")}
                className={`rounded-xl border-2 p-4 text-center transition hover:border-[#007a5a] hover:bg-green-50 ${assetDirection === "UPSTREAM" ? "border-[#007a5a] bg-green-50" : "border-gray-200"}`}>
                <span className="block text-lg font-medium text-[#0f2f4a]">Upstream</span>
                <span className="text-xs text-gray-500">Leased from others</span>
              </button>
              <button onClick={() => setAssetDirection("DOWNSTREAM")}
                className={`rounded-xl border-2 p-4 text-center transition hover:border-[#007a5a] hover:bg-green-50 ${assetDirection === "DOWNSTREAM" ? "border-[#007a5a] bg-green-50" : "border-gray-200"}`}>
                <span className="block text-lg font-medium text-[#0f2f4a]">Downstream</span>
                <span className="text-xs text-gray-500">Leased to others</span>
              </button>
            </div>
          </div>

          {controlMethod === "OPERATIONAL_CONTROL" && (
            <div className="mb-6">
              <label className="mb-3 block text-sm font-medium text-gray-700">Do you have <strong>operational control</strong> over this asset?</label>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => setHasOperationalControl(true)}
                  className={`rounded-xl border-2 p-3 text-center transition hover:border-[#007a5a] hover:bg-green-50 ${hasOperationalControl === true ? "border-[#007a5a] bg-green-50" : "border-gray-200"}`}>
                  <span className="block text-sm font-medium text-[#0f2f4a]">Yes</span>
                </button>
                <button onClick={() => setHasOperationalControl(false)}
                  className={`rounded-xl border-2 p-3 text-center transition hover:border-[#007a5a] hover:bg-green-50 ${hasOperationalControl === false ? "border-[#007a5a] bg-green-50" : "border-gray-200"}`}>
                  <span className="block text-sm font-medium text-[#0f2f4a]">No</span>
                </button>
              </div>
            </div>
          )}

          {controlMethod === "FINANCIAL_CONTROL" && (
            <div className="mb-6">
              <label className="mb-3 block text-sm font-medium text-gray-700">How is this lease classified on your balance sheet?</label>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => setLeaseType("CAPITAL_FINANCE")}
                  className={`rounded-xl border-2 p-3 text-center transition hover:border-[#007a5a] hover:bg-green-50 ${leaseType === "CAPITAL_FINANCE" ? "border-[#007a5a] bg-green-50" : "border-gray-200"}`}>
                  <span className="block text-sm font-medium text-[#0f2f4a]">Capital / Finance Lease</span>
                </button>
                <button onClick={() => setLeaseType("OPERATING")}
                  className={`rounded-xl border-2 p-3 text-center transition hover:border-[#007a5a] hover:bg-green-50 ${leaseType === "OPERATING" ? "border-[#007a5a] bg-green-50" : "border-gray-200"}`}>
                  <span className="block text-sm font-medium text-[#0f2f4a]">Operating Lease</span>
                </button>
              </div>
            </div>
          )}

          {assetDirection && (controlMethod === "OPERATIONAL_CONTROL" ? hasOperationalControl !== null : leaseType !== null) && (
            <div className={`mb-6 rounded-lg p-4 ${isScope12 ? "bg-green-50 border border-green-200" : "bg-blue-50 border border-blue-200"}`}>
              <p className={`text-sm font-medium ${isScope12 ? "text-green-700" : "text-blue-700"}`}>
                {isScope12 ? "🏭 This asset will route to Scope 1 & 2" : `📦 This asset will route to ${routingLabel}`}
              </p>
            </div>
          )}

          <div className="flex justify-between">
            <button onClick={onCancel} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600">Cancel</button>
            <button onClick={() => setStep("details")} disabled={!controlMethod || !assetDirection || (controlMethod === "OPERATIONAL_CONTROL" ? hasOperationalControl === null : leaseType === null)}
              className="rounded-lg bg-[#007a5a] px-6 py-2 text-sm font-medium text-white hover:bg-[#00694e] disabled:opacity-50">
              Continue
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ══════════════ Step 2 — Details ══════════════════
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
              <input type="text" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. HQ office lease" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Financial Year</label>
              <select value={financialYear} onChange={(e) => setFinancialYear(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                <option>FY2026</option><option>FY2025</option><option>FY2027</option>
              </select>
            </div>
          </div>

          <div className="mb-4">
            <label className="mb-1 block text-xs font-medium text-gray-600">Months active in reporting year</label>
            <input type="number" min={1} max={12} value={monthsActive} onChange={(e) => setMonthsActive(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
            <p className="mt-1 text-xs text-gray-400">Proration factor: {(monthsActive / 12).toFixed(3)} — applied to Tier 2 and Tier 3 calculations.</p>
          </div>

          <h2 className="mb-3 text-lg font-semibold text-[#0f2f4a]">Select Asset Category</h2>
          <div className="grid grid-cols-2 gap-4">
            <button onClick={() => setAssetCategory("REAL_ESTATE")}
              className={`rounded-xl border-2 p-5 text-left transition hover:border-[#007a5a] hover:bg-green-50 ${assetCategory === "REAL_ESTATE" ? "border-[#007a5a] bg-green-50" : "border-gray-200"}`}>
              <span className="text-2xl">🏢</span>
              <span className="ml-2 block text-lg font-medium text-[#0f2f4a]">Real Estate</span>
              <span className="text-sm text-gray-500">Offices, warehouses, industrial space</span>
            </button>
            <button onClick={() => setAssetCategory("VEHICLES_EQUIPMENT")}
              className={`rounded-xl border-2 p-5 text-left transition hover:border-[#007a5a] hover:bg-green-50 ${assetCategory === "VEHICLES_EQUIPMENT" ? "border-[#007a5a] bg-green-50" : "border-gray-200"}`}>
              <span className="text-2xl">⚙</span>
              <span className="ml-2 block text-lg font-medium text-[#0f2f4a]">Vehicles &amp; Equipment</span>
              <span className="text-sm text-gray-500">Fleet vehicles, servers, heavy machinery</span>
            </button>
          </div>

          <div className="mt-6 flex justify-between">
            <button onClick={() => setStep("routing")} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600">Back</button>
            <button onClick={() => setStep("tier")} disabled={!assetCategory}
              className="rounded-lg bg-[#007a5a] px-6 py-2 text-sm font-medium text-white hover:bg-[#00694e] disabled:opacity-50">
              Continue
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ══════════════ Step 3 — Tier ════════════════════
  if (step === "tier") {
    const isRE = assetCategory === "REAL_ESTATE";
    return (
      <div className="mx-auto max-w-2xl">
        <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
          <div className="mb-4">
            <span className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${isScope12 ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"}`}>
              {routingLabel}
            </span>
          </div>
          <h2 className="mb-1 text-lg font-semibold text-[#0f2f4a]">Select Calculation Tier</h2>
          <p className="mb-4 text-sm text-gray-500">Choose data quality for this {isRE ? "real estate" : "vehicles & equipment"} lease entry.</p>
          <div className="space-y-3">
            {isRE ? (
              <>
                <TierButton value="TIER_1" label="Tier 1 — Metered Data" desc="Actual utility/refrigerant data from the building" selected={tier} onSelect={setTier} />
                <TierButton value="TIER_2" label="Tier 2 — Apportioned Area" desc="Leased floor area × building intensity benchmarks" selected={tier} onSelect={setTier} />
                <TierButton value="TIER_3" label="Tier 3 — Lease Spend" desc="EEIO factors from annual lease cost" selected={tier} onSelect={setTier} />
              </>
            ) : (
              <>
                <TierButton value="TIER_1" label="Tier 1 — Metered Fuel / Energy" desc="Actual fuel volume or kWh consumed" selected={tier} onSelect={setTier} />
                <TierButton value="TIER_2" label="Tier 2 — Operating Proxy" desc="Hours × power rating × load factor" selected={tier} onSelect={setTier} />
                <TierButton value="TIER_3" label="Tier 3 — Lease Spend" desc="EEIO factors by equipment category" selected={tier} onSelect={setTier} />
              </>
            )}
          </div>
          <div className="mt-6 flex justify-between">
            <button onClick={() => setStep("details")} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600">Back</button>
            <button onClick={() => setStep("entry")} disabled={!tier}
              className="rounded-lg bg-[#007a5a] px-6 py-2 text-sm font-medium text-white hover:bg-[#00694e] disabled:opacity-50">
              Continue
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ══════════════ Step 4 — Entry ═══════════════════
  if (step === "entry") {
    const isRE = assetCategory === "REAL_ESTATE";
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col min-h-0">
        <div className="flex-1 overflow-y-auto min-h-0 space-y-5 pb-3">
          <button onClick={() => setStep("tier")} className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1 mb-2">← Back</button>

          <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#0f2f4a]">
                {isRE ? "Real Estate" : "Vehicles & Equipment"} — {tier === "TIER_1" ? "Tier 1" : tier === "TIER_2" ? "Tier 2" : "Tier 3"}
              </h2>
              <span className={`rounded px-2 py-0.5 text-xs font-medium ${isScope12 ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"}`}>
                {routingLabel}
              </span>
            </div>

            {!isEditing && (
              <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Entry Label</label>
                  <input type="text" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. HQ office lease" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Financial Year</label>
                  <select value={financialYear} onChange={(e) => setFinancialYear(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                    <option>FY2026</option><option>FY2025</option><option>FY2027</option>
                  </select>
                </div>
              </div>
            )}

            {/* ─── REAL ESTATE ─── */}
            {isRE && (
              <>
                {tier === "TIER_1" && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">Energy Consumed (kWh)</label>
                        <input type="number" value={energyKWh} onChange={(e) => setEnergyKWh(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">Grid / Combustion EF (kg CO₂e/kWh)</label>
                        <input type="number" step="0.01" value={gridEF} onChange={(e) => setGridEF(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">Refrigerant Leak (kg)</label>
                        <input type="number" step="0.01" value={refrigerantKg} onChange={(e) => setRefrigerantKg(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">Refrigerant GWP</label>
                        <input type="number" step="0.1" value={gwp} onChange={(e) => setGwp(n(e.target.value))} placeholder="e.g. 1430 for R-410A" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">Meter scope</label>
                        <select value={subMeterScope} onChange={(e) => setSubMeterScope(e.target.value as SubMeterScope)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                          <option value="FULL_BUILDING">Full building (lobby, HVAC, common areas)</option>
                          <option value="TENANT_ONLY">Tenant space only</option>
                        </select>
                      </div>
                    </div>
                    {subMeterScope === "TENANT_ONLY" && (
                      <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4">
                        <p className="mb-3 text-xs font-medium text-yellow-700">Tenant-only metering selected. We will estimate your share of common area emissions.</p>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-xs text-gray-500">Leased Floor Area (m²)</label>
                            <input type="number" value={leasedAreaSqm} onChange={(e) => setLeasedAreaSqm(n(e.target.value))} className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm text-gray-600" />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs text-gray-500">Total Building Area (m²)</label>
                            <input type="number" value={totalBuildingAreaSqm} onChange={(e) => setTotalBuildingAreaSqm(n(e.target.value))} className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm text-gray-600" />
                          </div>
                        </div>
                        <p className="mt-2 text-xs text-gray-500">Base allocation = Leased Area × Building Base Intensity Factor</p>
                      </div>
                    )}
                  </div>
                )}

                {tier === "TIER_2" && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">Facility Postcode</label>
                        <input type="text" value={facilityPostcode} onChange={(e) => setFacilityPostcode(e.target.value)} placeholder="e.g. EC4A 1AB" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">Building Type</label>
                        <select value={buildingType} onChange={(e) => setBuildingType(e.target.value as BuildingType)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                          {BUILDING_OPTIONS.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">Leased Floor Area (m²)</label>
                        <input type="number" value={leasedAreaSqm} onChange={(e) => setLeasedAreaSqm(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">Total Building Area (m²)</label>
                        <input type="number" value={totalBuildingAreaSqm} onChange={(e) => setTotalBuildingAreaSqm(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                      </div>
                    </div>
                    <div className="rounded-lg bg-blue-50 p-3">
                      <p className="text-xs text-blue-700">Emissions = (Leased Area × Tenant Intensity + Leased Area × Base Intensity) × Proration ({monthsActive}/12). Postcode mapped to regional benchmarks.</p>
                    </div>
                  </div>
                )}

                {tier === "TIER_3" && (
                  <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                    <h3 className="mb-3 text-sm font-semibold text-gray-600">Lease Spend Details</h3>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                      <div>
                        <label className="mb-1 block text-xs text-gray-500">Annual Lease Cost ($)</label>
                        <input type="number" value={annualLeaseCostRE} onChange={(e) => setAnnualLeaseCostRE(n(e.target.value))} className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm text-gray-600" />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-gray-500">Currency</label>
                        <select value={currencyRE} onChange={(e) => setCurrencyRE(e.target.value)} className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm text-gray-600">
                          {CURRENCY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-gray-500">Spend Year</label>
                        <select value={spendYearRE} onChange={(e) => setSpendYearRE(n(e.target.value))} className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm text-gray-600">
                          {[2026, 2025, 2024, 2023, 2022, 2021, 2020].map((y) => <option key={y} value={y}>{y}</option>)}
                        </select>
                      </div>
                      <div className="flex items-end pb-2">
                        <label className="flex items-center gap-2">
                          <input type="checkbox" checked={taxIncludedRE} onChange={(e) => setTaxIncludedRE(e.target.checked)} className="h-4 w-4 accent-[#007a5a]" />
                          <span className="text-xs text-gray-600">Tax included</span>
                        </label>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* ─── VEHICLES & EQUIPMENT ─── */}
            {!isRE && (
              <>
                {tier === "TIER_1" && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">Fuel Volume (litres)</label>
                        <input type="number" value={fuelVolume} onChange={(e) => setFuelVolume(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">Fuel Type</label>
                        <select value={fuelType} onChange={(e) => setFuelType(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                          <option value="DIESEL">Diesel</option>
                          <option value="PETROL">Petrol</option>
                          <option value="ELECTRICITY">Electricity</option>
                          <option value="NATURAL_GAS">Natural Gas</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">kWh (electric only)</label>
                        <input type="number" value={kWh} onChange={(e) => setKwh(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                      </div>
                    </div>
                  </div>
                )}

                {tier === "TIER_2" && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">Equipment Category</label>
                        <select value={equipCategory} onChange={(e) => setEquipCategory(e.target.value as EquipmentCategory)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                          {EQUIPMENT_OPTIONS.map((e) => <option key={e.value} value={e.value}>{e.label}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">Annual Operating Hours</label>
                        <input type="number" value={annualOperatingHours} onChange={(e) => setAnnualOperatingHours(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">Power Size (kW)</label>
                        <input type="number" step="0.1" value={powerSizeKW} onChange={(e) => setPowerSizeKW(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                      </div>
                    </div>
                    <div className="rounded-lg bg-blue-50 p-3">
                      <p className="text-xs text-blue-700">Estimated Energy = Hours × Power Size × Load Factor (varies by equipment category). Emissions = Energy × Grid EF × Proration ({monthsActive}/12).</p>
                    </div>
                  </div>
                )}

                {tier === "TIER_3" && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">Equipment Category</label>
                        <select value={veEquipCategory} onChange={(e) => setVeEquipCategory(e.target.value as EquipmentCategory)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                          {EQUIPMENT_OPTIONS.map((e) => <option key={e.value} value={e.value}>{e.label}</option>)}
                        </select>
                      </div>
                    </div>
                    <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                      <h3 className="mb-3 text-sm font-semibold text-gray-600">Lease Spend Details</h3>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                        <div>
                          <label className="mb-1 block text-xs text-gray-500">Annual Lease Cost ($)</label>
                          <input type="number" value={annualLeaseCostVE} onChange={(e) => setAnnualLeaseCostVE(n(e.target.value))} className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm text-gray-600" />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs text-gray-500">Currency</label>
                          <select value={currencyVE} onChange={(e) => setCurrencyVE(e.target.value)} className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm text-gray-600">
                            {CURRENCY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="mb-1 block text-xs text-gray-500">Spend Year</label>
                          <select value={spendYearVE} onChange={(e) => setSpendYearVE(n(e.target.value))} className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm text-gray-600">
                            {[2026, 2025, 2024, 2023, 2022, 2021, 2020].map((y) => <option key={y} value={y}>{y}</option>)}
                          </select>
                        </div>
                        <div className="flex items-end pb-2">
                          <label className="flex items-center gap-2">
                            <input type="checkbox" checked={taxIncludedVE} onChange={(e) => setTaxIncludedVE(e.target.checked)} className="h-4 w-4 accent-[#007a5a]" />
                            <span className="text-xs text-gray-600">Tax included</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            <div className="mt-6">
              <EmissionFactorBlock category={efBlockCategory} value={efMetadata} onChange={handleEfMetadataChange} />
              <DataExceptions value={efMetadata} onChange={setEfMetadata} />
            </div>
          </div>
        </div>

        {/* Pinned bottom: preview + footer */}
        <div className="flex-shrink-0 border-t border-gray-200 bg-[#f7fafc] pt-3 pb-1">
          <LiveCalcPreview
            compact
            efMetadata={efMetadata}
            inputs={(() => {
              const map: Record<string, { label: string; value: string | number; unit?: string }> = {};
              map.assetCategory = { label: "Category", value: isRE ? "Real Estate" : "Vehicles & Equipment" };
              map.tier = { label: "Tier", value: tier || "" };
              map.monthsActive = { label: "Months", value: `${monthsActive}/12` };
              if (isRE && tier === "TIER_1") {
                map.energyKWh = { label: "Energy", value: energyKWh, unit: "kWh" };
                map.gridEF = { label: "Grid EF", value: gridEF, unit: "kgCO₂e/kWh" };
                map.refrigerantKg = { label: "Refrigerant", value: refrigerantKg, unit: "kg" };
              }
              if (isRE && tier === "TIER_2") {
                map.postcode = { label: "Postcode", value: facilityPostcode || "—" };
                map.area = { label: "Leased Area", value: leasedAreaSqm, unit: "m²" };
              }
              if (isRE && tier === "TIER_3") {
                map.spend = { label: "Lease Cost", value: annualLeaseCostRE, unit: currencyRE };
              }
              if (!isRE && tier === "TIER_1") {
                map.fuelVolume = { label: "Fuel Volume", value: fuelVolume, unit: "L" };
                map.fuelType = { label: "Fuel Type", value: fuelType };
              }
              if (!isRE && tier === "TIER_2") {
                map.hours = { label: "Operating Hours", value: annualOperatingHours, unit: "h" };
                map.power = { label: "Power", value: powerSizeKW, unit: "kW" };
              }
              if (!isRE && tier === "TIER_3") {
                map.spend = { label: "Lease Cost", value: annualLeaseCostVE, unit: currencyVE };
              }
              return map;
            })()}
            formula={formula}
            result={(previewResult?.scope3CO2e ?? 0) + (previewResult?.scope1_2CO2e ?? 0)}
            resultUnit="tCO₂e"
          />

          <GatewayFooter
            onCancel={() => { onClose?.(); onCancel?.(); }}
            onSaveDraft={handleSaveDraft}
            onSave={handleSave}
            saving={saving}
          />
        </div>
      </div>
    );
  }

  // ══════════════ Step 5 — Result ══════════════════
  if (step === "result" && result) {
    const r = result;
    const isRE = r.assetCategory === "REAL_ESTATE";
    const destLabel = r.routingDestination === "SCOPE_1_2" ? "Scope 1 & 2" :
      r.routingDestination === "SCOPE_3_CAT_8" ? "Scope 3, Cat 8 (Upstream)" : "Scope 3, Cat 13 (Downstream)";

    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="rounded-xl border border-green-200 bg-green-50 p-6">
          <div className="mb-2 flex items-center gap-3">
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
              {isRE ? "Real Estate" : "Vehicles & Equipment"} — {destLabel}
            </h2>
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

          {r.tier === "TIER_1" && <span className="inline-block rounded bg-green-100 px-2 py-0.5 text-xs text-green-700">Tier 1 — Direct Data</span>}
          {r.tier === "TIER_2" && <span className="inline-block rounded bg-blue-100 px-2 py-0.5 text-xs text-blue-700">Tier 2 — Apportioned Proxy</span>}
          {r.tier === "TIER_3" && <span className="inline-block rounded bg-yellow-100 px-2 py-0.5 text-xs text-yellow-700">Tier 3 — Spend-Based (High Uncertainty)</span>}
          <span className="ml-2 inline-block rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-600">Proration: {r.monthsActive}/12</span>
        </div>

        {isRE && r.realEstateResult && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Real Estate Details</h3>
            <div className="mt-3 grid grid-cols-2 gap-4">
              {r.realEstateResult.meteredEmissions > 0 && (
                <div className="rounded-lg bg-white p-3 text-center">
                  <p className="text-xs text-gray-500">Metered Emissions</p>
                  <p className="text-lg font-bold text-[#0f2f4a]">{r.realEstateResult.meteredEmissions.toFixed(4)} tCO₂e</p>
                </div>
              )}
              {r.realEstateResult.baseAllocationAdded > 0 && (
                <div className="rounded-lg bg-white p-3 text-center">
                  <p className="text-xs text-gray-500">Base Allocation Added</p>
                  <p className="text-lg font-bold text-[#0f2f4a]">{r.realEstateResult.baseAllocationAdded.toFixed(4)} tCO₂e</p>
                </div>
              )}
              {r.realEstateResult.tenantEmissions > 0 && (
                <div className="rounded-lg bg-white p-3 text-center">
                  <p className="text-xs text-gray-500">Tenant Space Emissions</p>
                  <p className="text-lg font-bold text-[#0f2f4a]">{r.realEstateResult.tenantEmissions.toFixed(4)} tCO₂e</p>
                </div>
              )}
              {r.realEstateResult.baseAllocation > 0 && (
                <div className="rounded-lg bg-white p-3 text-center">
                  <p className="text-xs text-gray-500">Base Allocation</p>
                  <p className="text-lg font-bold text-[#0f2f4a]">{r.realEstateResult.baseAllocation.toFixed(4)} tCO₂e</p>
                </div>
              )}
            </div>
          </div>
        )}

        {!isRE && r.vehiclesEquipmentResult && r.vehiclesEquipmentResult.estimatedEnergyKWh > 0 && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Energy Estimate</h3>
            <div className="mt-3 rounded-lg bg-white p-3 text-center">
              <p className="text-xs text-gray-500">Estimated Energy</p>
              <p className="text-lg font-bold text-[#0f2f4a]">{r.vehiclesEquipmentResult.estimatedEnergyKWh.toFixed(1)} kWh</p>
            </div>
          </div>
        )}

        {r.realEstateResult?.metadata?.highUncertainty ||
         r.vehiclesEquipmentResult?.metadata?.highUncertainty ? (
          <div className="rounded-xl border border-yellow-200 bg-yellow-50 p-4">
            <p className="text-sm text-yellow-700">⚠ Spend-based calculation — high uncertainty.</p>
          </div>
        ) : null}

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
