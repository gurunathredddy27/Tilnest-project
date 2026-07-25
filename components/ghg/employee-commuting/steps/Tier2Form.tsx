"use client";

const REGION_OPTIONS = [
  "LONDON", "SOUTH_EAST", "MIDLANDS", "NORTHERN", "SCOTLAND",
];

const n = (v: any) => Number(v);

type Props = {
  facilityRegion: string;
  onRegionChange: (v: string) => void;
  assumedWFHPercentage: number;
  onWFHPercentageChange: (v: number) => void;
};

export default function Tier2Form({ facilityRegion, onRegionChange, assumedWFHPercentage, onWFHPercentageChange }: Props) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Facility Region</label>
          <select value={facilityRegion} onChange={(e) => onRegionChange(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
            {REGION_OPTIONS.map((r) => <option key={r} value={r}>{r.replace("_", " ")}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Assumed WFH %</label>
          <input type="number" min={0} max={100} value={assumedWFHPercentage} onChange={(e) => onWFHPercentageChange(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
        </div>
      </div>
      <div className="rounded-lg bg-blue-50 p-3">
        <p className="text-xs text-blue-700">Uses regional census data for modal split and average commute distances. WFH emissions calculated using regional heating split and grid EF.</p>
      </div>
    </div>
  );
}
