"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { Search, Database, ChevronDown, AlertCircle, Check } from "lucide-react";
import { useCompany } from "@/context/CompanyContext";
import type { EfMetadata } from "../../../lib/ghg/ef-metadata";
import type { EFCategory, EFSource, EmissionFactor } from "../../../scripts/ef-parsers/types";

type Props = {
  category: EFCategory;
  subcategory?: string;
  region?: string;
  value: EfMetadata;
  onChange: (meta: EfMetadata) => void;
  label?: string;
};

const SOURCE_LABELS: Record<string, string> = {
  NGA_2025: "NGA 2025",
  DEFRA_2025: "DEFRA 2025",
  EPA_WARM_V16: "EPA WARM v16",
  USEEIO_V25: "USEEIO v2.5",
  GOOGLE_TIM_3: "Google TIM 3.0",
  IPCC_AR5: "IPCC AR5",
  IPCC_AR6: "IPCC AR6",
  ELECTRICITY_MAPS: "Electricity Maps",
  CUSTOM: "Custom / Manual",
};

const SOURCE_DESCRIPTIONS: Record<string, string> = {
  NGA_2025: "Australian National Greenhouse Accounts",
  DEFRA_2025: "UK Department for Energy Security & Net Zero",
  EPA_WARM_V16: "US EPA Waste Reduction Model",
  USEEIO_V25: "US Environmentally Extended Input-Output",
  GOOGLE_TIM_3: "Google Transport Information Maps",
  IPCC_AR5: "IPCC Fifth Assessment Report",
  IPCC_AR6: "IPCC Sixth Assessment Report",
  ELECTRICITY_MAPS: "Electricity Maps Carbon Intensity",
  CUSTOM: "User-provided custom emission factor",
};

export default function EmissionFactorBlock({
  category,
  subcategory,
  region,
  value,
  onChange,
  label = "Emission Factor",
}: Props) {
  const { company, financialYear } = useCompany();
  const [availableFactors, setAvailableFactors] = useState<EmissionFactor[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [search, setSearch] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const hasAutoSelected = useRef(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setFetchError("");
    const params = new URLSearchParams({ category });
    if (region) params.set("region", region);
    if (company) params.set("company", company);
    if (financialYear) params.set("fy", financialYear);
    fetch(`/api/ghg/ef-libraries?${params}`)
      .then(async (r) => {
        if (!r.ok) {
          const err = await r.json().catch(() => ({}));
          throw new Error(err.error || `HTTP ${r.status}`);
        }
        return r.json();
      })
      .then((data) => {
        if (!cancelled) {
          const all = data.factors || [];
          const filtered = subcategory
            ? all.filter((f: EmissionFactor) => f.subcategory === subcategory)
            : all;
          setAvailableFactors(filtered.length > 0 ? filtered : all);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setFetchError(err.message);
          setLoading(false);
        }
      });
    return () => { cancelled = true; };
  }, [category, subcategory, region, company, financialYear]);

  // Auto-select best match on initial load
  useEffect(() => {
    if (availableFactors.length > 0 && !hasAutoSelected.current && !value.efValue && !value.isCustomOverride && !value.noDataAvailable) {
      const best = availableFactors[0];
      hasAutoSelected.current = true;
      onChange({
        ...value,
        efSource: best.source,
        efDatasetVersion: best.version,
        efYear: best.metadata.publishedYear ?? value.efYear,
        efCitation: best.metadata.citation ?? "",
        efValue: best.value,
        efUnit: best.unit,
        efCategory: best.category,
        isCustomOverride: false,
      });
    }
  }, [availableFactors]);

  const sourcesBySource = useMemo(() => {
    const map = new Map<EFSource, EmissionFactor[]>();
    for (const f of availableFactors) {
      const arr = map.get(f.source) || [];
      arr.push(f);
      map.set(f.source, arr);
    }
    return map;
  }, [availableFactors]);

  const uniqueSources = useMemo(
    () => Array.from(sourcesBySource.keys()),
    [sourcesBySource]
  );

  const bestMatch = uniqueSources.length > 0 ? uniqueSources[0] : null;

  const filteredSources = useMemo(() => {
    if (!search.trim()) return uniqueSources;
    const q = search.toLowerCase();
    return uniqueSources.filter((src) => {
      const label = (SOURCE_LABELS[src] || src).toLowerCase();
      const desc = (SOURCE_DESCRIPTIONS[src] || "").toLowerCase();
      return label.includes(q) || desc.includes(q);
    });
  }, [uniqueSources, search]);

  const hasEf = value.efValue > 0 && value.efSource !== "CUSTOM";
  const isCustom = value.isCustomOverride;
  const isNoData = value.noDataAvailable;

  const handleSourceSelect = (source: EFSource | "CUSTOM") => {
    if (source === "CUSTOM") {
      onChange({
        ...value,
        efSource: "CUSTOM",
        isCustomOverride: true,
        efCategory: category,
      });
    } else {
      const match = availableFactors.find((f) => f.source === source);
      if (match) {
        onChange({
          ...value,
          efSource: source,
          efDatasetVersion: match.version,
          efYear: match.metadata.publishedYear ?? value.efYear,
          efCitation: match.metadata.citation ?? "",
          efValue: match.value,
          efUnit: match.unit,
          efCategory: match.category,
          isCustomOverride: false,
        });
      }
    }
    setDropdownOpen(false);
    setSearch("");
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
        setSearch("");
      }
    };
    if (dropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [dropdownOpen]);

  const hasLibrarySources = uniqueSources.length > 0;

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden" ref={dropdownRef}>
      <div className="px-4 py-3 bg-gray-50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Database size={14} className="text-gray-500" />
          <span className="text-xs font-medium text-gray-600 uppercase tracking-wide">
            {label} Source
          </span>
        </div>
        <button
          type="button"
          onClick={() => { setDropdownOpen(!dropdownOpen); setSearch(""); }}
          className="text-xs px-3 py-1.5 rounded-md bg-white border border-gray-200 text-gray-700 hover:border-[#007a5a] hover:text-[#007a5a] transition-colors flex items-center gap-1.5"
        >
          {hasEf ? "Change Source" : "Select Source"}
          <ChevronDown size={12} />
        </button>
      </div>

      <div className="p-4">
        {isNoData ? (
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <span className="px-2 py-0.5 rounded-full bg-gray-200 text-gray-600 text-xs font-medium">No Data Available</span>
          </div>
        ) : hasEf ? (
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-green-50 border border-green-200 flex items-center justify-center flex-shrink-0">
                <Database size={14} className="text-green-600" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-gray-900">
                    {SOURCE_LABELS[value.efSource] || value.efSource}
                  </span>
                  {bestMatch === value.efSource && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#007a5a]/10 text-[#007a5a] font-medium leading-none">
                      Best Match
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-1 text-xs text-gray-500 flex-wrap">
                  <span className="font-mono font-medium text-gray-800">{value.efValue}</span>
                  <span>{value.efUnit}</span>
                  <span className="text-gray-300">|</span>
                  <span>v{value.efDatasetVersion || "—"}</span>
                  <span className="text-gray-300">|</span>
                  <span>{value.efYear || "—"}</span>
                </div>
              </div>
            </div>
            <div className="hidden md:block text-right flex-shrink-0 max-w-[50%]">
              {value.efCitation && (
                <p className="text-[10px] text-gray-400 leading-tight truncate" title={value.efCitation}>
                  {value.efCitation}
                </p>
              )}
            </div>
          </div>
        ) : isCustom ? (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-orange-50 border border-orange-200 flex items-center justify-center flex-shrink-0">
              <Database size={14} className="text-orange-500" />
            </div>
            <div>
              <span className="text-sm font-semibold text-gray-900">Custom / Manual</span>
              <div className="flex items-center gap-2 mt-1">
                <input
                  type="number"
                  step="any"
                  value={value.efValue || ""}
                  onChange={(e) => onChange({ ...value, efValue: Number(e.target.value) })}
                  placeholder="EF value"
                  className="w-28 border border-gray-300 rounded-md px-2 py-1 text-sm text-black"
                />
                <input
                  value={value.efUnit}
                  onChange={(e) => onChange({ ...value, efUnit: e.target.value })}
                  placeholder="Unit"
                  className="w-28 border border-gray-300 rounded-md px-2 py-1 text-sm text-black"
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-yellow-50 border border-yellow-200 flex items-center justify-center flex-shrink-0">
              <Database size={14} className="text-yellow-500" />
            </div>
            <div>
              <span className="text-sm font-semibold text-gray-900">No EF Selected</span>
              <p className="text-xs text-gray-500 mt-0.5">
                {fetchError
                  ? "Library unavailable"
                  : hasLibrarySources
                  ? `${uniqueSources.length} source${uniqueSources.length > 1 ? "s" : ""} available`
                  : "No factors in library"}
              </p>
            </div>
          </div>
        )}
      </div>

      {dropdownOpen && (
        <div className="border-t border-gray-200 p-3 bg-white">
          <div className="relative mb-2">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search libraries..."
              className="w-full pl-7 pr-3 py-1.5 border border-gray-200 rounded-md text-sm text-black placeholder:text-gray-400 focus:outline-none focus:border-[#007a5a]"
            />
          </div>

          {fetchError && (
            <div className="flex items-start gap-2 px-2 py-1.5 rounded bg-red-50 text-xs text-red-700 mb-2">
              <AlertCircle size={12} className="mt-0.5 flex-shrink-0" />
              <span>Library unavailable: {fetchError}</span>
            </div>
          )}

          {loading && (
            <div className="text-center py-4 text-xs text-gray-400">Loading libraries...</div>
          )}

          {!loading && !fetchError && filteredSources.length === 0 && (
            <div className="text-center py-4 text-xs text-gray-400">
              {search ? "No libraries match" : "No libraries available"}
            </div>
          )}

          {!loading && filteredSources.map((src) => {
            const isSelected = value.efSource === src;
            const isBest = bestMatch === src;
            const factor = sourcesBySource.get(src)?.[0];

            return (
              <button
                key={src}
                type="button"
                onClick={() => handleSourceSelect(src)}
                className={`w-full text-left rounded-md transition-colors ${
                  isSelected
                    ? "bg-[#007a5a]/5 ring-1 ring-[#007a5a]/20"
                    : "hover:bg-gray-50"
                }`}
              >
                <div className="px-3 py-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className={`text-sm font-semibold leading-tight ${isSelected ? "text-[#007a5a]" : "text-gray-900"}`}>
                          {SOURCE_LABELS[src] || src}
                        </span>
                        {isBest && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#007a5a]/10 text-[#007a5a] font-medium leading-none flex-shrink-0">
                            Best Match
                          </span>
                        )}
                      </div>
                      {factor && (
                        <p className="text-[11px] text-gray-500 mt-0.5 leading-tight">
                          {factor.subcategory || factor.category}
                        </p>
                      )}
                    </div>
                    {isSelected && <Check size={14} className="text-[#007a5a] mt-0.5 flex-shrink-0" />}
                  </div>
                  {factor && (
                    <p className="text-xs font-mono text-gray-700 mt-1 leading-tight">
                      {factor.value} {factor.unit}
                    </p>
                  )}
                </div>
              </button>
            );
          })}

          {!loading && !fetchError && filteredSources.length > 0 && (
            <div className="my-1 border-t border-gray-100" />
          )}

          {!loading && (
            <button
              type="button"
              onClick={() => handleSourceSelect("CUSTOM")}
              className={`w-full text-left rounded-md text-sm transition-colors ${
                value.efSource === "CUSTOM"
                  ? "bg-orange-50 ring-1 ring-orange-200"
                  : "hover:bg-gray-50"
              }`}
            >
              <div className="px-3 py-2.5">
                <div className="flex items-center justify-between">
                  <span className={`font-semibold ${value.efSource === "CUSTOM" ? "text-orange-600" : "text-gray-900"}`}>
                    Custom / Manual
                  </span>
                  {value.efSource === "CUSTOM" && <Check size={12} className="text-orange-500" />}
                </div>
                <p className="text-xs text-gray-500 mt-0.5">User-provided custom emission factor</p>
              </div>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
