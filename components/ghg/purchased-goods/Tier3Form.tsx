type BomItem = {
  materialName: string;
  materialWeightKg: number;
  materialEmissionFactor: number;
};

type Props = {
  tier3Method: string;
  setTier3Method: (value: string) => void;
  industryEmissionFactor: string;
  setIndustryEmissionFactor: (value: string) => void;
  genericProcessingFactor: string;
  setGenericProcessingFactor: (value: string) => void;
  materialName: string;
  setMaterialName: (value: string) => void;
  materialWeight: string;
  setMaterialWeight: (value: string) => void;
  materialEmissionFactor: string;
  setMaterialEmissionFactor: (value: string) => void;
  bomItems: BomItem[];
  addBomItem: () => void;
  removeBomItem: (index: number) => void;
};

export default function Tier3Form({
  tier3Method,
  setTier3Method,
  industryEmissionFactor,
  setIndustryEmissionFactor,
  genericProcessingFactor,
  setGenericProcessingFactor,
  materialName,
  setMaterialName,
  materialWeight,
  setMaterialWeight,
  materialEmissionFactor,
  setMaterialEmissionFactor,
  bomItems,
  addBomItem,
  removeBomItem,
}: Props) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <h3 className="mb-3 text-sm font-semibold text-[#0f2f4a]">
        Tier 3: Industry Average Estimate
      </h3>

      <div className="mb-4">
        <label className="mb-1 block text-xs font-medium text-gray-600">Method</label>
        <select
          value={tier3Method}
          onChange={(e) => setTier3Method(e.target.value)}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600"
        >
          <option value="PRODUCT_EF">Product-Level Emission Factor</option>
          <option value="BOM_LEVEL">BOM-Level Estimate</option>
        </select>
      </div>

      {tier3Method === "PRODUCT_EF" && (
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Industry Emission Factor</label>
          <input
            value={industryEmissionFactor}
            onChange={(e) => setIndustryEmissionFactor(e.target.value)}
            placeholder="kgCO₂e / unit"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
          />
        </div>
      )}

      {tier3Method === "BOM_LEVEL" && (
        <div>
          <div className="grid grid-cols-4 gap-3 mb-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Material name</label>
              <input
                value={materialName}
                onChange={(e) => setMaterialName(e.target.value)}
                placeholder="e.g. Plastic"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Weight (kg)</label>
              <input
                value={materialWeight}
                onChange={(e) => setMaterialWeight(e.target.value)}
                placeholder="e.g. 20"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Material EF</label>
              <input
                value={materialEmissionFactor}
                onChange={(e) => setMaterialEmissionFactor(e.target.value)}
                placeholder="kgCO₂e/kg"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={addBomItem}
                className="w-full rounded-lg bg-[#007a5a] px-3 py-2 text-sm text-white hover:bg-[#00634a]"
              >
                Add Material
              </button>
            </div>
          </div>

          {bomItems.length > 0 && (
            <div className="text-sm border border-gray-200 rounded-lg overflow-hidden mb-4">
              {bomItems.map((item, index) => (
                <div
                  key={index}
                  className="grid grid-cols-4 border-b last:border-b-0 p-2 items-center text-gray-600"
                >
                  <span>{item.materialName}</span>
                  <span>{item.materialWeightKg} kg</span>
                  <span>{item.materialEmissionFactor} EF</span>
                  <button
                    type="button"
                    onClick={() => removeBomItem(index)}
                    className="text-xs text-red-500 hover:text-red-700 text-right"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Generic Processing Factor</label>
            <input
              value={genericProcessingFactor}
              onChange={(e) => setGenericProcessingFactor(e.target.value)}
              placeholder="kgCO₂e"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
            />
          </div>
        </div>
      )}
    </div>
  );
}
