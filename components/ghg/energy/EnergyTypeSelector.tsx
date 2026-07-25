"use client";

import type { EnergyType } from "@/types/energy";

type Props = {
  energyType: EnergyType;
  setEnergyType: (value: EnergyType) => void;
};

const options: { value: EnergyType; label: string; desc: string; scope: string }[] = [
  { value: "PURCHASED_ELECTRICITY", label: "Purchased Electricity", desc: "Scope 2 — Grid electricity, green power, RECs", scope: "Scope 2" },
  { value: "STATIONARY_FUEL", label: "Stationary Fuel", desc: "Scope 1 — Natural gas, diesel generators, boilers", scope: "Scope 1" },
  { value: "PURCHASED_HEAT_STEAM_COOLING", label: "Heat / Steam / Cooling", desc: "Scope 2 — District networks", scope: "Scope 2" },
];

export default function EnergyTypeSelector({
  energyType,
  setEnergyType,
}: Props) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <h3 className="mb-3 text-sm font-semibold text-[#0f2f4a]">
        Energy Category
      </h3>

      <div className="grid grid-cols-3 gap-3">
        {options.map((opt) => (
          <button
            key={opt.value}
            onClick={() => setEnergyType(opt.value)}
            className={`rounded-xl border p-4 text-left transition ${
              energyType === opt.value
                ? "border-[#007a5a] bg-[#eef6f4] ring-1 ring-[#007a5a]/20"
                : "border-gray-200 bg-white hover:border-gray-300"
            }`}
          >
            <p className="text-sm font-medium text-[#0f2f4a]">{opt.label}</p>
            <p className="mt-1 text-xs text-gray-500">{opt.desc}</p>
            <span className={`mt-2 inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${
              opt.scope === "Scope 1" ? "bg-green-100 text-green-700" : "bg-orange-100 text-orange-700"
            }`}>
              {opt.scope}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
