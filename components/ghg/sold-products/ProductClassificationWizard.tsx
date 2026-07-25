"use client";

import { useState } from "react";

export type ClassificationData = {
  isIntermediate: boolean;
  energyType: "CONSUMES_POWER" | "FUGITIVE_GASES" | "COMBUSTED_FUEL" | "NONE";
  indirectEnergy: boolean;
  isPhysicalProduct: boolean;
};

type Props = {
  onComplete: (data: ClassificationData) => void;
  onBack?: () => void;
  initialStep?: number;
  initialData?: Partial<ClassificationData>;
};

export default function ProductClassificationWizard({ onComplete, onBack, initialStep, initialData }: Props) {
  const [step, setStep] = useState(initialStep ?? 1);
  const [data, setData] = useState<ClassificationData>({
    isIntermediate: initialData?.isIntermediate ?? false,
    energyType: initialData?.energyType ?? "NONE",
    indirectEnergy: initialData?.indirectEnergy ?? false,
    isPhysicalProduct: initialData?.isPhysicalProduct ?? false,
  });

  const update = (partial: Partial<ClassificationData>) => {
    setData((prev) => ({ ...prev, ...partial }));
  };

  const next = () => setStep((s) => s + 1);
  const prev = () => setStep((s) => {
    if (s === 4 && data.energyType !== "NONE") return 2;
    return s - 1;
  });

  const handleFinish = () => {
    onComplete(data);
  };

  return (
    <div className="space-y-6">
      {/* Progress indicator */}
      <div className="flex items-center gap-2 text-sm text-gray-500">
        {[1, 2, 3, 4].map((s) => (
          <span key={s} className="flex items-center gap-1">
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
                s <= step
                  ? "bg-[#007a5a] text-white"
                  : "bg-gray-200 text-gray-500"
              }`}
            >
              {s}
            </span>
            {s < 4 && <span className="h-px w-6 bg-gray-300" />}
          </span>
        ))}
      </div>

      {/* Step 1: Intermediate vs Final */}
      {step === 1 && (
        <div className="space-y-4">
          <h3 className="text-lg font-medium text-[#0f2f4a]">
            Does this product undergo further physical, chemical, or assembly processing by another company before reaching its final form?
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              onClick={() => { update({ isIntermediate: false }); next(); }}
              className="rounded-xl border-2 border-gray-200 p-4 text-left transition hover:border-[#007a5a] hover:bg-green-50"
            >
              <span className="block font-medium text-[#0f2f4a]">Finished Item</span>
              <span className="text-sm text-gray-500">Disables Category 10</span>
            </button>
            <button
              onClick={() => { update({ isIntermediate: true }); next(); }}
              className="rounded-xl border-2 border-gray-200 p-4 text-left transition hover:border-[#007a5a] hover:bg-green-50"
            >
              <span className="block font-medium text-[#0f2f4a]">Component / Ingredient</span>
              <span className="text-sm text-gray-500">Activates Category 10 UI</span>
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Direct Energy Test */}
      {step === 2 && (
        <div className="space-y-4">
          <h3 className="text-lg font-medium text-[#0f2f4a]">
            Does this product require electricity or fuel to operate, release gases during normal use, or is the product itself a fuel?
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              onClick={() => { update({ energyType: "CONSUMES_POWER" }); next(); }}
              className="rounded-xl border-2 border-gray-200 p-4 text-left transition hover:border-[#007a5a] hover:bg-green-50"
            >
              <span className="block font-medium text-[#0f2f4a]">Consumes Power</span>
              <span className="text-sm text-gray-500">Category 11 — Power-Consuming</span>
            </button>
            <button
              onClick={() => { update({ energyType: "FUGITIVE_GASES" }); next(); }}
              className="rounded-xl border-2 border-gray-200 p-4 text-left transition hover:border-[#007a5a] hover:bg-green-50"
            >
              <span className="block font-medium text-[#0f2f4a]">Fugitive Gases</span>
              <span className="text-sm text-gray-500">Category 11 — Fugitive (HVAC/Aerosols)</span>
            </button>
            <button
              onClick={() => { update({ energyType: "COMBUSTED_FUEL" }); next(); }}
              className="rounded-xl border-2 border-gray-200 p-4 text-left transition hover:border-[#007a5a] hover:bg-green-50"
            >
              <span className="block font-medium text-[#0f2f4a]">Combusted Fuel</span>
              <span className="text-sm text-gray-500">Category 11 — Sold Fuels</span>
            </button>
            <button
              onClick={() => { update({ energyType: "NONE", indirectEnergy: false }); next(); }}
              className="rounded-xl border-2 border-gray-200 p-4 text-left transition hover:border-[#007a5a] hover:bg-green-50"
            >
              <span className="block font-medium text-[#0f2f4a]">None — Inert Product</span>
              <span className="text-sm text-gray-500">Proceed to Question 3</span>
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Indirect Energy Test — only if Q2 = NONE */}
      {step === 3 && data.energyType === "NONE" && (
        <div className="space-y-4">
          <h3 className="text-lg font-medium text-[#0f2f4a]">
            Even though the product is inert, does its normal use force the consumer to use external energy? (e.g., apparel requiring hot water washing)
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              onClick={() => { update({ indirectEnergy: true }); next(); }}
              className="rounded-xl border-2 border-gray-200 p-4 text-left transition hover:border-[#007a5a] hover:bg-green-50"
            >
              <span className="block font-medium text-[#0f2f4a]">Yes</span>
              <span className="text-sm text-gray-500">Activates Category 11 (Indirect Use)</span>
            </button>
            <button
              onClick={() => { update({ indirectEnergy: false }); next(); }}
              className="rounded-xl border-2 border-gray-200 p-4 text-left transition hover:border-[#007a5a] hover:bg-green-50"
            >
              <span className="block font-medium text-[#0f2f4a]">No</span>
              <span className="text-sm text-gray-500">Disables Category 11 — Zero Emissions</span>
            </button>
          </div>
        </div>
      )}

      {/* Step 3 skip: when Q2 != NONE, jump to Q4 */}
      {step === 3 && data.energyType !== "NONE" && (
        (() => { setStep(4); return null; })()
      )}

      {/* Step 4: Physical Waste Test */}
      {step === 4 && (
        <div className="space-y-4">
          <h3 className="text-lg font-medium text-[#0f2f4a]">
            Is this a physical product, or does it come in physical packaging that the customer will eventually throw away or recycle?
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              onClick={() => { update({ isPhysicalProduct: true }); handleFinish(); }}
              className="rounded-xl border-2 border-gray-200 p-4 text-left transition hover:border-[#007a5a] hover:bg-green-50"
            >
              <span className="block font-medium text-[#0f2f4a]">Yes</span>
              <span className="text-sm text-gray-500">Activates Category 12</span>
            </button>
            <button
              onClick={() => { update({ isPhysicalProduct: false }); handleFinish(); }}
              className="rounded-xl border-2 border-gray-200 p-4 text-left transition hover:border-[#007a5a] hover:bg-green-50"
            >
              <span className="block font-medium text-[#0f2f4a]">No (Digital / SaaS)</span>
              <span className="text-sm text-gray-500">Disables Category 12</span>
            </button>
          </div>
        </div>
      )}

      {/* Back button */}
      {step > 1 && step <= 4 && (
        <button
          onClick={prev}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600 transition hover:bg-gray-50"
        >
          ← Back
        </button>
      )}
    </div>
  );
}
