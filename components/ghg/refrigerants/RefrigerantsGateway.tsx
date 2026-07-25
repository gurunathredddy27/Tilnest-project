"use client";

import { useEffect, useState, useMemo } from "react";
import HeroCard from "./HeroCard";
import PathAForm from "./PathAForm";
import PathBForm from "./PathBForm";
import PathCForm from "./PathCForm";
import { createRefrigerant, updateRefrigerant } from "@/lib/api/refrigerant";
import { calculateRefrigerant } from "@/lib/ghg/refrigerantEngine";
import { buildEfMetadata, type EfMetadata } from "@/lib/ghg/ef-metadata";
import EmissionFactorBlock from "@/components/ghg/shared/EmissionFactorBlock";
import LiveCalcPreview from "@/components/ghg/shared/LiveCalcPreview";
import DataExceptions from "@/components/ghg/shared/DataExceptions";
import GatewayFooter from "@/components/ghg/shared/GatewayFooter";

type FormMode = "select" | "A" | "B" | "C";

type Props = {
  onSaved?: () => void | Promise<void>;
  onClose?: () => void;
  onBack?: () => void;
  record?: any;
  company?: string;
};

export default function RefrigerantsGateway({ onSaved, onClose, onBack, record, company: propCompany }: Props) {
  const isEditing = !!record;

  const [mode, setMode] = useState<FormMode>("select");

  const [activityDate, setActivityDate] = useState("");
  const [facilityLocationId, setFacilityLocationId] = useState("");
  const [equipmentId, setEquipmentId] = useState("");

  const [refrigerantType, setRefrigerantType] = useState("");
  const [unit, setUnit] = useState<"kg" | "lbs">("kg");

  const [amountAdded, setAmountAdded] = useState("");
  const [equipmentTotalCapacity, setEquipmentTotalCapacity] = useState("");
  const [amountRecovered, setAmountRecovered] = useState("");
  const [equipmentCategory, setEquipmentCategory] = useState("");
  const [monthsActive, setMonthsActive] = useState("12");
  const [evidenceUrl, setEvidenceUrl] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [efMetadata, setEfMetadata] = useState<EfMetadata>(buildEfMetadata({}));


  const efOverrides = useMemo(() => {
    if (efMetadata.efSource !== "CUSTOM" && efMetadata.efValue > 0) {
      return { [efMetadata.efCategory]: efMetadata.efValue };
    }
    return undefined;
  }, [efMetadata]);

  useEffect(() => {
    if (record) {
      setMode(record.path as FormMode);
      setActivityDate(record.activityDate ? record.activityDate.slice(0, 10) : "");
      setFacilityLocationId(record.facilityLocationId || "");
      setEquipmentId(record.equipmentId || "");
      setRefrigerantType(record.refrigerantType || "");
      setUnit(record.unit || "kg");
      setAmountAdded(record.amountAdded?.toString() || "");
      setEquipmentTotalCapacity(record.equipmentTotalCapacity?.toString() || "");
      setAmountRecovered(record.amountRecovered?.toString() || "");
      setEquipmentCategory(record.equipmentCategory || "");
      setMonthsActive(record.monthsActive?.toString() || "12");
      setEvidenceUrl(record.evidenceUrl || "");
      const persistedEf = record.efMetadata;
      if (persistedEf) {
        setEfMetadata(buildEfMetadata(persistedEf));
      }
    }
  }, [record]);

  const previewInput = useMemo(() => {
    if (mode === "select") return null;
    const base = { path: mode, refrigerantType, unit, efOverrides } as any;
    if (mode === "A") base.amountAdded = Number(amountAdded) || 0;
    if (mode === "B") {
      base.equipmentTotalCapacity = Number(equipmentTotalCapacity) || 0;
      base.amountRecovered = Number(amountRecovered) || 0;
    }
    if (mode === "C") {
      base.equipmentTotalCapacity = Number(equipmentTotalCapacity) || 0;
      base.equipmentCategory = equipmentCategory;
      base.monthsActive = Number(monthsActive) || 12;
    }
    return base;
  }, [mode, refrigerantType, unit, amountAdded, equipmentTotalCapacity, amountRecovered, equipmentCategory, monthsActive, efOverrides]);

  const [previewResult, setPreviewResult] = useState<any>(null);

  useEffect(() => {
    if (!previewInput) { setPreviewResult(null); return; }
    let cancelled = false;
    calculateRefrigerant(previewInput).then((res) => {
      if (!cancelled) setPreviewResult(res);
    }).catch(() => {
      if (!cancelled) setPreviewResult(null);
    });
    return () => { cancelled = true; };
  }, [previewInput]);

  const formula = useMemo(() => {
    if (!previewResult) return "Fill in data to see calculation";
    const leaked = previewResult.leakedAmount ?? 0;
    const gwp = previewResult.gwpFactor ?? 0;
    const total = previewResult.scope1CO2e ?? 0;
    return `${leaked.toFixed(4)} kg × ${gwp} GWP = ${total.toFixed(4)} kgCO₂e`;
  }, [previewResult]);

  const buildPayload = (isDraft: boolean) => {
    const companyId =
      propCompany ||
      localStorage.getItem("impersonatedTenant") ||
      localStorage.getItem("companyId") ||
      localStorage.getItem("company") ||
      "default";

    const payload: any = {
      path: mode,
      activityDate,
      facilityLocationId,
      equipmentId,
      refrigerantType,
      unit,
      companyId,
      userEmail: localStorage.getItem("userEmail") || "",
      financialYear: localStorage.getItem("reportingYear") || "FY2026",
      company: companyId,
      efMetadata,
      efOverrides,
      isDraft,
    };

    if (mode === "A") {
      payload.amountAdded = Number(amountAdded) || 0;
      payload.evidenceUrl = evidenceUrl;
    }
    if (mode === "B") {
      payload.equipmentTotalCapacity = Number(equipmentTotalCapacity) || 0;
      payload.amountRecovered = Number(amountRecovered) || 0;
      payload.evidenceUrl = evidenceUrl;
    }
    if (mode === "C") {
      payload.equipmentTotalCapacity = Number(equipmentTotalCapacity) || 0;
      payload.equipmentCategory = equipmentCategory;
      payload.monthsActive = Math.min(12, Math.max(1, Number(monthsActive) || 12));
    }

    return payload;
  };

  const handleSaveDraft = async () => {
    setError("");
    if (!refrigerantType) { setError("Please select a refrigerant type."); return; }
    if (!activityDate || !facilityLocationId || !equipmentId) {
      setError("Please fill in Activity Date, Facility Location ID, and Equipment ID."); return;
    }
    const payload = buildPayload(true);
    setSaving(true);
    try {
      let data;
      if (isEditing && record._id) {
        data = await updateRefrigerant(record._id, payload);
      } else {
        data = await createRefrigerant(payload);
      }
      if (data.success) { onClose?.(); await onSaved?.(); }
      else { setError(data.message || "Save draft failed"); }
    } catch (err: any) { setError(err.message || "Server error."); }
    finally { setSaving(false); }
  };

  const handleSave = async () => {
    setError("");

    if (!refrigerantType) {
      setError("Please select a refrigerant type.");
      return;
    }

    if (!activityDate || !facilityLocationId || !equipmentId) {
      setError("Please fill in Activity Date, Facility Location ID, and Equipment ID.");
      return;
    }

    if (mode === "A") {
      if (!amountAdded || Number(amountAdded) <= 0) {
        setError("Please enter a valid amount added.");
        return;
      }
    }

    if (mode === "B") {
      if (!equipmentTotalCapacity || Number(equipmentTotalCapacity) <= 0) {
        setError("Please enter a valid equipment total capacity.");
        return;
      }
      if (!amountRecovered || Number(amountRecovered) < 0) {
        setError("Please enter a valid amount recovered.");
        return;
      }
    }

    if (mode === "C") {
      if (!equipmentTotalCapacity || Number(equipmentTotalCapacity) <= 0) {
        setError("Please enter a valid equipment total capacity.");
        return;
      }
      if (!equipmentCategory) {
        setError("Please select an equipment category.");
        return;
      }
    }

    const payload = buildPayload(false);

    setSaving(true);

    try {
      let data;
      if (isEditing && record._id) {
        if (record.isDraft) {
          payload.draftId = record._id;
          data = await createRefrigerant(payload);
        } else {
          data = await updateRefrigerant(record._id, payload);
        }
      } else {
        data = await createRefrigerant(payload);
      }

      if (data.success) {
        onClose?.();
        await onSaved?.();
      } else {
        setError(data.message || "Save failed");
      }
    } catch (err: any) {
      setError(err.message || "Server error. Check API/MongoDB connection.");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setMode("select");
    setError("");
    setActivityDate("");
    setFacilityLocationId("");
    setEquipmentId("");
    setRefrigerantType("");
    setUnit("kg");
    setAmountAdded("");
    setEquipmentTotalCapacity("");
    setAmountRecovered("");
    setEquipmentCategory("");
    setMonthsActive("12");
    setEvidenceUrl("");
  };

  if (mode === "select") {
    return (
      <div className="bg-white border border-gray-200 rounded-lg p-4 max-w-4xl">
        <HeroCard />

        <div className="mb-6">
          <h3 className="font-semibold text-sm text-[#0f2f4a] mb-3">
            Select Data Entry Path
          </h3>
          <p className="text-xs text-gray-500 mb-4">
            Choose how you want to enter your refrigerant data based on the
            evidence you have available.
          </p>

          <div className="grid grid-cols-3 gap-4">
            <button
              onClick={() => setMode("A")}
              className="border border-[#007a5a] rounded-lg p-5 text-left hover:bg-[#f8fffb] transition text-center"
            >
              <div className="text-2xl mb-2">🔧</div>
              <h4 className="font-semibold text-sm text-[#0f2f4a]">
                Routine Maintenance
              </h4>
              <p className="text-[11px] text-gray-500 mt-1">
                I have an invoice showing how much gas was added to top up the
                system.
              </p>
            </button>

            <button
              onClick={() => setMode("B")}
              className="border border-[#007a5a] rounded-lg p-5 text-left hover:bg-[#f8fffb] transition text-center"
            >
              <div className="text-2xl mb-2">🔩</div>
              <h4 className="font-semibold text-sm text-[#0f2f4a]">
                Equipment Disposal
              </h4>
              <p className="text-[11px] text-gray-500 mt-1">
                I dismantled a unit and know its total capacity and how much gas
                was recovered.
              </p>
            </button>

            <button
              onClick={() => setMode("C")}
              className="border border-[#007a5a] rounded-lg p-5 text-left hover:bg-[#f8fffb] transition text-center"
            >
              <div className="text-2xl mb-2">📊</div>
              <h4 className="font-semibold text-sm text-[#0f2f4a]">
                Annual Estimation
              </h4>
              <p className="text-[11px] text-gray-500 mt-1">
                I don't have maintenance logs. Estimate leaks based on
                equipment size and type.
              </p>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col min-h-0">
      <div className="flex-1 overflow-y-auto min-h-0 space-y-5 pb-3">
        <button onClick={() => setMode("select")} className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1 mb-2">← Back</button>

        <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
          <HeroCard />

          <div className="mb-4 flex items-center gap-3">
            <button
              onClick={handleReset}
              className="text-xs text-[#007a5a] hover:underline"
            >
              ← Change Path
            </button>
            <span className="text-xs text-gray-400">
              Path {mode}:{" "}
              {mode === "A"
                ? "Routine Maintenance"
                : mode === "B"
                ? "Equipment Disposal"
                : "Annual Estimation"}
            </span>
          </div>

          {/* Shared fields */}
          <div className="border border-gray-200 rounded-lg p-4 mb-4 bg-white text-black">
            <h3 className="font-semibold text-sm mb-3">Common Information</h3>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-semibold mb-1 block">
                  Activity Date *
                </label>
                <input
                  type="date"
                  value={activityDate}
                  onChange={(e) => setActivityDate(e.target.value)}
                  className="input"
                />
              </div>

              <div>
                <label className="text-xs font-semibold mb-1 block">
                  Facility Location ID *
                </label>
                <input
                  type="text"
                  value={facilityLocationId}
                  onChange={(e) => setFacilityLocationId(e.target.value)}
                  placeholder="e.g. MEL-HQ-01"
                  className="input"
                />
              </div>

              <div>
                <label className="text-xs font-semibold mb-1 block">
                  Equipment ID *
                </label>
                <input
                  type="text"
                  value={equipmentId}
                  onChange={(e) => setEquipmentId(e.target.value)}
                  placeholder="e.g. HVAC-001"
                  className="input"
                />
              </div>
            </div>
          </div>

          {/* Path-specific form */}
          {mode === "A" && (
            <PathAForm
              refrigerantType={refrigerantType}
              setRefrigerantType={setRefrigerantType}
              amountAdded={amountAdded}
              setAmountAdded={setAmountAdded}
              unit={unit}
              setUnit={setUnit}
              evidenceUrl={evidenceUrl}
              setEvidenceUrl={setEvidenceUrl}
            />
          )}

          {mode === "B" && (
            <PathBForm
              refrigerantType={refrigerantType}
              setRefrigerantType={setRefrigerantType}
              equipmentTotalCapacity={equipmentTotalCapacity}
              setEquipmentTotalCapacity={setEquipmentTotalCapacity}
              amountRecovered={amountRecovered}
              setAmountRecovered={setAmountRecovered}
              unit={unit}
              setUnit={setUnit}
              evidenceUrl={evidenceUrl}
              setEvidenceUrl={setEvidenceUrl}
            />
          )}

          {mode === "C" && (
            <PathCForm
              refrigerantType={refrigerantType}
              setRefrigerantType={setRefrigerantType}
              equipmentTotalCapacity={equipmentTotalCapacity}
              setEquipmentTotalCapacity={setEquipmentTotalCapacity}
              unit={unit}
              setUnit={setUnit}
              equipmentCategory={equipmentCategory}
              setEquipmentCategory={setEquipmentCategory}
              monthsActive={monthsActive}
              setMonthsActive={setMonthsActive}
            />
          )}

          {error && (
            <div className="mb-4 border border-red-200 bg-red-50 text-red-700 rounded-md px-4 py-3 text-sm">
              {error}
            </div>
          )}

          <div className="mt-6 space-y-4">
            <EmissionFactorBlock category="REFRIGERANT_GWP" value={efMetadata} onChange={setEfMetadata} />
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
            map.refrigerant = { label: "Refrigerant", value: refrigerantType };
            map.unit = { label: "Unit", value: unit };
            if (mode === "A") map.amountAdded = { label: "Amount Added", value: amountAdded || 0, unit };
            if (mode === "B") {
              map.totalCapacity = { label: "Total Capacity", value: equipmentTotalCapacity || 0, unit };
              map.recovered = { label: "Recovered", value: amountRecovered || 0, unit };
            }
            if (mode === "C") {
              map.totalCapacity = { label: "Total Capacity", value: equipmentTotalCapacity || 0, unit };
              map.category = { label: "Category", value: equipmentCategory };
              map.months = { label: "Months Active", value: monthsActive };
            }
            return map;
          })()}
          formula={formula}
          result={previewResult?.scope1CO2e ?? 0}
          resultUnit="kgCO2e"
        />
        <GatewayFooter
          onSave={handleSave}
          onSaveDraft={handleSaveDraft}
          saving={saving}
          onCancel={onClose || (() => {})}
        />
      </div>
    </div>
  );
}
