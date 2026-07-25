type Props = {
  supplierEmissionFactor: string;
  setSupplierEmissionFactor: (value: string) => void;
  gridAverageFactor: string;
  setGridAverageFactor: (value: string) => void;
};

export default function Tier1Form({
  supplierEmissionFactor,
  setSupplierEmissionFactor,
  gridAverageFactor,
  setGridAverageFactor,
}: Props) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <h3 className="mb-1 text-sm font-semibold text-[#0f2f4a]">
        Tier 1 — Supplier Specific / Green Energy
      </h3>
      <p className="mb-4 text-xs text-gray-500">
        We have specific rates from our utility provider, specific district network data, or Renewable Energy Certificates.
      </p>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Supplier Emission Factor</label>
          <input
            value={supplierEmissionFactor}
            onChange={(e) => setSupplierEmissionFactor(e.target.value)}
            placeholder="e.g. 0.5"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Local Grid / Regional Average Factor</label>
          <input
            value={gridAverageFactor}
            onChange={(e) => setGridAverageFactor(e.target.value)}
            placeholder="e.g. 0.82"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
          />
        </div>
      </div>
    </div>
  );
}
