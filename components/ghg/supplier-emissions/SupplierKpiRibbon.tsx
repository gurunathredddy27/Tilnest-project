type Props = {
  totalSuppliers: number;
  totalSpend: number;
  totalCarbon: number;
  avgIntensity: number;
  fy: string;
};

function formatMoney(value: number) {
  return "$" + Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export default function SupplierKpiRibbon({
  totalSuppliers,
  totalSpend,
  totalCarbon,
  avgIntensity,
  fy,
}: Props) {
  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
      <div className="bg-white rounded-xl border border-[#007a5a]/30 p-4 shadow-sm">
        <p className="text-sm text-gray-500">Total Suppliers</p>
        <h2 className="text-2xl font-bold text-[#0f2f4a]">{totalSuppliers}</h2>
        <p className="text-sm text-[#007a5a] mt-2">{fy}</p>
      </div>

      <div className="bg-white rounded-xl border border-[#007a5a]/30 p-4 shadow-sm">
        <p className="text-sm text-gray-500">Total Spend</p>
        <h2 className="text-2xl font-bold text-[#0f2f4a]">{formatMoney(totalSpend)}</h2>
        <p className="text-sm text-[#007a5a] mt-2">{fy}</p>
      </div>

      <div className="bg-white rounded-xl border border-[#007a5a]/30 p-4 shadow-sm">
        <p className="text-sm text-gray-500">Total Carbon Impact</p>
        <h2 className="text-2xl font-bold text-[#0f2f4a]">{totalCarbon.toFixed(1)} tCO₂e</h2>
        <p className="text-sm text-[#007a5a] mt-2">{fy}</p>
      </div>

      <div className="bg-white rounded-xl border border-[#007a5a]/30 p-4 shadow-sm">
        <p className="text-sm text-gray-500">Average Intensity</p>
        <h2 className="text-2xl font-bold text-[#0f2f4a]">{avgIntensity.toFixed(4)} kgCO₂e / $</h2>
        <p className="text-sm text-[#007a5a] mt-2">{fy}</p>
      </div>
    </section>
  );
}