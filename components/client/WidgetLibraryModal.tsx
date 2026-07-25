"use client";

import { X } from "lucide-react";

type Props = {
  open: boolean;
  onClose: () => void;
  onAddWidget: (widgetId: string) => void;
  activeWidgets: string[];
};

const widgetGroups = [
  {
    category: "Sustainability Metrics",
    items: [
      { id: "ghg", name: "GHG Inventory", desc: "Scope 1/2/3 emissions snapshot and net-zero tracker" },
      { id: "compliance", name: "Compliance", desc: "Multi-framework compliance progress (ASRS, ISSB, GRI, ESRS)" },
      { id: "water", name: "Water Usage", desc: "Water consumption and intensity metrics" },
      { id: "waste", name: "Waste Tracking", desc: "Waste generation and diversion rates" },
    ],
  },
  {
    category: "Operations & Risk",
    items: [
      { id: "smartflow", name: "Smartflow", desc: "Data ingestion via drag-drop upload and autopilot mode" },
      { id: "audit", name: "Audit Alerts", desc: "Anomaly detection and audit defense alerts" },
      { id: "risk", name: "Risk Heatmap", desc: "Climate risk heatmap by region and severity" },
      { id: "supplier", name: "Supplier Risk", desc: "Supply chain risk tracking and engagement" },
    ],
  },
];

export default function WidgetLibraryModal({
  open,
  onClose,
  onAddWidget,
  activeWidgets,
}: Props) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/40 z-[9999]">
      <div
        className="fixed top-0 right-0 h-full w-[480px] bg-white shadow-2xl z-[10000] flex flex-col animate-slide-in"
        style={{ animation: "slideIn 0.2s ease-out" }}
      >
        <style>{`
          @keyframes slideIn {
            from { transform: translateX(100%); }
            to { transform: translateX(0); }
          }
        `}</style>

        <div className="flex items-center justify-between px-5 py-4 border-b">
          <div>
            <h2 className="font-semibold text-lg text-[#0f2f4a]">
              Widget Library
            </h2>
            <p className="text-xs text-gray-500">
              Add widgets to customize your dashboard
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-[#007a5a]"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {widgetGroups.map((group) => (
            <div key={group.category}>
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
                {group.category}
              </h3>
              <div className="space-y-2">
                {group.items.map((widget) => {
                  const alreadyAdded = activeWidgets.includes(widget.id);

                  return (
                    <div
                      key={widget.id}
                      className={`border rounded-lg p-4 flex justify-between items-start ${
                        alreadyAdded ? "bg-gray-50" : "hover:border-[#007a5a]"
                      }`}
                    >
                      <div className="flex-1">
                        <span className="text-sm font-medium text-[#0f2f4a]">
                          {widget.name}
                        </span>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {widget.desc}
                        </p>
                      </div>
                      <button
                        disabled={alreadyAdded}
                        onClick={() => onAddWidget(widget.id)}
                        className={`ml-3 text-sm font-medium px-3 py-1.5 rounded-md whitespace-nowrap ${
                          alreadyAdded
                            ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                            : "bg-[#007a5a] text-white hover:bg-[#005f45]"
                        }`}
                      >
                        {alreadyAdded ? "Added" : "+ Add"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
