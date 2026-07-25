"use client";

import { Car, Plus, Upload } from "lucide-react";

type Props = {
  onAddVehicle: () => void;
};

export default function VehicleEmptyState({
  onAddVehicle,
}: Props) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl py-12 px-6 text-center">

      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#009879]/10">
        <Car size={26} className="text-[#009879]" />
      </div>

      <h2 className="mt-5 text-lg font-semibold text-[#0F2F4A]">
        No vehicles registered
      </h2>

      <p className="mt-2 max-w-xl mx-auto text-sm leading-6 text-gray-500">
        Add your company vehicles to begin tracking Scope 1 mobile combustion
        emissions.
      </p>

      <p className="mt-1 max-w-xl mx-auto text-sm leading-6 text-gray-500">
        Once vehicles are registered, you'll be able to log fuel usage,
        distance travelled and calculate greenhouse gas emissions.
      </p>

      <div className="mt-8 flex justify-center gap-3">

      

        <button
          onClick={onAddVehicle}
          className="h-9 px-4 rounded-lg bg-[#009879] text-white text-sm hover:bg-[#007a62] flex items-center gap-2"
        >
          <Plus size={15} />
          Add Vehicle
        </button>

      </div>

    </div>
  );
}