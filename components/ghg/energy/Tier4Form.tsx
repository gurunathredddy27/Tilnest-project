type Props = {
  financialSpend: string;
  setFinancialSpend: (value: string) => void;
  regionalAveragePricePerUnit: string;
  setRegionalAveragePricePerUnit: (value: string) => void;
};

export default function Tier4Form({
  financialSpend,
  setFinancialSpend,
  regionalAveragePricePerUnit,
  setRegionalAveragePricePerUnit,
}: Props) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <h3 className="mb-1 text-sm font-semibold text-[#0f2f4a]">
        Tier 4 — Spend-Based Estimate
      </h3>
      <p className="mb-4 text-xs text-gray-500">
        We only know how much money we spent.
      </p>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Total Spend ($)</label>
          <input
            value={financialSpend}
            onChange={(e) => setFinancialSpend(e.target.value)}
            placeholder="e.g. 5000"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Regional Average Price Per Unit</label>
          <input
            value={regionalAveragePricePerUnit}
            onChange={(e) => setRegionalAveragePricePerUnit(e.target.value)}
            placeholder="e.g. 25"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
          />
        </div>
      </div>
    </div>
  );
}
