"use client";

import { useEffect, useState } from "react";
import { useCompany } from "@/context/CompanyContext";
import { companyData } from "@/data/companyData";

type Alert = {
  title: string;
  message: string;
  status: "error" | "warning" | "success";
  time: string;
};

export default function RealtimeStatusWidgets() {
  const { company } = useCompany();
  const data = companyData[company as keyof typeof companyData];

  const [alerts, setAlerts] = useState<Alert[]>([
    {
      title: "Missing Scope 3 data",
      message: "Upstream transportation emissions not received from suppliers",
      status: "error",
      time: "2 hours ago",
    },
    {
      title: "Methodology drift detected",
      message: "Emission factor changed mid-year. Review recommended.",
      status: "warning",
      time: "5 hours ago",
    },
    {
      title: "Scope 2 verification complete",
      message: "Electricity bills validated and categorized",
      status: "success",
      time: "1 day ago",
    },
  ]);

  const [lastSync, setLastSync] = useState("2 mins ago");
  const [smartflowStatus, setSmartflowStatus] = useState("Active");

  useEffect(() => {
    const interval = setInterval(() => {
      setLastSync("Just now");

      setAlerts((prev) => [
        {
          title: "Live API feed checked",
          message: "Automated Smartflow ingestion completed successfully",
          status: "success",
          time: "Just now",
        },
        ...prev.slice(0, 2),
      ]);
    }, 8000);

    return () => clearInterval(interval);
  }, []);

  if (!data) {
    return (
      <div className="mt-4 bg-white border rounded-lg p-6 text-sm text-gray-500">
        Loading dashboard data...
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4">
      {/* LEFT MAIN AREA */}
      <div className="lg:col-span-2 space-y-4">
        {/* AUDIT ALERTS */}
        <section className="bg-white border rounded-lg p-4">
          <div className="flex justify-between mb-3">
            <h3 className="text-sm font-semibold text-[#0f2f4a]">
              Audit Defense & Anomaly Alerts
            </h3>
            <p className="text-[11px] text-gray-400">Real-time monitoring</p>
          </div>

          <div className="space-y-2">
            {alerts.map((alert, index) => (
              <div
                key={index}
                className={`border rounded-lg p-3 text-xs ${
                  alert.status === "error"
                    ? "bg-red-50 border-red-200"
                    : alert.status === "warning"
                    ? "bg-yellow-50 border-yellow-200"
                    : "bg-green-50 border-green-200"
                }`}
              >
                <div className="flex justify-between">
                  <div>
                    <h4 className="font-semibold">{alert.title}</h4>
                    <p className="text-gray-600 mt-1">{alert.message}</p>
                  </div>

                  <span className="text-gray-400">{alert.time}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SMARTFLOW */}
        <section className="bg-white border rounded-lg p-4">
          <div className="flex justify-between mb-3">
            <h3 className="text-sm font-semibold">
              Smartflow Data Ingestion
            </h3>

            <span className="text-[11px] bg-green-100 text-green-700 px-2 py-1 rounded-full">
              {smartflowStatus}
            </span>
          </div>

          <div className="border border-dashed rounded-lg p-8 text-center text-xs text-gray-500">
            Drop files here or click to upload
            <br />
            Utility bills, spreadsheets, fuel receipts
          </div>
              
          <div className="mt-4 space-y-2 text-xs">
            <div className="flex justify-between border p-2 rounded">
              <span>Acme Logistics Corp</span>
              <span className="text-green-600">Received</span>
            </div>

            <div className="flex justify-between border p-2 rounded">
              <span>Global Packaging Inc</span>
              <span className="text-blue-600">Processing</span>
            </div>

            <div className="flex justify-between border p-2 rounded">
              <span>EcoEnergy Solutions</span>
              <span className="text-gray-500">Pending</span>
            </div>
          </div>
        </section>
      </div>

      {/* RIGHT SUMMARY */}
      <div className="space-y-4">
        <section className="bg-white border rounded-lg p-4">
          <h3 className="text-sm font-semibold mb-3">
            GHG Inventory Summary
          </h3>

          <div className="text-center my-6">
            <h2 className="text-2xl font-bold">{data.emissions}</h2>
            <p className="text-xs text-gray-500">tCO₂e</p>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span>Scope 1</span>
              <b>3,245 tCO₂e</b>
            </div>
            <div className="flex justify-between">
              <span>Scope 2</span>
              <b>5,890 tCO₂e</b>
            </div>
            <div className="flex justify-between">
              <span>Scope 3</span>
              <b>12,450 tCO₂e</b>
            </div>
          </div>

          <div className="mt-4">
            <div className="flex justify-between text-xs mb-1">
              <span>Net Zero Progress</span>
              <span>{data.progress}</span>
            </div>

            <div className="h-2 bg-gray-100 rounded">
              <div className="h-2 bg-green-500 rounded w-[28%]" />
            </div>
          </div>
        </section>

        <section className="bg-white border rounded-lg p-4">
          <h3 className="text-sm font-semibold mb-3">System Status</h3>

          <div className="text-xs space-y-2 text-gray-600">
            <p>Pipeline: {data.pipelines}</p>
            <p>Last sync: {lastSync}</p>
            <p>Smartflow: {smartflowStatus}</p>
            <p>Tenant: {company}</p>
          </div>
        </section>
      </div>
    </div>
  );
}