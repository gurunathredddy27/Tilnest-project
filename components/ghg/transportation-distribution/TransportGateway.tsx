"use client";

import { useState, useEffect, useMemo } from "react";
import { useCompany } from "@/context/CompanyContext";
import { buildEfMetadata } from "@/lib/ghg/ef-metadata";
import type { EfMetadata } from "@/lib/ghg/ef-metadata";
import type { EFCategory } from "@/scripts/ef-parsers/types";
import type {
  GoodsDirection, WhoPaid, ModuleType, TransportMode, Tier,
  StorageType, TransitLeg,
} from "@/lib/ghg/transportEngine";
import { calculateTransportModule } from "@/lib/ghg/transportEngine";
import LiveCalcPreview from "../shared/LiveCalcPreview";
import GatewayFooter from "../shared/GatewayFooter";
import EmissionFactorBlock from "../shared/EmissionFactorBlock";

type Step = "routing" | "module" | "tier" | "entry" | "result";

type Props = {
  onComplete: () => void;
  onCancel: () => void;
  onClose?: () => void;
  onSaved?: () => void;
  editRecord?: any | null;
  defaultFinancialYear?: string;
};

const MODE_OPTIONS: { value: TransportMode; label: string }[] = [
  { value: "ROAD", label: "Road" },
  { value: "RAIL", label: "Rail" },
  { value: "SEA", label: "Sea" },
  { value: "AIR", label: "Air" },
];

const VEHICLE_CLASS_OPTIONS: Record<TransportMode, string[]> = {
  ROAD: ["Light Van", "Medium Van", "Rigid HGV", "Articulated HGV", "Refrigerated HGV"],
  RAIL: ["Freight Train", "Intermodal Rail"],
  SEA: ["Container Ship", "Bulk Carrier", "Tanker", "Ro-Ro"],
  AIR: ["Cargo Aircraft", "Express Freighter"],
};

const STORAGE_OPTIONS: { value: StorageType; label: string }[] = [
  { value: "AMBIENT", label: "Ambient" },
  { value: "CHILLED", label: "Chilled" },
  { value: "FROZEN", label: "Frozen" },
];

const CURRENCY_OPTIONS = ["USD", "EUR", "GBP", "JPY", "CHF", "INR", "SGD", "AED", "BRL", "CAD"];

const n = (v: any) => Number(v);

export default function TransportGateway({ onComplete, onCancel, onClose, onSaved, editRecord, defaultFinancialYear }: Props) {
  const { company } = useCompany();
  const isEditing = !!editRecord;
  const [step, setStep] = useState<Step>(isEditing ? "entry" : "routing");
  const [result, setResult] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [blockError, setBlockError] = useState("");
  const [efMetadata, setEfMetadata] = useState<EfMetadata>(buildEfMetadata({}));

  const efOverrides = useMemo(() => {
    if (efMetadata.efSource !== "CUSTOM" && efMetadata.efValue > 0) {
      return { [efMetadata.efCategory]: efMetadata.efValue };
    }
    return undefined;
  }, [efMetadata]);

  const [draftId, setDraftId] = useState<string | null>(null);

  // Routing
  const [goodsDirection, setGoodsDirection] = useState<GoodsDirection | null>(null);
  const [whoPaid, setWhoPaid] = useState<WhoPaid | null>(null);

  // Module
  const [moduleType, setModuleType] = useState<ModuleType | null>(null);

  // General
  const [label, setLabel] = useState("");
  const [financialYear, setFinancialYear] = useState(defaultFinancialYear || "FY2026");
  const [tier, setTier] = useState<Tier | null>(null);

  // ─── Freight ─────────────────────────────────────
  const [shipmentId, setShipmentId] = useState("");
  const [freightDate, setFreightDate] = useState("");
  const [providerName, setProviderName] = useState("");
  const [fuelVolume, setFuelVolume] = useState(0);
  const [fuelType, setFuelType] = useState("DIESEL");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [legs, setLegs] = useState<TransitLeg[]>([{ originCode: "", destCode: "", transportMode: "ROAD", vehicleClass: "Articulated HGV" }]);
  const [totalWeightTonnes, setTotalWeightTonnes] = useState(1);
  const [coldChain, setColdChain] = useState(false);
  const [freightSpend, setFreightSpend] = useState(0);
  const [freightCurrency, setFreightCurrency] = useState("USD");
  const [freightTaxIncluded, setFreightTaxIncluded] = useState(false);
  const [freightSpendYear, setFreightSpendYear] = useState(2026);

  // ─── Warehousing ─────────────────────────────────
  const [facilityName, setFacilityName] = useState("");
  const [reportingPeriod, setReportingPeriod] = useState("");
  const [allocatedCO2e, setAllocatedCO2e] = useState(0);
  const [facilityLocation, setFacilityLocation] = useState("");
  const [storageType, setStorageType] = useState<StorageType>("AMBIENT");
  const [durationDays, setDurationDays] = useState(0);
  const [areaRentedSqm, setAreaRentedSqm] = useState(0);
  const [areaUnit, setAreaUnit] = useState<"SQM" | "PALLETS">("SQM");
  const [palletCount, setPalletCount] = useState(0);
  const [warehousingSpend, setWarehousingSpend] = useState(0);
  const [whCurrency, setWhCurrency] = useState("USD");
  const [whTaxIncluded, setWhTaxIncluded] = useState(false);
  const [whSpendYear, setWhSpendYear] = useState(2026);

  const addLeg = () => setLegs([...legs, { originCode: "", destCode: "", transportMode: "ROAD", vehicleClass: "Articulated HGV" }]);
  const removeLeg = (i: number) => { if (legs.length > 1) setLegs(legs.filter((_, idx) => idx !== i)); };
  const updateLeg = (i: number, field: keyof TransitLeg, value: string) => {
    const updated = [...legs];
    if (field === "transportMode") {
      (updated[i] as any)[field] = value as TransportMode;
      if (!VEHICLE_CLASS_OPTIONS[value as TransportMode]?.includes(updated[i].vehicleClass)) {
        updated[i].vehicleClass = VEHICLE_CLASS_OPTIONS[value as TransportMode]?.[0] || "Other";
      }
    } else if (field === "vehicleClass") {
      (updated[i] as any)[field] = value;
    } else {
      (updated[i] as any)[field] = value.toUpperCase();
    }
    setLegs(updated);
  };

  useEffect(() => {
    if (!editRecord) return;
    const snap = editRecord.inputSnapshot || editRecord;
    setLabel(snap.label || editRecord.label || "");
    setFinancialYear(snap.financialYear || editRecord.financialYear || "FY2026");
    setGoodsDirection(snap.goodsDirection || editRecord.goodsDirection || null);
    setWhoPaid(snap.whoPaid || editRecord.whoPaid || null);
    setModuleType(snap.moduleType || editRecord.moduleType || null);
    setTier(snap.freight?.tier || snap.warehousing?.tier || editRecord.tier || null);

    if (snap.moduleType === "FREIGHT" && snap.freight) {
      const f = snap.freight;
      setShipmentId(f.shipmentId || "");
      setFreightDate(f.date || "");
      setProviderName(f.providerName || "");
      setFuelVolume(f.fuelVolume ?? 0);
      setFuelType(f.fuelType || "DIESEL");
      setEvidenceUrl(f.evidenceUrl || "");
      if (f.legs && Array.isArray(f.legs) && f.legs.length > 0) {
        setLegs(f.legs.map((l: any) => ({
          originCode: l.originCode || "",
          destCode: l.destCode || "",
          transportMode: l.transportMode || "ROAD",
          vehicleClass: l.vehicleClass || "Articulated HGV",
        })));
      }
      setTotalWeightTonnes(f.totalWeightTonnes ?? 1);
      setColdChain(f.coldChain ?? false);
      setFreightSpend(f.freightSpend ?? 0);
      setFreightCurrency(f.currency || "USD");
      setFreightTaxIncluded(f.taxIncluded ?? false);
      setFreightSpendYear(f.spendYear ?? 2026);
    }

    if (snap.moduleType === "WAREHOUSING" && snap.warehousing) {
      const w = snap.warehousing;
      setFacilityName(w.facilityName || "");
      setReportingPeriod(w.reportingPeriod || "");
      setAllocatedCO2e(w.allocatedCO2e ?? 0);
      setEvidenceUrl(w.evidenceUrl || "");
      setFacilityLocation(w.facilityLocation || "");
      setStorageType(w.storageType || "AMBIENT");
      setDurationDays(w.durationDays ?? 0);
      if (w.palletCount && w.palletCount > 0) {
        setAreaUnit("PALLETS");
        setPalletCount(w.palletCount);
      } else {
        setAreaUnit("SQM");
        setAreaRentedSqm(w.areaRentedSqm ?? 0);
      }
      setWarehousingSpend(w.warehousingSpend ?? 0);
      setWhCurrency(w.currency || "USD");
      setWhTaxIncluded(w.taxIncluded ?? false);
      setWhSpendYear(w.spendYear ?? 2026);
    }

    const persistedEf = editRecord.efMetadata;
    if (persistedEf) {
      setEfMetadata(buildEfMetadata(persistedEf));
    }
  }, [editRecord]);

  const previewInput = useMemo(() => {
    if (step !== "entry" || !moduleType || !goodsDirection || !whoPaid) return null;
    const base: any = { goodsDirection, whoPaid, moduleType, efOverrides };
    if (moduleType === "FREIGHT") {
      base.freight = { tier, legs, totalWeightTonnes: n(totalWeightTonnes), coldChain };
      if (tier === "TIER_1") {
        base.freight.shipmentId = shipmentId;
        base.freight.date = freightDate;
        base.freight.providerName = providerName;
        base.freight.fuelVolume = n(fuelVolume);
        base.freight.fuelType = fuelType;
        base.freight.evidenceUrl = evidenceUrl;
      }
      if (tier === "TIER_3") {
        base.freight.freightSpend = n(freightSpend);
        base.freight.currency = freightCurrency;
        base.freight.taxIncluded = freightTaxIncluded;
        base.freight.spendYear = n(freightSpendYear);
      }
    }
    if (moduleType === "WAREHOUSING") {
      base.warehousing = { tier };
      if (tier === "TIER_1") {
        base.warehousing.facilityName = facilityName;
        base.warehousing.reportingPeriod = reportingPeriod;
        base.warehousing.allocatedCO2e = n(allocatedCO2e);
        base.warehousing.evidenceUrl = evidenceUrl;
      }
      if (tier === "TIER_2") {
        base.warehousing.facilityLocation = facilityLocation;
        base.warehousing.storageType = storageType;
        base.warehousing.durationDays = n(durationDays);
        if (areaUnit === "PALLETS") base.warehousing.palletCount = n(palletCount);
        else base.warehousing.areaRentedSqm = n(areaRentedSqm);
      }
      if (tier === "TIER_3") {
        base.warehousing.warehousingSpend = n(warehousingSpend);
        base.warehousing.currency = whCurrency;
        base.warehousing.taxIncluded = whTaxIncluded;
        base.warehousing.spendYear = n(whSpendYear);
      }
    }
    return base;
  }, [step, moduleType, goodsDirection, whoPaid, tier, legs, totalWeightTonnes, coldChain, shipmentId, freightDate, providerName, fuelVolume, fuelType, evidenceUrl, freightSpend, freightCurrency, freightTaxIncluded, freightSpendYear, facilityName, reportingPeriod, allocatedCO2e, facilityLocation, storageType, durationDays, areaRentedSqm, areaUnit, palletCount, warehousingSpend, whCurrency, whTaxIncluded, whSpendYear, efOverrides]);

  const [previewResult, setPreviewResult] = useState<any>(null);

  useEffect(() => {
    if (!previewInput) { setPreviewResult(null); return; }
    let cancelled = false;
    calculateTransportModule(previewInput).then((res) => {
      if (!cancelled) setPreviewResult(res);
    }).catch(() => {
      if (!cancelled) setPreviewResult(null);
    });
    return () => { cancelled = true; };
  }, [previewInput]);

  const efCategory = useMemo<EFCategory>(() => {
    if (moduleType === "FREIGHT") {
      if (tier === "TIER_1") return "FUEL_COMBUSTION";
      if (tier === "TIER_3") return "EEIO";
      return "TRANSPORT_MODE";
    }
    if (tier === "TIER_3") return "EEIO";
    return "TRANSPORT_MODE";
  }, [moduleType, tier]);

  const formula = useMemo(() => {
    if (!moduleType || !previewResult) return "Fill in data to see calculation";
    const isFreight = moduleType === "FREIGHT";
    const total = previewResult.scope3CO2e ?? 0;
    if (isFreight) {
      const meta = previewResult.freightResult?.metadata;
      if (tier === "TIER_1") {
        const fv = meta?.fuelVolume ?? fuelVolume;
        const cef = meta?.combustionEF ?? 0;
        return `${fv} L × ${(cef / 1000).toFixed(4)} tCO₂e/L = ${total.toFixed(4)} tCO₂e`;
      }
      if (tier === "TIER_2") {
        const wt = meta?.totalWeightTonnes ?? totalWeightTonnes;
        const km = meta?.totalAssessedKm ?? 0;
        const glec = meta?.glecFactor ?? 0;
        return `${wt} t × ${km} km × ${(glec / 1000).toFixed(4)} tCO₂e/t-km = ${total.toFixed(4)} tCO₂e`;
      }
      if (tier === "TIER_3") {
        const sc = meta?.baseCost ?? freightSpend;
        const ef = meta?.eeioFactor ?? 0;
        return `$${sc} × ${(ef / 1000).toFixed(6)} tCO₂e/$ = ${total.toFixed(4)} tCO₂e`;
      }
    } else {
      const meta = previewResult.warehousingResult?.metadata;
      if (tier === "TIER_1") {
        return `Provider reported: ${meta?.allocatedCO2e ?? allocatedCO2e} tCO₂e = ${total.toFixed(4)} tCO₂e`;
      }
      if (tier === "TIER_2") {
        const area = meta?.areaRentedSqm ?? (areaUnit === "SQM" ? areaRentedSqm : palletCount * 1.44);
        const si = meta?.storageIntensity ?? 0;
        const dd = meta?.durationDays ?? durationDays;
        return `${area} m² × ${si.toFixed(4)} tCO₂e/m² × ${dd}/365 = ${total.toFixed(4)} tCO₂e`;
      }
      if (tier === "TIER_3") {
        const sc = meta?.baseCost ?? warehousingSpend;
        const ef = meta?.eeioFactor ?? 0;
        return `$${sc} × ${(ef / 1000).toFixed(6)} tCO₂e/$ = ${total.toFixed(4)} tCO₂e`;
      }
    }
    return "";
  }, [moduleType, tier, previewResult, fuelVolume, totalWeightTonnes, freightSpend, allocatedCO2e, areaRentedSqm, areaUnit, palletCount, durationDays, warehousingSpend]);

  const handleRoutingContinue = () => {
    if (goodsDirection === "INBOUND" && whoPaid === "SUPPLIER_PAID") {
      setBlockError("Please ensure this freight is captured in your Category 1 Purchased Goods footprint. It does not belong in the logistics module.");
      return;
    }
    setBlockError("");
    setStep("module");
  };

  const resetForm = () => {
    setStep("routing");
    setResult(null);
    setBlockError("");
    setGoodsDirection(null);
    setWhoPaid(null);
    setModuleType(null);
    setLabel("");
    setFinancialYear("FY2026");
    setTier(null);
    setShipmentId("");
    setFreightDate("");
    setProviderName("");
    setFuelVolume(0);
    setFuelType("DIESEL");
    setEvidenceUrl("");
    setLegs([{ originCode: "", destCode: "", transportMode: "ROAD", vehicleClass: "Articulated HGV" }]);
    setTotalWeightTonnes(1);
    setColdChain(false);
    setFreightSpend(0);
    setFreightCurrency("USD");
    setFreightTaxIncluded(false);
    setFreightSpendYear(2026);
    setFacilityName("");
    setReportingPeriod("");
    setAllocatedCO2e(0);
    setFacilityLocation("");
    setStorageType("AMBIENT");
    setDurationDays(0);
    setAreaRentedSqm(0);
    setAreaUnit("SQM");
    setPalletCount(0);
    setWarehousingSpend(0);
    setWhCurrency("USD");
    setWhTaxIncluded(false);
    setWhSpendYear(2026);
  };

  const buildBody = () => {
    const body: any = {
      company, userEmail: "", financialYear, label,
      goodsDirection, whoPaid, moduleType,
    };
    if (moduleType === "FREIGHT") {
      body.freight = { tier, legs, totalWeightTonnes: n(totalWeightTonnes), coldChain };
      if (tier === "TIER_1") {
        body.freight.shipmentId = shipmentId;
        body.freight.date = freightDate;
        body.freight.providerName = providerName;
        body.freight.fuelVolume = n(fuelVolume);
        body.freight.fuelType = fuelType;
        body.freight.evidenceUrl = evidenceUrl;
      }
      if (tier === "TIER_3") {
        body.freight.freightSpend = n(freightSpend);
        body.freight.currency = freightCurrency;
        body.freight.taxIncluded = freightTaxIncluded;
        body.freight.spendYear = n(freightSpendYear);
      }
    }
    if (moduleType === "WAREHOUSING") {
      body.warehousing = { tier };
      if (tier === "TIER_1") {
        body.warehousing.facilityName = facilityName;
        body.warehousing.reportingPeriod = reportingPeriod;
        body.warehousing.allocatedCO2e = n(allocatedCO2e);
        body.warehousing.evidenceUrl = evidenceUrl;
      }
      if (tier === "TIER_2") {
        body.warehousing.facilityLocation = facilityLocation;
        body.warehousing.storageType = storageType;
        body.warehousing.durationDays = n(durationDays);
        if (areaUnit === "PALLETS") body.warehousing.palletCount = n(palletCount);
        else body.warehousing.areaRentedSqm = n(areaRentedSqm);
      }
      if (tier === "TIER_3") {
        body.warehousing.warehousingSpend = n(warehousingSpend);
        body.warehousing.currency = whCurrency;
        body.warehousing.taxIncluded = whTaxIncluded;
        body.warehousing.spendYear = n(whSpendYear);
      }
    }
    body.efMetadata = efMetadata;
    body.efOverrides = efOverrides;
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
          const res = await fetch(`/api/ghg/transport?${params}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          data = await res.json();
        } else {
          const res = await fetch(`/api/ghg/transport/${editRecord._id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          data = await res.json();
        }
      } else {
        const res = await fetch(`/api/ghg/transport?${params}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        data = await res.json();
      }

      if (data.blocked) {
        setBlockError(data.message);
        setStep("routing");
        return;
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
        const res = await fetch(`/api/ghg/transport/${editRecord._id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        data = await res.json();
      } else {
        const res = await fetch(`/api/ghg/transport?${params}`, {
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

  // ══════════════ Step 1 — Routing ═════════════════
  if (step === "routing") {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
          <h2 className="mb-1 text-lg font-semibold text-[#0f2f4a]">Master Routing Gatekeeper</h2>
          <p className="mb-6 text-sm text-gray-500">Answer two questions to route this entry to the correct Scope 3 category.</p>

          <div className="mb-6">
            <label className="mb-3 block text-sm font-medium text-gray-700">Are these goods <strong>Inbound</strong> (from suppliers) or <strong>Outbound</strong> (to customers)?</label>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => setGoodsDirection("INBOUND")}
                className={`rounded-xl border-2 p-4 text-center transition hover:border-gray-400 hover:bg-green-100 ${goodsDirection === "INBOUND" ? "border-[#007a5a] bg-green-50" : "border-gray-200"}`}>
                <span className="block text-lg font-medium text-[#0f2f4a]">Inbound</span>
                <span className="text-xs text-gray-500">From suppliers to you</span>
              </button>
              <button onClick={() => setGoodsDirection("OUTBOUND")}
                className={`rounded-xl border-2 p-4 text-center transition hover:border-gray-400 hover:bg-green-100 ${goodsDirection === "OUTBOUND" ? "border-[#007a5a] bg-green-50" : "border-gray-200"}`}>
                <span className="block text-lg font-medium text-[#0f2f4a]">Outbound</span>
                <span className="text-xs text-gray-500">From you to customers</span>
              </button>
            </div>
          </div>

          <div className="mb-6">
            <label className="mb-3 block text-sm font-medium text-gray-700">Did your company <strong>pay the invoice</strong> for this specific service?</label>
            <div className="grid grid-cols-3 gap-3">
              <button onClick={() => setWhoPaid("WE_PAID")}
                className={`rounded-xl border-2 p-3 text-center transition hover:border-gray-400 hover:bg-green-100 ${whoPaid === "WE_PAID" ? "border-[#007a5a] bg-green-50" : "border-gray-200"}`}>
                <span className="block text-sm font-medium text-[#0f2f4a]">We Paid</span>
              </button>
              <button onClick={() => setWhoPaid("SUPPLIER_PAID")}
                className={`rounded-xl border-2 p-3 text-center transition hover:border-gray-400 hover:bg-green-100 ${whoPaid === "SUPPLIER_PAID" ? "border-[#007a5a] bg-green-50" : "border-gray-200"}`}>
                <span className="block text-sm font-medium text-[#0f2f4a]">Supplier Paid</span>
              </button>
              <button onClick={() => setWhoPaid("CUSTOMER_PAID")}
                className={`rounded-xl border-2 p-3 text-center transition hover:border-gray-400 hover:bg-green-100 ${whoPaid === "CUSTOMER_PAID" ? "border-[#007a5a] bg-green-50" : "border-gray-200"}`}>
                <span className="block text-sm font-medium text-[#0f2f4a]">Customer Paid</span>
              </button>
            </div>
          </div>

          {blockError && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4">
              <p className="text-sm text-red-700">⛔ {blockError}</p>
            </div>
          )}

          <div className="flex justify-between">
            <button onClick={onCancel} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600">Cancel</button>
            <button onClick={handleRoutingContinue} disabled={!goodsDirection || !whoPaid}
              className="rounded-lg bg-[#007a5a] px-6 py-2 text-sm font-medium text-white hover:bg-[#00694e] disabled:opacity-50">
              Continue
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ══════════════ Step 2 — Module ══════════════════
  if (step === "module") {
    const routeInfo =
      goodsDirection === "INBOUND" && whoPaid === "WE_PAID" ? "Cat 4 (Upstream)" :
      goodsDirection === "OUTBOUND" && whoPaid === "WE_PAID" ? "Cat 4 (Upstream)" :
      goodsDirection === "OUTBOUND" && whoPaid === "CUSTOMER_PAID" ? "Cat 9 (Downstream)" :
      "Cat 4 (Upstream)";

    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
          <div className="mb-4">
            <span className="inline-block rounded bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
              Routing: {goodsDirection} + {whoPaid === "WE_PAID" ? "We Paid" : whoPaid === "SUPPLIER_PAID" ? "Supplier Paid" : "Customer Paid"} → {routeInfo}
            </span>
          </div>

          <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Entry Label</label>
              <input type="text" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Q3 road freight" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Financial Year</label>
              <select value={financialYear} onChange={(e) => setFinancialYear(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                <option>FY2026</option><option>FY2025</option><option>FY2027</option>
              </select>
            </div>
          </div>

          <h2 className="mb-3 text-lg font-semibold text-[#0f2f4a]">Select Module</h2>
          <div className="grid grid-cols-2 gap-4">
            <button onClick={() => { setModuleType("FREIGHT"); setStep("tier"); }}
              className={`rounded-xl border-2 p-5 text-left transition hover:border-gray-400 hover:bg-green-100 ${moduleType === "FREIGHT" ? "border-[#007a5a] bg-green-50" : "border-gray-200"}`}>
              <span className="text-2xl">🚛</span>
              <span className="ml-2 block text-lg font-medium text-[#0f2f4a]">Freight & Transport</span>
              <span className="text-sm text-gray-500">Truck, rail, air, and ocean shipments</span>
            </button>
            <button onClick={() => { setModuleType("WAREHOUSING"); setStep("tier"); }}
              className={`rounded-xl border-2 p-5 text-left transition hover:border-gray-400 hover:bg-green-100 ${moduleType === "WAREHOUSING" ? "border-[#007a5a] bg-green-50" : "border-gray-200"}`}>
              <span className="text-2xl">🏭</span>
              <span className="ml-2 block text-lg font-medium text-[#0f2f4a]">3PL Warehousing & Storage</span>
              <span className="text-sm text-gray-500">Third-party storage, pallets, cold chain</span>
            </button>
          </div>

          {moduleType === "WAREHOUSING" && (
            <div className="mt-4 rounded-lg border border-yellow-200 bg-yellow-50 p-3">
              <p className="text-xs text-yellow-800">⚠ Do not include warehouses you own or lease directly; those belong in your Scope 1 and 2 operational footprint.</p>
            </div>
          )}

          <div className="mt-6 flex justify-between">
            <button onClick={() => { setStep("routing"); setBlockError(""); }} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600">Back</button>
          </div>
        </div>
      </div>
    );
  }

  // ══════════════ Step 3 — Tier ════════════════════
  if (step === "tier") {
    const isFreight = moduleType === "FREIGHT";
    return (
      <div className="mx-auto max-w-2xl">
        <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
          <h2 className="mb-1 text-lg font-semibold text-[#0f2f4a]">Select Calculation Tier</h2>
          <p className="mb-4 text-sm text-gray-500">Choose data quality for this {isFreight ? "freight" : "warehousing"} entry.</p>
          <div className="space-y-3">
            {isFreight ? (
              <>
                <TierButton value="TIER_1" label="Tier 1 — Telematics" desc="Direct fuel volume and type" selected={tier} onSelect={(v) => { setTier(v); setStep("entry"); }} />
                <TierButton value="TIER_2" label="Tier 2 — Distance / Weight" desc="Multi-leg transit with weight" selected={tier} onSelect={(v) => { setTier(v); setStep("entry"); }} />
                <TierButton value="TIER_3" label="Tier 3 — Spend-Based" desc="EEIO factors from freight cost" selected={tier} onSelect={(v) => { setTier(v); setStep("entry"); }} />
              </>
            ) : (
              <>
                <TierButton value="TIER_1" label="Tier 1 — Metered 3PL Data (Gold)" desc="Our logistics partner provided a specific carbon footprint" selected={tier} onSelect={(v) => { setTier(v); setStep("entry"); }} />
                <TierButton value="TIER_2" label="Tier 2 — Area/Volume Benchmark (Silver)" desc="We know how many square meters we rent" selected={tier} onSelect={(v) => { setTier(v); setStep("entry"); }} />
                <TierButton value="TIER_3" label="Tier 3 — Spend-Based Storage (Bronze)" desc="We only have the financial invoice from the 3PL warehouse" selected={tier} onSelect={(v) => { setTier(v); setStep("entry"); }} />
              </>
            )}
          </div>
          <div className="mt-6 flex justify-between">
            <button onClick={() => setStep("module")} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600">Back</button>
          </div>
        </div>
      </div>
    );
  }

  // ══════════════ Step 4 — Entry ═══════════════════
  if (step === "entry") {
    const isFreight = moduleType === "FREIGHT";
    const routeLabel =
      goodsDirection === "INBOUND" && whoPaid === "WE_PAID" ? "Cat 4 (Upstream)" :
      goodsDirection === "OUTBOUND" && whoPaid === "WE_PAID" ? "Cat 4 (Upstream)" :
      goodsDirection === "OUTBOUND" && whoPaid === "CUSTOMER_PAID" ? "Cat 9 (Downstream)" :
      "Cat 4 (Upstream)";

    return (
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col min-h-0">
        <div className="flex-1 overflow-y-auto min-h-0 space-y-5 pb-3">
          <button onClick={() => setStep("tier")} className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1 mb-2">← Back</button>

          <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#0f2f4a]">
                {isFreight ? "Freight & Transport" : "3PL Warehousing"} — {tier === "TIER_1" ? "Tier 1" : tier === "TIER_2" ? "Tier 2" : "Tier 3"}
              </h2>
              <span className="rounded bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">{routeLabel}</span>
            </div>

            {!isEditing && (
              <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Entry Label</label>
                  <input type="text" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Q3 road freight" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Financial Year</label>
                  <select value={financialYear} onChange={(e) => setFinancialYear(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                    <option>FY2026</option><option>FY2025</option><option>FY2027</option>
                  </select>
                </div>
              </div>
            )}

            {/* ─── FREIGHT ─── */}
            {isFreight && (
              <>
                {tier === "TIER_1" && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">Shipment ID</label>
                        <input type="text" value={shipmentId} onChange={(e) => setShipmentId(e.target.value)} placeholder="e.g. SHIP-001" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">Date</label>
                        <input type="date" value={freightDate} onChange={(e) => setFreightDate(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">Provider Name</label>
                        <input type="text" value={providerName} onChange={(e) => setProviderName(e.target.value)} placeholder="e.g. DHL Freight" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                      </div>
                    </div>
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
                          <option value="JET_A">Jet A</option>
                          <option value="LNG">LNG</option>
                          <option value="CNG">CNG</option>
                          <option value="MARINE_FUEL">Marine Fuel</option>
                          <option value="ELECTRICITY">Electricity</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">Evidence URL</label>
                        <input type="text" value={evidenceUrl} onChange={(e) => setEvidenceUrl(e.target.value)} placeholder="Link to telematics report" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                      </div>
                    </div>
                  </div>
                )}

                {tier === "TIER_2" && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">Total Weight (tonnes)</label>
                        <input type="number" step="0.01" value={totalWeightTonnes} onChange={(e) => setTotalWeightTonnes(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                      </div>
                      <div className="flex items-end pb-2">
                        <label className="flex items-center gap-3">
                          <input type="checkbox" checked={coldChain} onChange={(e) => setColdChain(e.target.checked)} className="h-4 w-4 accent-[#007a5a]" />
                          <span className="text-sm text-gray-700">Cold Chain <span className="text-xs text-gray-400">(×1.25 refrigerated transport multiplier)</span></span>
                        </label>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-gray-600">Transit Legs</h3>
                      <button onClick={addLeg} className="rounded-lg bg-[#007a5a] px-3 py-1 text-xs text-white hover:bg-[#00694e]">+ Add Transit Leg</button>
                    </div>

                    {legs.map((leg, i) => (
                      <div key={i} className="rounded-lg border border-gray-200 bg-gray-50 p-3">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-medium text-gray-500">Leg {i + 1}</span>
                          {legs.length > 1 && <button onClick={() => removeLeg(i)} className="text-xs text-red-500 hover:text-red-700">Remove</button>}
                        </div>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                          <div>
                            <label className="mb-1 block text-xs text-gray-500">Origin ID</label>
                            <input type="text" maxLength={10} value={leg.originCode} onChange={(e) => updateLeg(i, "originCode", e.target.value)} placeholder="LAX" className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm uppercase text-gray-600" />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs text-gray-500">Destination ID</label>
                            <input type="text" maxLength={10} value={leg.destCode} onChange={(e) => updateLeg(i, "destCode", e.target.value)} placeholder="ORD" className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm uppercase text-gray-600" />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs text-gray-500">Transport Mode</label>
                            <select value={leg.transportMode} onChange={(e) => updateLeg(i, "transportMode", e.target.value)} className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm text-gray-600">
                              {MODE_OPTIONS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className="mb-1 block text-xs text-gray-500">Vehicle Class</label>
                            <select value={leg.vehicleClass} onChange={(e) => updateLeg(i, "vehicleClass", e.target.value)} className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm text-gray-600">
                              {VEHICLE_CLASS_OPTIONS[leg.transportMode]?.map((vc) => <option key={vc} value={vc}>{vc}</option>)}
                            </select>
                          </div>
                        </div>
                      </div>
                    ))}
                    <p className="text-xs text-gray-400">Great Circle Distance × Routing Multiplier (Road 1.20, Rail 1.05, Ocean 1.15). Emissions = Weight × Distance × GLEC Factor × Cold Chain Multiplier.</p>
                  </div>
                )}

                {tier === "TIER_3" && (
                  <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                    <h3 className="mb-3 text-sm font-semibold text-gray-600">Freight Spend Details</h3>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                      <div>
                        <label className="mb-1 block text-xs text-gray-500">Freight Spend ($)</label>
                        <input type="number" value={freightSpend} onChange={(e) => setFreightSpend(n(e.target.value))} className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm text-gray-600" />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-gray-500">Currency</label>
                        <select value={freightCurrency} onChange={(e) => setFreightCurrency(e.target.value)} className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm text-gray-600">
                          {CURRENCY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-gray-500">Spend Year</label>
                        <select value={freightSpendYear} onChange={(e) => setFreightSpendYear(n(e.target.value))} className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm text-gray-600">
                          {[2026, 2025, 2024, 2023, 2022, 2021, 2020].map((y) => <option key={y} value={y}>{y}</option>)}
                        </select>
                      </div>
                      <div className="flex items-end pb-2">
                        <label className="flex items-center gap-2">
                          <input type="checkbox" checked={freightTaxIncluded} onChange={(e) => setFreightTaxIncluded(e.target.checked)} className="h-4 w-4 accent-[#007a5a]" />
                          <span className="text-xs text-gray-600">Tax included</span>
                        </label>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* ─── WAREHOUSING ─── */}
            {!isFreight && (
              <>
                <div className="mb-4 rounded-lg border border-yellow-200 bg-yellow-50 p-3">
                  <p className="text-xs text-yellow-800">⚠ Do not include warehouses you own or lease directly; those belong in your Scope 1 and 2 operational footprint.</p>
                </div>

                {tier === "TIER_1" && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">Facility Name</label>
                        <input type="text" value={facilityName} onChange={(e) => setFacilityName(e.target.value)} placeholder="e.g. DHL Leipzig Hub" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">Reporting Period</label>
                        <input type="text" value={reportingPeriod} onChange={(e) => setReportingPeriod(e.target.value)} placeholder="e.g. Q1 2026" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">Allocated CO₂e (tCO₂e)</label>
                        <input type="number" step="0.001" value={allocatedCO2e} onChange={(e) => setAllocatedCO2e(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">Evidence URL</label>
                        <input type="text" value={evidenceUrl} onChange={(e) => setEvidenceUrl(e.target.value)} placeholder="Link to 3PL sustainability report" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                      </div>
                    </div>
                  </div>
                )}

                {tier === "TIER_2" && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">Facility Location</label>
                        <input type="text" value={facilityLocation} onChange={(e) => setFacilityLocation(e.target.value)} placeholder="City, Country" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">Storage Type</label>
                        <select value={storageType} onChange={(e) => setStorageType(e.target.value as StorageType)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                          {STORAGE_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">Area Unit</label>
                        <div className="flex gap-2">
                          <button type="button" onClick={() => setAreaUnit("SQM")}
                            className={`flex-1 rounded-lg border-2 px-3 py-2 text-sm transition hover:border-gray-400 hover:bg-green-100 ${areaUnit === "SQM" ? "border-[#007a5a] bg-green-50" : "border-gray-200"}`}>
                            m²
                          </button>
                          <button type="button" onClick={() => setAreaUnit("PALLETS")}
                            className={`flex-1 rounded-lg border-2 px-3 py-2 text-sm transition hover:border-gray-400 hover:bg-green-100 ${areaUnit === "PALLETS" ? "border-[#007a5a] bg-green-50" : "border-gray-200"}`}>
                            Pallets
                          </button>
                        </div>
                      </div>
                      <div>
                        {areaUnit === "SQM" ? (
                          <>
                            <label className="mb-1 block text-xs font-medium text-gray-600">Area Rented (m²)</label>
                            <input type="number" value={areaRentedSqm} onChange={(e) => setAreaRentedSqm(n(e.target.value))} placeholder="e.g. 5000" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                          </>
                        ) : (
                          <>
                            <label className="mb-1 block text-xs font-medium text-gray-600">Number of Pallets</label>
                            <input type="number" value={palletCount} onChange={(e) => setPalletCount(n(e.target.value))} placeholder="e.g. 1000" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                            <span className="text-xs text-gray-400 mt-1 block">Converts to m² (×1.44 per pallet)</span>
                          </>
                        )}
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">Duration (days)</label>
                        <input type="number" value={durationDays} onChange={(e) => setDurationDays(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                      </div>
                    </div>
                    <div className="rounded-lg bg-blue-50 p-3">
                      <p className="text-xs text-blue-700">Storage intensity factors mapped from building energy benchmarks: Ambient = 0.003, Chilled = 0.008, Frozen = 0.015 (kgCO₂e/m²/day). Chilled/Frozen drastically increases the intensity multiplier. Pallets convert at 1.44 m² per pallet.</p>
                    </div>
                  </div>
                )}

                {tier === "TIER_3" && (
                  <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                    <h3 className="mb-3 text-sm font-semibold text-gray-600">Warehousing Spend Details</h3>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                      <div>
                        <label className="mb-1 block text-xs text-gray-500">Warehousing Spend ($)</label>
                        <input type="number" value={warehousingSpend} onChange={(e) => setWarehousingSpend(n(e.target.value))} className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm text-gray-600" />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-gray-500">Currency</label>
                        <select value={whCurrency} onChange={(e) => setWhCurrency(e.target.value)} className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm text-gray-600">
                          {CURRENCY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-gray-500">Spend Year</label>
                        <select value={whSpendYear} onChange={(e) => setWhSpendYear(n(e.target.value))} className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm text-gray-600">
                          {[2026, 2025, 2024, 2023, 2022, 2021, 2020].map((y) => <option key={y} value={y}>{y}</option>)}
                        </select>
                      </div>
                      <div className="flex items-end pb-2">
                        <label className="flex items-center gap-2">
                          <input type="checkbox" checked={whTaxIncluded} onChange={(e) => setWhTaxIncluded(e.target.checked)} className="h-4 w-4 accent-[#007a5a]" />
                          <span className="text-xs text-gray-600">Tax included</span>
                        </label>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="mt-4">
            <EmissionFactorBlock
              category={efCategory}
              value={efMetadata}
              onChange={setEfMetadata}
            />
          </div>
        </div>

        {/* Pinned bottom: preview + footer */}
        <div className="flex-shrink-0 border-t border-gray-200 bg-[#f7fafc] pt-3 pb-1">
          <LiveCalcPreview
            compact
            efMetadata={efMetadata}
            inputs={(() => {
              const map: Record<string, { label: string; value: string | number; unit?: string }> = {};
              map.moduleType = { label: "Module", value: moduleType || "" };
              map.tier = { label: "Tier", value: tier || "" };
              if (isFreight && tier === "TIER_1") {
                map.fuelVolume = { label: "Fuel Volume", value: fuelVolume, unit: "L" };
                map.fuelType = { label: "Fuel Type", value: fuelType };
              }
              if (isFreight && tier === "TIER_2") {
                map.weight = { label: "Weight", value: totalWeightTonnes, unit: "t" };
                map.legs = { label: "Legs", value: legs.length };
              }
              if (isFreight && tier === "TIER_3") {
                map.spend = { label: "Spend", value: freightSpend, unit: freightCurrency };
              }
              if (!isFreight && tier === "TIER_1") {
                map.facility = { label: "Facility", value: facilityName || "—" };
                map.co2e = { label: "Allocated CO₂e", value: allocatedCO2e, unit: "tCO₂e" };
              }
              if (!isFreight && tier === "TIER_2") {
                map.area = { label: "Area", value: areaUnit === "SQM" ? areaRentedSqm : palletCount * 1.44, unit: "m²" };
                map.storage = { label: "Storage", value: storageType };
              }
              if (!isFreight && tier === "TIER_3") {
                map.spend = { label: "Spend", value: warehousingSpend, unit: whCurrency };
              }
              return map;
            })()}
            formula={formula}
            result={previewResult?.scope3CO2e ?? 0}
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
    const isFreight = r.moduleType === "FREIGHT";
    const catLabel = r.routingCategory === "CAT_4" ? "Upstream (Cat 4)" : "Downstream (Cat 9)";

    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="rounded-xl border border-green-200 bg-green-50 p-6">
          <div className="mb-2 flex items-center gap-3">
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
              {isFreight ? "Freight & Transport" : "3PL Warehousing"} — {catLabel}
            </h2>
            <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${r.routingCategory === "CAT_4" ? "bg-blue-100 text-blue-700" : "bg-orange-100 text-orange-700"}`}>
              {r.routingCategory}
            </span>
          </div>

          <div className="mb-4 rounded-lg bg-[#0f2f4a] p-4 text-white">
            <span className="text-3xl font-bold">{r.scope3CO2e.toFixed(4)}</span>
            <span className="ml-2 text-sm text-gray-300">tCO₂e — Scope 3, {catLabel}</span>
          </div>

          {r.tier === "TIER_1" && <span className="inline-block rounded bg-green-100 px-2 py-0.5 text-xs text-green-700">Tier 1 — Direct Data</span>}
          {r.tier === "TIER_2" && <span className="inline-block rounded bg-blue-100 px-2 py-0.5 text-xs text-blue-700">Tier 2 — Distance / Area</span>}
          {r.tier === "TIER_3" && <span className="inline-block rounded bg-yellow-100 px-2 py-0.5 text-xs text-yellow-700">Tier 3 — Spend-Based (High Uncertainty)</span>}
        </div>

        {isFreight && r.freightResult?.assessedTonneKm > 0 && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Routing Detour</h3>
            <div className="mt-3 grid grid-cols-3 gap-4">
              <div className="rounded-lg bg-white p-3 text-center">
                <p className="text-xs text-gray-500">Tonne-Kilometres</p>
                <p className="text-lg font-bold text-[#0f2f4a]">{r.freightResult.assessedTonneKm.toFixed(1)} tkm</p>
              </div>
              <div className="rounded-lg bg-white p-3 text-center">
                <p className="text-xs text-gray-500">Cold Chain</p>
                <p className="text-lg font-bold text-[#0f2f4a]">{r.freightResult.coldChain ? "Yes (×1.25)" : "No"}</p>
              </div>
              <div className="rounded-lg bg-white p-3 text-center">
                <p className="text-xs text-gray-500">Legs</p>
                <p className="text-lg font-bold text-[#0f2f4a]">{r.freightResult.metadata?.legCount || 0}</p>
              </div>
            </div>
          </div>
        )}

        {!isFreight && r.warehousingResult?.estimatedAreaSqm > 0 && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-6">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Storage Area</h3>
            <div className="mt-3 grid grid-cols-2 gap-4">
              <div className="rounded-lg bg-white p-3 text-center">
                <p className="text-xs text-gray-500">Area Rented</p>
                <p className="text-lg font-bold text-[#0f2f4a]">{r.warehousingResult.estimatedAreaSqm.toFixed(1)} m²</p>
              </div>
              <div className="rounded-lg bg-white p-3 text-center">
                <p className="text-xs text-gray-500">Storage Type</p>
                <p className="text-lg font-bold text-[#0f2f4a]">{r.warehousingResult.storageType || "—"}</p>
              </div>
            </div>
          </div>
        )}

        {((isFreight && r.freightResult?.metadata?.highUncertainty) || (!isFreight && r.warehousingResult?.metadata?.highUncertainty)) && (
          <div className="rounded-xl border border-yellow-200 bg-yellow-50 p-4">
            <p className="text-sm text-yellow-700">⚠ Spend-based calculation — EEIO factor applied to deflated cost. High uncertainty.</p>
          </div>
        )}

        <div className="flex gap-3">
          <button onClick={resetForm}
            className="rounded-lg bg-[#007a5a] px-4 py-2 text-sm font-medium text-white hover:bg-[#00694e]">Add Another</button>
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
      className={`w-full rounded-xl border-2 p-4 text-left transition hover:border-gray-400 hover:bg-green-100 ${selected === value ? "border-[#007a5a] bg-green-50" : "border-gray-200"}`}>
      <span className="block font-medium text-[#0f2f4a]">{label}</span>
      <span className="text-sm text-gray-500">{desc}</span>
    </button>
  );
}
