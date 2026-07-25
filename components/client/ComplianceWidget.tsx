"use client";

import { useEffect, useState } from "react";
import { useCompany } from "@/context/CompanyContext";
import WidgetSkeleton from "./WidgetSkeleton";

const defaultFrameworks = [
  { name: "ASRS", progress: 85 },
  { name: "ISSB", progress: 72 },
  { name: "GRI", progress: 68 },
  { name: "ESRS", progress: 91 },
];

export default function ComplianceWidget() {
  const { company } = useCompany();
  const [frameworks, setFrameworks] = useState(defaultFrameworks);
  const [loading, setLoading] = useState(true);
  const [configOpen, setConfigOpen] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/dashboard/compliance?company=${encodeURIComponent(company)}&fy=${financialYear}`,
          { headers: { "x-company": company, "x-fy": financialYear } }
        );
        const data = await res.json();
        if (data.success && data.frameworks?.length) {
          setFrameworks(data.frameworks);
        }
      } catch {
        // use defaults
      }
      setLoading(false);
    };
    load();
  }, [company, financialYear]);

  if (loading) return <WidgetSkeleton />;

  return (
    <section className="bg-white border rounded-lg p-4 h-full relative">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-[14px] text-[#0f2f4a]">
          Multi-Framework Compliance
        </h3>
        <button
          onClick={() => setConfigOpen(!configOpen)}
          className="text-gray-400 hover:text-[#007a5a] text-xs"
          title="Widget settings"
        >
          ⚙
        </button>
      </div>

      {configOpen && (
        <div className="absolute right-3 top-10 w-56 bg-white border rounded-lg shadow-lg p-3 z-10">
          <p className="text-[11px] font-medium text-[#0f2f4a] mb-2">
            Visible Frameworks
          </p>
          {frameworks.map((fw) => (
            <label key={fw.name} className="flex items-center gap-2 text-xs text-gray-600 py-1">
              <input type="checkbox" defaultChecked className="accent-[#007a5a]" />
              {fw.name}
            </label>
          ))}
          <button
            onClick={() => setConfigOpen(false)}
            className="mt-2 bg-[#007a5a] text-white rounded px-2 py-1 text-xs w-full"
          >
            Done
          </button>
        </div>
      )}

      <div className="space-y-4">
        {frameworks.map((item) => (
          <div key={item.name}>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-gray-600">{item.name}</span>
              <span className="font-semibold text-[#0f2f4a]">
                {item.progress}%
              </span>
            </div>

            <div className="w-full bg-gray-100 rounded-full h-2">
              <div
                className="h-2 rounded-full bg-[#007a5a]"
                style={{ width: `${item.progress}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
