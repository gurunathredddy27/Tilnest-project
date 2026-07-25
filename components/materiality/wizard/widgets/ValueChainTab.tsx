"use client";

import { useState, useCallback } from "react";
import type { Activity, ValueChainSegment } from "@/lib/materiality";

type Props = {
  activities: Activity[];
  onActivitiesChange: (activities: Activity[]) => void;
  onAutoPopulate: () => void;
  populating: boolean;
  industryCode: string;
};

const SEGMENTS: { key: ValueChainSegment; label: string; color: string }[] = [
  { key: "UPSTREAM", label: "UPSTREAM", color: "bg-amber-50 border-amber-200" },
  { key: "OPERATIONS", label: "OPERATIONS", color: "bg-blue-50 border-blue-200" },
  { key: "DOWNSTREAM", label: "DOWNSTREAM", color: "bg-emerald-50 border-emerald-200" },
];

let activityCounter = 0;
const nextActId = () => `act_custom_${Date.now()}_${activityCounter++}`;

export default function ValueChainTab({
  activities,
  onActivitiesChange,
  onAutoPopulate,
  populating,
  industryCode,
}: Props) {
  const [newLabel, setNewLabel] = useState("");
  const [newSegment, setNewSegment] = useState<ValueChainSegment>("UPSTREAM");

  const removeActivity = useCallback(
    (id: string) => {
      onActivitiesChange(activities.filter((a) => a.id !== id));
    },
    [activities, onActivitiesChange]
  );

  const addActivity = useCallback(() => {
    const label = newLabel.trim();
    if (!label) return;
    onActivitiesChange([
      ...activities,
      { id: nextActId(), label, segment: newSegment, custom: true },
    ]);
    setNewLabel("");
  }, [newLabel, newSegment, activities, onActivitiesChange]);

  return (
    <div className="space-y-3">
      {/* AI Auto-Populate button + header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-[#0F2F4A]">Value Chain & Sustainability Topics</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            AI auto-populates based on your industry — customize as needed
          </p>
        </div>
        <button
          onClick={onAutoPopulate}
          disabled={populating || !industryCode}
          className="flex items-center gap-2 bg-[#0B8F72] text-white rounded-lg px-3 py-1.5 text-xs font-medium hover:bg-[#0B8F72]/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {populating ? (
            "Populating..."
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              API Schedule Call
            </>
          )}
        </button>
      </div>

      {/* Main Card */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm">
        <div className="p-4">
          <h3 className="font-semibold text-[#0F2F4A]">Value Chain Activities</h3>
          <p className="text-xs text-gray-500 mt-1">Activities across your business segments</p>
        </div>

        <div className="px-4 pb-4 space-y-4">
          {SEGMENTS.map((seg) => {
            const segActivities = activities.filter((a) => a.segment === seg.key);
            return (
              <div key={seg.key} className={`border rounded-xl p-3 ${seg.color}`}>
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xs font-bold text-gray-500 tracking-wider">{seg.label}</span>
                  <span className="text-xs text-gray-500">({segActivities.length})</span>
                </div>

                {segActivities.length === 0 ? (
                  <p className="text-xs text-gray-500 italic">No activities added yet</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {segActivities.map((act) => (
                      <span
                        key={act.id}
                        className="inline-flex items-center gap-1.5 bg-white border border-gray-200 rounded-full px-3 py-1.5 text-sm text-gray-700"
                      >
                        {act.label}
                        {act.custom && (
                          <span className="text-[10px] text-gray-500 ml-0.5">• custom</span>
                        )}
                        <button
                          onClick={() => removeActivity(act.id)}
                          className="text-gray-400 hover:text-red-500 transition-colors ml-1"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Add Activity Row */}
        <div className="border-t border-gray-100 px-4 py-3">
          <div className="flex items-center gap-3">
            <input
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addActivity()}
              placeholder="Activity Name"
              className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-xs text-black placeholder:text-gray-500 outline-none focus:border-[#0B8F72] transition-colors"
            />
            <select
              value={newSegment}
              onChange={(e) => setNewSegment(e.target.value as ValueChainSegment)}
              className="w-40 border border-gray-200 rounded-lg px-3 py-2 text-xs text-black outline-none focus:border-[#0B8F72] transition-colors bg-white"
            >
              <option value="UPSTREAM">Upstream</option>
              <option value="OPERATIONS">Operations</option>
              <option value="DOWNSTREAM">Downstream</option>
            </select>
            <button
              onClick={addActivity}
              disabled={!newLabel.trim()}
              className="flex items-center gap-1.5 bg-[#0B8F72] text-white rounded-lg px-4 py-2.5 text-sm font-medium hover:bg-[#0B8F72]/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Add
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
