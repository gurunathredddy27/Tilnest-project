type Props = {
  supplierEmissionFactor: string;
  setSupplierEmissionFactor: (value: string) => void;
  pcfEpdUrl: string;
  setPcfEpdUrl: (value: string) => void;
};

export default function Tier1Form({
  supplierEmissionFactor,
  setSupplierEmissionFactor,
  pcfEpdUrl,
  setPcfEpdUrl,
}: Props) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <h3 className="mb-3 text-sm font-semibold text-[#0f2f4a]">
        Tier 1: Exact Verified Footprint
      </h3>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Supplier Emission Factor</label>
          <input
            value={supplierEmissionFactor}
            onChange={(e) => setSupplierEmissionFactor(e.target.value)}
            placeholder="kgCO₂e / unit"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">PCF / EPD Document URL</label>
          <input
            value={pcfEpdUrl}
            onChange={(e) => setPcfEpdUrl(e.target.value)}
            placeholder="https://..."
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
          />
        </div>
      </div>
    </div>
  );
}
