type Props = {
  emissionFactor: string;
  setEmissionFactor: (value: string) => void;
};

export default function Tier2Form({
  emissionFactor,
  setEmissionFactor,
}: Props) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <h3 className="mb-1 text-sm font-semibold text-[#0f2f4a]">
        Tier 2 — Metered Energy
      </h3>
      <p className="mb-4 text-xs text-gray-500">
        We know the exact usage from our utility bills or physical meters.
      </p>

      <div>
        <label className="mb-1 block text-xs font-medium text-gray-600">Emission Factor</label>
        <input
          value={emissionFactor}
          onChange={(e) => setEmissionFactor(e.target.value)}
          placeholder="e.g. 0.75"
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black"
        />
      </div>
    </div>
  );
}
