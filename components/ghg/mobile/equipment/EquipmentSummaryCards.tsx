"use client";

import { Wrench, CheckCircle2, Leaf } from "lucide-react";

type Props = {
  equipment: any[];
};

export default function EquipmentSummaryCards({ equipment }: Props) {
  const total = equipment.length;

  const active = equipment.filter(
    (e) => e.status === "Active"
  ).length;

  const totalKg = equipment.reduce(
    (sum, e) =>
      sum +
      (e.emissions ?? e.emissionsScope1 ?? e.scope1 ?? 0) +
      (e.scope2 ?? 0) +
      (e.scope3_3 ?? e.emissionsScope3_3 ?? 0),
    0
  );
  const emissions = totalKg / 1000;

  const cards = [
    {
      title: "Total Equipment",
      value: total,
      icon: Wrench,
      iconBg: "bg-blue-100",
      iconColor: "text-blue-600",
    },
    {
      title: "Active Equipment",
      value: active,
      icon: CheckCircle2,
      iconBg: "bg-green-100",
      iconColor: "text-green-600",
    },
    {
      title: "Estimated Emissions",
      value: `${emissions.toFixed(2)} tCO₂e`,
      icon: Leaf,
      iconBg: "bg-emerald-100",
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
            className="bg-white border rounded-xl p-4"
          >
            <div className="flex justify-between items-center">
              <div>
                <p className="text-sm text-gray-500">{card.title}</p>
                <h2 className="mt-2 text-2xl font-bold text-[#0F2F4A]">
                  {card.value}
                </h2>
              </div>

              <div
                className={`w-11 h-11 flex items-center justify-center rounded-xl ${card.iconBg}`}
              >
                <Icon className={card.iconColor} size={20} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}