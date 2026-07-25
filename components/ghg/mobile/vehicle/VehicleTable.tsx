"use client";

import { Pencil, Trash2 } from "lucide-react";

type Vehicle = {
  _id?: string;
  assetId: string;
  name: string;
  registrationNumber: string;
  vehicleClass: string;
  fuelType: string;
  status: string;
  emissionsScope1?: number;
  emissionsScope2?: number;
  emissionsScope3_3?: number;
  scope1?: number;
  scope2?: number;
  scope3_3?: number;
  memoCO2?: number;
  fossilVolume?: number;
  biogenicVolume?: number;
};

type Props = {
  vehicles: Vehicle[];
  onEdit: (vehicle: Vehicle) => void;
  onDelete: (id: string) => void;
};

export default function VehicleTable({ vehicles, onEdit, onDelete }: Props) {
  return (
    <div className="bg-white rounded-xl border overflow-hidden">
      <table className="w-full">
        <thead className="bg-gray-50">
          <tr className="text-left">
            <th className="p-3 text-xs font-semibold uppercase text-gray-500">Vehicle</th>
            <th className="p-3 text-xs font-semibold uppercase text-gray-500">Asset ID</th>
            <th className="p-3 text-xs font-semibold uppercase text-gray-500">Registration</th>
            <th className="p-3 text-xs font-semibold uppercase text-gray-500">Class</th>
            <th className="p-3 text-xs font-semibold uppercase text-gray-500">Fuel</th>
            <th className="p-3 text-xs font-semibold uppercase text-gray-500">Status</th>
            <th className="p-3 text-xs font-semibold uppercase text-gray-500">Emissions</th>
            <th className="p-3 text-right text-xs font-semibold uppercase text-gray-500">Actions</th>
          </tr>
        </thead>
        <tbody>
          {vehicles.map((vehicle) => {
            const id = vehicle._id ?? vehicle.assetId;
            const totalEmissionsKg =
              (vehicle.emissionsScope1 ?? vehicle.scope1 ?? 0) +
              (vehicle.emissionsScope2 ?? vehicle.scope2 ?? 0) +
              (vehicle.emissionsScope3_3 ?? vehicle.scope3_3 ?? 0);

            return (
              <tr key={id} className="border-t hover:bg-gray-50">
                <td className="p-3">
                  <div className="flex items-center gap-3">
                    <div>
                      <p className="font-medium text-black">
                        {vehicle.name}
                        {(vehicle as any).isDraft && (
                          <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-yellow-100 text-yellow-700">Draft</span>
                        )}
                      </p>
                      <p className="text-xs text-gray-500">{vehicle.fuelType}</p>
                    </div>
                  </div>
                </td>
                <td className="p-3 text-sm text-black">{vehicle.assetId}</td>
                <td className="p-3 text-sm text-black">{vehicle.registrationNumber}</td>
                <td className="p-3">
                  <span className="rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-700">{vehicle.vehicleClass}</span>
                </td>
                <td className="p-3 text-sm text-black">{vehicle.fuelType}</td>
                <td className="p-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    vehicle.status === "Active" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                  }`}>
                    {vehicle.status}
                  </span>
                </td>
                <td className="p-3 text-sm font-medium text-[#0B8F72]">{(totalEmissionsKg / 1000).toFixed(4)} tCO₂e</td>
                <td className="p-3 text-right whitespace-nowrap">
                  <button onClick={() => onEdit(vehicle)} className="text-gray-400 hover:text-blue-500" title="Edit">
                    <Pencil size={14} />
                  </button>
                  <button onClick={() => onDelete(id)} className="ml-3 text-gray-400 hover:text-red-500" title="Delete">
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
