"use client";

import type { ProcessSector } from "@/lib/ghg/process-emissions";
import { PROCESS_SECTOR_LABELS } from "@/lib/ghg/process-emissions";

const SECTOR_OPTIONS = Object.entries(PROCESS_SECTOR_LABELS).map(([value, label]) => ({ value, label }));

const n = (v: any) => Number(v);

type Props = {
  label: string;
  onLabelChange: (v: string) => void;
  financialYear: string;
  onFinancialYearChange: (v: string) => void;
  sector: ProcessSector | null;
  onSectorChange: (v: ProcessSector) => void;
  monthsActive: number;
  onMonthsActiveChange: (v: number) => void;
  onContinue: () => void;
  onCancel: () => void;
};

export default function DetailsStep({
  label, onLabelChange,
  financialYear, onFinancialYearChange,
  sector, onSectorChange,
  monthsActive, onMonthsActiveChange,
  onContinue, onCancel,
}: Props) {
  const canContinue = !!sector;
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
        <h2 className="mb-1 text-lg font-semibold text-[#0f2f4a]">Process Emissions</h2>
        <p className="mb-6 text-sm text-gray-500">Scope 1 — greenhouse gases released during manufacturing processes.</p>

        <div className="mb-4">
          <label className="mb-1 block text-xs font-medium text-gray-600">Process Sector *</label>
          <select value={sector || ""} onChange={(e) => onSectorChange(e.target.value as ProcessSector)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
            <option value="">Select a sector...</option>
            {SECTOR_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>

        <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Entry Label</label>
            <input type="text" value={label} onChange={(e) => onLabelChange(e.target.value)} placeholder="e.g. Kiln line A" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Financial Year</label>
            <select value={financialYear} onChange={(e) => onFinancialYearChange(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
              <option>FY2026</option><option>FY2025</option><option>FY2027</option>
            </select>
          </div>
        </div>

        <div className="mb-4">
          <label className="mb-1 block text-xs font-medium text-gray-600">Months Active in Reporting Year</label>
          <input type="number" min={1} max={12} value={monthsActive} onChange={(e) => onMonthsActiveChange(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
        </div>

        <div className="mt-6 flex justify-between">
          <button onClick={onCancel} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600">Cancel</button>
          <button onClick={onContinue} disabled={!canContinue} className="rounded-lg bg-[#007a5a] px-6 py-2 text-sm font-medium text-white hover:bg-[#00694e] disabled:opacity-50">Continue</button>
        </div>
      </div>
    </div>
  );
}
