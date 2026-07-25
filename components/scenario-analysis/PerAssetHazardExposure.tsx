"use client";

import type { ScenarioAsset, HazardType } from "@/lib/ghg/scenario-analysis/types";
import { ASSET_CATEGORY_LABELS } from "@/lib/ghg/scenario-analysis/constants";
import { HAZARD_TYPES } from "@/lib/ghg/scenario-analysis/constants";
import { detectHazardsForAsset } from "@/lib/ghg/scenario-analysis/data/hazard-zones";
import { Shield } from "lucide-react";
import { useMemo } from "react";

type Props = {
  assets: ScenarioAsset[];
  selectedHazards?: HazardType[];
};

export default function PerAssetHazardExposure({ assets, selectedHazards }: Props) {
  const exposureData = useMemo(() => {
    return assets.map((asset) => {
      const detected = detectHazardsForAsset(asset.latitude, asset.longitude);
      const relevant = selectedHazards && selectedHazards.length > 0
        ? detected.filter((h) => selectedHazards.includes(h))
        : detected;
      return { asset, hazards: relevant };
    });
  }, [assets, selectedHazards]);

  const allHazards = useMemo(() => {
    const set = new Set<HazardType>();
    exposureData.forEach((e) => e.hazards.forEach((h) => set.add(h)));
    return HAZARD_TYPES.filter((h) => set.has(h.id));
  }, [exposureData]);

  if (assets.length === 0) {
    return (
      <div className="bg-white rounded-xl border p-6 text-center text-sm text-gray-400">
        No assets to evaluate.
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border overflow-hidden">
      <div className="px-4 py-3 border-b bg-gray-50 flex items-center gap-2">
        <Shield size={16} className="text-[#007a5a]" />
        <h3 className="text-sm font-semibold text-[#0f2f4a]">Per-Asset Hazard Exposure</h3>
        <span className="text-[10px] text-gray-400 ml-auto">
          Based on asset geolocation against hazard zones
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 text-left text-xs text-gray-500 uppercase">
              <th className="p-3 font-medium">Asset</th>
              <th className="p-3 font-medium">Category</th>
              <th className="p-3 font-medium">Vulnerability</th>
              <th className="p-3 font-medium">Coordinates</th>
              <th className="p-3 font-medium">Exposed Hazards</th>
            </tr>
          </thead>
          <tbody>
            {exposureData.map(({ asset, hazards }) => (
              <tr key={asset._id || asset.name} className="border-t hover:bg-gray-50">
                <td className="p-3 font-medium text-[#0f2f4a]">{asset.name}</td>
                <td className="p-3">
                  <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                    {ASSET_CATEGORY_LABELS[asset.category]}
                  </span>
                </td>
                <td className="p-3">
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      asset.vulnerabilityModifier === "LOW"
                        ? "bg-green-100 text-green-700"
                        : asset.vulnerabilityModifier === "MEDIUM"
                          ? "bg-amber-100 text-amber-700"
                          : "bg-red-100 text-red-700"
                    }`}
                  >
                    {asset.vulnerabilityModifier}
                  </span>
                </td>
                <td className="p-3 text-xs text-gray-500">
                  {asset.latitude.toFixed(4)}, {asset.longitude.toFixed(4)}
                </td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-1">
                    {hazards.length === 0 ? (
                      <span className="text-xs text-gray-400">No hazards detected</span>
                    ) : (
                      hazards.map((hId) => {
                        const def = allHazards.find((h) => h.id === hId);
                        return (
                          <span
                            key={hId}
                            className="text-[10px] px-2 py-0.5 rounded-full font-medium"
                            style={{
                              backgroundColor: (def?.color || "#666") + "18",
                              color: def?.color || "#666",
                            }}
                          >
                            {def?.label || hId}
                          </span>
                        );
                      })
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
