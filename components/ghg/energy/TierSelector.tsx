type Tier =
  | "TIER_1"
  | "TIER_2"
  | "TIER_3"
  | "TIER_4";

type Props = {
  tier: Tier;
  setTier: (value: Tier) => void;
};

export default function TierSelector({
  tier,
  setTier,
}: Props) {
  const tiers = [
    {
      id: "TIER_1" as const,
      title: "Tier 1: Supplier Specific / Green Energy",
      subtitle: "We have specific rates from our utility provider, specific district network data, or Renewable Energy Certificates.",
    },
    {
      id: "TIER_2" as const,
      title: "Tier 2: Metered Energy",
      subtitle: "We know the exact usage from our utility bills or physical meters.",
    },
    {
      id: "TIER_3" as const,
      title: "Tier 3: Estimate by Building Size & Location",
      subtitle: "Utilities are included in rent, and we have no meters. We will estimate based on building footprint and climate zone.",
    },
    {
      id: "TIER_4" as const,
      title: "Tier 4: Spend-Based Estimate",
      subtitle: "We only know how much money we spent.",
    },
  ];

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <h3 className="mb-3 text-sm font-semibold text-[#0f2f4a]">
        Data Quality Tier
      </h3>

      <div className="grid grid-cols-2 gap-3">
        {tiers.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTier(item.id)}
            className={`rounded-xl border p-4 text-left transition ${
              tier === item.id
                ? "border-[#007a5a] bg-[#eef6f4] ring-1 ring-[#007a5a]/20"
                : "border-gray-200 bg-white hover:border-gray-300"
            }`}
          >
            <p className="text-sm font-medium text-[#0f2f4a]">
              {item.title}
            </p>

            <p className="mt-1 text-xs leading-relaxed text-gray-500">
              {item.subtitle}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}
