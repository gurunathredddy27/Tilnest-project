type Tier = "TIER_1" | "TIER_2" | "TIER_3" | "TIER_4";

type Props = {
  tier: Tier;
  setTier: (value: Tier) => void;
  isService: boolean;
};

const tiers = [
  {
    id: "TIER_1" as const,
    title: "Tier 1: Exact Verified Footprint",
    subtitle: "Verified PCF or EPD from supplier.",
  },
  {
    id: "TIER_2" as const,
    title: "Tier 2: Supplier Energy + Material Recipe",
    subtitle: "Factory energy bills and material recipe.",
  },
  {
    id: "TIER_3" as const,
    title: "Tier 3: Industry Averages",
    subtitle: "Product type or material recipe estimate.",
  },
  {
    id: "TIER_4" as const,
    title: "Tier 4: Spend-Based Estimate",
    subtitle: "Estimate using financial cost.",
  },
];

export default function TierSelector({
  tier,
  setTier,
  isService,
}: Props) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <h3 className="mb-3 text-sm font-semibold text-[#0f2f4a]">
        Data Quality Tier
      </h3>

      <div className="grid grid-cols-2 gap-4">
        {tiers.map((item) => {
          const disabled = isService && (item.id === "TIER_2" || item.id === "TIER_3");
          return (
            <button
              key={item.id}
              type="button"
              disabled={disabled}
              onClick={() => setTier(item.id)}
              className={`rounded-xl border p-4 text-left transition ${
                tier === item.id
                  ? "border-[#007a5a] bg-[#eef6f4] ring-1 ring-[#007a5a]/20"
                  : "border-gray-200 bg-white hover:border-gray-300"
              } ${disabled ? "opacity-40 cursor-not-allowed" : ""}`}
            >
              <p className="text-sm font-medium text-[#0f2f4a]">
                {item.title}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-gray-500">
                {item.subtitle}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
