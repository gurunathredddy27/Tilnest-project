"use client";
import { useRouter } from "next/navigation";

export default function QuickActions() {
  const router = useRouter();
  return (
    <section className="bg-white border rounded-md p-3">

      <h3 className="font-semibold text-[14px] text-[#0f2f4a] mb-4">
        Quick Actions
        
      </h3>

      <div className="space-y-3">
        
        <button
      onClick={() => router.push("/dashboard/ghg")}
      className="w-full border rounded-md w-[220px] p-1.5 text-left hover:bg-gray-50"
    >
          <h4 className="text-[11px] text-[#0f2f4a] font-semibold">
            View Full Inventory
          </h4>

          <p className="text-[10px] text-gray-400">
            Deep-dive analytics & breakdowns
          </p>
        </button>

        <button
          onClick={() =>
            router.push("/dashboard/consultant/strategy-workbench")
          }
          className="w-full border rounded-md p-1.5 text-left hover:bg-gray-50"
          >
          <h4 className="text-[11px] text-[#0f2f4a] font-semibold">
            Strategy Workbench
          </h4>

          <p className="text-[10px] text-gray-400">
            Framework compliance & planning
          </p>
        </button>

      </div>
    </section>
  );
}