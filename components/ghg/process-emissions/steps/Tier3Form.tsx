"use client";

import type { GasType } from "@/lib/ghg/process-emissions";

const GAS_OPTIONS: { value: GasType; label: string }[] = [
  { value: "CO2", label: "CO₂" },
  { value: "CH4", label: "CH₄" },
  { value: "N2O", label: "N₂O" },
];

const n = (v: any) => Number(v);

type Props = {
  productType: string;
  onProductTypeChange: (v: string) => void;
  outputWeightKg: number;
  onOutputWeightKgChange: (v: number) => void;
  gasType: GasType;
  onGasTypeChange: (v: GasType) => void;
  hasAbatement: boolean;
  onHasAbatementChange: (v: boolean) => void;
  abatementEfficiency: number;
  onAbatementEfficiencyChange: (v: number) => void;
};

export default function Tier3Form({
  productType, onProductTypeChange,
  outputWeightKg, onOutputWeightKgChange,
  gasType, onGasTypeChange,
  hasAbatement, onHasAbatementChange,
  abatementEfficiency, onAbatementEfficiencyChange,
}: Props) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Product Type</label>
          <input type="text" value={productType} onChange={(e) => onProductTypeChange(e.target.value)} placeholder="e.g. Clinker, Steel" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Gas Type</label>
          <select value={gasType} onChange={(e) => onGasTypeChange(e.target.value as GasType)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
            {GAS_OPTIONS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-gray-600">Output Weight (kg)</label>
        <input type="number" step="0.01" value={outputWeightKg} onChange={(e) => onOutputWeightKgChange(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
      </div>

      <label className="flex items-center gap-2 rounded-lg border border-gray-200 p-3">
        <input type="checkbox" checked={hasAbatement} onChange={(e) => onHasAbatementChange(e.target.checked)} className="h-4 w-4" />
        <span className="text-sm text-gray-700">This process uses emissions abatement or capture technology</span>
      </label>

      {hasAbatement && (
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Abatement Efficiency (%)</label>
          <input type="number" min={0} max={100} value={abatementEfficiency} onChange={(e) => onAbatementEfficiencyChange(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
        </div>
      )}

      <div className="rounded-lg bg-blue-50 p-3">
        <p className="text-xs text-blue-700">Tier 3 (Production Intensity): Scope 1 = (Output Tonnes × Industry Factor) × (1 − Abatement) × GWP.</p>
      </div>
    </div>
  );
}
