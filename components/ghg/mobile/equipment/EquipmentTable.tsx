"use client";

import { Pencil, Trash2 } from "lucide-react";

type Props = {
  equipment: any[];
  onEdit: (item: any) => void;
  onDelete?: (id: string) => void;
};

export default function EquipmentTable({ equipment, onEdit, onDelete }: Props) {
  return (
    <div className="bg-white rounded-xl border overflow-hidden">
      <table className="w-full">
        <thead className="bg-gray-50">
          <tr className="text-left">
            <th className="p-3 text-xs font-semibold uppercase text-gray-500">Equipment</th>
            <th className="p-3 text-xs font-semibold uppercase text-gray-500">Class</th>
            <th className="p-3 text-xs font-semibold uppercase text-gray-500">Fuel</th>
            <th className="p-3 text-xs font-semibold uppercase text-gray-500">Status</th>
            <th className="p-3 text-xs font-semibold uppercase text-gray-500">Emissions</th>
            <th className="p-3 text-right text-xs font-semibold uppercase text-gray-500">Actions</th>
          </tr>
        </thead>
        <tbody>
          {equipment.map((item: any) => (
            <tr key={item._id} className="border-t hover:bg-gray-50">
              <td className="p-3">
                <div className="flex items-center gap-3">
                  <div>
                    <p className="font-medium text-black">
                      {item.name}
                      {(item as any).isDraft && (
                        <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-yellow-100 text-yellow-700">Draft</span>
                      )}
                    </p>
                    <p className="text-xs text-gray-500">{item.assetId}</p>
                  </div>
                </div>
              </td>
              <td className="p-3">
                <span className="rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-700">{item.equipmentClass}</span>
              </td>
              <td className="p-3 text-sm text-black">{item.fuelType}</td>
              <td className="p-3">
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  item.status === "Active" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"
                }`}>
                  {item.status}
                </span>
              </td>
              <td className="p-3 text-sm font-medium text-[#0B8F72]">
                {(
                  ((item.emissions ?? item.emissionsScope1 ?? item.scope1 ?? 0) +
                    (item.scope2 ?? 0) +
                    (item.scope3_3 ?? item.emissionsScope3_3 ?? 0)) / 1000
                ).toFixed(4)} tCO₂e
              </td>
              <td className="p-3 text-right whitespace-nowrap">
                <button onClick={() => onEdit(item)} className="text-gray-400 hover:text-blue-500" title="Edit">
                  <Pencil size={14} />
                </button>
                <button onClick={() => onDelete?.(item._id)} className="ml-3 text-gray-400 hover:text-red-500" title="Delete">
                  <Trash2 size={14} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
