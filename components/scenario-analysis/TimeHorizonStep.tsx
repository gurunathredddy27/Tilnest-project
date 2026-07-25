"use client";

import { useState } from "react";
import type { TimeHorizon } from "@/lib/ghg/scenario-analysis/types";
import { DEFAULT_TIME_HORIZONS } from "@/lib/ghg/scenario-analysis/constants";
import { Clock } from "lucide-react";

type Props = {
  value: TimeHorizon[];
  justification: string;
  onChange: (horizons: TimeHorizon[], justification: string) => void;
  onNext: () => void;
};

export default function TimeHorizonStep({ value, justification, onChange, onNext }: Props) {
  const [horizons, setHorizons] = useState<TimeHorizon[]>(
    value.length > 0 ? value : DEFAULT_TIME_HORIZONS
  );
  const [just, setJust] = useState(justification || "");

  const update = (idx: number, field: "minYears" | "maxYears", val: string) => {
    const next = [...horizons];
    next[idx] = { ...next[idx], [field]: Number(val) || 0 };
    setHorizons(next);
    onChange(next, just);
  };

  const updateLabel = (idx: number, label: string) => {
    const next = [...horizons];
    next[idx] = { ...next[idx], label };
    setHorizons(next);
    onChange(next, just);
  };

  const addHorizon = () => {
    const next = [...horizons, { label: `Custom ${horizons.length + 1}`, minYears: 0, maxYears: 5 }];
    setHorizons(next);
    onChange(next, just);
  };

  const removeHorizon = (idx: number) => {
    if (horizons.length <= 1) return;
    const next = horizons.filter((_, i) => i !== idx);
    setHorizons(next);
    onChange(next, just);
  };

  const handleJustChange = (v: string) => {
    setJust(v);
    onChange(horizons, v);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-xl bg-[#007a5a]/10 flex items-center justify-center">
          <Clock size={20} className="text-[#007a5a]" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-[#0f2f4a]">Time Horizon Configuration</h3>
          <p className="text-xs text-gray-500">Define the year brackets for your risk assessment periods</p>
        </div>
      </div>

      <div className="space-y-3">
        {horizons.map((h, i) => (
          <div key={i} className="flex items-center gap-3 bg-gray-50 rounded-lg p-3">
            <input
              value={h.label}
              onChange={(e) => updateLabel(i, e.target.value)}
              className="border rounded-lg px-3 py-2 text-sm text-black bg-white w-40"
              placeholder="Label"
            />
            <span className="text-sm text-gray-500">from</span>
            <input
              type="number"
              value={h.minYears}
              onChange={(e) => update(i, "minYears", e.target.value)}
              className="border rounded-lg px-3 py-2 text-sm text-black bg-white w-20 text-center"
              min={0}
            />
            <span className="text-sm text-gray-500">to</span>
            <input
              type="number"
              value={h.maxYears}
              onChange={(e) => update(i, "maxYears", e.target.value)}
              className="border rounded-lg px-3 py-2 text-sm text-black bg-white w-20 text-center"
              min={0}
            />
            <span className="text-sm text-gray-500">years</span>
            {horizons.length > 1 && (
              <button
                onClick={() => removeHorizon(i)}
                className="text-red-400 hover:text-red-600 text-xs ml-auto"
              >
                Remove
              </button>
            )}
          </div>
        ))}
      </div>

      <button
        onClick={addHorizon}
        className="text-xs text-[#007a5a] hover:underline font-medium"
      >
        + Add another time horizon
      </button>

      <div>
        <label className="block text-sm font-medium text-[#0f2f4a] mb-1">Justification</label>
        <textarea
          value={just}
          onChange={(e) => handleJustChange(e.target.value)}
          rows={3}
          className="w-full border rounded-lg px-3 py-2 text-sm text-black placeholder:text-gray-400"
          placeholder="e.g., Aligns with CapEx cycle and regulatory disclosure timelines"
        />
      </div>

      <div className="flex justify-end">
        <button
          onClick={onNext}
          className="bg-[#007a5a] text-white rounded-lg px-6 py-2.5 text-sm font-medium hover:bg-[#00694d]"
        >
          Next: Select Scenarios
        </button>
      </div>
    </div>
  );
}
