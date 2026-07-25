"use client";

type Props = {
  countryId: string;
  onCountryChange: (v: string) => void;
};

export default function Tier3Form({ countryId, onCountryChange }: Props) {
  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4">
        <p className="text-sm text-yellow-700">National average calculation — high uncertainty. Results are rough estimates based on per-FTE industry factors.</p>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-gray-600">Country</label>
        <select value={countryId} onChange={(e) => onCountryChange(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
          <option value="UK">United Kingdom</option>
          <option value="US">United States</option>
          <option value="EU">European Union</option>
          <option value="OTHER">Other</option>
        </select>
      </div>
    </div>
  );
}
