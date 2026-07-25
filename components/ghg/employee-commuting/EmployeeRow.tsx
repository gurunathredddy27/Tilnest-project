"use client";

import type { CommuteMode, WFHHeatingSource } from "@/lib/ghg/employee-commuting";

const COMMUTE_MODES: { value: CommuteMode; label: string }[] = [
  { value: "CAR", label: "Car (Solo)" },
  { value: "CARPOOL", label: "Car (Carpool)" },
  { value: "TRAIN", label: "Train" },
  { value: "BUS", label: "Bus" },
  { value: "MOTORCYCLE", label: "Motorcycle" },
  { value: "BICYCLE", label: "Bicycle" },
  { value: "WALK", label: "Walk" },
  { value: "OTHER", label: "Other" },
];

const HEATING_SOURCES: { value: WFHHeatingSource; label: string }[] = [
  { value: "ELECTRICITY", label: "Electricity" },
  { value: "NATURAL_GAS", label: "Natural Gas" },
  { value: "NONE", label: "None / Passive" },
];

const n = (v: any) => Number(v);

type EmployeeData = {
  id: number;
  commutingDaysPerYear: number;
  transportMode: CommuteMode;
  oneWayDistanceKm: number;
  carpoolOccupants: number;
  wfhDaysPerYear: number;
  homePostcode: string;
  wfhHeatingSource: WFHHeatingSource;
};

type Props = {
  employee: EmployeeData;
  isFullyRemote: boolean;
  onUpdate: (id: number, field: string, value: any) => void;
  onRemove: (id: number) => void;
};

export default function EmployeeRow({ employee: emp, isFullyRemote, onUpdate, onRemove }: Props) {
  return (
    <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-medium text-gray-500 uppercase">Employee #{emp.id.toString().slice(-4)}</span>
        <button onClick={() => onRemove(emp.id)} className="text-xs text-red-500 hover:text-red-700">Remove</button>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs text-gray-500">Transport Mode</label>
          <select value={emp.transportMode} onChange={(e) => onUpdate(emp.id, "transportMode", e.target.value as CommuteMode)} disabled={isFullyRemote} className="w-full rounded-lg border border-gray-300 px-2 py-1.5 text-xs text-gray-600 disabled:opacity-50">
            {COMMUTE_MODES.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs text-gray-500">One-Way Distance (km)</label>
          <input type="number" min={0} step={0.1} value={emp.oneWayDistanceKm} onChange={(e) => onUpdate(emp.id, "oneWayDistanceKm", n(e.target.value))} disabled={isFullyRemote} className="w-full rounded-lg border border-gray-300 px-2 py-1.5 text-xs text-gray-600 disabled:opacity-50" />
        </div>
        <div>
          <label className="mb-1 block text-xs text-gray-500">Commuting Days/Year</label>
          <input type="number" min={0} max={366} value={emp.commutingDaysPerYear} onChange={(e) => onUpdate(emp.id, "commutingDaysPerYear", n(e.target.value))} disabled={isFullyRemote} className="w-full rounded-lg border border-gray-300 px-2 py-1.5 text-xs text-gray-600 disabled:opacity-50" />
        </div>
        {emp.transportMode === "CARPOOL" && (
          <div>
            <label className="mb-1 block text-xs text-gray-500">Carpool Occupants</label>
            <input type="number" min={1} value={emp.carpoolOccupants} onChange={(e) => onUpdate(emp.id, "carpoolOccupants", n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-2 py-1.5 text-xs text-gray-600" />
          </div>
        )}
      </div>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs text-gray-500">WFH Days/Year</label>
          <input type="number" min={0} max={366} value={emp.wfhDaysPerYear} onChange={(e) => onUpdate(emp.id, "wfhDaysPerYear", n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-2 py-1.5 text-xs text-gray-600" />
        </div>
        <div>
          <label className="mb-1 block text-xs text-gray-500">Home Postcode</label>
          <input type="text" value={emp.homePostcode} onChange={(e) => onUpdate(emp.id, "homePostcode", e.target.value)} placeholder="e.g. EC1A 1BB" className="w-full rounded-lg border border-gray-300 px-2 py-1.5 text-xs text-gray-600" />
          <p className="mt-0.5 text-[10px] text-gray-400">Used for grid EF lookup.</p>
        </div>
        <div>
          <label className="mb-1 block text-xs text-gray-500">Primary heating source for home workspace</label>
          <fieldset className="flex flex-wrap gap-3">
            {HEATING_SOURCES.map((h) => (
              <label key={h.value} className="flex items-center gap-1.5 text-xs text-gray-700 cursor-pointer">
                <input
                  type="radio"
                  name={`heating-${emp.id}`}
                  value={h.value}
                  checked={emp.wfhHeatingSource === h.value}
                  onChange={() => onUpdate(emp.id, "wfhHeatingSource", h.value)}
                  className="accent-[#007a5a]"
                />
                {h.label}
              </label>
            ))}
          </fieldset>
        </div>
      </div>
    </div>
  );
}
