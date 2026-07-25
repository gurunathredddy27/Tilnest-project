"use client";

import { useState, useRef } from "react";
import type { Cat10Input } from "@/lib/ghg/soldProductsEngine";
import { DOWNSTREAM_PROCESS_TYPES, DOWNSTREAM_INDUSTRY_SECTORS } from "@/lib/ghg/soldProductsEngine";

type Props = {
  data?: Partial<Cat10Input>;
  onChange: (data: Cat10Input) => void;
};

export default function Category10Form({ data, onChange }: Props) {
  const [tier, setTier] = useState<"TIER_1" | "TIER_2" | "TIER_3">(
    (data?.tier as any) || "TIER_1"
  );

  const [energyConsumed, setEnergyConsumed] = useState<number | "">(data?.tier1EnergyConsumed ?? "");
  const [gridFactor, setGridFactor] = useState(data?.tier1GridFactor || 0.5);
  const [allocationPct, setAllocationPct] = useState(data?.tier1AllocationPct || 100);
  const [facilityLocation, setFacilityLocation] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");

  const [massSold, setMassSold] = useState<number | "">(data?.tier2MassSold ?? "");
  const [processType, setProcessType] = useState(data?.tier2ProcessType || "");
  const [customIndustryFactor, setCustomIndustryFactor] = useState<number | "">(data?.tier2IndustryFactor ?? "");

  const [revenue, setRevenue] = useState<number | "">(data?.tier3Revenue ?? "");
  const [sector, setSector] = useState(data?.tier3Sector || "");
  const [customEeioFactor, setCustomEeioFactor] = useState<number | "">(data?.tier3EeioFactor ?? "");
  const [currency, setCurrency] = useState(data?.currency || "USD");
  const [inflationRate, setInflationRate] = useState<number | "">(data?.inflationAdjustmentRate ?? "");

  const n = (v: any) => v === "" ? 0 : Number(v);
  const emitRef = useRef<() => void>(() => {});

  const getSelectedProcessFactor = () => {
    if (processType === "OTHER") return n(customIndustryFactor);
    const found = DOWNSTREAM_PROCESS_TYPES.find((p) => p.code === processType);
    return found ? found.factor : 0;
  };

  const getSelectedSectorFactor = () => {
    if (sector === "OTHER") return n(customEeioFactor);
    const found = DOWNSTREAM_INDUSTRY_SECTORS.find((s) => s.code === sector);
    return found ? found.factor : 0;
  };

  const emit = () => {
    const base: Cat10Input = { tier, currency, inflationAdjustmentRate: n(inflationRate) };
    if (tier === "TIER_1") {
      base.tier1EnergyConsumed = n(energyConsumed);
      base.tier1GridFactor = n(gridFactor);
      base.tier1AllocationPct = n(allocationPct);
      base.evidenceUrl = evidenceUrl;
      base.facilityLocation = facilityLocation;
    }
    if (tier === "TIER_2") {
      base.tier2MassSold = n(massSold);
      base.tier2ProcessType = processType;
      base.tier2IndustryFactor = getSelectedProcessFactor();
    }
    if (tier === "TIER_3") {
      base.tier3Revenue = n(revenue);
      base.tier3Sector = sector;
      base.tier3EeioFactor = getSelectedSectorFactor();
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
          Category 10 — Processing of Sold Products
        </span>
      </div>

      <div className="flex gap-2">
        {(["TIER_1", "TIER_2", "TIER_3"] as const).map((t) => (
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
            {t === "TIER_1" ? "Tier 1 — Site-Specific" : t === "TIER_2" ? "Tier 2 — Physical Avg" : "Tier 3 — Economic/Spend"}
          </button>
        ))}
      </div>

      {tier === "TIER_1" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Actual Energy Consumed (kWh)</label>
              <input type="number" placeholder="0" value={energyConsumed} onChange={numOnChange(setEnergyConsumed)} className="w-full rounded-lg border border-gray-300 text-black px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Grid Emission Factor (kgCO₂e/kWh)</label>
              <input type="number" placeholder="0" step="0.001" value={gridFactor} onChange={numOnChange(setGridFactor)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-black text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Co-Product Allocation (%)</label>
              <input type="number" placeholder="0" value={allocationPct} onChange={numOnChange(setAllocationPct)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-black text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Customer Facility Location</label>
              <input type="text" value={facilityLocation} onChange={(e) => { setFacilityLocation(e.target.value); setTimeout(() => emitRef.current(), 0); }} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-black text-sm" placeholder="e.g. Sydney, Australia" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Evidence URL (customer data report)</label>
              <input type="url" value={evidenceUrl} onChange={(e) => { setEvidenceUrl(e.target.value); setTimeout(() => emitRef.current(), 0); }} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-black text-sm" placeholder="https://..." />
            </div>
          </div>
        </div>
      )}

      {tier === "TIER_2" && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Total Mass Sold (kg)</label>
            <input type="number" placeholder="0" value={massSold} onChange={numOnChange(setMassSold)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-black text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Downstream Process Type</label>
            <select
              value={processType}
              onChange={(e) => { setProcessType(e.target.value); setTimeout(() => emitRef.current(), 0); }}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-black text-sm"
            >
              <option value="">Select process type...</option>
              {DOWNSTREAM_PROCESS_TYPES.map((p) => (
                <option key={p.code} value={p.code}>{p.label} ({p.factor} kgCO₂e/kg)</option>
              ))}
            </select>
          </div>
          {processType === "OTHER" && (
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Custom Industry Processing Factor (kgCO₂e/kg)</label>
              <input type="number" placeholder="0" step="0.001" value={customIndustryFactor} onChange={numOnChange(setCustomIndustryFactor)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-black text-sm" />
            </div>
          )}
        </div>
      )}

      {tier === "TIER_3" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Revenue from Sold Product</label>
              <div className="flex gap-2">
                <select
                  value={currency}
                  onChange={(e) => { setCurrency(e.target.value); setTimeout(() => emitRef.current(), 0); }}
                  className="w-24 rounded-lg border border-gray-300 px-2 py-2 text-black text-sm"
                >
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                  <option value="AUD">AUD</option>
                  <option value="INR">INR</option>
                </select>
                <input type="number" placeholder="0" value={revenue} onChange={numOnChange(setRevenue)} className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-black text-sm" />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Downstream Industry Sector</label>
              <select
                value={sector}
                onChange={(e) => { setSector(e.target.value); setTimeout(() => emitRef.current(), 0); }}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-black text-sm"
              >
                <option value="">Select sector...</option>
                {DOWNSTREAM_INDUSTRY_SECTORS.map((s) => (
                  <option key={s.code} value={s.code}>{s.label} ({s.factor} kgCO₂e/$)</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Inflation Adjustment Rate (%)</label>
              <input type="number" placeholder="0" step="0.1" value={inflationRate} onChange={numOnChange(setInflationRate)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-black text-sm" />
            </div>
          </div>
          {sector === "OTHER" && (
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Custom EEIO Sector Factor (kgCO₂e/$)</label>
              <input type="number" placeholder="0" step="0.0001" value={customEeioFactor} onChange={numOnChange(setCustomEeioFactor)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-black text-sm" />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
