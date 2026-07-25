"use client";

import { useEffect, useRef, useState } from "react";
import type { ScenarioAsset, HazardOverlayMode, HazardType } from "@/lib/ghg/scenario-analysis/types";
import { ASSET_CATEGORY_LABELS } from "@/lib/ghg/scenario-analysis/constants";
import { useHazardTypes } from "@/lib/ghg/scenario-analysis/useLciData";
import { HAZARD_ZONES } from "@/lib/ghg/scenario-analysis/data/hazard-zones";
import { Layers } from "lucide-react";

type Props = {
  assets: ScenarioAsset[];
  overlayMode?: HazardOverlayMode;
  selectedHazards?: HazardType[];
  onOverlayModeChange?: (mode: HazardOverlayMode) => void;
  onSelectedHazardsChange?: (hazards: HazardType[]) => void;
};

const VULN_COLORS: Record<string, string> = {
  LOW: "#10B981",
  MEDIUM: "#F59E0B",
  HIGH: "#EF4444",
};

const CATEGORY_ICONS: Record<string, string> = {
  DIRECT_OPERATIONS: "\uD83C\uDFED",
  UPSTREAM: "\uD83D\uDCE6",
  DOWNSTREAM: "\uD83D\uDED2",
};

export default function HazardMap({
  assets,
  overlayMode = "auto",
  selectedHazards = [],
  onOverlayModeChange,
  onSelectedHazardsChange,
}: Props) {
  const { data: HAZARD_TYPES } = useHazardTypes();
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<any | null>(null);
  const markersRef = useRef<any[]>([]);
  const geoJsonLayersRef = useRef<any[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return;

    let cancelled = false;

    (async () => {
      const L = (await import("leaflet")).default;
      await import("leaflet/dist/leaflet.css");

      if (cancelled || !mapRef.current) return;

      mapInstance.current = L.map(mapRef.current, {
        center: [-28, 135],
        zoom: 4,
        zoomControl: true,
        scrollWheelZoom: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://openstreetmap.org">OpenStreetMap</a> contributors',
        maxZoom: 18,
      }).addTo(mapInstance.current);

      setReady(true);
    })();

    return () => {
      cancelled = true;
      mapInstance.current?.remove();
      mapInstance.current = null;
    };
  }, []);

  useEffect(() => {
    if (!mapInstance.current || !ready) return;

    (async () => {
      const L = (await import("leaflet")).default;

      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];

      if (assets.length === 0) return;

      const bounds: any[] = [];

      for (const asset of assets) {
        if (!asset.latitude || !asset.longitude) continue;
        const latlng: [number, number] = [asset.latitude, asset.longitude];
        bounds.push(latlng);

        const color = VULN_COLORS[asset.vulnerabilityModifier] || "#EF4444";
        const icon = CATEGORY_ICONS[asset.category] || "\uD83D\uDCCD";

        const divIcon = L.divIcon({
          className: "",
          html: `<div style="
            width:28px;height:28px;border-radius:50%;
            background:${color};border:2px solid white;
            box-shadow:0 1px 4px rgba(0,0,0,0.3);
            display:flex;align-items:center;justify-content:center;
            font-size:12px;cursor:pointer;
          ">${icon}</div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });

        const marker = L.marker(latlng, { icon: divIcon })
          .bindPopup(
            `<div style="font-family:sans-serif;font-size:12px;">
              <strong>${asset.name}</strong><br/>
              <span style="color:#666;">${ASSET_CATEGORY_LABELS[asset.category]}</span><br/>
              <span style="color:${color};font-weight:600;">
                ${asset.vulnerabilityModifier} Vulnerability
              </span>
            </div>`
          )
          .addTo(mapInstance.current!);

        markersRef.current.push(marker);
      }

      if (bounds.length > 0) {
        mapInstance.current.fitBounds(bounds, { padding: [40, 40] });
      }
    })();
  }, [assets, ready]);

  useEffect(() => {
    if (!mapInstance.current || !ready) return;

    (async () => {
      const L = (await import("leaflet")).default;

      geoJsonLayersRef.current.forEach((layer) => layer.remove());
      geoJsonLayersRef.current = [];

      const zonesToRender = HAZARD_ZONES.filter((z) => selectedHazards.includes(z.hazardType));

      for (const zone of zonesToRender) {
        for (const ring of zone.coordinates) {
          const latlngs: [number, number][] = ring.map(([lat, lng]) => [lat, lng]);
          const polygon = L.polygon(latlngs, {
            color: zone.color,
            weight: 1.5,
            opacity: 0.7,
            fillColor: zone.color,
            fillOpacity: zone.fillOpacity,
          }).addTo(mapInstance.current!);

          polygon.bindPopup(
            `<div style="font-family:sans-serif;font-size:12px;">
              <strong>${zone.label}</strong>
            </div>`
          );

          geoJsonLayersRef.current.push(polygon);
        }
      }
    })();
  }, [selectedHazards, ready]);

  return (
    <div className="bg-white rounded-xl border overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[#0f2f4a]">Geospatial Hazard Map</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Asset markers colored by vulnerability: <span className="text-green-600 font-medium">Green = LOW</span>, <span className="text-amber-600 font-medium">Amber = MEDIUM</span>, <span className="text-red-600 font-medium">Red = HIGH</span>
            </p>
          </div>
          {onOverlayModeChange && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  const next = overlayMode === "auto" ? "manual" as const : "auto" as const;
                  onOverlayModeChange(next);
                  if (next === "manual" && selectedHazards.length === 0 && onSelectedHazardsChange) {
                    onSelectedHazardsChange(["COASTAL_FLOODING"]);
                  }
                }}
                className={`text-xs px-3 py-1.5 rounded-lg font-medium border transition-colors ${
                  overlayMode === "auto"
                    ? "bg-blue-50 text-blue-700 border-blue-200"
                    : "bg-amber-50 text-amber-700 border-amber-200"
                }`}
              >
                {overlayMode === "auto" ? "Auto-overlay" : "Manual overlay"}
              </button>
            </div>
          )}
        </div>
        {selectedHazards.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-2">
            {selectedHazards.map((hId) => {
              const def = HAZARD_TYPES.find((h) => h.id === hId);
              if (!def) return null;
              const zone = HAZARD_ZONES.find((z) => z.hazardType === hId);
              return (
                <span
                  key={hId}
                  className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-medium"
                  style={{ backgroundColor: (zone?.color || def.color) + "18", color: zone?.color || def.color }}
                >
                  {def.label}
                </span>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex flex-row">
        {/* Map */}
        <div className="relative flex-1">
          <div ref={mapRef} style={{ height: 420, width: "100%" }} />
          {assets.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none" style={{ marginTop: 60 }}>
              <p className="text-sm text-gray-400 bg-white/80 px-4 py-2 rounded-lg">
                No assets to display. Add assets in the setup wizard.
              </p>
            </div>
          )}
        </div>

        {/* Hazard overlay panel — side panel for manual mode */}
        {overlayMode === "manual" && onSelectedHazardsChange && (
          <div className="w-56 border-l bg-gray-50 p-3 space-y-2">
            <div className="flex items-center gap-1.5 mb-2">
              <Layers size={14} className="text-gray-500" />
              <span className="text-xs font-semibold text-[#0f2f4a]">Hazard Layers</span>
            </div>
            {HAZARD_TYPES.map((hazard) => {
              const isSelected = selectedHazards.includes(hazard.id);
              return (
                <button
                  key={hazard.id}
                  onClick={() => {
                    const next = isSelected
                      ? selectedHazards.filter((h) => h !== hazard.id)
                      : [...selectedHazards, hazard.id];
                    onSelectedHazardsChange(next);
                  }}
                  className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left text-xs transition-all ${
                    isSelected
                      ? "bg-white border border-[#007a5a]/30 shadow-sm"
                      : "bg-white border border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <div
                    className={`w-3 h-3 rounded border flex items-center justify-center flex-shrink-0 ${
                      isSelected ? "bg-[#007a5a] border-[#007a5a]" : "border-gray-300"
                    }`}
                  >
                    {isSelected && (
                      <svg className="w-2 h-2 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </div>
                  <span className="text-gray-700">{hazard.label}</span>
                </button>
              );
            })}
            <p className="text-[10px] text-gray-400 pt-1">
              {selectedHazards.length} layer{selectedHazards.length !== 1 ? "s" : ""} active
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
