"use client";

import type { GasType, MassUnit, GwpVersion } from "@/lib/ghg/process-emissions";

const GAS_OPTIONS: { value: GasType; label: string }[] = [
  { value: "CO2", label: "CO₂" },
  { value: "CH4", label: "CH₄" },
  { value: "N2O", label: "N₂O" },
];

const UNIT_OPTIONS: { value: MassUnit; label: string }[] = [
  { value: "KG", label: "kg" },
  { value: "TONNE", label: "tonne" },
];

const GWP_OPTIONS: { value: GwpVersion; label: string }[] = [
  { value: "AR5", label: "AR5 (IPCC 2013)" },
  { value: "AR6", label: "AR6 (IPCC 2021)" },
];

const n = (v: any) => Number(v);

type Props = {
  gasType: GasType;
  onGasTypeChange: (v: GasType) => void;
  measuredMass: number;
  onMeasuredMassChange: (v: number) => void;
  massUnit: MassUnit;
  onMassUnitChange: (v: MassUnit) => void;
  gwpVersion: GwpVersion;
  onGwpVersionChange: (v: GwpVersion) => void;
};

export default function Tier1Form({
  gasType, onGasTypeChange,
  measuredMass, onMeasuredMassChange,
  massUnit, onMassUnitChange,
  gwpVersion, onGwpVersionChange,
}: Props) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Gas Type</label>
          <select value={gasType} onChange={(e) => onGasTypeChange(e.target.value as GasType)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
            {GAS_OPTIONS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">GWP Version</label>
          <select value={gwpVersion} onChange={(e) => onGwpVersionChange(e.target.value as GwpVersion)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
            {GWP_OPTIONS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
          </select>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Measured Mass</label>
          <input type="number" step="0.01" value={measuredMass} onChange={(e) => onMeasuredMassChange(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Unit</label>
          <select value={massUnit} onChange={(e) => onMassUnitChange(e.target.value as MassUnit)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
            {UNIT_OPTIONS.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
          </select>
        </div>
      </div>
      <div className="rounded-lg bg-blue-50 p-3">
        <p className="text-xs text-blue-700">Tier 1 (CEMS): Scope 1 = Measured Mass × GWP. Direct from continuous monitoring.</p>
      </div>
    </div>
  );
}
