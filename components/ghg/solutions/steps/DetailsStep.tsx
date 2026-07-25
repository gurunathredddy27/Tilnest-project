"use client";

type Props = {
  label: string;
  onLabelChange: (v: string) => void;
  financialYear: string;
  onFinancialYearChange: (v: string) => void;
  monthsActive: number;
  onMonthsActiveChange: (v: number) => void;
  onContinue: () => void;
  onBack: () => void;
};

export default function DetailsStep({
  label, onLabelChange,
  financialYear, onFinancialYearChange,
  monthsActive, onMonthsActiveChange,
  onContinue, onBack,
}: Props) {
  const canContinue = !!label.trim();
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
        <h2 className="mb-1 text-lg font-semibold text-[#0f2f4a]">Solution Details</h2>
        <p className="mb-6 text-sm text-gray-500">Name your adoption entry and set the reporting period.</p>

        <div className="mb-4">
          <label className="mb-1 block text-xs font-medium text-gray-600">Entry Label *</label>
          <input type="text" value={label} onChange={(e) => onLabelChange(e.target.value)} placeholder="e.g. Office heat pump rollout" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black" />
        </div>

        <div className="mb-4 grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Financial Year</label>
            <select value={financialYear} onChange={(e) => onFinancialYearChange(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
              <option value="FY2024">FY2024</option>
              <option value="FY2025">FY2025</option>
              <option value="FY2026">FY2026</option>
              <option value="FY2027">FY2027</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Months Active</label>
            <input type="number" value={monthsActive} onChange={(e) => onMonthsActiveChange(Number(e.target.value))} min={1} max={12} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black" />
          </div>
        </div>

        <div className="flex justify-between">
          <button onClick={onBack} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600">Back</button>
          <button onClick={onContinue} disabled={!canContinue} className="rounded-lg bg-[#007a5a] px-4 py-2 text-sm text-white disabled:opacity-40">Continue</button>
        </div>
      </div>
    </div>
  );
}
