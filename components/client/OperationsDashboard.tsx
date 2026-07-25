"use client";

import { useEffect, useState } from "react";

const ReactGridLayout = require("react-grid-layout").default;

import WidgetLibraryModal from "./WidgetLibraryModal";
import EmptyStateWidget from "./EmptyStateWidget";
import { useCompany } from "@/context/CompanyContext";

import GHGSummary from "@/components/auth/dashboard/GHGSummary";
import SmartflowPanel from "@/components/auth/dashboard/SmartflowPanel";
import AuditAlerts from "@/components/auth/dashboard/AuditAlerts";
import ComplianceWidget from "./ComplianceWidget";

const defaultWidgets = ["ghg", "compliance", "audit", "smartflow"];

type DashboardLayoutItem = {
  i: string;
  x: number;
  y: number;
  w: number;
  h: number;
};

const defaultLayout: DashboardLayoutItem[] = [
  { i: "ghg", x: 0, y: 0, w: 6, h: 2 },
  { i: "compliance", x: 6, y: 0, w: 6, h: 2 },
  { i: "audit", x: 0, y: 2, w: 6, h: 2 },
  { i: "smartflow", x: 6, y: 2, w: 6, h: 2 },
];

export default function OperationsDashboard() {
  const { company, financialYear } = useCompany();

const [userEmail, setUserEmail] = useState("");

useEffect(() => {
  const impersonation =
    localStorage.getItem("impersonationMode") === "true";

  if (impersonation) {
    setUserEmail(
      localStorage.getItem("impersonatedUserEmail") ||
      localStorage.getItem("userEmail") ||
      ""
    );
  } else {
    setUserEmail(localStorage.getItem("userEmail") || "");
  }
}, []);

  const [showLibrary, setShowLibrary] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [widgets, setWidgets] = useState<string[]>(defaultWidgets);
  const [layout, setLayout] =
  useState<DashboardLayoutItem[]>(defaultLayout);
  const [loadingLayout, setLoadingLayout] = useState(false);
  
  useEffect(() => {
    const loadSavedLayout = async () => {
      try {
        setLoadingLayout(true);

if (!userEmail) return;

const res = await fetch(
  `/api/dashboard-preferences?userEmail=${encodeURIComponent(
    userEmail
  )}&company=${encodeURIComponent(company)}&fy=${financialYear}`
);

        const data = await res.json();

        if (data.success && data.data?.widgets) {
          setWidgets(data.data.widgets);

          if (data.data.layout) {
            setLayout(
              data.data.layout.map((item: any) => ({
                i: item.widgetId,
                x: item.x,
                y: item.y,
                w: item.w,
                h: item.h,
              }))
            );
          }
        } else {
          setWidgets(defaultWidgets);
          setLayout(defaultLayout);
        }
      } catch (error) {
        console.error("Failed to load dashboard layout", error);
        setWidgets(defaultWidgets);
        setLayout(defaultLayout);
      } finally {
        setLoadingLayout(false);
      }
    };

    loadSavedLayout();
  }, [company, financialYear, userEmail]);

  const handleAddWidget = (widgetId: string) => {
    if (widgets.includes(widgetId)) return;

    setWidgets((prev) => [...prev, widgetId]);

    setLayout((prev) => [
      ...prev,
      {
        i: widgetId,
        x: 0,
        y: Infinity,
        w: 6,
        h: 2,
      },
    ]);

    setShowLibrary(false);
  };

  const handleRemoveWidget = (widgetId: string) => {
    setWidgets((prev) => prev.filter((w) => w !== widgetId));
    setLayout((prev) => prev.filter((item) => item.i !== widgetId));
  };

  const handleSaveLayout = async () => {
    const payload = {
      userEmail,
      company,
      fy: financialYear,
      widgets,
      layout: layout.map((item) => ({
        widgetId: item.i,
        x: item.x,
        y: item.y,
        w: item.w,
        h: item.h,
        visible: true,
      })),
    };

    const res = await fetch("/api/dashboard-preferences", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (data.success) {
      alert("Dashboard layout saved");
    } else {
      alert("Failed to save layout");
    }
  };

  const renderWidget = (widgetId: string) => {
    if (widgetId === "ghg") return <GHGSummary />;
    if (widgetId === "compliance") return <ComplianceWidget />;
    if (widgetId === "audit") return <AuditAlerts />;
    if (widgetId === "smartflow") return <SmartflowPanel />;

    if (widgetId === "water") {
      return (
        <EmptyStateWidget
          title="No Water Data Yet"
          description="Start entering water usage data to view this widget."
          buttonText="Open Water Module"
        />
      );
    }

    if (widgetId === "waste") {
      return (
        <EmptyStateWidget
          title="No Waste Data Yet"
          description="Start entering waste data to view this widget."
          buttonText="Open Waste Module"
        />
      );
    }

    if (widgetId === "risk") {
      return (
        <EmptyStateWidget
          title="No Risk Data Yet"
          description="Complete risk inputs to generate a heatmap."
          buttonText="Open Risk Module"
        />
      );
    }

    if (widgetId === "supplier") {
      return (
        <EmptyStateWidget
          title="No Supplier Risk Data Yet"
          description="Invite suppliers to begin risk tracking."
          buttonText="Open Supplier Module"
        />
      );
    }

    return null;
  };

  return (
    <>
      <section className="space-y-4">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="font-semibold text-lg text-[#0f2f4a]">
              Operations Dashboard
            </h2>

            <p className="text-sm text-gray-500">
              Monitor sustainability metrics and data collection progress
            </p>

            {loadingLayout && (
              <p className="text-xs text-gray-400 mt-1">
                Loading saved layout...
              </p>
            )}
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setEditMode(!editMode)}
              className={`border rounded-md px-3 py-1.5 text-xs ${
                editMode
                  ? "bg-[#007a5a] text-white border-[#007a5a]"
                  : "border-[#007a5a] text-[#007a5a]"
              }`}
            >
              {editMode ? "Done Editing" : "Edit Layout"}
            </button>

            {editMode && (
              <>
                <button
                  onClick={() => setShowLibrary(true)}
                  className="border border-[#007a5a] text-[#007a5a] rounded-md px-3 py-1.5 text-xs"
                >
                  + Add Widget
                </button>

                <button
                  onClick={handleSaveLayout}
                  className="bg-[#007a5a] text-white rounded-md px-3 py-1.5 text-xs"
                >
                  Save Layout
                </button>

                <button
                  onClick={() => {
                    setWidgets(defaultWidgets);
                    setLayout(defaultLayout);
                  }}
                  className="border border-red-400 text-red-500 rounded-md px-3 py-1.5 text-xs"
                >
                  Reset Layout
                </button>
              </>
            )}
          </div>
        </div>

        <ReactGridLayout
          className="layout"
          layout={layout}
          cols={12}
          rowHeight={75}
          width={1200}
          onLayoutChange={(newLayout: DashboardLayoutItem[]) =>
            setLayout(newLayout)
          }
          isDraggable={editMode}
          isResizable={editMode}
          draggableHandle={editMode ? ".widget-drag-handle" : undefined}
          resizeHandles={[
            "s",
            "e",
            "w",
            "n",
            "se",
            "sw",
            "ne",
            "nw",
          ]}
        >
          {widgets.map((widgetId) => (
            <div
              key={widgetId}
              className={`bg-white border border-[#007a5a] rounded-lg overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.08)] ${
                editMode ? "hover:shadow-[0_4px_12px_rgba(0,0,0,0.12)]" : ""
              } transition-all duration-200 ${editMode ? "animate-pulse" : ""}`}
            >
              {editMode && (
                <div className="h-8 border-b border-[#007a5a] bg-[#f8fafc] flex items-center justify-between px-3">
                  <button
                    className="widget-drag-handle cursor-move text-gray-500 hover:text-[#007a5a] text-xs"
                    title="Drag widget"
                  >
                    ⋮⋮
                  </button>

                  <button
                    onClick={() => handleRemoveWidget(widgetId)}
                    className="text-gray-500 hover:text-[#007a5a] text-xs"
                    title="Remove widget"
                  >
                    ✕
                  </button>
                </div>
              )}

              <div className="overflow-auto">
                {renderWidget(widgetId)}
              </div>
            </div>
          ))}
        </ReactGridLayout>
      </section>

      <WidgetLibraryModal
        open={showLibrary}
        onClose={() => setShowLibrary(false)}
        onAddWidget={handleAddWidget}
        activeWidgets={widgets}
      />
    </>
  );
}