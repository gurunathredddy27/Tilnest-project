"use client";

import { useEffect, useState, useMemo } from "react";
import { useCompany } from "@/context/CompanyContext";
import {
  createVehicle,
  updateVehicle,
} from "@/lib/api/vehicle";
import { calculateMobileCombustion, type MobileCombustionEfMetadata } from "@/lib/ghg/mobileCombustionEngine";
import { buildEfMetadata, type EfMetadata } from "@/lib/ghg/ef-metadata";
import LiveCalcPreview from "@/components/ghg/shared/LiveCalcPreview";
import GatewayFooter from "@/components/ghg/shared/GatewayFooter";
import EmissionFactorBlock from "@/components/ghg/shared/EmissionFactorBlock";

type Props = {
  open: boolean;
  onClose: () => void;
  onComplete?: () => void;
  onCancel?: () => void;
  onSaved?: () => void;
  vehicle?: any;
};

function optionalNumber(value: string) {
  if (value === "") return undefined;
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : undefined;
}

function pickPrimaryEf(ef: MobileCombustionEfMetadata | undefined, activityType: string): EfMetadata {
  if (activityType === "distance" && ef?.vehicleDistance) return ef.vehicleDistance;
  if (ef?.fuelCombustion) return ef.fuelCombustion;
  if (ef?.gridEf) return ef.gridEf;
  return buildEfMetadata({});
}

export default function AddVehicleModal({
  open,
  onClose,
  onComplete,
  onCancel,
  onSaved,
  vehicle,
}: Props) {
  const { company } = useCompany();
  const isEditing = !!vehicle;

  const emptyForm = {
    assetId: "",
    name: "",
    registrationNumber: "",
    vehicleClass: "",
    manufacturer: "",
    model: "",
    year: 0,
    fuelType: "Diesel",
    status: "Active",
    activityDate: "",
    tier: "fuel",
    fuelVolume: "",
    fuelUnit: "litre",
    distance: "",
    distanceUnit: "km",
    spend: "",
    currency: "USD",
    biogenicBlendPercentage: "",
    notes: "",
  };

  const [formData, setFormData] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [previewResult, setPreviewResult] = useState<any>(null);
  const [efMetadata, setEfMetadata] = useState<EfMetadata>(buildEfMetadata({}));

  const fuelSub = useMemo(() => {
    const map: Record<string, string> = { Diesel: "DIESEL", Petrol: "PETROL", "B20 Biodiesel": "DIESEL", "E10 Petrol": "PETROL", "100% Wood Pellets": "WOOD", "Landfill Biogas": "NATURAL_GAS", "Custom Biodiesel Blend": "DIESEL", Electricity: "ELECTRICITY" };
    return map[formData.fuelType] || "DIESEL";
  }, [formData.fuelType]);

  const vehicleSub = useMemo(() => {
    const map: Record<string, string> = { Car: "CAR", SUV: "SUV", Van: "VAN", Truck: "TRUCK", Bus: "BUS" };
    return map[formData.vehicleClass] || "CAR";
  }, [formData.vehicleClass]);

  const efBlockCategory = useMemo(() => {
    if (formData.fuelType === "Electricity") return "GRID_EF";
    if (formData.tier === "distance") return "VEHICLE_DISTANCE";
    return "FUEL_COMBUSTION";
  }, [formData.fuelType, formData.tier]);

  const efBlockSubcategory = useMemo(() => {
    if (formData.fuelType === "Electricity") return "MOBILE_GRID_EF";
    if (formData.tier === "distance") return vehicleSub;
    return fuelSub;
  }, [formData.fuelType, formData.tier, vehicleSub, fuelSub]);

  const efOverrides = useMemo(() => {
    const overrides: Record<string, number> = {};
    if (efMetadata.efValue > 0 && efMetadata.efSource !== "CUSTOM") {
      const key = `${efBlockCategory}:${efBlockSubcategory}`;
      overrides[key] = efMetadata.efValue;
    }
    return overrides;
  }, [efMetadata, efBlockCategory, efBlockSubcategory]);

  useEffect(() => {
    if (vehicle) {
      setFormData({
        assetId: vehicle.assetId || "",
        name: vehicle.name || "",
        registrationNumber: vehicle.registrationNumber || "",
        vehicleClass: vehicle.vehicleClass || "",
        manufacturer: vehicle.manufacturer || "",
        model: vehicle.model || "",
        year: vehicle.year || 0,
        fuelType: vehicle.fuelType || "Diesel",
        status: vehicle.status || "Active",
        notes: vehicle.notes || "",
        activityDate: vehicle.activityDate || "",
        tier: vehicle.tier || "fuel",
        fuelVolume: vehicle.fuelVolume || "",
        fuelUnit: vehicle.fuelUnit || "litre",
        distance: vehicle.distance || "",
        distanceUnit: vehicle.distanceUnit || "km",
        spend: vehicle.spend || "",
        currency: vehicle.currency || "USD",
        biogenicBlendPercentage: vehicle.biogenicBlendPercentage || "",
      });
      if (vehicle.efMetadata) {
        setEfMetadata(buildEfMetadata(vehicle.efMetadata));
      }
    } else {
      setFormData(emptyForm);
      setEfMetadata(buildEfMetadata({}));
    }
  }, [vehicle]);

  const previewInput = useMemo(() => ({
    fuelType: formData.fuelType,
    activityType: formData.tier as "fuel" | "distance" | "spend",
    fuelVolume: Number(formData.fuelVolume) || 0,
    fuelUnit: formData.fuelUnit as "litre" | "gallon",
    distance: Number(formData.distance) || 0,
    distanceUnit: formData.distanceUnit as "km" | "mile",
    spend: Number(formData.spend) || 0,
    vehicleClass: formData.vehicleClass,
    biogenicBlendPercentage: optionalNumber(formData.biogenicBlendPercentage),
    efOverrides,
  }), [formData.fuelType, formData.tier, formData.fuelVolume, formData.fuelUnit,
      formData.distance, formData.distanceUnit, formData.spend, formData.vehicleClass,
      formData.biogenicBlendPercentage, efOverrides]);

  useEffect(() => {
    let cancelled = false;
    calculateMobileCombustion(previewInput).then((res) => {
      if (!cancelled) {
        setPreviewResult(res);
      }
    }).catch(() => {
      if (!cancelled) {
        setPreviewResult(null);
      }
    });
    return () => { cancelled = true; };
  }, [previewInput]);

  const formula = useMemo(() => {
    if (!previewResult) return "Fill in data to see calculation";
    const s1 = previewResult.scope1 ?? 0;
    const s2 = previewResult.scope2 ?? 0;
    const s3 = previewResult.scope3_3 ?? 0;
    const total = s1 + s2 + s3;
    if (formData.fuelType === "Electricity") {
      const dist = Number(formData.distance) || 0;
      const ef = previewResult.efMetadata?.gridEf?.efValue ?? 0;
      return `${dist} km × 0.2 kWh/km × ${(ef / 1000).toFixed(4)} tCO₂e/kWh = ${(s2 / 1000).toFixed(4)} tCO₂e (S2) + WTT ${(s3 / 1000).toFixed(4)} tCO₂e`;
    }
    if (formData.tier === "fuel") {
      const vol = Number(formData.fuelVolume) || 0;
      const ef = previewResult.efMetadata?.fuelCombustion?.efValue ?? 0;
      const wtt = previewResult.efMetadata?.fuelWtt?.efValue ?? 0;
      return `${vol} L × ${(ef / 1000).toFixed(4)} tCO₂e/L = ${(s1 / 1000).toFixed(4)} + WTT ${(s3 / 1000).toFixed(4)} = ${(total / 1000).toFixed(4)} tCO₂e`;
    }
    if (formData.tier === "distance") {
      const dist = Number(formData.distance) || 0;
      const ef = previewResult.efMetadata?.vehicleDistance?.efValue ?? 0;
      return `${dist} km × ${ef.toFixed(4)} tCO₂e/km = ${s1.toFixed(4)} + WTT ${s3.toFixed(4)} = ${total.toFixed(4)} tCO₂e`;
    }
    if (formData.tier === "spend") {
      const sp = Number(formData.spend) || 0;
      const ef = previewResult.efMetadata?.fuelCombustion?.efValue ?? 0;
      return `$${sp} / $1.50/L → ${(sp / 1.5).toFixed(1)} L × ${(ef / 1000).toFixed(4)} tCO₂e/L = ${(s1 / 1000).toFixed(4)} + WTT ${(s3 / 1000).toFixed(4)} = ${(total / 1000).toFixed(4)} tCO₂e`;
    }
    return "";
  }, [formData.fuelType, formData.tier, formData.fuelVolume, formData.distance, formData.spend, previewResult]);

  if (!open) return null;

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]:
        e.target.name === "year"
          ? Number(e.target.value)
          : e.target.value,
    }));
  };

  const buildPayload = (isDraft: boolean) => ({
    ...formData,
    company,
    activityType: formData.tier,
    isDraft,
    efOverrides,
  });

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = buildPayload(false);
      if (isEditing && vehicle?._id) {
        await updateVehicle(vehicle._id, payload);
      } else {
        await createVehicle(payload);
      }
      onClose();
      onSaved?.();
      onComplete?.();
      window.dispatchEvent(new Event("vehicle-updated"));
    } catch (err) {
      console.error(err);
      alert("Failed to save vehicle.");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDraft = async () => {
    setSaving(true);
    try {
      const payload = buildPayload(true);
      if (isEditing && vehicle?._id) {
        await updateVehicle(vehicle._id, payload);
      } else {
        await createVehicle(payload);
      }
      onClose();
      onSaved?.();
      onComplete?.();
    } catch (err) {
      console.error(err);
      alert("Failed to save draft.");
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "mt-1 w-full h-9 px-3 text-sm text-black placeholder:text-gray-400 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#009879]";

  return (
    <div className="fixed inset-0 z-[9999] bg-black/40 flex items-center justify-center">
      <div className="bg-white rounded-xl shadow-xl w-[92vw] max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-start justify-between">
          <div>
            <h2 className="text-lg font-semibold text-black">
              {vehicle ? "Edit Vehicle" : "Add Vehicle"}
            </h2>
            <p className="text-sm text-gray-500 mt-1">Register a company owned vehicle.</p>
          </div>
          <button onClick={onClose} className="text-xl text-gray-500 hover:text-black">✕</button>
        </div>

        <div className="flex-1 overflow-y-auto min-h-0 p-6">

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-black">Asset ID</label>
              <input name="assetId" value={formData.assetId} onChange={handleChange} className={inputClass} />
            </div>
            <div>
              <label className="text-sm font-medium text-black">Vehicle Name</label>
              <input name="name" value={formData.name} onChange={handleChange} className={inputClass} />
            </div>
            <div>
              <label className="text-sm font-medium text-black">Registration Number</label>
              <input name="registrationNumber" value={formData.registrationNumber} onChange={handleChange} className={inputClass} />
            </div>
            <div>
              <label className="text-sm font-medium text-black">Vehicle Class</label>
              <select name="vehicleClass" value={formData.vehicleClass} onChange={handleChange} className={inputClass}>
                <option value="">Select Vehicle Class</option>
                <option>Car</option>
                <option>SUV</option>
                <option>Van</option>
                <option>Truck</option>
                <option>Bus</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-black">Manufacturer</label>
              <input name="manufacturer" value={formData.manufacturer} onChange={handleChange} className={inputClass} />
            </div>
            <div>
              <label className="text-sm font-medium text-black">Model</label>
              <input name="model" value={formData.model} onChange={handleChange} className={inputClass} />
            </div>
            <div>
              <label className="text-sm font-medium text-black">Year</label>
              <input type="number" name="year" value={formData.year} onChange={handleChange} className={inputClass} />
            </div>
            <div>
              <label className="text-sm font-medium text-black">Fuel Type</label>
              <select name="fuelType" value={formData.fuelType} onChange={handleChange} className={inputClass}>
                <option>Diesel</option>
                <option>Petrol</option>
                <option>Electricity</option>
                <option>B20 Biodiesel</option>
                <option>E10 Petrol</option>
                <option>100% Wood Pellets</option>
                <option>Landfill Biogas</option>
                <option>Custom Biodiesel Blend</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-black">Activity Date</label>
              <input type="date" name="activityDate" value={formData.activityDate} onChange={handleChange} className={inputClass} />
            </div>
            <div>
              <label className="text-sm font-medium text-black">Data Quality Tier</label>
              <select name="tier" value={formData.tier} onChange={handleChange} className={inputClass}>
                <option value="fuel">Tier 1 - Fuel Log</option>
                <option value="distance">Tier 2 - Distance</option>
                <option value="spend">Tier 3 - Spend</option>
              </select>
            </div>
            {formData.fuelType === "Custom Biodiesel Blend" && (
              <div>
                <label className="text-sm font-medium text-black">Biogenic Blend %</label>
                <input type="number" name="biogenicBlendPercentage" value={formData.biogenicBlendPercentage} onChange={handleChange} className={inputClass} />
              </div>
            )}
            <div>
              <label className="text-sm font-medium text-black">Status</label>
              <select name="status" value={formData.status} onChange={handleChange} className={inputClass}>
                <option>Active</option>
                <option>Inactive</option>
              </select>
            </div>
            {formData.tier === "fuel" && (
              <>
                <div>
                  <label className="text-sm font-medium text-black">Fuel Volume</label>
                  <input type="number" name="fuelVolume" value={formData.fuelVolume} onChange={handleChange} className={inputClass} />
                </div>
                <div>
                  <label className="text-sm font-medium text-black">Fuel Unit</label>
                  <select name="fuelUnit" value={formData.fuelUnit} onChange={handleChange} className={inputClass}>
                    <option value="litre">Litre</option>
                    <option value="gallon">Gallon</option>
                  </select>
                </div>
              </>
            )}
            {formData.tier === "distance" && (
              <>
                <div>
                  <label className="text-sm font-medium text-black">Distance</label>
                  <input type="number" name="distance" value={formData.distance} onChange={handleChange} className={inputClass} />
                </div>
                <div>
                  <label className="text-sm font-medium text-black">Unit</label>
                  <select name="distanceUnit" value={formData.distanceUnit} onChange={handleChange} className={inputClass}>
                    <option value="km">KM</option>
                    <option value="mile">Mile</option>
                  </select>
                </div>
              </>
            )}
            {formData.tier === "spend" && (
              <>
                <div>
                  <label className="text-sm font-medium text-black">Fuel Spend</label>
                  <input type="number" name="spend" value={formData.spend} onChange={handleChange} className={inputClass} />
                </div>
                <div>
                  <label className="text-sm font-medium text-black">Currency</label>
                  <input name="currency" value={formData.currency} onChange={handleChange} className={inputClass} />
                </div>
              </>
            )}
            <div className="md:col-span-2 border-t border-gray-100 pt-4">
              <EmissionFactorBlock
                category={efBlockCategory as any}
                subcategory={efBlockSubcategory}
                value={efMetadata}
                onChange={setEfMetadata}
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-sm font-medium text-black">Notes</label>
              <textarea rows={3} name="notes" value={formData.notes} onChange={handleChange} className="mt-1 w-full p-3 text-sm text-black placeholder:text-gray-400 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#009879]" />
            </div>
          </div>
        </div>

        <div className="flex-shrink-0 border-t border-gray-200 bg-[#f7fafc] pt-3 pb-1 px-6">
          <LiveCalcPreview
            compact
            efMetadata={efMetadata}
            inputs={(() => {
              const map: Record<string, { label: string; value: string | number; unit?: string }> = {};
              map.fuelType = { label: "Fuel", value: formData.fuelType };
              map.tier = { label: "Tier", value: formData.tier === "fuel" ? "Tier 1" : formData.tier === "distance" ? "Tier 2" : "Tier 3" };
              if (formData.tier === "fuel") {
                map.fuelVolume = { label: "Volume", value: formData.fuelVolume || 0, unit: formData.fuelUnit === "litre" ? "L" : "gal" };
              }
              if (formData.tier === "distance") {
                map.distance = { label: "Distance", value: formData.distance || 0, unit: formData.distanceUnit };
              }
              if (formData.tier === "spend") {
                map.spend = { label: "Spend", value: formData.spend || 0, unit: formData.currency };
              }
              map.vehicleClass = { label: "Class", value: formData.vehicleClass || "—" };
              return map;
            })()}
            formula={formula}
            result={(previewResult?.scope1 ?? 0) + (previewResult?.scope2 ?? 0) + (previewResult?.scope3_3 ?? 0)}
          />

          <GatewayFooter
            onCancel={isEditing ? (onClose || onCancel) : onClose}
            onSaveDraft={handleSaveDraft}
            onSave={handleSave}
            saving={saving}
          />
        </div>
      </div>
    </div>
  );
}
