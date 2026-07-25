"use client";

import { useCompany } from "@/context/CompanyContext";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import WidgetSkeleton from "@/components/client/WidgetSkeleton";

function DonutChart({
  total,
  scope1,
  scope2,
  scope3,
}: {
  total: string;
  scope1: number;
  scope2: number;
  scope3: number;
}) {

  const scopes = [
  { value: scope1, color: "#22c55e" },
  { value: scope2, color: "#3b82f6" },
  { value: scope3, color: "#a855f7" },
];

const sum = scopes.reduce((a, b) => a + b.value, 0) || 1;

  let offset = 25;
  
  return (
    <div className="relative flex justify-center items-center mb-5">
      <svg width="90" height="90" viewBox="0 0 36 36">
        {scopes.map((scope, i) => {
          const percent = (scope.value / sum) * 100;

          const circle = (
            <circle
              key={i}
              cx="18"   // center of the circle
              cy="18"  // center of the circle
              r="14"  // radius
              fill="transparent" // no fill, just stroke
              stroke={scope.color}
              strokeWidth="7"  // thickness of the donut
              strokeDasharray={`${percent} ${100 - percent}`}
              strokeDashoffset={offset}
              transform="rotate(-90 18 18)"
            />
          );

          offset -= percent;
          return circle;
        })}
      </svg>

      <div className="absolute text-center">
        <h2 className="text-[12px] font-bold text-[#0f2f4a]">
          {total}
        </h2>
        <p className="text-[10px] text-gray-400">tCO2e</p>
      </div>
    </div>
  );
}

// function to convert hex to rgba with opacity
export default function GHGSummary() {
  const { company, financialYear } = useCompany();
  const [summary, setSummary] = useState({
  total: 0,
  scope1: 0,
  scope2: 0,
  scope3: 0,
});
  const [loading, setLoading] = useState(true);
  const [configOpen, setConfigOpen] = useState(false);
  const [targetEmission, setTargetEmission] = useState(30000);
  const [editTarget, setEditTarget] = useState("30000");
  const router = useRouter();
  const progress =
    targetEmission > 0
      ? Math.min((summary.total / targetEmission) * 100, 100)
      : 0;

  const remaining = Math.max(targetEmission - summary.total, 0);


  useEffect(() => {
  const loadSummary = async () => {
    setLoading(true);
    const userEmail =
      localStorage.getItem("userEmail") || "";

    const res = await fetch(
      `/api/ghg/entries?userEmail=${userEmail}&company=${company}&financialYear=${financialYear}`
    );

    const data = await res.json();

    if (data.success) {
      setSummary(data.summary);
    }
    setLoading(false);
  };

  loadSummary();
}, [company]);

  if (loading) return <WidgetSkeleton />;

  return (
    <section
      // onClick={() => router.push("/dashboard/ghg")}
      className="bg-white border rounded-md p-4 cursor-pointer hover:shadow-md transition"
    >
      <div className="mb-5 flex items-center justify-between">
        <h3 className="text-[12px] font-semibold text-[#0f2f4a]">
          GHG Inventory Snapshot
        </h3>
        <div className="relative">
          <button
            onClick={() => setConfigOpen(!configOpen)}
            className="text-gray-400 hover:text-[#007a5a] text-xs"
            title="Widget settings"
          >
            ⚙
          </button>
          {configOpen && (
            <div className="absolute right-0 top-5 w-56 bg-white border rounded-lg shadow-lg p-3 z-10">
              <p className="text-[11px] font-medium text-[#0f2f4a] mb-2">
                Net Zero Target (tCO2e)
              </p>
              <input
                type="number"
                value={editTarget}
                onChange={(e) => setEditTarget(e.target.value)}
                className="border rounded w-full px-2 py-1 text-xs"
              />
              <button
                onClick={() => {
                  setTargetEmission(Number(editTarget) || 30000);
                  setConfigOpen(false);
                }}
                className="mt-2 bg-[#007a5a] text-white rounded px-2 py-1 text-xs w-full"
              >
                Apply
              </button>
            </div>
          )}
        </div>
      </div>
        {/* // Donut Chart */}
      <DonutChart
        total={summary.total.toFixed(2)}
        scope1={summary.scope1}
        scope2={summary.scope2}
        scope3={summary.scope3}
      />
        {/* // Legend */}
      <div className="space-y-0.5">
        <div className="flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-green-500"></span>
            <span className="text-[#0f2f4a] text-[12px]">Scope 1</span>
          </div>
          <span className="text-[#0f2f4a] text-[12px]">{summary.scope1.toFixed(2)} tCO2e</span>
        </div>
          {/* // offset the bottom border from the last item */}
        <div className="flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-blue-500"></span>
            <span className="text-[#0f2f4a] text-[12px]">Scope 2</span>
          </div>
          <span className="text-[#0f2f4a] text-[12px]">{summary.scope2.toFixed(2)} tCO2e</span>
        </div>

        <div className="flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-purple-500"></span>
            <span className="text-[#0f2f4a] text-[12px] ">Scope 3</span>
          </div>
          <span className="text-[#0f2f4a] text-[12px]">{summary.scope3.toFixed(2)} tCO2e</span>
        </div>
      </div>

          {/* // offset the bottom border from the last item */}
       <div className="border-t border-gray-300 mt-2.5 mb-2"></div>
        
      <div className="mt-3">
        <div className="flex justify-between text-[#0f2f4a] text-[11px] mb-1">
          <span>Net Zero Target Progress</span>
          <span>{progress.toFixed(0)}%</span>
        </div>

        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-[#00b36b] h-2 rounded-full"
            style={{ width: `${progress}%` }}
          ></div>
        </div>

        <p className="text-[9px] text-gray-400 mt-1">
          {remaining.toFixed(2)} tCO2e remaining against target
        </p>
      </div>
    </section>
  );
}