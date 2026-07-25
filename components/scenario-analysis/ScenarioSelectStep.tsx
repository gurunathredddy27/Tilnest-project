"use client";

import { useState, useEffect, useRef } from "react";
import type { NGFSScenarioId, NGFSScenarioDef } from "@/lib/ghg/scenario-analysis/types";
import { Globe, ChevronDown, X } from "lucide-react";

type Props = {
  value: NGFSScenarioId[];
  onChange: (ids: NGFSScenarioId[]) => void;
  onNext: () => void;
  onBack: () => void;
};

export default function ScenarioSelectStep({ value, onChange, onNext, onBack }: Props) {
  const [scenarios, setScenarios] = useState<NGFSScenarioDef[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDropdown, setShowDropdown] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/scenario-definitions");
        const data = await res.json();
        if (data.success) setScenarios(data.scenarios);
      } catch (err) {
        console.error("Failed to load scenario definitions", err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!showDropdown) return;
    const handleClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowDropdown(false);
    };
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [showDropdown]);

  const selectedScenarios = scenarios.filter((s) => value.includes(s.id));

  const toggle = (id: NGFSScenarioId) => {
    const next = value.includes(id)
      ? value.filter((v) => v !== id)
      : [...value, id];
    onChange(next);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-xl bg-[#007a5a]/10 flex items-center justify-center">
          <Globe size={20} className="text-[#007a5a]" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-[#0f2f4a]">Climate Scenario Selection</h3>
          <p className="text-xs text-gray-500">Select one or more NGFS macro-climate scenarios to assess</p>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-8 text-sm text-gray-400">Loading scenarios...</div>
      ) : (
        <div className="relative" ref={containerRef}>
          <button
            onClick={() => setShowDropdown(!showDropdown)}
            className="w-full flex items-center justify-between border rounded-xl px-4 py-3 text-left bg-white hover:border-gray-300 transition-colors"
          >
            <div className="flex-1">
              {selectedScenarios.length === 0 ? (
                <span className="text-sm text-gray-400">Select climate scenarios...</span>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {selectedScenarios.map((s) => (
                    <span
                      key={s.id}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium"
                      style={{ backgroundColor: s.color + "20", color: s.color }}
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggle(s.id);
                      }}
                      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.stopPropagation(); toggle(s.id); } }}
                    >
                      {s.shortLabel}
                      <span className="hover:opacity-70 cursor-pointer">
                        <X size={12} />
                      </span>
                    </span>
                  ))}
                </div>
              )}
            </div>
            <ChevronDown
              size={16}
              className={`text-gray-400 transition-transform ${showDropdown ? "rotate-180" : ""}`}
            />
          </button>

          {showDropdown && (
            <div className="absolute z-10 mt-1 w-full bg-white border rounded-xl shadow-lg overflow-hidden">
              <div className="max-h-64 overflow-y-auto">
                {scenarios.map((s) => {
                  const isSelected = value.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      onClick={() => { toggle(s.id); setShowDropdown(false); }}
                      className="w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-gray-50 border-b last:border-b-0"
                    >
                      <div
                        className={`w-4 h-4 rounded border-2 flex items-center justify-center flex-shrink-0 mt-0.5 ${
                          isSelected ? "border-transparent" : "border-gray-300"
                        }`}
                        style={isSelected ? { backgroundColor: s.color } : {}}
                      >
                        {isSelected && (
                          <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: s.color }} />
                          <span className="text-sm font-semibold text-[#0f2f4a]">{s.label}</span>
                          <span className="text-[10px] font-mono bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded">
                            {s.shortLabel}
                          </span>
                        </div>
                        <p className="text-xs text-gray-400 mt-0.5">{s.warmingPath}</p>
                        <p className="text-[11px] text-gray-500 mt-1 leading-relaxed">{s.description}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {value.length > 0 && (
        <p className="text-xs text-gray-500">{value.length} scenario{value.length !== 1 ? "s" : ""} selected</p>
      )}

      {value.length === 0 && !loading && (
        <p className="text-xs text-amber-600 bg-amber-50 rounded-lg px-3 py-2">
          Select at least one scenario to continue.
        </p>
      )}

      <div className="flex justify-between">
        <button
          onClick={onBack}
          className="border rounded-lg px-6 py-2.5 text-sm text-gray-600 hover:bg-gray-50"
        >
          Back
        </button>
        <button
          onClick={() => { setShowDropdown(false); onNext(); }}
          disabled={value.length === 0}
          className="bg-[#007a5a] text-white rounded-lg px-6 py-2.5 text-sm font-medium hover:bg-[#00694d] disabled:opacity-50"
        >
          Next: Upload Assets
        </button>
      </div>
    </div>
  );
}
