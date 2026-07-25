"use client";

import { useState, useRef } from "react";
import type { Cat11Input } from "@/lib/ghg/soldProductsEngine";
import { FUEL_TYPES } from "@/lib/ghg/soldProductsEngine";
import { REFRIGERANT_GWP_DATABASE } from "@/lib/ghg/refrigerantGwp";

type Props = {
  energyType: string;
  indirectEnergy: boolean;
  data?: Partial<Cat11Input>;
  onChange: (data: Cat11Input) => void;
};

export default function Category11Form({ energyType, indirectEnergy, data, onChange }: Props) {
  let defaultPath: "A" | "B" | "C" | "D" = "A";
  if (energyType === "FUGITIVE_GASES") defaultPath = "B";
  else if (energyType === "COMBUSTED_FUEL") defaultPath = "C";
  else if (energyType === "NONE" && indirectEnergy) defaultPath = "D";

  const [pathway, setPathway] = useState<"A" | "B" | "C" | "D">(
    (data?.pathway as any) || defaultPath
  );

  const [tier, setTier] = useState<"TIER_1" | "TIER_2">(
    (data?.pathwayATier as any) || "TIER_2"
  );

  const [unitsSold, setUnitsSold] = useState<number | "">(data?.unitsSold ?? "");
  const [meteredKwh, setMeteredKwh] = useState<number | "">(data?.meteredKwh ?? "");

  const [activeHours, setActiveHours] = useState(data?.activeHoursPerDay || 8);
  const [activeKW, setActiveKW] = useState<number | "">(data?.activeKW ?? "");
  const [standbyHours, setStandbyHours] = useState(data?.standbyHoursPerDay || 16);
  const [standbyKW, setStandbyKW] = useState<number | "">(data?.standbyKW ?? "");
  const [opDays, setOpDays] = useState(data?.operatingDaysPerYear || 250);
  const [lifespan, setLifespan] = useState(data?.lifespanYears || 5);
  const [gridFactor, setGridFactor] = useState(data?.gridFactor || 0.5);

  const [gasType, setGasType] = useState(data?.gasType || "");
  const [gasCapacity, setGasCapacity] = useState<number | "">(data?.gasCapacityKg ?? "");
  const [leakRate, setLeakRate] = useState(data?.annualLeakRate || 0.1);
  const [gwp, setGwp] = useState(data?.gwpFactor || 1);

  const [fuelType, setFuelType] = useState(data?.fuelType || "");
  const [volumeSold, setVolumeSold] = useState<number | "">(data?.volumeSold ?? "");
  const [combustionFactor, setCombustionFactor] = useState<number | "">(data?.combustionFactor ?? "");
  const [fuelUnit, setFuelUnit] = useState("L");

  const [energyPerAction, setEnergyPerAction] = useState<number | "">(data?.avgEnergyPerAction ?? "");
  const [actionsOverLifespan, setActionsOverLifespan] = useState<number | "">(data?.actionsOverLifespan ?? "");

  const n = (v: any) => v === "" ? 0 : Number(v);
  const emitRef = useRef<() => void>(() => {});

  const handleGasTypeChange = (code: string) => {
    setGasType(code);
    const found = REFRIGERANT_GWP_DATABASE.find((r) => r.code === code);
    if (found) setGwp(found.gwp);
    setTimeout(() => emitRef.current(), 0);
  };

  const handleFuelTypeChange = (code: string) => {
    setFuelType(code);
    const found = FUEL_TYPES.find((f) => f.code === code);
    if (found) {
      setCombustionFactor(found.factor);
      setFuelUnit(found.unit);
    }
    setTimeout(() => emitRef.current(), 0);
  };

  const emit = () => {
    const base: Cat11Input = { pathway, unitsSold: n(unitsSold) };
    if (pathway === "A") {
      base.pathwayATier = tier;
      base.gridFactor = n(gridFactor);
      base.lifespanYears = n(lifespan);
      if (tier === "TIER_1") {
        base.meteredKwh = n(meteredKwh);
      } else {
        base.activeHoursPerDay = n(activeHours);
        base.activeKW = n(activeKW);
        base.standbyHoursPerDay = n(standbyHours);
        base.standbyKW = n(standbyKW);
        base.operatingDaysPerYear = n(opDays);
      }
    }
    if (pathway === "B") {
      base.gasType = gasType;
      base.gasCapacityKg = n(gasCapacity);
      base.annualLeakRate = n(leakRate);
      base.lifespanYears = n(lifespan);
      base.gwpFactor = n(gwp);
    }
    if (pathway === "C") {
      base.fuelType = fuelType;
      base.volumeSold = n(volumeSold);
      base.combustionFactor = n(combustionFactor);
    }
    if (pathway === "D") {
      base.avgEnergyPerAction = n(energyPerAction);
      base.actionsOverLifespan = n(actionsOverLifespan);
      base.gridFactor = n(gridFactor);
    }
    onChange(base);
  };
  emitRef.current = emit;

  const numOnChange = (setter: any) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setter(raw === "" ? "" : Number(raw));
    setTimeout(() => emitRef.current(), 0);
  };

  return (
    <div className="space-y-4 rounded-xl border border-[#007a5a]/20 bg-white p-6">
      <div className="flex items-center gap-2">
        <span className="rounded bg-[#007a5a]/10 px-2 py-0.5 text-xs font-medium text-[#007a5a]">
          Category 11 — Use of Sold Products
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {energyType === "CONSUMES_POWER" && (
          <button type="button" onClick={() => { setPathway("A"); setTimeout(() => emitRef.current(), 0); }} className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${pathway === "A" ? "bg-[#007a5a] text-white" : "bg-gray-100 text-gray-600"}`}>
            A — Power-Consuming
          </button>
        )}
        {energyType === "FUGITIVE_GASES" && (
          <button type="button" onClick={() => { setPathway("B"); setTimeout(() => emitRef.current(), 0); }} className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${pathway === "B" ? "bg-[#007a5a] text-white" : "bg-gray-100 text-gray-600"}`}>
            B — Fugitive Gases
          </button>
        )}
        {energyType === "COMBUSTED_FUEL" && (
          <button type="button" onClick={() => { setPathway("C"); setTimeout(() => emitRef.current(), 0); }} className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${pathway === "C" ? "bg-[#007a5a] text-white" : "bg-gray-100 text-gray-600"}`}>
            C — Sold Fuels
          </button>
        )}
        {energyType === "NONE" && indirectEnergy && (
          <button type="button" onClick={() => { setPathway("D"); setTimeout(() => emitRef.current(), 0); }} className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${pathway === "D" ? "bg-[#007a5a] text-white" : "bg-gray-100 text-gray-600"}`}>
            D — Indirect Use
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Units Sold</label>
          <input type="number" placeholder="0" value={unitsSold} onChange={numOnChange(setUnitsSold)} className="w-full rounded-lg text-black border border-gray-300 px-3 py-2 text-sm" />
        </div>

        {/* === Pathway A: Power-Consuming === */}
        {pathway === "A" && (
          <>
            <div className="sm:col-span-2 flex gap-2">
              {(["TIER_1", "TIER_2"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => { setTier(t); setTimeout(() => emitRef.current(), 0); }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    tier === t
                      ? "bg-[#007a5a] text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {t === "TIER_1" ? "Tier 1 — Telemetry / IoT" : "Tier 2 — Expected Lifetime"}
                </button>
              ))}
            </div>

            {tier === "TIER_1" && (
              <div className="sm:col-span-2 grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Total Metered kWh</label>
                  <input type="number" placeholder="0" value={meteredKwh} onChange={numOnChange(setMeteredKwh)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-black text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Grid Factor (kgCO₂e/kWh)</label>
                  <input type="number" placeholder="0" step="0.001" value={gridFactor} onChange={numOnChange(setGridFactor)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-black text-sm" />
                </div>
              </div>
            )}

            {tier === "TIER_2" && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Active Hours / Day</label>
                  <input type="number" placeholder="0" value={activeHours} onChange={numOnChange(setActiveHours)} className="w-full rounded-lg border border-gray-300 px-3 text-black py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Active Power (kW)</label>
                  <input type="number" placeholder="0" step="0.01" value={activeKW} onChange={numOnChange(setActiveKW)} className="w-full rounded-lg border border-gray-300 px-3 text-black py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Standby Hours / Day</label>
                  <input type="number" placeholder="0" value={standbyHours} onChange={numOnChange(setStandbyHours)} className="w-full rounded-lg border border-gray-300 px-3 text-black py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Standby Power (kW)</label>
                  <input type="number" placeholder="0" step="0.01" value={standbyKW} onChange={numOnChange(setStandbyKW)} className="w-full rounded-lg border border-gray-300 px-3 text-black py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Operating Days / Year</label>
                  <input type="number" placeholder="0" value={opDays} onChange={numOnChange(setOpDays)} className="w-full rounded-lg border border-gray-300 px-3 text-black py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Lifespan (Years)</label>
                  <input type="number" placeholder="0" value={lifespan} onChange={numOnChange(setLifespan)} className="w-full rounded-lg border border-gray-300 px-3 text-black py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Grid Factor (kgCO₂e/kWh)</label>
                  <input type="number" placeholder="0" step="0.001" value={gridFactor} onChange={numOnChange(setGridFactor)} className="w-full rounded-lg border border-gray-300 px-3 text-black py-2 text-sm" />
                </div>
              </>
            )}
          </>
        )}

        {/* === Pathway B: Fugitive Gases === */}
        {pathway === "B" && (
          <>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Gas / Refrigerant Type</label>
              <select
                value={gasType}
                onChange={(e) => handleGasTypeChange(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-black text-sm"
              >
                <option value="">Select gas type...</option>
                {REFRIGERANT_GWP_DATABASE.map((r) => (
                  <option key={r.code} value={r.code}>{r.code} — {r.name} (GWP: {r.gwp})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Gas Capacity (kg/unit)</label>
              <input type="number" placeholder="0" step="0.01" value={gasCapacity} onChange={numOnChange(setGasCapacity)} className="w-full rounded-lg border border-gray-300 text-black px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Annual Leak Rate</label>
              <input type="number" placeholder="0" step="0.01" value={leakRate} onChange={numOnChange(setLeakRate)} className="w-full rounded-lg border border-gray-300 text-black px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Lifespan (Years)</label>
              <input type="number" placeholder="0" value={lifespan} onChange={numOnChange(setLifespan)} className="w-full rounded-lg border border-gray-300 px-3 text-black py-2 text-sm" />
            </div>
          </>
        )}

        {/* === Pathway C: Sold Fuels === */}
        {pathway === "C" && (
          <>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Fuel Type</label>
              <select
                value={fuelType}
                onChange={(e) => handleFuelTypeChange(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-black text-sm"
              >
                <option value="">Select fuel type...</option>
                {FUEL_TYPES.map((f) => (
                  <option key={f.code} value={f.code}>{f.label} ({f.factor} kgCO₂e/{f.unit})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Volume Sold ({fuelUnit})</label>
              <input type="number" placeholder="0" value={volumeSold} onChange={numOnChange(setVolumeSold)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-black text-sm" />
            </div>
          </>
        )}

        {/* === Pathway D: Indirect Use === */}
        {pathway === "D" && (
          <>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Avg Energy Per Action (kWh)</label>
              <input type="number" placeholder="0" step="0.01" value={energyPerAction} onChange={numOnChange(setEnergyPerAction)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-black text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Actions Over Lifespan</label>
              <input type="number" placeholder="0" value={actionsOverLifespan} onChange={numOnChange(setActionsOverLifespan)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-black text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Grid Factor (kgCO₂e/kWh)</label>
              <input type="number" placeholder="0" step="0.001" value={gridFactor} onChange={numOnChange(setGridFactor)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-black text-sm" />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
