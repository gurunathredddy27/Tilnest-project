type Props = {
  search: string;
  setSearch: (v: string) => void;

  category: string;
  setCategory: (v: string) => void;
  categoryOptions: string[];

  status: string;
  setStatus: (v: string) => void;

  risk: string;
  setRisk: (v: string) => void;

  dataTier: string;
  setDataTier: (v: string) => void;

  fy: string;
  setFy: (v: string) => void;
};

const inputClass =
  "border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white text-[#0f2f4a] outline-none focus:border-[#007a5a]";

export default function SupplierFilters({
  search,
  setSearch,
  category,
  setCategory,
  categoryOptions,
  status,
  setStatus,
  risk,
  setRisk,
  dataTier,
  setDataTier,
  fy,
  setFy,
}: Props) {
  return (
    <section className="bg-white rounded-xl border border-[#007a5a]/30 p-4 mb-5 shadow-sm">
      <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search supplier..."
          className={inputClass}
        />

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className={inputClass}
        >
          <option>All</option>
          {categoryOptions.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className={inputClass}
        >
          <option>All</option>
          <option>Engaged</option>
          <option>Pending</option>
          <option>Non-Compliant</option>
        </select>

        <select
          value={risk}
          onChange={(e) => setRisk(e.target.value)}
          className={inputClass}
        >
          <option>All</option>
          <option>High</option>
          <option>Medium</option>
          <option>Low</option>
        </select>

        <select
          value={dataTier}
          onChange={(e) => setDataTier(e.target.value)}
          className={inputClass}
        >
          <option>All</option>
          <option>Tier 1</option>
          <option>Tier 2</option>
          <option>Tier 3</option>
          <option>Tier 4</option>
        </select>

        <select
          value={fy}
          onChange={(e) => setFy(e.target.value)}
          className={inputClass}
        >
          <option>FY2026</option>
          <option>FY2025</option>
          <option>FY2024</option>
        </select>
      </div>
    </section>
  );
}