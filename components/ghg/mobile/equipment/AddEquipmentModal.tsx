"use client";

import { useEffect, useState, useMemo } from "react";
import { useCompany } from "@/context/CompanyContext";
import {
  createEquipment,
  updateEquipment,
} from "@/lib/api/equipment";
import { calculateMobileCombustion, type MobileCombustionEfMetadata } from "@/lib/ghg/mobileCombustionEngine";
import { buildEfMetadata, type EfMetadata } from "@/lib/ghg/ef-metadata";
import LiveCalcPreview from "@/components/ghg/shared/LiveCalcPreview";
import GatewayFooter from "@/components/ghg/shared/GatewayFooter";
import EmissionFactorBlock from "@/components/ghg/shared/EmissionFactorBlock";

type Props = {
  open: boolean;
  equipment?: any;
  onClose: () => void;
  onComplete?: () => void;
  onCancel?: () => void;
  onSaved?: () => void;
};

function pickPrimaryEf(ef: MobileCombustionEfMetadata | undefined, activityType: string): EfMetadata {
  if (activityType === "distance" && ef?.vehicleDistance) return ef.vehicleDistance;
  if (ef?.fuelCombustion) return ef.fuelCombustion;
  if (ef?.gridEf) return ef.gridEf;
  return buildEfMetadata({});
}

export default function AddEquipmentModal({
  open,
  equipment,
  onClose,
  onComplete,
  onCancel,
  onSaved,
}: Props) {
  const { company } = useCompany();
  const isEditing = !!equipment;

  const emptyForm = {
    assetId: "",
    name: "",
    equipmentClass: "",
    manufacturer: "",
    model: "",
    engineKW: 0,
    fuelType: "Diesel",
    status: "Active",
    activityDate: "",
    notes: "",
    biogenicBlendPercentage: 0,
    dataTier: "Tier 1",
    fuelVolume: 0,
    fuelUnit: "litre",
    operatingHours: 0,
    loadFactor: 1,
    fuelSpend: 0,
    currency: "USD",
  };

  const [formData, setFormData] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [previewResult, setPreviewResult] = useState<any>(null);
  const [efMetadata, setEfMetadata] = useState<EfMetadata>(buildEfMetadata({}));

  const fuelSub = useMemo(() => {
    const map: Record<string, string> = { Diesel: "DIESEL", Petrol: "PETROL", B20: "DIESEL", E10: "PETROL", "100% Wood Pellets": "WOOD", "Landfill Biogas": "NATURAL_GAS", "Custom Biodiesel Blend": "DIESEL", Electricity: "ELECTRICITY" };
    return map[formData.fuelType] || "DIESEL";
  }, [formData.fuelType]);

  const efOverrides = useMemo(() => {
    const overrides: Record<string, number> = {};
    if (efMetadata.efValue > 0 && efMetadata.efSource !== "CUSTOM") {
      const cat = formData.fuelType === "Electricity" ? "GRID_EF" : "FUEL_COMBUSTION";
      const sub = formData.fuelType === "Electricity" ? "MOBILE_GRID_EF" : fuelSub;
      overrides[`${cat}:${sub}`] = efMetadata.efValue;
    }
    return overrides;
  }, [efMetadata, formData.fuelType, fuelSub]);

  useEffect(() => {
    if (equipment) {
      setFormData({
        assetId: equipment.assetId ?? "",
        name: equipment.name ?? "",
        equipmentClass: equipment.equipmentClass ?? "",
        manufacturer: equipment.manufacturer ?? "",
        model: equipment.model ?? "",
        engineKW: equipment.engineKW ?? 0,
        fuelType: equipment.fuelType ?? "Diesel",
        status: equipment.status ?? "Active",
        activityDate: equipment.activityDate ?? "",
        notes: equipment.notes ?? "",
        biogenicBlendPercentage: equipment.biogenicBlendPercentage ?? 0,
        dataTier: equipment.dataTier ?? "Tier 1",
        fuelVolume: equipment.fuelVolume ?? 0,
        fuelUnit: equipment.fuelUnit ?? "litre",
        operatingHours: equipment.operatingHours ?? 0,
        loadFactor: equipment.loadFactor ?? 1,
        fuelSpend: equipment.fuelSpend ?? 0,
        currency: equipment.currency ?? "USD",
      });
      if (equipment.efMetadata) {
        setEfMetadata(buildEfMetadata(equipment.efMetadata));
      }
    } else {
      setFormData(emptyForm);
      setEfMetadata(buildEfMetadata({}));
    }
  }, [equipment]);

  const previewInput = useMemo(() => {
    let activityType: "fuel" | "hours" | "distance" | "spend" = "fuel";
    let hours = 0;
    let fuelVolume = 0;
    let spend = 0;

    if (formData.dataTier === "Tier 1") {
      activityType = "fuel";
      fuelVolume = formData.fuelVolume || 0;
    }
    if (formData.dataTier === "Tier 2") {
      activityType = "hours";
      hours = formData.operatingHours || 0;
    }
    if (formData.dataTier === "Tier 3") {
      activityType = "spend";
      spend = formData.fuelSpend || 0;
    }

    return {
      fuelType: formData.fuelType,
      engineKW: formData.engineKW || 0,
      activityType,
      hours,
      fuelVolume,
      fuelUnit: formData.fuelUnit as "litre" | "gallon",
      spend,
      loadFactor: formData.loadFactor || 1,
      biogenicBlendPercentage: formData.biogenicBlendPercentage || 0,
      vehicleClass: formData.equipmentClass,
      efOverrides,
    };
  }, [formData.dataTier, formData.fuelType, formData.engineKW, formData.fuelVolume,
      formData.fuelUnit, formData.operatingHours, formData.loadFactor, formData.fuelSpend,
      formData.equipmentClass, formData.biogenicBlendPercentage, efOverrides]);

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
    const s3 = previewResult.scope3_3 ?? 0;
    const total = s1 + s3;
    if (formData.dataTier === "Tier 1") {
      const vol = formData.fuelVolume || 0;
      const ef = previewResult.efMetadata?.fuelCombustion?.efValue ?? 0;
      const wtt = previewResult.efMetadata?.fuelWtt?.efValue ?? 0;
      return `${vol} L × ${(ef / 1000).toFixed(4)} tCO₂e/L = ${(s1 / 1000).toFixed(4)} + WTT ${(s3 / 1000).toFixed(4)} = ${(total / 1000).toFixed(4)} tCO₂e`;
    }
    if (formData.dataTier === "Tier 2") {
      const h = formData.operatingHours || 0;
      const kw = formData.engineKW || 0;
      const lf = formData.loadFactor || 1;
      const estVol = h * kw * lf * 0.25;
      const ef = previewResult.efMetadata?.fuelCombustion?.efValue ?? 0;
      return `${h} h × ${kw} kW × ${lf} LF × 0.25 L/h/kW = ${estVol.toFixed(1)} L × ${(ef / 1000).toFixed(4)} tCO₂e/L = ${(s1 / 1000).toFixed(4)} + WTT ${(s3 / 1000).toFixed(4)} = ${(total / 1000).toFixed(4)} tCO₂e`;
    }
    if (formData.dataTier === "Tier 3") {
      const sp = formData.fuelSpend || 0;
      const ef = previewResult.efMetadata?.fuelCombustion?.efValue ?? 0;
      return `$${sp} / $1.50/L → ${(sp / 1.5).toFixed(1)} L × ${(ef / 1000).toFixed(4)} tCO₂e/L = ${(s1 / 1000).toFixed(4)} + WTT ${(s3 / 1000).toFixed(4)} = ${(total / 1000).toFixed(4)} tCO₂e`;
    }
    return "";
  }, [formData.dataTier, formData.fuelVolume, formData.operatingHours, formData.engineKW, formData.loadFactor, formData.fuelSpend, previewResult]);

  if (!open) return null;

  const numericFields = [
    "engineKW",
    "biogenicBlendPercentage",
    "fuelVolume",
    "operatingHours",
    "loadFactor",
    "fuelSpend",
  ];

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: numericFields.includes(name) ? Number(value) : value,
    }));
  };

  const buildPayload = (isDraft: boolean) => {
    let activityType: "fuel" | "hours" | "distance" | "spend" = "fuel";
    let hours = 0;
    let fuelVolume = 0;
    let spend = 0;

    if (formData.dataTier === "Tier 1") {
      activityType = "fuel";
      fuelVolume = formData.fuelVolume || 0;
    }
    if (formData.dataTier === "Tier 2") {
      activityType = "hours";
      hours = formData.operatingHours || 0;
    }
    if (formData.dataTier === "Tier 3") {
      activityType = "spend";
      spend = formData.fuelSpend || 0;
    }

    return {
      ...formData,
      company,
      activityType,
      hours,
      fuelVolume,
      spend,
      loadFactor: formData.loadFactor || 1,
      isDraft,
      efOverrides,
    };
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = buildPayload(false);
      if (isEditing && equipment?._id) {
        await updateEquipment(equipment._id, payload);
      } else {
        await createEquipment(payload);
      }
      onClose();
      onSaved?.();
      onComplete?.();
      window.dispatchEvent(new Event("equipment-updated"));
    } catch (err) {
      console.error(err);
      alert("Failed to save equipment.");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDraft = async () => {
    setSaving(true);
    try {
      const payload = buildPayload(true);
      if (isEditing && equipment?._id) {
        await updateEquipment(equipment._id, payload);
      } else {
        await createEquipment(payload);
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
    "mt-1 w-full h-9 px-3 text-sm text-black border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#009879]";

  return (
    <div className="fixed inset-0 z-[9999] bg-black/40 flex items-center justify-center">
      <div className="bg-white rounded-xl shadow-xl w-[92vw] max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-start justify-between">
          <div>
            <h2 className="text-lg font-semibold text-black">
              {equipment ? "Edit Equipment" : "Add Equipment"}
            </h2>
            <p className="text-sm text-gray-500 mt-1">Register company owned equipment.</p>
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
              <label className="text-sm font-medium text-black">Activity Date</label>
              <input type="date" name="activityDate" value={formData.activityDate} onChange={handleChange} className={inputClass} />
            </div>
            <div>
              <label className="text-sm font-medium text-black">Data Tier</label>
              <select name="dataTier" value={formData.dataTier} onChange={handleChange} className={inputClass}>
                <option value="Tier 1">Tier 1</option>
                <option value="Tier 2">Tier 2</option>
                <option value="Tier 3">Tier 3</option>
              </select>
            </div>
            {formData.dataTier === "Tier 1" && (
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
            {formData.dataTier === "Tier 2" && (
              <>
                <div>
                  <label className="text-sm font-medium text-black">Operating Hours</label>
                  <input type="number" name="operatingHours" value={formData.operatingHours} onChange={handleChange} className={inputClass} />
                </div>
                <div>
                  <label className="text-sm font-medium text-black">Load Factor</label>
                  <input type="number" name="loadFactor" value={formData.loadFactor} onChange={handleChange} className={inputClass} />
                </div>
              </>
            )}
            {formData.dataTier === "Tier 3" && (
              <>
                <div>
                  <label className="text-sm font-medium text-black">Fuel Spend</label>
                  <input type="number" name="fuelSpend" value={formData.fuelSpend} onChange={handleChange} className={inputClass} />
                </div>
                <div>
                  <label className="text-sm font-medium text-black">Currency</label>
                  <select name="currency" value={formData.currency} onChange={handleChange} className={inputClass}>
                    <option value="INR">INR</option>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                  </select>
                </div>
              </>
            )}
            <div>
              <label className="text-sm font-medium text-black">Equipment Name</label>
              <input name="name" value={formData.name} onChange={handleChange} className={inputClass} />
            </div>
            <div>
              <label className="text-sm font-medium text-black">Equipment Class</label>
              <select name="equipmentClass" value={formData.equipmentClass} onChange={handleChange} className={inputClass}>
                <option value="">Select Equipment</option>
                <option>Forklift</option>
                <option>Generator</option>
                <option>Excavator</option>
                <option>Bulldozer</option>
                <option>Crane</option>
                <option>Tractor</option>
                <option>Loader</option>
                <option>Compressor</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-black">Engine Size (kW)</label>
              <input type="number" name="engineKW" value={formData.engineKW} onChange={handleChange} className={inputClass} />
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
              <label className="text-sm font-medium text-black">Fuel Type</label>
              <select name="fuelType" value={formData.fuelType} onChange={handleChange} className={inputClass}>
                <option>Diesel</option>
                <option>Petrol</option>
                <option>Electricity</option>
                <option>B20</option>
                <option>E10</option>
                <option>100% Wood Pellets</option>
                <option>Landfill Biogas</option>
                <option>Custom Biodiesel Blend</option>
              </select>
            </div>
            {formData.fuelType === "Custom Biodiesel Blend" && (
              <div>
                <label className="text-sm font-medium text-black">Biogenic Blend %</label>
                <input type="number" step="0.1" min="0" max="1" name="biogenicBlendPercentage" value={formData.biogenicBlendPercentage} onChange={handleChange} className={inputClass} />
              </div>
            )}
            <div>
              <label className="text-sm font-medium text-black">Status</label>
              <select name="status" value={formData.status} onChange={handleChange} className={inputClass}>
                <option>Active</option>
                <option>Inactive</option>
              </select>
            </div>
            <div className="md:col-span-2 border-t border-gray-100 pt-4">
              <EmissionFactorBlock
                category={formData.fuelType === "Electricity" ? "GRID_EF" : "FUEL_COMBUSTION"}
                subcategory={formData.fuelType === "Electricity" ? "MOBILE_GRID_EF" : fuelSub}
                value={efMetadata}
                onChange={setEfMetadata}
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-sm font-medium text-black">Notes</label>
              <textarea rows={3} name="notes" value={formData.notes} onChange={handleChange} className="mt-1 w-full p-3 text-sm text-black border border-gray-300 rounded-lg" />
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
              map.tier = { label: "Tier", value: formData.dataTier };
              if (formData.dataTier === "Tier 1") {
                map.fuelVolume = { label: "Volume", value: formData.fuelVolume, unit: formData.fuelUnit === "litre" ? "L" : "gal" };
              }
              if (formData.dataTier === "Tier 2") {
                map.hours = { label: "Hours", value: formData.operatingHours, unit: "h" };
                map.power = { label: "Power", value: formData.engineKW, unit: "kW" };
              }
              if (formData.dataTier === "Tier 3") {
                map.spend = { label: "Spend", value: formData.fuelSpend, unit: formData.currency };
              }
              map.equipmentClass = { label: "Class", value: formData.equipmentClass || "—" };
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
