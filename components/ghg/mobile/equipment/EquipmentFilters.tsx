"use client";

import { Search, X } from "lucide-react";

export default function EquipmentFilters({
  search = "",
  equipmentClass = "",
  fuelType = "",
  onSearchChange,
  onClassChange,
  onFuelChange,
  onClear,
}: {
  search?: string;
  equipmentClass?: string;
  fuelType?: string;
  onSearchChange: (v: string) => void;
  onClassChange: (v: string) => void;
  onFuelChange: (v: string) => void;
  onClear: () => void;
}) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4">
      <div className="flex flex-col lg:flex-row gap-3 items-center">

        {/* Search */}

        <div className="relative flex-1 w-full">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />

          <input
            type="text"
            placeholder="Search equipment..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full h-9 pl-9 pr-3 text-sm text-black placeholder:text-gray-400 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#009879]"
          />
        </div>

        {/* Equipment Class */}

        <select
          value={equipmentClass}
          onChange={(e) => onClassChange(e.target.value)}
          className="h-9 min-w-[180px] px-3 text-sm text-black border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#009879]"
        >
          <option value="">Equipment Class</option>
          <option>Forklift</option>
          <option>Generator</option>
          <option>Excavator</option>
          <option>Bulldozer</option>
          <option>Tractor</option>
          <option>Compressor</option>
          <option>Loader</option>
          <option>Crane</option>
        </select>

        {/* Fuel Type */}

        <select
          value={fuelType}
          onChange={(e) => onFuelChange(e.target.value)}
          className="h-9 min-w-[180px] px-3 text-sm text-black border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#009879]"
        >
          <option value="">Fuel Type</option>
          <option>Diesel</option>
          <option>Petrol</option>
          <option>B20 Biodiesel</option>
          <option>E10 Petrol</option>
          <option>Electricity</option>
          <option>Natural Gas</option>
          <option>Wood Pellets</option>
          <option>Landfill Biogas</option>
        </select>

        {/* Clear */}

        <button
          onClick={onClear}
          className="h-9 px-3 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2 text-black"
        >
          <X size={15} />
          Clear
        </button>

      </div>
    </div>
  );
}