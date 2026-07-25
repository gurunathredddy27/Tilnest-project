"use client";

import { useState, useRef, useEffect } from "react";
import type { ScenarioAsset, AssetCategory, AssetExistingMitigation, AssetEnergyDependency } from "@/lib/ghg/scenario-analysis/types";
import { ASSET_CATEGORY_LABELS, ASSET_CATEGORY_COLORS } from "@/lib/ghg/scenario-analysis/constants";
import EnhancedAssetForm from "./EnhancedAssetForm";
import { MapPin, Upload, Plus, Trash2, Search, Crosshair, ChevronDown, ChevronUp, Loader2 } from "lucide-react";

type Props = {
  assets: ScenarioAsset[];
  onAssetsChange: (assets: ScenarioAsset[]) => void;
  onNext: () => void;
  onBack: () => void;
};

const CSV_HEADERS = ["name", "latitude", "longitude", "category", "description"];

type GeocodeResult = {
  displayName: string;
  latitude: number;
  longitude: number;
};

function parseCSV(text: string): Record<string, string>[] {
  const lines = text.split(/[\r\n]+/).filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
  return lines.slice(1).map((line) => {
    const vals = line.split(",");
    const row: Record<string, string> = {};
    headers.forEach((h, i) => { row[h] = vals[i]?.trim() || ""; });
    return row;
  });
}

export default function AssetUploadStep({ assets, onAssetsChange, onNext, onBack }: Props) {
  const [showForm, setShowForm] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [form, setForm] = useState({
    name: "", address: "", latitude: "", longitude: "",
    category: "DIRECT_OPERATIONS" as AssetCategory,
    description: "",
  });
  const [enhancedFields, setEnhancedFields] = useState<Record<string, unknown>>({});
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploadMsg, setUploadMsg] = useState("");

  // Address autocomplete
  const [addressInput, setAddressInput] = useState("");
  const [suggestions, setSuggestions] = useState<GeocodeResult[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searching, setSearching] = useState(false);
  const searchTimeout = useRef<ReturnType<typeof setTimeout>>(undefined);
  const searchRef = useRef<HTMLDivElement>(null);

  // Map for fine-tuning
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const [mapReady, setMapReady] = useState(false);

  const fixLeafletIcons = (L: any) => {
    delete L.Icon.Default.prototype._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
      iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
      shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
    });
  };

  const doSearch = async (q: string) => {
    if (q.length < 3) { setSuggestions([]); setShowSuggestions(false); return; }
    setSuggestions([]);
    setShowSuggestions(false);
    setSearching(true);
    const controller = new AbortController();
    try {
      const res = await fetch(`/api/geocode/search?q=${encodeURIComponent(q)}`, { signal: controller.signal });
      const data = await res.json();
      if (data.success) {
        setSuggestions(data.results);
        setShowSuggestions(data.results.length > 0);
      }
    } catch {
      // ignore
    } finally {
      setSearching(false);
    }
  };

  const selectLocation = (r: GeocodeResult) => {
    setAddressInput(r.displayName);
    setForm((f) => ({ ...f, latitude: String(r.latitude), longitude: String(r.longitude) }));
    setSuggestions([]);
    setShowSuggestions(false);
    placeMarker(r.latitude, r.longitude);
  };

  const placeMarker = (lat: number, lng: number) => {
    if (!mapInstance.current || !mapReady) return;
    import("leaflet").then((mod) => {
      const L = mod.default || mod;
      fixLeafletIcons(L);
      if (markerRef.current) markerRef.current.remove();
      markerRef.current = L.marker([lat, lng], { draggable: true })
        .addTo(mapInstance.current!);
      markerRef.current.on("dragend", () => {
        const pos = markerRef.current.getLatLng();
        setForm((f) => ({ ...f, latitude: String(pos.lat), longitude: String(pos.lng) }));
        fetch(`/api/geocode/search?lat=${pos.lat}&lon=${pos.lng}`)
          .then((r) => r.json())
          .then((d) => { if (d.success) setAddressInput(d.displayName); });
      });
      mapInstance.current.setView([lat, lng], 10);
    });
  };

  useEffect(() => {
    if (!showForm || !mapRef.current || mapInstance.current) return;
    let cancelled = false;
    (async () => {
      const mod = (await import("leaflet"));
      const L = mod.default || mod;
      await import("leaflet/dist/leaflet.css");
      if (cancelled || !mapRef.current) return;
      fixLeafletIcons(L);
      mapInstance.current = L.map(mapRef.current, {
        center: [20, 0], zoom: 2, zoomControl: true, scrollWheelZoom: true,
      });
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 18,
      }).addTo(mapInstance.current);
      mapInstance.current.getContainer().style.display = "none";
      setMapReady(true);
    })();
    return () => { cancelled = true; };
  }, [showForm]);

  useEffect(() => {
    const hasCoords = form.latitude && form.longitude;
    const container = mapRef.current;
    const map = mapInstance.current;
    if (!container || !map || !mapReady) return;
    if (hasCoords) {
      map.getContainer().style.display = "block";
      setTimeout(() => map.invalidateSize(), 100);
    } else {
      map.getContainer().style.display = "none";
    }
  }, [form.latitude, form.longitude, mapReady]);

  useEffect(() => {
    if (!showSuggestions) return;
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [showSuggestions]);

  const handleEnhancedChange = (fields: Record<string, unknown>) => {
    setEnhancedFields((prev) => ({ ...prev, ...fields }));
  };

  const addAsset = () => {
    if (!form.name || (!form.latitude && !form.longitude)) return;
    const newAsset: ScenarioAsset = {
      name: form.name,
      latitude: Number(form.latitude) || 0,
      longitude: Number(form.longitude) || 0,
      category: form.category,
      description: form.description || addressInput,
      resilience: { floodDefenses: "NONE", coolingCapacity: "NONE", structuralRating: "NONE", emergencyProtocol: "NONE" },
      vulnerabilityModifier: "HIGH",
      company: "",
      financialYear: "",
      replacementValue: enhancedFields.replacementValue as number | undefined,
      dailyRevenueAtRisk: enhancedFields.dailyRevenueAtRisk as number | undefined,
      businessInterruptionValue: enhancedFields.businessInterruptionValue as number | undefined,
      constructionYear: enhancedFields.constructionYear as number | undefined,
      buildingStandard: enhancedFields.buildingStandard as string | undefined,
      equipmentElevation: enhancedFields.equipmentElevation as "BASEMENT" | "GROUND" | "ELEVATED" | "ROOF" | undefined,
      existingMitigations: enhancedFields.existingMitigations as AssetExistingMitigation[] | undefined,
      energySourceDependency: enhancedFields.energySourceDependency as AssetEnergyDependency | undefined,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    onAssetsChange([...assets, newAsset]);
    setForm({ name: "", address: "", latitude: "", longitude: "", category: "DIRECT_OPERATIONS", description: "" });
    setAddressInput("");
    setEnhancedFields({});
    setShowForm(false);
    if (markerRef.current) { markerRef.current.remove(); markerRef.current = null; }
  };

  const removeAsset = (idx: number) => {
    onAssetsChange(assets.filter((_, i) => i !== idx));
  };

  const handleCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const rows = parseCSV(text);
      const newAssets: ScenarioAsset[] = rows.map((r) => ({
        name: r.name || "Unnamed",
        latitude: Number(r.latitude) || 0,
        longitude: Number(r.longitude) || 0,
        category: (r.category?.toUpperCase().replace(/\s/g, "_") as AssetCategory) || "DIRECT_OPERATIONS",
        description: r.description || "",
        resilience: { floodDefenses: "NONE", coolingCapacity: "NONE", structuralRating: "NONE", emergencyProtocol: "NONE" },
        vulnerabilityModifier: "HIGH",
        company: "",
        financialYear: "",
        replacementValue: r.replacementvalue ? Number(r.replacementvalue) : undefined,
        dailyRevenueAtRisk: r.dailyrevenueatrisk ? Number(r.dailyrevenueatrisk) : undefined,
        businessInterruptionValue: r.businessinterruptionvalue ? Number(r.businessinterruptionvalue) : undefined,
        constructionYear: r.constructionyear ? Number(r.constructionyear) : undefined,
        buildingStandard: r.buildingstandard || undefined,
        equipmentElevation: r.equipmentelevation as "BASEMENT" | "GROUND" | "ELEVATED" | "ROOF" | undefined,
        existingMitigations: r.existingmitigations ? r.existingmitigations.split(";").filter(Boolean) as AssetExistingMitigation[] : undefined,
        energySourceDependency: r.energysourcedependency as AssetEnergyDependency | undefined,
        createdAt: new Date(),
        updatedAt: new Date(),
      }));
      onAssetsChange([...assets, ...newAssets]);
      setUploadMsg(`Imported ${newAssets.length} assets`);
      setTimeout(() => setUploadMsg(""), 3000);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const downloadTemplate = () => {
    const csv = [
      [...CSV_HEADERS, "replacementValue", "dailyRevenueAtRisk", "businessInterruptionValue", "constructionYear", "buildingStandard", "equipmentElevation", "existingMitigations", "energySourceDependency"].join(","),
      "Warehouse A,51.5074,-0.1278,Direct Operations,Main London facility,,,,,,,,,"
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "scenario_assets_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setForm((f) => ({ ...f, latitude: String(lat), longitude: String(lng) }));
        fetch(`/api/geocode/search?lat=${lat}&lon=${lng}`)
          .then((r) => r.json())
          .then((d) => { if (d.success) { setAddressInput(d.displayName); } });
        placeMarker(lat, lng);
      },
      () => {}
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-xl bg-[#007a5a]/10 flex items-center justify-center">
          <MapPin size={20} className="text-[#007a5a]" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-[#0f2f4a]">Asset Upload & Categorization</h3>
          <p className="text-xs text-gray-500">Add physical assets by searching for an address or uploading a CSV</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={() => fileRef.current?.click()}
          className="flex items-center gap-2 border rounded-lg px-4 py-2 text-sm text-[#007a5a] hover:bg-gray-50"
        >
          <Upload size={14} /> Upload CSV
        </button>
        <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={handleCSV} />
        <button onClick={downloadTemplate} className="text-xs text-gray-500 hover:underline">
          Download template
        </button>
        <button
          onClick={() => { setShowForm(!showForm); setShowAdvanced(false); setEnhancedFields({}); }}
          className="flex items-center gap-2 border rounded-lg px-4 py-2 text-sm text-[#007a5a] hover:bg-gray-50 ml-auto"
        >
          <Plus size={14} /> Add Asset
        </button>
      </div>

      {uploadMsg && (
        <p className="text-xs text-green-600 bg-green-50 rounded-lg px-3 py-2">{uploadMsg}</p>
      )}

      {showForm && (
        <div className="bg-gray-50 rounded-lg p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Asset name"
              className="border rounded-lg px-3 py-2 text-sm text-black bg-white"
            />
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value as AssetCategory })}
              className="border rounded-lg px-3 py-2 text-sm text-black bg-white"
            >
              {Object.entries(ASSET_CATEGORY_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>

          {/* Address search */}
          <div className="relative" ref={searchRef}>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  value={addressInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    setAddressInput(val);
                    setForm((f) => ({ ...f, latitude: "", longitude: "" }));
                    clearTimeout(searchTimeout.current);
                    searchTimeout.current = setTimeout(() => doSearch(val), 400);
                  }}
                  placeholder="Search address, warehouse, city, postcode..."
                  className="w-full border rounded-lg pl-9 pr-3 py-2 text-sm text-black bg-white"
                />
                {searching && (
                  <Loader2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 animate-spin" />
                )}
              </div>
              <button
                onClick={useCurrentLocation}
                title="Use current location"
                className="border rounded-lg px-3 py-2 text-sm text-[#007a5a] hover:bg-gray-50 flex items-center gap-1"
              >
                <Crosshair size={14} /> Current
              </button>
            </div>

            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute z-20 mt-1 w-full bg-white border rounded-xl shadow-lg max-h-52 overflow-y-auto">
                {suggestions.map((r, i) => (
                  <button
                    key={i}
                    onClick={() => selectLocation(r)}
                    className="w-full text-left px-3 py-2.5 text-xs text-gray-700 hover:bg-gray-50 border-b last:border-b-0"
                  >
                    {r.displayName}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Map preview */}
          <div className="rounded-lg overflow-hidden border" style={{ height: 200 }}>
            <div ref={mapRef} style={{ height: 200, width: "100%" }} />
          </div>

          {/* Advanced coordinates */}
          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex items-center gap-1 text-xs text-gray-500 hover:text-[#0f2f4a]"
          >
            {showAdvanced ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            Advanced Coordinates
          </button>

          {showAdvanced && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <input
                type="number" step="any"
                value={form.latitude}
                onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                placeholder="Latitude"
                className="border rounded-lg px-3 py-2 text-sm text-black bg-white"
              />
              <input
                type="number" step="any"
                value={form.longitude}
                onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                placeholder="Longitude"
                className="border rounded-lg px-3 py-2 text-sm text-black bg-white"
              />
            </div>
          )}

          <input
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Description (optional)"
            className="w-full border rounded-lg px-3 py-2 text-sm text-black bg-white"
          />

          {/* Enhanced financial & vulnerability fields */}
          <EnhancedAssetForm
            replacementValue={enhancedFields.replacementValue as number | undefined}
            dailyRevenueAtRisk={enhancedFields.dailyRevenueAtRisk as number | undefined}
            businessInterruptionValue={enhancedFields.businessInterruptionValue as number | undefined}
            constructionYear={enhancedFields.constructionYear as number | undefined}
            buildingStandard={enhancedFields.buildingStandard as string | undefined}
            equipmentElevation={enhancedFields.equipmentElevation as string | undefined}
            existingMitigations={enhancedFields.existingMitigations as AssetExistingMitigation[] | undefined}
            energySourceDependency={enhancedFields.energySourceDependency as AssetEnergyDependency | undefined}
            onChange={handleEnhancedChange}
          />

          <div className="flex justify-end gap-2">
            <button onClick={() => { setShowForm(false); setAddressInput(""); setEnhancedFields({}); }} className="text-xs text-gray-500 hover:underline">
              Cancel
            </button>
            <button
              onClick={addAsset}
              disabled={!form.name || (!form.latitude && !form.longitude)}
              className="bg-[#007a5a] text-white rounded-lg px-4 py-2 text-xs font-medium disabled:opacity-50"
            >
              Add Asset
            </button>
          </div>
        </div>
      )}

      {assets.length > 0 && (
        <div className="border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="p-3 text-left text-xs text-gray-500">Name</th>
                <th className="p-3 text-left text-xs text-gray-500">Category</th>
                <th className="p-3 text-left text-xs text-gray-500">Lat</th>
                <th className="p-3 text-left text-xs text-gray-500">Long</th>
                <th className="p-3 text-left text-xs text-gray-500">Description</th>
                <th className="p-3 w-10"></th>
              </tr>
            </thead>
            <tbody>
              {assets.map((a, i) => {
                const catColor = ASSET_CATEGORY_COLORS[a.category] || ASSET_CATEGORY_COLORS.DIRECT_OPERATIONS;
                return (
                  <tr key={i} className="border-t hover:bg-gray-50">
                    <td className="p-3 font-medium text-[#0f2f4a]">{a.name}</td>
                    <td className="p-3">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${catColor.bg} ${catColor.text}`}>
                        {ASSET_CATEGORY_LABELS[a.category]}
                      </span>
                    </td>
                    <td className="p-3 text-gray-600 text-xs">{a.latitude.toFixed(4)}</td>
                    <td className="p-3 text-gray-600 text-xs">{a.longitude.toFixed(4)}</td>
                    <td className="p-3 text-gray-500 text-xs truncate max-w-[200px]">{a.description}</td>
                    <td className="p-3">
                      <button onClick={() => removeAsset(i)} className="text-red-400 hover:text-red-600">
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-xs text-gray-400">{assets.length} asset{assets.length !== 1 ? "s" : ""} configured</p>

      <div className="flex justify-between">
        <button onClick={onBack} className="border rounded-lg px-6 py-2.5 text-sm text-gray-600 hover:bg-gray-50">
          Back
        </button>
        <button
          onClick={onNext}
          disabled={assets.length === 0}
          className="bg-[#007a5a] text-white rounded-lg px-6 py-2.5 text-sm font-medium hover:bg-[#00694d] disabled:opacity-50"
        >
          Next: Resilience Parameters
        </button>
      </div>
    </div>
  );
}