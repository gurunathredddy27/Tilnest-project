"use client";

import { useState, useMemo, useEffect } from "react";
import { useCompany } from "@/context/CompanyContext";
import { calculatePurchasedGoods } from "@/lib/ghg/purchased-goods";
import { buildEfMetadata } from "@/lib/ghg/ef-metadata";
import type { EfMetadata } from "@/lib/ghg/ef-metadata";
import type { EFCategory } from "@/scripts/ef-parsers/types";
import HeroCard from "./HeroCard";
import ItemTypeSelector from "./ItemTypeSelector";
import TierSelector from "./TierSelector";
import Tier1Form from "./Tier1Form";
import Tier2Form from "./Tier2Form";
import Tier3Form from "./Tier3Form";
import Tier4Form from "./Tier4Form";
import TransportSection from "./TransportSection";
import BasicDetailsForm from "./BasicDetailsForm";
import EmissionFactorBlock from "../shared/EmissionFactorBlock";
import LiveCalcPreview from "../shared/LiveCalcPreview";
import DataExceptions from "../shared/DataExceptions";
import GatewayFooter from "../shared/GatewayFooter";

type ItemType = "PHYSICAL_GOOD" | "SERVICE_DIGITAL";
type Tier = "TIER_1" | "TIER_2" | "TIER_3" | "TIER_4";

type Props = {
  onComplete?: () => void;
  onClose?: () => void;
  onCancel?: () => void;
  onSaved?: () => void;
  defaultFinancialYear?: string;
  editRecord?: any | null;
};

export default function PurchasedGoodsGateway({ onComplete, onClose, onCancel, onSaved, defaultFinancialYear, editRecord }: Props) {
  const { company: contextCompany } = useCompany();
  const isEditing = !!editRecord;

  const [supplierName, setSupplierName] = useState("");
  const [itemCategory, setItemCategory] = useState("");
  const [quantityPurchased, setQuantityPurchased] = useState("");
  const [quantityUnit, setQuantityUnit] = useState("kg");
  const [totalSpendAmount, setTotalSpendAmount] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [spendYear, setSpendYear] = useState("2026");
  const financialYear = `FY${spendYear}`;
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState<"form" | "result">(isEditing ? "form" : "form");
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState("");
  const clearError = () => setError("");

  const [supplierEmissionFactor, setSupplierEmissionFactor] = useState("");
  const [pcfEpdUrl, setPcfEpdUrl] = useState("");

  const [useProxyBom, setUseProxyBom] = useState(false);
  const [proxyBom, setProxyBom] = useState("");
  const [allocationDriver, setAllocationDriver] = useState("");
  const [materialName, setMaterialName] = useState("");
  const [materialWeight, setMaterialWeight] = useState("");
  const [bomItems, setBomItems] = useState<any[]>([]);

  const [tier3Method, setTier3Method] = useState("PRODUCT_EF");
  const [industryEmissionFactor, setIndustryEmissionFactor] = useState("");
  const [genericProcessingFactor, setGenericProcessingFactor] = useState("");
  const [itemType, setItemType] = useState<ItemType>("PHYSICAL_GOOD");
  const [tier, setTier] = useState<Tier>("TIER_4");
  const [incoterm, setIncoterm] = useState("");

  const [orderSpecificMetric, setOrderSpecificMetric] = useState("");
  const [factoryTotalMetric, setFactoryTotalMetric] = useState("");
  const [supplierTotalEnergyEmissions, setSupplierTotalEnergyEmissions] = useState("");

  const [orderMachineHours, setOrderMachineHours] = useState("");
  const [machineKwRating, setMachineKwRating] = useState("");
  const [localGridEmissionFactor, setLocalGridEmissionFactor] = useState("");

  const [inflationAdjustmentRate, setInflationAdjustmentRate] = useState("1");
  const [eeioEmissionFactor, setEeioEmissionFactor] = useState("");
  const [materialEmissionFactor, setMaterialEmissionFactor] = useState("");

  const [originAddress, setOriginAddress] = useState("");
  const [destinationAddress, setDestinationAddress] = useState("");
  const [shipmentWeight, setShipmentWeight] = useState("");
  const [transportMode, setTransportMode] = useState("");
  const [transportDistanceKm, setTransportDistanceKm] = useState("");

  const [efMetadata, setEfMetadata] = useState<EfMetadata>(buildEfMetadata({}));

  // Populate form from editRecord
  useEffect(() => {
    if (!editRecord) return;
    const snapshot = editRecord.inputSnapshot || editRecord;
    setSupplierName(snapshot.supplierName || "");
    setItemCategory(snapshot.itemCategory || "");
    setItemType((snapshot.itemType as ItemType) || "PHYSICAL_GOOD");
    setTier((snapshot.tier as Tier) || "TIER_4");
    setQuantityPurchased(snapshot.quantityPurchased != null ? String(snapshot.quantityPurchased) : "");
    setQuantityUnit(snapshot.quantityUnit || "kg");
    setTotalSpendAmount(snapshot.totalSpendAmount != null ? String(snapshot.totalSpendAmount) : "");
    setCurrency(snapshot.currency || "USD");
    setSpendYear(snapshot.spendYear || "2026");
    setSupplierEmissionFactor(snapshot.supplierEmissionFactor != null ? String(snapshot.supplierEmissionFactor) : "");
    setPcfEpdUrl(snapshot.pcfEpdDocumentUrl || "");
    setIncoterm(snapshot.incoterm || "");
    setUseProxyBom(snapshot.useProxyBom || false);
    setProxyBom(snapshot.proxyBom || "");
    setBomItems(snapshot.bomItems || []);
    setAllocationDriver(snapshot.allocationDriver || "");
    setTier3Method(snapshot.tier3Method || "PRODUCT_EF");
    setIndustryEmissionFactor(snapshot.industryEmissionFactor != null ? String(snapshot.industryEmissionFactor) : "");
    setGenericProcessingFactor(snapshot.genericProcessingFactor != null ? String(snapshot.genericProcessingFactor) : "");
    setInflationAdjustmentRate(snapshot.inflationAdjustmentRate != null ? String(snapshot.inflationAdjustmentRate) : "1");
    setEeioEmissionFactor(snapshot.eeioEmissionFactor != null ? String(snapshot.eeioEmissionFactor) : "");
    setOrderSpecificMetric(snapshot.orderSpecificMetric != null ? String(snapshot.orderSpecificMetric) : "");
    setFactoryTotalMetric(snapshot.factoryTotalMetric != null ? String(snapshot.factoryTotalMetric) : "");
    setSupplierTotalEnergyEmissions(snapshot.supplierTotalEnergyEmissions != null ? String(snapshot.supplierTotalEnergyEmissions) : "");
    setOrderMachineHours(snapshot.orderMachineHours != null ? String(snapshot.orderMachineHours) : "");
    setMachineKwRating(snapshot.machineKwRating != null ? String(snapshot.machineKwRating) : "");
    setLocalGridEmissionFactor(snapshot.localGridEmissionFactor != null ? String(snapshot.localGridEmissionFactor) : "");
    setOriginAddress(snapshot.originAddress || "");
    setDestinationAddress(snapshot.destinationAddress || "");
    setShipmentWeight(snapshot.shipmentWeight != null ? String(snapshot.shipmentWeight) : "");
    setTransportMode(snapshot.transportMode || "");
    setTransportDistanceKm(snapshot.transportDistanceKm != null ? String(snapshot.transportDistanceKm) : "");
    setMaterialEmissionFactor(snapshot.materialEmissionFactor != null ? String(snapshot.materialEmissionFactor) : "");

    const persistedEf = editRecord.efMetadata || snapshot.efMetadata;
    if (persistedEf) {
      setEfMetadata(buildEfMetadata(persistedEf));
    }
  }, [editRecord]);

  const addBomItem = () => {
    if (!materialName || !materialWeight || !materialEmissionFactor) return;

    setBomItems([
      ...bomItems,
      {
        materialName,
        materialWeightKg: Number(materialWeight),
        materialEmissionFactor: Number(materialEmissionFactor),
      },
    ]);

    setMaterialName("");
    setMaterialWeight("");
    setMaterialEmissionFactor("");
  };

  const removeBomItem = (index: number) => {
    setBomItems(bomItems.filter((_, i) => i !== index));
  };

  const isService = itemType === "SERVICE_DIGITAL";
  const showTransport =
    itemType === "PHYSICAL_GOOD" && (incoterm === "EXW" || incoterm === "FOB");

  const efCategory = useMemo((): EFCategory => {
    if (tier === "TIER_1") return "MATERIAL";
    if (tier === "TIER_2") return "MATERIAL";
    if (tier === "TIER_3") return "MATERIAL";
    if (tier === "TIER_4") return "EEIO";
    return "MATERIAL";
  }, [tier]);

  const efOverrides = useMemo(() => {
    if (!efMetadata.isCustomOverride && efMetadata.efSource !== "CUSTOM") return undefined;
    return { [efCategory]: efMetadata.efValue };
  }, [efMetadata, efCategory]);

  const previewInput = useMemo(() => ({
    itemType,
    tier,
    quantityPurchased: Number(quantityPurchased || 0),
    quantityUnit,
    supplierEmissionFactor: Number(supplierEmissionFactor || 0),
    useProxyBom,
    proxyBom,
    bomItems,
    allocationDriver: allocationDriver as any,
    tier3Method: tier3Method as any,
    industryEmissionFactor: Number(industryEmissionFactor || 0),
    genericProcessingFactor: Number(genericProcessingFactor || 0),
    totalSpendAmount: Number(totalSpendAmount || 0),
    inflationAdjustmentRate: Number(inflationAdjustmentRate || 1),
    eeioEmissionFactor: Number(eeioEmissionFactor || 0),
    orderSpecificMetric: Number(orderSpecificMetric || 0),
    factoryTotalMetric: Number(factoryTotalMetric || 0),
    supplierTotalEnergyEmissions: Number(supplierTotalEnergyEmissions || 0),
    orderMachineHours: Number(orderMachineHours || 0),
    machineKwRating: Number(machineKwRating || 0),
    localGridEmissionFactor: Number(localGridEmissionFactor || 0),
    itemCategory,
    efOverrides,
  }), [itemType, tier, quantityPurchased, quantityUnit, supplierEmissionFactor, useProxyBom, proxyBom, bomItems, allocationDriver, tier3Method, industryEmissionFactor, genericProcessingFactor, totalSpendAmount, inflationAdjustmentRate, eeioEmissionFactor, orderSpecificMetric, factoryTotalMetric, supplierTotalEnergyEmissions, orderMachineHours, machineKwRating, localGridEmissionFactor, itemCategory, efOverrides]);

  const [previewResult, setPreviewResult] = useState<any>(null);

  useEffect(() => {
    let cancelled = false;
    calculatePurchasedGoods(previewInput).then((res) => {
      if (!cancelled) setPreviewResult(res);
    }).catch(() => {
      if (!cancelled) setPreviewResult(null);
    });
    return () => { cancelled = true; };
  }, [previewInput]);

  const selectItemType = (value: ItemType) => {
    setItemType(value);

    if (value === "SERVICE_DIGITAL") {
      if (tier === "TIER_2" || tier === "TIER_3") {
        setTier("TIER_4");
      }
      setIncoterm("OTHER");
    }
  };

const handleSave = async () => {
  setError("");

  if (!supplierName || !itemCategory) {
    setError("Please enter supplier and item category");
    return;
  }

  if (tier !== "TIER_4") {
    if (!quantityPurchased || isNaN(Number(quantityPurchased))) {
        setError("Please enter a valid quantity");
        return;
    }
    }

  const needsWeightFallback =
    quantityUnit === "unit" &&
    itemType === "PHYSICAL_GOOD";

  if (
    needsWeightFallback &&
    tier !== "TIER_1" &&
    !useProxyBom
  ) {
    setError(
      "Weight information is required. Enter weight or use a Proxy BOM."
    );
    return;
  }

  if (
    itemType === "PHYSICAL_GOOD" &&
    (incoterm === "EXW" || incoterm === "FOB")
  ) {
    if (!originAddress || !destinationAddress || !shipmentWeight || !transportMode || !transportDistanceKm) {
      setError("Please complete all transport details for EXW / FOB (including distance).");
      return;
    }
  }

  setSaving(true);

  const payload: any = {
    userEmail: localStorage.getItem("userEmail") || "client@gmail.com",
    company: contextCompany || localStorage.getItem("company") || "Demo Company",
    financialYear,

    supplierName,
    itemCategory,
    itemType,
    tier,

    quantityPurchased: Number(quantityPurchased || 0),
    quantityUnit,

    totalSpendAmount: Number(totalSpendAmount || 0),
    currency,
    spendYear,

    supplierEmissionFactor:
        Number(supplierEmissionFactor || 0),

    pcfEpdDocumentUrl: pcfEpdUrl,

    inflationAdjustmentRate: Number(inflationAdjustmentRate || 1),
    eeioEmissionFactor: Number(eeioEmissionFactor || 0),

    incoterm,
    useProxyBom,
    proxyBom,
    bomItems,
    allocationDriver,
    tier3Method,
    industryEmissionFactor:
      Number(industryEmissionFactor || 0),

    genericProcessingFactor:
      Number(genericProcessingFactor || 0),

    orderSpecificMetric: Number(orderSpecificMetric || 0),
    factoryTotalMetric: Number(factoryTotalMetric || 0),
    supplierTotalEnergyEmissions: Number(supplierTotalEnergyEmissions || 0),

    orderMachineHours: Number(orderMachineHours || 0),
    machineKwRating: Number(machineKwRating || 0),
    localGridEmissionFactor: Number(localGridEmissionFactor || 0),

    originAddress,
    destinationAddress,
    shipmentWeight: Number(shipmentWeight || 0),
    transportMode,
    transportDistanceKm: Number(transportDistanceKm || 0),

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

  if (isEditing && editRecord?._id) {
    if (editRecord.isDraft) {
      payload.draftId = editRecord._id;
    } else {
      payload.id = editRecord._id;
    }
  }

  const saveCompany = contextCompany || localStorage.getItem("company") || "Demo Company";
  const params = new URLSearchParams({ company: saveCompany, fy: financialYear });

  try {
    const res = await fetch(`/api/ghg/cat-1-2?${params}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (data.success) {
      setError("");
      if (isEditing) {
        onSaved?.();
        onComplete?.();
        onClose?.();
        return;
      }
      setResult(data.calculation);
      setStep("result");
    } else {
      setError(data.message || "Failed to save entry");
    }
  } catch (err) {
    setError("Save error: " + (err instanceof Error ? err.message : String(err)));
  } finally {
    setSaving(false);
  }
};

const handleSaveDraft = async () => {
  setError("");
  setSaving(true);

  const payload: any = {
    userEmail: localStorage.getItem("userEmail") || "client@gmail.com",
    company: contextCompany || localStorage.getItem("company") || "Demo Company",
    financialYear,
    supplierName: supplierName || "(Draft)",
    itemCategory: itemCategory || "",
    itemType,
    tier,
    quantityPurchased: Number(quantityPurchased || 0),
    quantityUnit,
    totalSpendAmount: Number(totalSpendAmount || 0),
    currency,
    spendYear,
    supplierEmissionFactor: Number(supplierEmissionFactor || 0),
    pcfEpdDocumentUrl: pcfEpdUrl,
    inflationAdjustmentRate: Number(inflationAdjustmentRate || 1),
    eeioEmissionFactor: Number(eeioEmissionFactor || 0),
    incoterm,
    useProxyBom,
    proxyBom,
    bomItems,
    allocationDriver,
    tier3Method,
    industryEmissionFactor: Number(industryEmissionFactor || 0),
    genericProcessingFactor: Number(genericProcessingFactor || 0),
    orderSpecificMetric: Number(orderSpecificMetric || 0),
    factoryTotalMetric: Number(factoryTotalMetric || 0),
    supplierTotalEnergyEmissions: Number(supplierTotalEnergyEmissions || 0),
    orderMachineHours: Number(orderMachineHours || 0),
    machineKwRating: Number(machineKwRating || 0),
    localGridEmissionFactor: Number(localGridEmissionFactor || 0),
    originAddress,
    destinationAddress,
    shipmentWeight: Number(shipmentWeight || 0),
    transportMode,
    transportDistanceKm: Number(transportDistanceKm || 0),
    efOverrides,
    isDraft: true,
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

  if (isEditing && editRecord?._id) {
    payload.id = editRecord._id;
  }

  const saveCompany = contextCompany || localStorage.getItem("company") || "Demo Company";
  const params = new URLSearchParams({ company: saveCompany, fy: financialYear });

  try {
    const res = await fetch(`/api/ghg/cat-1-2?${params}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (data.success) {
      onSaved?.();
      onComplete?.();
      onClose?.();
    } else {
      setError(data.message || "Failed to save draft");
    }
  } catch (err) {
    setError("Draft save error: " + (err instanceof Error ? err.message : String(err)));
  } finally {
    setSaving(false);
  }
};

  if (step === "result" && result) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg p-4 max-w-3xl">
        <HeroCard />
        <div className="border border-green-200 bg-green-50 rounded-lg p-4 mb-4">
          <h3 className="text-sm font-semibold text-green-800 mb-2">Entry Saved</h3>
          <div className="space-y-1 text-sm text-green-700">
            <p><strong>Supplier:</strong> {supplierName}</p>
            <p><strong>Category:</strong> {itemCategory}</p>
            <p><strong>Tier:</strong> {tier?.replace("_", " ")}</p>
            <p className="text-base font-bold mt-2">
              Emissions: {(result.emissionsKgCO2e / 1000).toFixed(4)} tCO₂e ({result.emissionsKgCO2e.toFixed(2)} kgCO₂e)
            </p>
            {result.tierBreakdown && Object.keys(result.tierBreakdown).length > 0 && (
              <div className="mt-2 text-xs text-green-600">
                {Object.entries(result.tierBreakdown).map(([key, val]) => (
                  <p key={key}>{key}: {Number(val).toFixed(2)} kgCO₂e</p>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => { setStep("form"); setResult(null); }}
            className="border border-gray-300 text-gray-700 px-4 py-2 rounded-md text-sm"
          >
            Add Another
          </button>
          <button
            onClick={() => { onSaved?.(); onComplete?.(); onClose?.(); }}
            className="bg-[#007a5a] text-white px-4 py-2 rounded-md text-sm"
          >
            Done
          </button>
        </div>
      </div>
    );
  }

    return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col min-h-0">
      {/* -------- Scrollable form content -------- */}
      <div className="flex-1 overflow-y-auto min-h-0 space-y-5 pb-3">
        <HeroCard />

        {/* Gatekeeper */}
        <ItemTypeSelector
          itemType={itemType}
          selectItemType={selectItemType}
        />

        <BasicDetailsForm
          supplierName={supplierName}
          setSupplierName={setSupplierName}
          itemCategory={itemCategory}
          setItemCategory={setItemCategory}
          quantityPurchased={quantityPurchased}
          setQuantityPurchased={setQuantityPurchased}
          quantityUnit={quantityUnit}
          setQuantityUnit={setQuantityUnit}
        />

        {/* Data Quality Tier */}
        
        <TierSelector
          tier={tier}
          setTier={setTier}
          isService={isService}
        />


        {/* Tier 1 UI */}
        {tier === "TIER_1" && (
          <Tier1Form
            supplierEmissionFactor={supplierEmissionFactor}
            setSupplierEmissionFactor={setSupplierEmissionFactor}
            pcfEpdUrl={pcfEpdUrl}
            setPcfEpdUrl={setPcfEpdUrl}
          />
        )}

        {/* Tier 2 UI */}
        {tier === "TIER_2" && !isService && (
          <Tier2Form
            useProxyBom={useProxyBom}
            setUseProxyBom={setUseProxyBom}
            proxyBom={proxyBom}
            setProxyBom={setProxyBom}
            materialName={materialName}
            setMaterialName={setMaterialName}
            materialWeight={materialWeight}
            setMaterialWeight={setMaterialWeight}
            bomItems={bomItems}
            allocationDriver={allocationDriver}
            setAllocationDriver={setAllocationDriver}
            addBomItem={addBomItem}
            removeBomItem={removeBomItem}
            materialEmissionFactor={materialEmissionFactor}
            setMaterialEmissionFactor={setMaterialEmissionFactor}
            orderSpecificMetric={orderSpecificMetric}
            setOrderSpecificMetric={setOrderSpecificMetric}
            factoryTotalMetric={factoryTotalMetric}
            setFactoryTotalMetric={setFactoryTotalMetric}
            supplierTotalEnergyEmissions={supplierTotalEnergyEmissions}
            setSupplierTotalEnergyEmissions={setSupplierTotalEnergyEmissions}
            orderMachineHours={orderMachineHours}
            setOrderMachineHours={setOrderMachineHours}
            machineKwRating={machineKwRating}
            setMachineKwRating={setMachineKwRating}
            localGridEmissionFactor={localGridEmissionFactor}
            setLocalGridEmissionFactor={setLocalGridEmissionFactor}
          />
        )}

          {/* Tier 3 UI */}
        {tier === "TIER_3" && !isService && (
          <Tier3Form
            tier3Method={tier3Method}
            setTier3Method={setTier3Method}
            industryEmissionFactor={industryEmissionFactor}
            setIndustryEmissionFactor={setIndustryEmissionFactor}
            genericProcessingFactor={genericProcessingFactor}
            setGenericProcessingFactor={setGenericProcessingFactor}
            materialName={materialName}
            setMaterialName={setMaterialName}
            materialWeight={materialWeight}
            setMaterialWeight={setMaterialWeight}
            materialEmissionFactor={materialEmissionFactor}
            setMaterialEmissionFactor={setMaterialEmissionFactor}
            bomItems={bomItems}
            addBomItem={addBomItem}
            removeBomItem={removeBomItem}
          />
        )}


        {/* Tier 4 UI */}
        {tier === "TIER_4" && (
          <Tier4Form
            totalSpendAmount={totalSpendAmount}
            setTotalSpendAmount={setTotalSpendAmount}
            currency={currency}
            setCurrency={setCurrency}
            spendYear={spendYear}
            setSpendYear={setSpendYear}
            inflationAdjustmentRate={inflationAdjustmentRate}
            setInflationAdjustmentRate={setInflationAdjustmentRate}
            eeioEmissionFactor={eeioEmissionFactor}
            setEeioEmissionFactor={setEeioEmissionFactor}
          />
        )}

        
        {/* Transport */}
        {!isService && (
          <TransportSection
            incoterm={incoterm}
            setIncoterm={setIncoterm}
            showTransport={showTransport}
            originAddress={originAddress}
            setOriginAddress={setOriginAddress}
            destinationAddress={destinationAddress}
            setDestinationAddress={setDestinationAddress}
            shipmentWeight={shipmentWeight}
            setShipmentWeight={setShipmentWeight}
            transportMode={transportMode}
            setTransportMode={setTransportMode}
            transportDistanceKm={transportDistanceKm}
            setTransportDistanceKm={setTransportDistanceKm}
          />
        )}

        {/* Emission Factor Source */}
        <EmissionFactorBlock
          category={efCategory}
          value={efMetadata}
          onChange={setEfMetadata}
        />

        {/* Data Exceptions */}
        <DataExceptions
          value={efMetadata}
          onChange={setEfMetadata}
        />

        {error && (
          <div className="border border-red-300 bg-red-50 text-red-700 rounded-lg p-3 text-sm">
            {error}
          </div>
        )}
      </div>

      {/* -------- Pinned bottom: preview + footer -------- */}
      <div className="flex-shrink-0 border-t border-gray-200 bg-[#f7fafc] pt-3 pb-1">
        <LiveCalcPreview
          compact
          efMetadata={efMetadata}
          inputs={(() => {
            const map: Record<string, { label: string; value: string | number; unit?: string }> = {};
            if (quantityPurchased) map.qty = { label: "Quantity", value: quantityPurchased, unit: quantityUnit };
            if (tier === "TIER_1" && supplierEmissionFactor) map.sef = { label: "Supplier EF", value: supplierEmissionFactor, unit: "kgCO2e/unit" };
            if (tier === "TIER_4" && totalSpendAmount) map.spend = { label: "Spend", value: totalSpendAmount, unit: currency };
            if (tier === "TIER_4" && eeioEmissionFactor) map.eeio = { label: "EEIO EF", value: eeioEmissionFactor, unit: "kgCO2e/USD" };
            if (tier === "TIER_3" && industryEmissionFactor) map.ief = { label: "Industry EF", value: industryEmissionFactor, unit: "kgCO2e/unit" };
            if (tier === "TIER_2" && localGridEmissionFactor) map.grid = { label: "Grid EF", value: localGridEmissionFactor, unit: "kgCO2e/kWh" };
            if (tier === "TIER_2" && previewResult?.tierBreakdown) {
              map.matEmissions = { label: "Material kgCO₂e", value: Math.round(previewResult.tierBreakdown.material || 0).toLocaleString("en-US"), unit: "kgCO₂e" };
              map.enrEmissions = { label: "Energy kgCO₂e", value: Math.round(previewResult.tierBreakdown.energy || 0).toLocaleString("en-US"), unit: "kgCO₂e" };
            }
            return map;
          })()}
          formula={
            tier === "TIER_1"
              ? `${Number(quantityPurchased || 0).toLocaleString("en-US")} ${quantityUnit} × ${Number(supplierEmissionFactor || 0)} kgCO₂e/${quantityUnit} = ${(previewResult?.emissionsKgCO2e ?? 0).toLocaleString("en-US")} kgCO₂e → ${((previewResult?.emissionsKgCO2e ?? 0) / 1000).toFixed(4)} tCO₂e`
              : tier === "TIER_4"
              ? `${Number(totalSpendAmount || 0).toLocaleString("en-US")} ${currency} × ${Number(inflationAdjustmentRate || 1)} × ${Number(eeioEmissionFactor || 0)} kgCO₂e/${currency} = ${(previewResult?.emissionsKgCO2e ?? 0).toLocaleString("en-US")} kgCO₂e → ${((previewResult?.emissionsKgCO2e ?? 0) / 1000).toFixed(4)} tCO₂e`
              : tier === "TIER_3"
              ? `${Number(quantityPurchased || 0).toLocaleString("en-US")} ${quantityUnit} × ${Number(industryEmissionFactor || 0)} kgCO₂e/${quantityUnit} = ${(previewResult?.emissionsKgCO2e ?? 0).toLocaleString("en-US")} kgCO₂e → ${((previewResult?.emissionsKgCO2e ?? 0) / 1000).toFixed(4)} tCO₂e`
              : `material ${(previewResult?.tierBreakdown?.material ?? 0).toLocaleString("en-US")} + energy ${(previewResult?.tierBreakdown?.energy ?? 0).toLocaleString("en-US")} = ${(previewResult?.emissionsKgCO2e ?? 0).toLocaleString("en-US")} kgCO₂e → ${((previewResult?.emissionsKgCO2e ?? 0) / 1000).toFixed(4)} tCO₂e`
          }
          result={(previewResult?.emissionsKgCO2e ?? 0)}
        />

        <GatewayFooter
          onCancel={() => onClose?.()}
          onSaveDraft={handleSaveDraft}
          onSave={handleSave}
          saving={saving}
        />
      </div>
    </div>
  );
}
