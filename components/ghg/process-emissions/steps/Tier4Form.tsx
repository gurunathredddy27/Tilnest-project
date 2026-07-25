"use client";

import type { GasType } from "@/lib/ghg/process-emissions";

const GAS_OPTIONS: { value: GasType; label: string }[] = [
  { value: "CO2", label: "CO₂" },
  { value: "CH4", label: "CH₄" },
  { value: "N2O", label: "N₂O" },
];

const CURRENCY_OPTIONS = ["USD", "EUR", "GBP", "JPY", "CHF", "INR", "SGD", "AED", "BRL", "CAD"];

const n = (v: any) => Number(v);

type Props = {
  materialType: string;
  onMaterialTypeChange: (v: string) => void;
  financialSpend: number;
  onFinancialSpendChange: (v: number) => void;
  currency: string;
  onCurrencyChange: (v: string) => void;
  gasType: GasType;
  onGasTypeChange: (v: GasType) => void;
  hasAbatement: boolean;
  onHasAbatementChange: (v: boolean) => void;
  abatementEfficiency: number;
  onAbatementEfficiencyChange: (v: number) => void;
};

export default function Tier4Form({
  materialType, onMaterialTypeChange,
  financialSpend, onFinancialSpendChange,
  currency, onCurrencyChange,
  gasType, onGasTypeChange,
  hasAbatement, onHasAbatementChange,
  abatementEfficiency, onAbatementEfficiencyChange,
}: Props) {
  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4">
        <p className="text-sm text-yellow-700">Spend-based calculation — high uncertainty. Spend is converted to estimated weight via average market price, then pushed through the Tier 2 stoichiometry pipeline.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Material Type</label>
          <input type="text" value={materialType} onChange={(e) => onMaterialTypeChange(e.target.value)} placeholder="e.g. Limestone, Iron Ore" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Gas Type</label>
          <select value={gasType} onChange={(e) => onGasTypeChange(e.target.value as GasType)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
            {GAS_OPTIONS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
          </select>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Financial Spend ($)</label>
          <input type="number" step="0.01" value={financialSpend} onChange={(e) => onFinancialSpendChange(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Currency</label>
          <select value={currency} onChange={(e) => onCurrencyChange(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
            {CURRENCY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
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
    </div>
  );
}
