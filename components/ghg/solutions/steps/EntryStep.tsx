"use client";

import { Loader2 } from "lucide-react";

type Props = {
  solutionName: string;
  sector: string;
  cluster: string;
  adoptionUnit: string;
  effectivenessTCO2ePerUnit: number | null;
  effectivenessUnit: string;
  costUsdPerTCO2e: number | null;
  adoptionUnits: number;
  onAdoptionUnitsChange: (v: number) => void;
  saving: boolean;
  previewResult: string | null;
  onSave: () => void;
  onSaveDraft: () => void;
  onBack: () => void;
};

export default function EntryStep({
  solutionName, sector, cluster, adoptionUnit, effectivenessTCO2ePerUnit, effectivenessUnit,
  costUsdPerTCO2e, adoptionUnits, onAdoptionUnitsChange, saving, previewResult, onSave, onSaveDraft, onBack,
}: Props) {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
        <div className="mb-4">
          <span className="inline-block rounded bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">{sector}</span>
          <span className="ml-2 inline-block rounded bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">{cluster}</span>
        </div>

        <h2 className="mb-1 text-lg font-semibold text-[#0f2f4a]">{solutionName}</h2>
        <p className="mb-4 text-sm text-gray-500">
          Unit of adoption: <strong>{adoptionUnit}</strong>
          {effectivenessTCO2ePerUnit != null && (
            <> | Impact: <strong>{effectivenessTCO2ePerUnit.toLocaleString()} {effectivenessUnit}</strong></>
          )}
          {costUsdPerTCO2e != null && (
            <> | Cost: <strong>${costUsdPerTCO2e.toLocaleString()}/tCO₂e</strong></>
          )}
        </p>

        <div className="mb-4">
          <label className="mb-1 block text-xs font-medium text-gray-600">
            How many <strong>{adoptionUnit || "units"}</strong> do you manage/adopt?
          </label>
          <input
            type="number" value={adoptionUnits || ""} onChange={(e) => onAdoptionUnitsChange(Number(e.target.value))}
            min={0} placeholder="e.g. 50" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
          />
        </div>

        {previewResult && (
          <div className="mb-4 rounded-lg bg-blue-50 border border-blue-200 p-3">
            <p className="text-sm text-blue-800">{previewResult}</p>
          </div>
        )}

        <div className="flex justify-between">
          <button onClick={onBack} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600">Back</button>
          <div className="flex gap-2">
            <button onClick={onSaveDraft} disabled={saving} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-40">
              {saving ? <Loader2 size={16} className="animate-spin" /> : "Save as Draft"}
            </button>
            <button onClick={onSave} disabled={saving || !adoptionUnits} className="rounded-lg bg-[#007a5a] px-4 py-2 text-sm text-white disabled:opacity-40">
              {saving ? <Loader2 size={16} className="animate-spin" /> : "Calculate & Save"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
