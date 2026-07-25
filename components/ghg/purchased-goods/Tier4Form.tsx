type Props = {
  totalSpendAmount: string;
  setTotalSpendAmount: (value: string) => void;
  currency: string;
  setCurrency: (value: string) => void;
  spendYear: string;
  setSpendYear: (value: string) => void;
  inflationAdjustmentRate: string;
  setInflationAdjustmentRate: (value: string) => void;
  eeioEmissionFactor: string;
  setEeioEmissionFactor: (value: string) => void;
};

export default function Tier4Form({
  totalSpendAmount,
  setTotalSpendAmount,
  currency,
  setCurrency,
  spendYear,
  setSpendYear,
  inflationAdjustmentRate,
  setInflationAdjustmentRate,
  eeioEmissionFactor,
  setEeioEmissionFactor,
}: Props) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <h3 className="mb-3 text-sm font-semibold text-[#0f2f4a]">
        Tier 4: Spend-Based Estimate
      </h3>

      <div className="grid grid-cols-5 gap-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Total Spend Amount</label>
          <input
            value={totalSpendAmount}
            onChange={(e) => setTotalSpendAmount(e.target.value)}
            placeholder="e.g. 50000"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Currency</label>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600"
          >
            <option value="USD">USD</option>
            <option value="INR">INR</option>
            <option value="AUD">AUD</option>
            <option value="EUR">EUR</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Spend Year</label>
          <input
            value={spendYear}
            onChange={(e) => setSpendYear(e.target.value)}
            placeholder="e.g. 2026"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Inflation Rate</label>
          <input
            value={inflationAdjustmentRate}
            onChange={(e) => setInflationAdjustmentRate(e.target.value)}
            placeholder="e.g. 1.0"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">EEIO EF</label>
          <input
            value={eeioEmissionFactor}
            onChange={(e) => setEeioEmissionFactor(e.target.value)}
            placeholder="kgCO₂e/USD"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
          />
        </div>
      </div>
    </div>
  );
}
