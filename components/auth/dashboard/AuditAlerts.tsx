"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Info, CheckCircle } from "lucide-react";
import WidgetSkeleton from "@/components/client/WidgetSkeleton";
import { useCompany } from "@/context/CompanyContext";

type AlertItem = {
  title: string;
  description: string;
  time: string;
  action: string;
  severity: "high" | "medium" | "low";
};

export default function AuditAlerts() {
  const { company, financialYear } = useCompany();
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAlerts = async () => {
      setLoading(true);
      const userEmail = localStorage.getItem("userEmail") || "";
      const res = await fetch(
        `/api/dashboard/consultant?userEmail=${encodeURIComponent(userEmail)}&company=${encodeURIComponent(company)}&fy=${financialYear}`
      );
      const data = await res.json();

      if (data.success) {
        setAlerts(data.alerts);
      }
      setLoading(false);
    };

    fetchAlerts();
  }, [company, financialYear]);

  if (loading) return <WidgetSkeleton />;

  return (
    <div className="bg-white rounded-xl border p-3">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-[13px] font-semibold text-[#0f2f4a]">
          Audit Defense & Anomaly Alerts
        </h2>

        <div className="bg-red-100 text-red-600 text-[10px] px-2 py-1 rounded-full font-medium">
          {alerts.length} Active
        </div>
      </div>

      <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
        {alerts.map((alert, index) => (
          <div
            key={index}
            className={`rounded-md border p-1 ${
              alert.severity === "high"
                ? "bg-red-50 border-red-200"
                : alert.severity === "medium"
                ? "bg-yellow-50 border-yellow-200"
                : "bg-green-50 border-green-200"
            }`}
          >
            <div className="flex items-center">
              {alert.severity === "high" && (
                <AlertTriangle size={12} className="text-red-500 mr-1" />
              )}
              {alert.severity === "medium" && (
                <Info size={12} className="text-yellow-500 mr-1" />
              )}
              {alert.severity === "low" && (
                <CheckCircle size={12} className="text-green-500 mr-1" />
              )}

              <h3 className="text-[12px] font-semibold text-[#0f2f4a] leading-tight">
                {alert.title}
              </h3>
            </div>

            <div className="flex justify-between items-center mt-0.5">
              <p className="text-[10px] text-gray-600 leading-tight line-clamp-2 ml-[17px]">
                {alert.description}
              </p>

              <div className="flex items-center">
                <span className="ml-2 text-[10px] text-gray-500">
                  ⏱️ {alert.time}
                </span>

                <button className="ml-1 text-[10px] text-[#0f2f4a] bg-white border-gray-100 px-1 py-0.5 rounded hover:bg-gray-100 transition">
                  {alert.action}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}