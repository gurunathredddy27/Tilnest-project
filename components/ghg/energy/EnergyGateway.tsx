"use client";

import { useState, useMemo, useEffect } from "react";
import { useCompany } from "@/context/CompanyContext";
import { calculateEnergy } from "@/lib/ghg/energy/orchestrator";
import { buildEfMetadata } from "@/lib/ghg/ef-metadata";
import type { EfMetadata } from "@/lib/ghg/ef-metadata";
import type { EnergyType, Tier } from "@/types/energy";

import HeroCard from "./HeroCard";
import EnergyTypeSelector from "./EnergyTypeSelector";
import TierSelector from "./TierSelector";
import BasicDetailsForm from "./BasicDetailsForm";
import Tier1Form from "./Tier1Form";
import Tier2Form from "./Tier2Form";
import Tier3Form from "./Tier3Form";
import Tier4Form from "./Tier4Form";
import EmissionFactorBlock from "../shared/EmissionFactorBlock";
import LiveCalcPreview from "../shared/LiveCalcPreview";
import DataExceptions from "../shared/DataExceptions";
import GatewayFooter from "../shared/GatewayFooter";

type Step = "form" | "result";
type Props = {
  defaultEnergyType?: EnergyType;
  onClose: () => void;
  onSubmit: (data: any) => Promise<any>;
  loading: boolean;
  editRecord?: {
    _id?: string;
    energyType?: EnergyType;
    tier?: Tier;
    billingStartDate?: string;
    billingEndDate?: string;
    quantity?: number;
    unit?: string;
    supplierEmissionFactor?: number;
    gridAverageFactor?: number;
    emissionFactor?: number;
    facilityPostcode?: string;
    buildingType?: string;
    floorArea?: number;
    gasFloorArea?: number;
    financialSpend?: number;
    regionalAveragePricePerUnit?: number;
    efMetadata?: Partial<EfMetadata> | null;
  } | null;
};

const n = (v: any) => Number(v);

export default function EnergyGateway({
  defaultEnergyType,
  onClose,
  onSubmit,
  loading,
  editRecord,
}: Props) {
  const { company, financialYear } = useCompany();
  const [step, setStep] = useState<Step>("form");
  const [result, setResult] = useState<any>(null);
  const isEditing = !!editRecord;

  const [energyType, setEnergyType] = useState<EnergyType>(
    editRecord?.energyType ?? defaultEnergyType ?? "PURCHASED_ELECTRICITY"
  );
  const [tier, setTier] = useState<Tier>(
    editRecord?.tier ?? "TIER_2"
  );

  const [billingStartDate, setBillingStartDate] = useState(editRecord?.billingStartDate ?? "");
  const [billingEndDate, setBillingEndDate] = useState(editRecord?.billingEndDate ?? "");
  const [quantity, setQuantity] = useState(editRecord?.quantity ? String(editRecord.quantity) : "");
  const [unit, setUnit] = useState(editRecord?.unit ?? "kWh");
  const [supplierEmissionFactor, setSupplierEmissionFactor] = useState(editRecord?.supplierEmissionFactor ? String(editRecord.supplierEmissionFactor) : "");
  const [gridAverageFactor, setGridAverageFactor] = useState(editRecord?.gridAverageFactor ? String(editRecord.gridAverageFactor) : "");
  const [emissionFactor, setEmissionFactor] = useState(editRecord?.emissionFactor ? String(editRecord.emissionFactor) : "");
  const [facilityPostcode, setFacilityPostcode] = useState(editRecord?.facilityPostcode ?? "");
  const [buildingType, setBuildingType] = useState(editRecord?.buildingType ?? "");
  const [floorArea, setFloorArea] = useState(editRecord?.floorArea ? String(editRecord.floorArea) : "");
  const [gasFloorArea, setGasFloorArea] = useState(editRecord?.gasFloorArea ? String(editRecord.gasFloorArea) : "");
  const [financialSpend, setFinancialSpend] = useState(editRecord?.financialSpend ? String(editRecord.financialSpend) : "");
  const [regionalAveragePricePerUnit, setRegionalAveragePricePerUnit] = useState(editRecord?.regionalAveragePricePerUnit ? String(editRecord.regionalAveragePricePerUnit) : "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const initialEfMetadata = useMemo(() => {
    if (editRecord?.efMetadata) {
      return buildEfMetadata({
        efSource: editRecord.efMetadata.efSource as any,
        efDatasetVersion: editRecord.efMetadata.efDatasetVersion,
        efYear: editRecord.efMetadata.efYear,
        efCitation: editRecord.efMetadata.efCitation,
        efValue: editRecord.efMetadata.efValue,
        efUnit: editRecord.efMetadata.efUnit,
        isCustomOverride: editRecord.efMetadata.isCustomOverride,
        noDataAvailable: editRecord.efMetadata.noDataAvailable,
        highUncertainty: editRecord.efMetadata.highUncertainty,
        customOverrideJustification: editRecord.efMetadata.customOverrideJustification,
      });
    }
    return buildEfMetadata({});
  }, []);

  const [efMetadata, setEfMetadata] = useState<EfMetadata>(initialEfMetadata);

  const efCategory = useMemo(() => {
    if (energyType === "PURCHASED_ELECTRICITY") return "GRID_EF" as const;
    if (energyType === "STATIONARY_FUEL") return "FUEL_COMBUSTION" as const;
    return "GRID_EF" as const;
  }, [energyType]);

  const efSubcategory = useMemo(() => {
    if (energyType === "PURCHASED_ELECTRICITY") return "PURCHASED_ELECTRICITY_LOCATION" as const;
    if (energyType === "STATIONARY_FUEL") return "STATIONARY_FUEL" as const;
    return undefined;
  }, [energyType]);

  const efOverrides = useMemo(() => {
    if (efMetadata.efValue > 0) {
      return { GRID_EF: efMetadata.efValue };
    }
    return undefined;
  }, [efMetadata]);

  const previewInput = useMemo(() => ({
    energyType,
    tier,
    billingStartDate,
    billingEndDate,
    financialYear,
    quantity: n(quantity),
    unit,
    supplierEmissionFactor: n(supplierEmissionFactor),
    gridAverageFactor: n(gridAverageFactor),
    emissionFactor: n(emissionFactor),
    facilityPostcode,
    buildingType: buildingType as any,
    floorArea: n(floorArea),
    gasFloorArea: n(gasFloorArea),
    financialSpend: n(financialSpend),
    regionalAveragePricePerUnit: n(regionalAveragePricePerUnit),
    efOverrides,
  }), [energyType, tier, billingStartDate, billingEndDate, financialYear, quantity, unit, supplierEmissionFactor, gridAverageFactor, emissionFactor, facilityPostcode, buildingType, floorArea, gasFloorArea, financialSpend, regionalAveragePricePerUnit, efOverrides]);

  const [previewResult, setPreviewResult] = useState<any>(null);

  useEffect(() => {
    let cancelled = false;
    calculateEnergy(previewInput).then((res) => {
      if (!cancelled) setPreviewResult(res);
    }).catch(() => {
      if (!cancelled) setPreviewResult(null);
    });
    return () => { cancelled = true; };
  }, [previewInput]);

  const buildPayload = (isDraft?: boolean) => ({
    company,
    financialYear,
    energyType,
    tier,
    billingStartDate,
    billingEndDate,
    quantity: n(quantity),
    unit,
    supplierEmissionFactor: n(supplierEmissionFactor),
    gridAverageFactor: n(gridAverageFactor),
    emissionFactor: n(emissionFactor),
    facilityPostcode,
    buildingType,
    floorArea: n(floorArea),
    gasFloorArea: n(gasFloorArea),
    financialSpend: n(financialSpend),
    regionalAveragePricePerUnit: n(regionalAveragePricePerUnit),
    ...(isDraft ? { isDraft: true } : {}),
    ...(editRecord?._id ? { id: editRecord._id } : {}),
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
    efOverrides: efMetadata.efValue > 0 ? { GRID_EF: efMetadata.efValue } : undefined,
  });

  const handleSave = async () => {
    setSaving(true);
    setError("");

    try {
      const payload = buildPayload();
      const data = await onSubmit(payload);

      if (data.success) {
        setResult(data);
        setStep("result");
      } else {
        setError(data?.message || data?.error || "Failed to save entry");
      }
    } catch (err) {
      setError("Save error: " + (err instanceof Error ? err.message : String(err)));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDraft = async () => {
    setSaving(true);
    setError("");

    try {
      const payload = buildPayload(true);
      const data = await onSubmit(payload);

      if (data.success) {
        onClose();
      } else {
        setError(data?.message || data?.error || "Failed to save draft");
      }
    } catch (err) {
      setError("Save error: " + (err instanceof Error ? err.message : String(err)));
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setStep("form");
    setResult(null);
    setBillingStartDate("");
    setBillingEndDate("");
    setQuantity("");
    setSupplierEmissionFactor("");
    setGridAverageFactor("");
    setEmissionFactor("");
    setFacilityPostcode("");
    setBuildingType("");
    setFloorArea("");
    setGasFloorArea("");
    setFinancialSpend("");
    setRegionalAveragePricePerUnit("");
    setError("");
    setEfMetadata(buildEfMetadata({}));
  };

  if (step === "result" && result) {
    const r = result.energy || result.calculation || result;
    const totalEmissions = r.emissionsKgCO2e || 0;
    const marketBased = r.marketBasedEmissions || 0;
    const locationBased = r.locationBasedEmissions || 0;
    const scope3Total = r.totalScope3 || (r.scope3WTT || 0) + (r.scope3TnD || 0);

    return (
      <div className="mx-auto max-w-2xl">
        <div className="rounded-xl border border-green-200 bg-green-50 p-6 shadow-sm">
          <h2 className="mb-1 text-lg font-semibold text-green-800">
            {isEditing ? "Entry Updated" : "Entry Saved"}
          </h2>
          <p className="mb-4 text-sm text-green-600">
            {isEditing ? "Energy assessment record updated successfully." : "Energy assessment record created successfully."}
          </p>

          <div className="space-y-3 text-sm">
            <div className="rounded-lg bg-white p-4 shadow-sm">
              <div className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500">Assessment Summary</div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-xs text-gray-500">Energy Type</span>
                  <p className="font-medium text-gray-800">{energyType?.replace(/_/g, " ")}</p>
                </div>
                <div>
                  <span className="text-xs text-gray-500">Tier</span>
                  <p className="font-medium text-gray-800">{tier?.replace("_", " ")}</p>
                </div>
                <div>
                  <span className="text-xs text-gray-500">Quantity</span>
                  <p className="font-medium text-gray-800">{r.quantity || r.estimatedQuantity || 0} {unit}</p>
                </div>
                <div>
                  <span className="text-xs text-gray-500">Billing Period</span>
                  <p className="font-medium text-gray-800">{billingStartDate} — {billingEndDate}</p>
                </div>
              </div>
            </div>

            <div className="rounded-lg bg-white p-4 shadow-sm">
              <div className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500">Emissions Breakdown</div>

              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-xs text-gray-500">Market-Based (Primary)</span>
                  <span className="font-semibold text-[#0f2f4a]">{totalEmissions.toFixed(4)} tCO₂e</span>
                </div>
                {marketBased > 0 && (
                  <div className="flex justify-between">
                    <span className="text-xs text-gray-500">Market-Based (raw)</span>
                    <span className="text-sm text-gray-600">{marketBased.toFixed(4)} tCO₂e</span>
                  </div>
                )}
                {locationBased > 0 && (
                  <div className="flex justify-between">
                    <span className="text-xs text-gray-500">Location-Based (reporting visibility)</span>
                    <span className="text-sm text-gray-600">{locationBased.toFixed(4)} tCO₂e</span>
                  </div>
                )}
              </div>
            </div>

            {scope3Total > 0 && (
              <div className="rounded-lg bg-white p-4 shadow-sm">
                <div className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500">
                  Scope 3 Category 3 (Auto-Generated)
                </div>
                <div className="space-y-2">
                  {(r.scope3WTT || 0) > 0 && (
                    <div className="flex justify-between">
                      <span className="text-xs text-gray-500">Well-to-Tank</span>
                      <span className="text-sm text-gray-600">{(r.scope3WTT || 0).toFixed(4)} tCO₂e</span>
                    </div>
                  )}
                  {(r.scope3TnD || 0) > 0 && (
                    <div className="flex justify-between">
                      <span className="text-xs text-gray-500">T&amp;D Losses</span>
                      <span className="text-sm text-gray-600">{(r.scope3TnD || 0).toFixed(4)} tCO₂e</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t pt-1">
                    <span className="text-xs font-medium text-gray-600">Total Scope 3.3</span>
                    <span className="text-sm font-semibold text-[#0f2f4a]">{scope3Total.toFixed(4)} tCO₂e</span>
                  </div>
                </div>
              </div>
            )}

            {r.uncertaintyLevel === "HIGH" && (
              <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-3 text-xs text-yellow-800">
                ⚠ This entry was flagged as High Uncertainty — spend-based estimate.
              </div>
            )}
            {r.uncertaintyLevel === "MEDIUM" && (
              <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-3 text-xs text-yellow-800">
                ⚡ This entry was estimated using building size and location data (Medium Uncertainty).
              </div>
            )}
          </div>

          <div className="mt-6 flex gap-3">
            {!isEditing && (
              <button
                onClick={resetForm}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50"
              >
                Add Another
              </button>
            )}
            {isEditing && (
              <button
                onClick={() => { setStep("form"); setResult(null); }}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50"
              >
                ← Back to entry
              </button>
            )}
            <button
              onClick={() => { onClose(); }}
              className="rounded-lg bg-[#007a5a] px-6 py-2 text-sm font-medium text-white hover:bg-[#00694e]"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col min-h-0">
      {/* -------- Scrollable form content -------- */}
      <div className="flex-1 overflow-y-auto min-h-0 space-y-5 pb-3">
        <HeroCard />

        <EnergyTypeSelector
          energyType={energyType}
          setEnergyType={setEnergyType}
        />

        <BasicDetailsForm
          billingStartDate={billingStartDate}
          setBillingStartDate={setBillingStartDate}
          billingEndDate={billingEndDate}
          setBillingEndDate={setBillingEndDate}
          quantity={quantity}
          setQuantity={setQuantity}
          unit={unit}
          setUnit={setUnit}
        />

        <TierSelector tier={tier} setTier={setTier} />

        {tier === "TIER_1" && (
          <Tier1Form
            supplierEmissionFactor={supplierEmissionFactor}
            setSupplierEmissionFactor={setSupplierEmissionFactor}
            gridAverageFactor={gridAverageFactor}
            setGridAverageFactor={setGridAverageFactor}
          />
        )}

        {tier === "TIER_2" && (
          <Tier2Form
            emissionFactor={emissionFactor}
            setEmissionFactor={setEmissionFactor}
          />
        )}

        {tier === "TIER_3" && (
          <Tier3Form
            facilityPostcode={facilityPostcode}
            setFacilityPostcode={setFacilityPostcode}
            buildingType={buildingType}
            setBuildingType={setBuildingType}
            floorArea={floorArea}
            setFloorArea={setFloorArea}
            gasFloorArea={gasFloorArea}
            setGasFloorArea={setGasFloorArea}
          />
        )}

        {tier === "TIER_4" && (
          <Tier4Form
            financialSpend={financialSpend}
            setFinancialSpend={setFinancialSpend}
            regionalAveragePricePerUnit={regionalAveragePricePerUnit}
            setRegionalAveragePricePerUnit={setRegionalAveragePricePerUnit}
          />
        )}

        {/* Emission Factor Source */}
        <EmissionFactorBlock
          category={efCategory}
          subcategory={efSubcategory}
          value={efMetadata}
          onChange={setEfMetadata}
        />

        {/* Advanced Options */}
        <DataExceptions
          value={efMetadata}
          onChange={setEfMetadata}
        />

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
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
            if (quantity) map.qty = { label: "Quantity", value: quantity, unit };
            const effectiveEf = efMetadata.efValue || n(emissionFactor) || n(supplierEmissionFactor) || n(gridAverageFactor);
            if (effectiveEf) map.ef = { label: "EF Used", value: effectiveEf, unit: efMetadata.efUnit || "kgCO2e/kWh" };
            if (tier === "TIER_4" && financialSpend) map.spend = { label: "Financial Spend", value: financialSpend, unit: "USD" };
            return map;
          })()}
          formula={
            tier === "TIER_1"
              ? `${quantity || 0} ${unit} × ${efMetadata.efValue || supplierEmissionFactor || gridAverageFactor || "?"} ${efMetadata.efUnit || "kgCO2e/kWh"} = ${((previewResult?.emissionsKgCO2e ?? 0) / 1000).toFixed(4)} tCO₂e`
              : tier === "TIER_2"
              ? `${quantity || 0} ${unit} × ${efMetadata.efValue || emissionFactor || "?"} ${efMetadata.efUnit || "kgCO2e/kWh"} = ${((previewResult?.emissionsKgCO2e ?? 0) / 1000).toFixed(4)} tCO₂e`
              : tier === "TIER_3"
              ? `CBPS estimate (${quantity || 0} ${unit}) × ${efMetadata.efValue || "?"} ${efMetadata.efUnit || "kgCO2e/kWh"} = ${((previewResult?.emissionsKgCO2e ?? 0) / 1000).toFixed(4)} tCO₂e`
              : `${financialSpend || 0} USD → ${quantity || 0} ${unit} × ${efMetadata.efValue || "?"} ${efMetadata.efUnit || "kgCO2e/kWh"} = ${((previewResult?.emissionsKgCO2e ?? 0) / 1000).toFixed(4)} tCO₂e`
          }
          result={((previewResult?.emissionsKgCO2e ?? 0))}
        />

        <GatewayFooter
          onCancel={onClose}
          onSaveDraft={handleSaveDraft}
          onSave={handleSave}
          saving={saving || loading}
        />
      </div>
    </div>
  );
}
