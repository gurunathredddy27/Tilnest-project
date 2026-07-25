"use client";

import { useState, useRef } from "react";
import type { Cat12Input } from "@/lib/ghg/soldProductsEngine";

type Props = {
  data?: Partial<Cat12Input>;
  onChange: (data: Cat12Input) => void;
};

export default function Category12Form({ data, onChange }: Props) {
  const [tier, setTier] = useState<"TIER_1" | "TIER_2" | "TIER_3">(
    (data?.tier as any) || "TIER_1"
  );

  const [productMass, setProductMass] = useState<number | "">(data?.productMassKg ?? "");
  const [packagingMass, setPackagingMass] = useState<number | "">(data?.packagingMassKg ?? "");
  const [transportKm, setTransportKm] = useState(data?.avgTransportKm || 100);
  const [freightFactor, setFreightFactor] = useState(data?.freightTruckFactor || 0.00062);

  const [unitsRecovered, setUnitsRecovered] = useState<number | "">(data?.unitsRecovered ?? "");
  const [recyclingFactor, setRecyclingFactor] = useState<number | "">(data?.recyclingFacilityFactor ?? "");
  const [recyclingEvidenceUrl, setRecyclingEvidenceUrl] = useState("");

  const [unitsSold, setUnitsSold] = useState<number | "">(data?.unitsSold ?? "");
  const [materialName, setMaterialName] = useState("");
  const [materialMass, setMaterialMass] = useState<number | "">("");
  const [materialDisposalFactor, setMaterialDisposalFactor] = useState(0.5);

  const [bom, setBom] = useState<{ name: string; massKg: number; disposalFactor: number }[]>(
    data?.bomMaterials || []
  );
  const [packagingBom, setPackagingBom] = useState<
    { name: string; massKg: number; disposalFactor: number }[]
  >(data?.packagingBom || []);

  const [landfillPct, setLandfillPct] = useState(
    data?.regionalSplit?.landfill !== undefined ? data.regionalSplit.landfill * 100 : 50
  );
  const [incinerationPct, setIncinerationPct] = useState(
    data?.regionalSplit?.incineration !== undefined ? data.regionalSplit.incineration * 100 : 30
  );
  const [recyclingPct, setRecyclingPct] = useState(
    data?.regionalSplit?.recycling !== undefined ? data.regionalSplit.recycling * 100 : 20
  );

  const n = (v: any) => v === "" ? 0 : Number(v);
  const emitRef = useRef<() => void>(() => {});

  const emit = () => {
    const base: Cat12Input = {
      tier,
      productMassKg: n(productMass),
      packagingMassKg: n(packagingMass),
      avgTransportKm: n(transportKm),
      freightTruckFactor: n(freightFactor),
      unitsSold: n(unitsSold),
    };

    if (tier === "TIER_1") {
      base.unitsRecovered = n(unitsRecovered);
      base.recyclingFacilityFactor = n(recyclingFactor);
      base.evidenceUrl = recyclingEvidenceUrl;
    }

    if (tier === "TIER_2") {
      base.bomMaterials = bom;
      base.packagingBom = packagingBom;
      base.regionalSplit = {
        landfill: n(landfillPct) / 100,
        incineration: n(incinerationPct) / 100,
        recycling: n(recyclingPct) / 100,
      };
    }

    if (tier === "TIER_3") {
      base.bomMaterials = bom;
      base.packagingBom = packagingBom;
    }

    onChange(base);
  };
  emitRef.current = emit;

  const numOnChange = (setter: any) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setter(raw === "" ? "" : Number(raw));
    setTimeout(() => emitRef.current(), 0);
  };

  const addBomItem = (type: "product" | "packaging") => {
    if (!materialName) return;
    const item = { name: materialName, massKg: n(materialMass), disposalFactor: n(materialDisposalFactor) };
    if (type === "product") {
      setBom((prev) => [...prev, item]);
    } else {
      setPackagingBom((prev) => [...prev, item]);
    }
    setMaterialName("");
    setMaterialMass(0);
    setMaterialDisposalFactor(0.5);
    setTimeout(() => emitRef.current(), 0);
  };

  const removeBomItem = (type: "product" | "packaging", idx: number) => {
    if (type === "product") setBom((prev) => prev.filter((_, i) => i !== idx));
    else setPackagingBom((prev) => prev.filter((_, i) => i !== idx));
    setTimeout(() => emitRef.current(), 0);
  };

  return (
    <div className="space-y-4 rounded-xl border border-[#007a5a]/20 bg-white p-6">
      <div className="flex items-center gap-2">
        <span className="rounded bg-[#007a5a]/10 px-2 py-0.5 text-xs font-medium text-[#007a5a]">
          Category 12 — End-of-Life Treatment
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
            {t === "TIER_1" ? "Tier 1 — Take-Back" : t === "TIER_2" ? "Tier 2 — Regional" : "Tier 3 — Global Avg"}
          </button>
        ))}
      </div>

      {/* Transport section — all tiers */}
      <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
        <h4 className="mb-2 text-xs font-semibold text-gray-500">Transport to Waste Facility</h4>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs text-gray-500">Product Mass (kg)</label>
            <input type="number" placeholder="0" step="0.01" value={productMass} onChange={numOnChange(setProductMass)} className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-gray-500">Packaging Mass (kg)</label>
            <input type="number" placeholder="0" step="0.01" value={packagingMass} onChange={numOnChange(setPackagingMass)} className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-gray-500">Avg Transport (km)</label>
            <input type="number" placeholder="0" value={transportKm} onChange={numOnChange(setTransportKm)} className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-gray-500">Freight Factor</label>
            <input type="number" placeholder="0" step="0.0001" value={freightFactor} onChange={numOnChange(setFreightFactor)} className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm" />
          </div>
        </div>
      </div>

      {/* Tier 1 */}
      {tier === "TIER_1" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Units Recovered</label>
              <input type="number" placeholder="0" value={unitsRecovered} onChange={numOnChange(setUnitsRecovered)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Recycling Facility Factor</label>
              <input type="number" placeholder="0" step="0.001" value={recyclingFactor} onChange={numOnChange(setRecyclingFactor)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Recycling Partner Report URL</label>
            <input type="url" value={recyclingEvidenceUrl} onChange={(e) => { setRecyclingEvidenceUrl(e.target.value); setTimeout(() => emitRef.current(), 0); }} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" placeholder="https://..." />
          </div>
        </div>
      )}

      {/* Tier 2 & 3 — BOM */}
      {(tier === "TIER_2" || tier === "TIER_3") && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Units Sold</label>
              <input type="number" placeholder="0" value={unitsSold} onChange={numOnChange(setUnitsSold)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
            </div>
          </div>

          {/* Tier 2: Regional splits */}
          {tier === "TIER_2" && (
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-xs text-gray-500">Landfill (%)</label>
                <input type="number" placeholder="0" value={landfillPct} onChange={numOnChange(setLandfillPct)} className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs text-gray-500">Incineration (%)</label>
                <input type="number" placeholder="0" value={incinerationPct} onChange={numOnChange(setIncinerationPct)} className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs text-gray-500">Recycling (%)</label>
                <input type="number" placeholder="0" value={recyclingPct} onChange={numOnChange(setRecyclingPct)} className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm" />
              </div>
            </div>
          )}

          {/* Add BOM item */}
          <div className="rounded-lg border border-gray-200 p-3">
            <h4 className="mb-2 text-xs font-semibold text-gray-500">Add Material / Packaging</h4>
            <div className="flex flex-wrap gap-2">
              <input
                placeholder="Material name"
                value={materialName}
                onChange={(e) => setMaterialName(e.target.value)}
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
              />
              <input
                type="number"
                step="0.01"
                placeholder="Mass (kg)"
                value={materialMass}
                onChange={(e) => setMaterialMass(n(e.target.value))}
                className="w-24 rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
              />
              <input
                type="number"
                step="0.001"
                placeholder="Disposal factor"
                value={materialDisposalFactor}
                onChange={(e) => setMaterialDisposalFactor(n(e.target.value))}
                className="w-28 rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
              />
              <button onClick={() => addBomItem("product")} className="rounded-lg bg-[#007a5a] px-3 py-1.5 text-xs text-white hover:bg-[#00694e]">
                + Product BOM
              </button>
              <button onClick={() => addBomItem("packaging")} className="rounded-lg border border-[#007a5a] px-3 py-1.5 text-xs text-[#007a5a] hover:bg-green-50">
                + Packaging BOM
              </button>
            </div>
          </div>

          {bom.length > 0 && (
            <div>
              <h4 className="mb-1 text-xs font-semibold text-gray-500">Product BOM</h4>
              <div className="space-y-1">
                {bom.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between rounded bg-gray-50 px-3 py-1.5 text-sm">
                    <span>{item.name} — {item.massKg} kg (factor: {item.disposalFactor})</span>
                    <button onClick={() => removeBomItem("product", idx)} className="text-xs text-red-500 hover:text-red-700">✕</button>
                  </div>
                ))}
              </div>
            </div>
          )}
          {packagingBom.length > 0 && (
            <div>
              <h4 className="mb-1 text-xs font-semibold text-gray-500">Packaging BOM</h4>
              <div className="space-y-1">
                {packagingBom.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between rounded bg-gray-50 px-3 py-1.5 text-sm">
                    <span>{item.name} — {item.massKg} kg (factor: {item.disposalFactor})</span>
                    <button onClick={() => removeBomItem("packaging", idx)} className="text-xs text-red-500 hover:text-red-700">✕</button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
