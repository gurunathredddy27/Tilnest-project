type BomItem = {
  materialName: string;
  materialWeightKg: number;
  materialEmissionFactor: number;
};

type Props = {
  useProxyBom: boolean;
  setUseProxyBom: (value: boolean) => void;
  proxyBom: string;
  setProxyBom: (value: string) => void;
  materialName: string;
  setMaterialName: (value: string) => void;
  materialWeight: string;
  setMaterialWeight: (value: string) => void;
  bomItems: BomItem[];
  allocationDriver: string;
  setAllocationDriver: (value: string) => void;
  materialEmissionFactor: string;
  setMaterialEmissionFactor: (value: string) => void;
  orderSpecificMetric: string;
  setOrderSpecificMetric: (value: string) => void;
  factoryTotalMetric: string;
  setFactoryTotalMetric: (value: string) => void;
  supplierTotalEnergyEmissions: string;
  setSupplierTotalEnergyEmissions: (value: string) => void;
  orderMachineHours: string;
  setOrderMachineHours: (value: string) => void;
  machineKwRating: string;
  setMachineKwRating: (value: string) => void;
  localGridEmissionFactor: string;
  setLocalGridEmissionFactor: (value: string) => void;
  addBomItem: () => void;
  removeBomItem: (index: number) => void;
};

export default function Tier2Form({
  useProxyBom,
  setUseProxyBom,
  proxyBom,
  setProxyBom,
  materialName,
  setMaterialName,
  materialWeight,
  setMaterialWeight,
  bomItems,
  allocationDriver,
  setAllocationDriver,
  materialEmissionFactor,
  setMaterialEmissionFactor,
  orderSpecificMetric,
  setOrderSpecificMetric,
  factoryTotalMetric,
  setFactoryTotalMetric,
  supplierTotalEnergyEmissions,
  setSupplierTotalEnergyEmissions,
  orderMachineHours,
  setOrderMachineHours,
  machineKwRating,
  setMachineKwRating,
  localGridEmissionFactor,
  setLocalGridEmissionFactor,
  addBomItem,
  removeBomItem,
}: Props) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <h3 className="mb-3 text-sm font-semibold text-[#0f2f4a]">
        Tier 2: Materials & Energy
      </h3>

      <label className="mb-3 flex items-center gap-2 text-sm text-gray-600">
        <input
          type="checkbox"
          checked={useProxyBom}
          onChange={(e) => setUseProxyBom(e.target.checked)}
          className="rounded"
        />
        I don't have the exact materials — Use a Proxy BOM
      </label>

      {useProxyBom ? (
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Proxy BOM Template</label>
          <select
            value={proxyBom}
            onChange={(e) => setProxyBom(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600"
          >
            <option value="">Search Proxy Library</option>
            <option value="electronics_smart_meter">Electronics - Smart Meter</option>
            <option value="electronics_laptop">Electronics - Laptop</option>
            <option value="electronics_smartphone">Electronics - Smartphone</option>
            <option value="furniture_office_desk">Furniture - Office Desk</option>
            <option value="clothing_cotton_shirt">Clothing - Cotton Shirt</option>
            <option value="chemicals_cleaning">Chemicals - Cleaning Product</option>
            <option value="packaging_cardboard_box">Packaging - Cardboard Box</option>
            <option value="industrial_pump">Industrial - Water Pump</option>
          </select>
        </div>
      ) : (
        <div className="rounded-lg border border-gray-200 p-4 mb-4">
          <div className="grid grid-cols-4 gap-3 mb-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Material name</label>
              <input
                value={materialName}
                onChange={(e) => setMaterialName(e.target.value)}
                placeholder="e.g. Steel"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Weight (kg)</label>
              <input
                value={materialWeight}
                onChange={(e) => setMaterialWeight(e.target.value)}
                placeholder="e.g. 50"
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
            <div className="text-sm border border-gray-200 rounded-lg overflow-hidden">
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
        </div>
      )}

      <div>
        <label className="mb-1 block text-xs font-medium text-gray-600">Allocation Driver</label>
        <select
          value={allocationDriver}
          onChange={(e) => setAllocationDriver(e.target.value)}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600"
        >
          <option value="">Select allocation driver</option>
          <option value="WEIGHT">Weight / Mass-Based</option>
          <option value="PRODUCTION_TIME">Production Time / Top-Down</option>
          <option value="DIRECT_MACHINE_ENERGY">Direct Machine Energy / Bottom-Up</option>
          <option value="REVENUE">Revenue / Economic</option>
        </select>
      </div>

      {allocationDriver && allocationDriver !== "DIRECT_MACHINE_ENERGY" && (
        <div className="grid grid-cols-3 gap-4 mt-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Order Specific Metric</label>
            <input
              value={orderSpecificMetric}
              onChange={(e) => setOrderSpecificMetric(e.target.value)}
              placeholder="e.g. 1000"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Factory Total Metric</label>
            <input
              value={factoryTotalMetric}
              onChange={(e) => setFactoryTotalMetric(e.target.value)}
              placeholder="e.g. 50000"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Supplier Total Energy Emissions</label>
            <input
              value={supplierTotalEnergyEmissions}
              onChange={(e) => setSupplierTotalEnergyEmissions(e.target.value)}
              placeholder="tCO₂e"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
            />
          </div>
        </div>
      )}

      {allocationDriver === "DIRECT_MACHINE_ENERGY" && (
        <div className="grid grid-cols-3 gap-4 mt-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Order Machine Hours</label>
            <input
              value={orderMachineHours}
              onChange={(e) => setOrderMachineHours(e.target.value)}
              placeholder="e.g. 100"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Machine kW Rating</label>
            <input
              value={machineKwRating}
              onChange={(e) => setMachineKwRating(e.target.value)}
              placeholder="e.g. 50"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Local Grid EF</label>
            <input
              value={localGridEmissionFactor}
              onChange={(e) => setLocalGridEmissionFactor(e.target.value)}
              placeholder="kgCO₂e/kWh"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
            />
          </div>
        </div>
      )}
    </div>
  );
}
