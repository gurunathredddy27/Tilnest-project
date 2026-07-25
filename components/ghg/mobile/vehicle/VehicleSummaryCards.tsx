"use client";

import { Car, CheckCircle2, Leaf } from "lucide-react";

type Vehicle = {
  status: string;
  emissionsScope1?: number;
  emissionsScope2?: number;
  emissionsScope3_3?: number;
  scope1?: number;
  scope2?: number;
  scope3_3?: number;
};

type Props = {
  vehicles: Vehicle[];
};

export default function VehicleSummaryCards({ vehicles = [] }: Props) {
  const totalVehicles = vehicles.length;

  const activeVehicles = vehicles.filter(
    (v) => v.status?.toLowerCase() === "active"
  ).length;

  const totalEmissionsKg = vehicles.reduce(
  (sum, v) =>
    sum +
    (v.emissionsScope1 ?? v.scope1 ?? 0) +
    (v.emissionsScope2 ?? v.scope2 ?? 0) +
    (v.emissionsScope3_3 ?? v.scope3_3 ?? 0),
  0
);
const totalEmissions = totalEmissionsKg / 1000;

  const cards = [
    {
      title: "Total Vehicles",
      value: totalVehicles,
      icon: Car,
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
    },
    {
      title: "Active Vehicles",
      value: activeVehicles,
      icon: CheckCircle2,
      iconBg: "bg-green-50",
      iconColor: "text-green-600",
    },
      {
  title: "Total Emissions (S1 + S2 + S3.3)",
  value: `${totalEmissions.toFixed(3)} tCO₂e`,
      icon: Leaf,
      iconBg: "bg-emerald-50",
      iconColor: "text-[#009879]",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <div
            key={card.title}
            className="bg-white border border-gray-200 rounded-xl p-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-gray-500">
                  {card.title}
                </p>

                <h2 className="mt-1 text-xl font-bold text-[#0F2F4A]">
                  {card.value}
                </h2>
              </div>

              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center ${card.iconBg}`}
              >
                <Icon className={card.iconColor} size={18} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
