import { useState } from "react";

type Props = {
  facilityPostcode: string;
  setFacilityPostcode: (value: string) => void;
  buildingType: string;
  setBuildingType: (value: string) => void;
  floorArea: string;
  setFloorArea: (value: string) => void;
  gasFloorArea: string;
  setGasFloorArea: (value: string) => void;
};

export default function Tier3Form({
  facilityPostcode,
  setFacilityPostcode,
  buildingType,
  setBuildingType,
  floorArea,
  setFloorArea,
  gasFloorArea,
  setGasFloorArea,
}: Props) {
  const [showTooltip, setShowTooltip] = useState(false);

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <h3 className="mb-1 text-sm font-semibold text-[#0f2f4a]">
        Tier 3 — Estimate by Building Size &amp; Location
      </h3>
      <p className="mb-4 text-xs text-gray-500">
        Utilities are included in rent, and we have no meters. We will estimate based on building footprint and climate zone.
      </p>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Facility Postcode</label>
          <input
            value={facilityPostcode}
            onChange={(e) => setFacilityPostcode(e.target.value)}
            placeholder="e.g. 2000"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Building Type</label>
          <select
            value={buildingType}
            onChange={(e) => setBuildingType(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600"
          >
            <option value="">Select building type...</option>
            <option value="OFFICE">Office</option>
            <option value="WAREHOUSE">Warehouse</option>
            <option value="RETAIL">Retail</option>
            <option value="INDUSTRIAL">Industrial</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">
            Total Floor Area (m²) — Electricity
          </label>
          <input
            value={floorArea}
            onChange={(e) => setFloorArea(e.target.value)}
            placeholder="e.g. 5000"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
          />
        </div>

        <div className="relative">
          <label className="mb-1 flex items-center gap-1 text-xs font-medium text-gray-600">
            Gas-Using Floor Area (m²)
            <span
              className="relative inline-flex h-4 w-4 cursor-help items-center justify-center rounded-full bg-gray-200 text-[10px] font-bold text-gray-500"
              onMouseEnter={() => setShowTooltip(true)}
              onMouseLeave={() => setShowTooltip(false)}
              onFocus={() => setShowTooltip(true)}
              onBlur={() => setShowTooltip(false)}
              tabIndex={0}
              role="button"
              aria-label="Tooltip: Only include heated spaces"
            >
              ?
              {showTooltip && (
                <span className="absolute bottom-full left-1/2 z-10 mb-2 w-48 -translate-x-1/2 rounded-lg bg-gray-800 px-3 py-2 text-xs text-white shadow-lg">
                  Only include heated spaces
                  <span className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-gray-800" />
                </span>
              )}
            </span>
          </label>
          <input
            value={gasFloorArea}
            onChange={(e) => setGasFloorArea(e.target.value)}
            placeholder="e.g. 3000"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
          />
        </div>
      </div>
    </div>
  );
}
