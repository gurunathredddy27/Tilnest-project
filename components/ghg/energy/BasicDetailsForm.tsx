type Props = {
  billingStartDate: string;
  setBillingStartDate: (v: string) => void;
  billingEndDate: string;
  setBillingEndDate: (v: string) => void;
  quantity: string;
  setQuantity: (v: string) => void;
  unit: string;
  setUnit: (v: string) => void;
};

export default function BasicDetailsForm({
  billingStartDate,
  setBillingStartDate,
  billingEndDate,
  setBillingEndDate,
  quantity,
  setQuantity,
  unit,
  setUnit,
}: Props) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <h3 className="mb-3 text-sm font-semibold text-[#0f2f4a]">
        Billing Period &amp; Usage
      </h3>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Billing Start Date</label>
          <input
            type="date"
            value={billingStartDate}
            onChange={(e) => setBillingStartDate(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Billing End Date</label>
          <input
            type="date"
            value={billingEndDate}
            onChange={(e) => setBillingEndDate(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Energy Quantity</label>
          <input
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            placeholder="e.g. 50000"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Unit</label>
          <select
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600"
          >
            <option value="kWh">kWh</option>
            <option value="MWh">MWh</option>
            <option value="MJ">MJ</option>
            <option value="GJ">GJ</option>
            <option value="L">Litres</option>
          </select>
        </div>
      </div>
    </div>
  );
}
