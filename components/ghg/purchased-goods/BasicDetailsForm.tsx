type Props = {
  supplierName: string;
  setSupplierName: (value: string) => void;
  itemCategory: string;
  setItemCategory: (value: string) => void;
  quantityPurchased: string;
  setQuantityPurchased: (value: string) => void;
  quantityUnit: string;
  setQuantityUnit: (value: string) => void;
};

export default function BasicDetailsForm({
  supplierName,
  setSupplierName,
  itemCategory,
  setItemCategory,
  quantityPurchased,
  setQuantityPurchased,
  quantityUnit,
  setQuantityUnit,
}: Props) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <h3 className="mb-3 text-sm font-semibold text-[#0f2f4a]">
        Purchase Details
      </h3>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Supplier / Vendor</label>
          <input
            value={supplierName}
            onChange={(e) => setSupplierName(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
            placeholder="e.g. Acme Corp"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Product / Service Name</label>
          <input
            value={itemCategory}
            onChange={(e) => setItemCategory(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
            placeholder="e.g. Steel beams"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Quantity Purchased</label>
          <input
            value={quantityPurchased}
            onChange={(e) => setQuantityPurchased(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
            placeholder="e.g. 1000"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Unit</label>
          <select
            value={quantityUnit}
            onChange={(e) => setQuantityUnit(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600"
          >
            <option value="kg">kg</option>
            <option value="g">grams</option>
            <option value="lb">lbs</option>
            <option value="unit">units</option>
            <option value="liter">liters</option>
            <option value="gallon">gallons</option>
            <option value="kWh">kWh</option>
            <option value="MWh">MWh</option>
            <option value="km">km</option>
            <option value="mile">miles</option>
          </select>
        </div>
      </div>
    </div>
  );
}
