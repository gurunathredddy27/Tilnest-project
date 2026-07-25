"use client";

import { REFRIGERANT_CODES } from "@/lib/ghg/refrigerantGwp";

type Props = {
  refrigerantType: string;
  setRefrigerantType: (v: string) => void;
  amountAdded: string;
  setAmountAdded: (v: string) => void;
  unit: string;
  setUnit: (v: "kg" | "lbs") => void;
  evidenceUrl: string;
  setEvidenceUrl: (v: string) => void;
};

export default function PathAForm({
  refrigerantType,
  setRefrigerantType,
  amountAdded,
  setAmountAdded,
  unit,
  setUnit,
  evidenceUrl,
  setEvidenceUrl,
}: Props) {
  return (
    <div className="border border-[#007a5a] rounded-lg p-4 mb-4 bg-white text-black">
      <h3 className="font-semibold mb-3">Routine Maintenance (Top-Up)</h3>
      <p className="text-xs text-gray-500 mb-4">
        Enter the amount of refrigerant added during maintenance.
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
            Amount Added *
          </label>
          <input
            type="number"
            step="0.001"
            value={amountAdded}
            onChange={(e) => setAmountAdded(e.target.value)}
            placeholder="e.g. 12.5"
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
            Evidence URL (optional)
          </label>
          <input
            type="text"
            value={evidenceUrl}
            onChange={(e) => setEvidenceUrl(e.target.value)}
            placeholder="Link to invoice or log"
            className="input"
          />
        </div>
      </div>
    </div>
  );
}
