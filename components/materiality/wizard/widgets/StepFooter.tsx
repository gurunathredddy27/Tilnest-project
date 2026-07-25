"use client";

type Props = {
  onBack: () => void;
  onContinue: () => void;
  isFirstStep?: boolean;
  continueLabel?: string;
};

export default function StepFooter({
  onBack,
  onContinue,
  isFirstStep,
  continueLabel = "Save & Continue",
}: Props) {
  return (
    <div className="flex items-center justify-end gap-3 pt-2">
      {!isFirstStep && (
        <button
          onClick={onBack}
          className="border border-gray-300 text-gray-600 rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-50 transition-colors"
        >
          Back
        </button>
      )}
      <button
        onClick={onContinue}
        className="bg-[#0B8F72] text-white rounded-lg px-5 py-2 text-sm font-medium hover:bg-[#0B8F72]/90 transition-colors"
      >
        {continueLabel}
      </button>
    </div>
  );
}
