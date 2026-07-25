"use client";

import { useEffect, useState } from "react";
import { Activity, Bot, Gauge, Cpu } from "lucide-react";

export default function TelemetryRibbon() {
  const [telemetry, setTelemetry] = useState<any>(null);

  useEffect(() => {
    const loadTelemetry = async () => {
      const res = await fetch("/api/master/telemetry");
      const data = await res.json();

      if (data.success) {
        setTelemetry(data.telemetry);
      }
    };

    loadTelemetry();
  }, []);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
      <TelemetryCard
        title="Server Load"
        value={telemetry?.serverLoad != null ? `${telemetry.serverLoad}%` : "-"}
        sub={telemetry?.serverLoad > 70 ? "High load" : "Stable"}
        icon={<Gauge />}
      />

      <TelemetryCard
        title="API Calls / Hour"
        value={telemetry?.apiCallsPerHour != null ? telemetry.apiCallsPerHour.toLocaleString() : "-"}
        sub="Platform activity"
        icon={<Activity />}
      />

      <TelemetryCard
        title="AI Token Usage"
        value={telemetry?.aiTokenUsage ?? "-"}
        sub="Total consumed"
        icon={<Cpu />}
      />

      <TelemetryCard
        title="Base Model"
        value={telemetry?.baseModelStatus ?? "-"}
        sub={telemetry?.baseModelStatus === "Active" ? "AI connected" : "AI degraded"}
        icon={<Bot />}
      />
    </div>
  );
}

function TelemetryCard({ title, value, sub, icon }: any) {
  return (
    <div className="border border-[#007A5A]/20 rounded-lg p-4 bg-white shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm text-gray-500">{title}</p>
        <div className="text-[#007A5A]">{icon}</div>
      </div>

      <h2 className="text-2xl font-bold text-[#0F2F4A]">{value}</h2>
      <p className="text-xs text-gray-400">{sub}</p>
    </div>
  );
}