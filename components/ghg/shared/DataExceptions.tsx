"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Settings2 } from "lucide-react";
import type { EfMetadata } from "../../../lib/ghg/ef-metadata";

type Props = {
  value: EfMetadata;
  onChange: (meta: EfMetadata) => void;
  showCustomOverride?: boolean;
};

export default function DataExceptions({ value, onChange, showCustomOverride = true }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-2.5 bg-gray-50 hover:bg-gray-100 transition-colors text-left"
      >
        <div className="flex items-center gap-2">
          <Settings2 size={14} className="text-gray-500" />
          <span className="text-xs font-medium text-gray-600 uppercase tracking-wide">
            Advanced Options
          </span>
        </div>
        <span className="text-gray-400">
          {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </span>
      </button>

      {open && (
        <div className="p-4 space-y-3 bg-white">
          <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={value.noDataAvailable}
              onChange={(e) => onChange({ ...value, noDataAvailable: e.target.checked, efValue: e.target.checked ? 0 : value.efValue })}
              className="rounded border-gray-300"
            />
            No emission factor available for this item
          </label>

          {value.noDataAvailable && (
            <p className="text-xs text-yellow-700 bg-yellow-50 border border-yellow-200 rounded px-3 py-2">
              Result will be zero. This entry will be flagged in the audit trail as having no supporting emission factor.
            </p>
          )}

          <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={value.highUncertainty}
              onChange={(e) => onChange({ ...value, highUncertainty: e.target.checked })}
              className="rounded border-gray-300"
            />
            High uncertainty — proxy or estimated factor used
          </label>

          {showCustomOverride && !value.noDataAvailable && (
            <>
              <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={value.isCustomOverride}
                  onChange={(e) => onChange({ ...value, isCustomOverride: e.target.checked })}
                  className="rounded border-gray-300"
                />
                Override with a custom emission factor
              </label>

              {value.isCustomOverride && (
                <div className="space-y-2 ml-6">
                  <input
                    type="number"
                    step="any"
                    value={value.efValue || ""}
                    onChange={(e) => onChange({ ...value, efValue: Number(e.target.value) })}
                    placeholder="Custom EF value"
                    className="w-full border border-gray-300 rounded-md px-3 py-1.5 text-sm text-black"
                  />
                  <input
                    value={value.efUnit}
                    onChange={(e) => onChange({ ...value, efUnit: e.target.value })}
                    placeholder="Unit (e.g. kgCO2e/kg)"
                    className="w-full border border-gray-300 rounded-md px-3 py-1.5 text-sm text-black"
                  />
                  <input
                    value={value.customOverrideJustification}
                    onChange={(e) => onChange({ ...value, customOverrideJustification: e.target.value })}
                    placeholder="Justification for custom factor (required)"
                    className="w-full border border-gray-300 rounded-md px-3 py-1.5 text-sm text-black"
                  />
                  {value.isCustomOverride && !value.customOverrideJustification && (
                    <p className="text-xs text-red-600">Justification is required for custom overrides.</p>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
