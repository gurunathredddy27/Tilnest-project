"use client";

import {
  EQUIPMENT_CATEGORY_OPTIONS,
  REFRIGERANT_CODES,
} from "@/lib/ghg/refrigerantGwp";

type Props = {
  refrigerantType: string;
  setRefrigerantType: (v: string) => void;
  equipmentTotalCapacity: string;
  setEquipmentTotalCapacity: (v: string) => void;
  unit: string;
  setUnit: (v: "kg" | "lbs") => void;
  equipmentCategory: string;
  setEquipmentCategory: (v: string) => void;
  monthsActive: string;
  setMonthsActive: (v: string) => void;
};

export default function PathCForm({
  refrigerantType,
  setRefrigerantType,
  equipmentTotalCapacity,
  setEquipmentTotalCapacity,
  unit,
  setUnit,
  equipmentCategory,
  setEquipmentCategory,
  monthsActive,
  setMonthsActive,
}: Props) {
  return (
    <div className="border border-[#007a5a] rounded-lg p-4 mb-4 bg-white text-black">
      <h3 className="font-semibold mb-3">Annual Estimation (Capacity Estimate)</h3>
      <p className="text-xs text-gray-500 mb-4">
        Estimate leaks based on equipment type, capacity, and operating months.
        <span className="block mt-1 text-amber-600 font-medium">
          ⚠ This method produces estimated values with high uncertainty.
        </span>
      </p>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-xs font-semibold mb-1 block">
            Refrigerant Type *
          </label>
          <select
            value={refrigerantType}
            onChange={(e) => setRefrigerantType(e.target.value)}
            className="input"
          >
            <option value="">Select refrigerant...</option>
            {REFRIGERANT_CODES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-semibold mb-1 block">
            Equipment Category *
          </label>
          <select
            value={equipmentCategory}
            onChange={(e) => setEquipmentCategory(e.target.value)}
            className="input"
          >
            <option value="">Select category...</option>
            {EQUIPMENT_CATEGORY_OPTIONS.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-semibold mb-1 block">
            Equipment Total Capacity *
          </label>
          <input
            type="number"
            step="0.001"
            value={equipmentTotalCapacity}
            onChange={(e) => setEquipmentTotalCapacity(e.target.value)}
            placeholder="e.g. 100"
            className="input"
          />
        </div>

        <div>
          <label className="text-xs font-semibold mb-1 block">Unit *</label>
          <select
            value={unit}
            onChange={(e) => setUnit(e.target.value as "kg" | "lbs")}
            className="input"
          >
            <option value="kg">kg</option>
            <option value="lbs">lbs</option>
          </select>
        </div>

        <div>
          <label className="text-xs font-semibold mb-1 block">
            Months Active in Reporting Year
          </label>
          <input
            type="number"
            min="1"
            max="12"
            value={monthsActive}
            onChange={(e) => setMonthsActive(e.target.value)}
            placeholder="12"
            className="input"
          />
          <p className="text-[10px] text-gray-400 mt-1">
            How many months was this equipment operational? (1–12, default 12)
          </p>
        </div>
      </div>
    </div>
  );
}
