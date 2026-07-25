"use client";

type Props = {
  label: string;
  onLabelChange: (v: string) => void;
  financialYear: string;
  onFinancialYearChange: (v: string) => void;
  totalCompanyHeadcount: number;
  onHeadcountChange: (v: number) => void;
  monthsActive: number;
  onMonthsActiveChange: (v: number) => void;
  isFullyRemote: boolean;
  onFullyRemoteChange: (v: boolean) => void;
  onContinue: () => void;
  onCancel: () => void;
};

const n = (v: any) => Number(v);

export default function BaselineStep({
  label, onLabelChange,
  financialYear, onFinancialYearChange,
  totalCompanyHeadcount, onHeadcountChange,
  monthsActive, onMonthsActiveChange,
  isFullyRemote, onFullyRemoteChange,
  onContinue, onCancel,
}: Props) {
  const canContinue = totalCompanyHeadcount > 0;
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
        <h2 className="mb-1 text-lg font-semibold text-[#0f2f4a]">Employee Commuting &amp; Teleworking</h2>
        <p className="mb-6 text-sm text-gray-500">Scope 3, Category 7 — commuter transport and homeworker emissions.</p>

        <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Entry Label</label>
            <input type="text" value={label} onChange={(e) => onLabelChange(e.target.value)} placeholder="e.g. Office-based workforce" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Financial Year</label>
            <select value={financialYear} onChange={(e) => onFinancialYearChange(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
              <option>FY2026</option><option>FY2025</option><option>FY2027</option>
            </select>
          </div>
        </div>

        <div className="mb-4">
          <label className="mb-1 block text-xs font-medium text-gray-600">Total Company Headcount (FTE)</label>
          <input type="number" min={1} value={totalCompanyHeadcount} onChange={(e) => onHeadcountChange(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
        </div>

        <div className="mb-4">
          <label className="mb-1 block text-xs font-medium text-gray-600">Months Active in Reporting Year</label>
          <input type="number" min={1} max={12} value={monthsActive} onChange={(e) => onMonthsActiveChange(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
        </div>

        <label className="flex items-center gap-2 rounded-lg border border-gray-200 p-3">
          <input type="checkbox" checked={isFullyRemote} onChange={(e) => onFullyRemoteChange(e.target.checked)} className="h-4 w-4" />
          <span className="text-sm text-gray-700">Does this company/team operate 100% remotely?</span>
        </label>

        <div className="mt-6 flex justify-between">
          <button onClick={onCancel} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600">Cancel</button>
          <button onClick={onContinue} disabled={!canContinue} className="rounded-lg bg-[#007a5a] px-6 py-2 text-sm font-medium text-white hover:bg-[#00694e] disabled:opacity-50">Continue</button>
        </div>
      </div>
    </div>
  );
}
