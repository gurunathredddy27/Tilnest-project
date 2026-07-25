"use client";

import type { MaterialityWizardStep } from "@/lib/materiality";
import { WIZARD_STEPS } from "@/lib/materiality";

type Props = {
  currentStep: MaterialityWizardStep;
  visitedSteps: Set<MaterialityWizardStep>;
  onStepClick: (step: MaterialityWizardStep) => void;
};

export default function ProgressBar({ currentStep, visitedSteps, onStepClick }: Props) {
  const currentIndex = WIZARD_STEPS.findIndex((s) => s.key === currentStep);

  return (
    <div className="w-full">
      <nav className="flex items-center justify-between px-1.5 py-1.5">
        {WIZARD_STEPS.map((step, idx) => {
          const isCurrent = step.key === currentStep;
          const isCompleted = idx < currentIndex;
          const isVisited = visitedSteps.has(step.key);
          const isClickable = isCurrent || isVisited || isCompleted;

          return (
            <div key={step.key} className="flex items-center flex-1 last:flex-none">
              <button
                type="button"
                onClick={() => isClickable && !isCurrent && onStepClick(step.key)}
                disabled={!isClickable || isCurrent}
                className={`flex items-center gap-2 px-2.5 py-1 rounded-full transition-all duration-200 ${
                  isCurrent
                    ? "bg-[#0B8F72] text-white shadow-sm shadow-[#0B8F72]/20"
                    : isClickable
                    ? "hover:bg-gray-100 text-gray-600 cursor-pointer"
                    : "text-gray-400 cursor-default"
                }`}
              >
                <span
                  className={`flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold shrink-0 transition-all duration-200 ${
                    isCurrent
                      ? "bg-white/25 text-white"
                      : isCompleted || isVisited
                      ? "bg-[#0B8F72]/10 text-[#0B8F72]"
                      : "bg-gray-100 text-gray-400"
                  }`}
                >
                  {step.number}
                </span>
                <span className="text-xs font-medium whitespace-nowrap">{step.label}</span>
              </button>

              {/* Connector */}
              {idx < WIZARD_STEPS.length - 1 && (
                <div className="flex-1 mx-1.5">
                  <div className={`h-px transition-colors duration-300 ${idx < currentIndex ? "bg-[#0B8F72]" : "bg-gray-200"}`} />
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </div>
  );
}
