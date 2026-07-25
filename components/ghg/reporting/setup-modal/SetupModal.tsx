"use client";

import { useState, useEffect } from "react";
import {
  Globe,
  Thermometer,
  Shield,
  Map,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import {
  ReportingFramework,
  FRAMEWORK_LABELS,
  FRAMEWORK_DESCRIPTIONS,
  FRAMEWORK_ICONS,
  DEFAULT_SYNC_STEPS,
} from "@/lib/ghg/reporting";

const ICON_MAP: Record<string, React.ReactNode> = {
  Globe: <Globe className="w-8 h-8" />,
  Thermometer: <Thermometer className="w-8 h-8" />,
  Shield: <Shield className="w-8 h-8" />,
  Map: <Map className="w-8 h-8" />,
};

const FRAMEWORK_OPTIONS: ReportingFramework[] = [
  "IFRS_S1",
  "IFRS_S2",
  "TCFD",
  "ASRS",
];

type SetupModalProps = {
  onComplete: (framework: ReportingFramework) => void;
  onCancel?: () => void;
};

export default function SetupModal({ onComplete, onCancel }: SetupModalProps) {
  const [selected, setSelected] = useState<ReportingFramework | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [currentStep, setCurrentStep] = useState(-1);

  useEffect(() => {
    if (!syncing || currentStep >= DEFAULT_SYNC_STEPS.length) return;
    const interval = setInterval(() => {
      setCurrentStep((prev) => prev + 1);
    }, 800);
    return () => clearInterval(interval);
  }, [syncing, currentStep]);

  useEffect(() => {
    if (
      syncing &&
      currentStep >= DEFAULT_SYNC_STEPS.length &&
      selected
    ) {
      const timeout = setTimeout(() => {
        onComplete(selected);
      }, 500);
      return () => clearTimeout(timeout);
    }
  }, [syncing, currentStep, selected, onComplete]);

  const handleStart = () => {
    if (!selected) return;
    setSyncing(true);
    setCurrentStep(0);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl mx-4 overflow-hidden">
        <div className="p-8 text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Create Sustainability Report
          </h2>
          <p className="text-gray-500 text-sm">
            Select your target reporting framework and sync data from your
            climate assessment modules.
          </p>
        </div>

        {!syncing && (
          <>
            <div className="grid grid-cols-2 gap-4 px-8 pb-6">
              {FRAMEWORK_OPTIONS.map((fw) => (
                <button
                  key={fw}
                  onClick={() => setSelected(fw)}
                  className={`flex flex-col items-start p-5 rounded-xl border-2 transition-all text-left ${
                    selected === fw
                      ? "border-[#009879] bg-[#009879]/5 ring-2 ring-[#009879]"
                      : "border-gray-200 hover:border-gray-300 bg-white"
                  }`}
                >
                  <div
                    className={`mb-3 ${
                      selected === fw ? "text-[#009879]" : "text-gray-400"
                    }`}
                  >
                    {ICON_MAP[FRAMEWORK_ICONS[fw]]}
                  </div>
                  <h3 className="font-semibold text-gray-900 text-sm mb-1">
                    {FRAMEWORK_LABELS[fw]}
                  </h3>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    {FRAMEWORK_DESCRIPTIONS[fw]}
                  </p>
                </button>
              ))}
            </div>

            <div className="px-8 pb-8 flex justify-between">
              {onCancel && (
                <button
                  onClick={onCancel}
                  className="px-5 py-3 text-sm font-medium text-gray-600
                    bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </button>
              )}
              <button
                onClick={handleStart}
                disabled={!selected}
                className="px-6 py-3 bg-[#009879] text-white font-semibold rounded-lg
                  hover:bg-[#007a63] disabled:opacity-40 disabled:cursor-not-allowed
                  transition-colors ml-auto"
              >
                Start Report
              </button>
            </div>
          </>
        )}

        {syncing && (
          <div className="px-8 pb-8">
            <div className="space-y-3 max-w-md mx-auto">
              {DEFAULT_SYNC_STEPS.map((step, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 text-sm"
                >
                  {i < currentStep ? (
                    <CheckCircle2 className="w-5 h-5 text-[#009879] shrink-0" />
                  ) : i === currentStep ? (
                    <Loader2 className="w-5 h-5 text-[#009879] animate-spin shrink-0" />
                  ) : (
                    <div className="w-5 h-5 rounded-full border-2 border-gray-200 shrink-0" />
                  )}
                  <span
                    className={
                      i <= currentStep ? "text-gray-900" : "text-gray-400"
                    }
                  >
                    {step}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
