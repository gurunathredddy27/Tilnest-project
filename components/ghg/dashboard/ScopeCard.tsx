"use client";

import { useRouter } from "next/navigation";

export default function ScopeCard({
  title,
  value,
  icon,
  color,
  route,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: "green" | "orange" | "blue";
  route?: string;
}) {
  const router = useRouter();

  const colors = {
    green: "bg-green-50 text-green-600",
    orange: "bg-orange-50 text-orange-500",
    blue: "bg-blue-50 text-blue-600",
  };

  return (
    <button
      onClick={() => route && router.push(route)}
      className="bg-white border rounded-xl p-5 text-left hover:shadow-lg hover:-translate-y-1 transition-all"
    >
      <div className="flex justify-between items-start">
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${colors[color]}`}>
          {icon}
        </div>
        <span className="text-slate-400">→</span>
      </div>

      <p className="text-xs mt-4">{title}</p>

      <h3 className="text-xl font-bold">
        {value.toFixed(2)}
        <span className="text-xs font-normal ml-1">tCO₂e</span>
      </h3>
    </button>
  );
}