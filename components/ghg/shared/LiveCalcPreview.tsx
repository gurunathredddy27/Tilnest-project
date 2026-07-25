"use client";

import { useMemo } from "react";
import type { EfMetadata } from "../../../lib/ghg/ef-metadata";

type Props = {
  efMetadata: EfMetadata;
  inputs: Record<string, { label: string; value: string | number; unit?: string }>;
  formula: string;
  result: number;
  resultUnit?: string;
  compact?: boolean;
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
  CUSTOM: "Custom",
};

export default function LiveCalcPreview({
  efMetadata,
  inputs,
  formula,
  result,
  resultUnit = "kgCO2e",
  compact,
}: Props) {
  const displayResult = useMemo(() => {
    if (resultUnit && resultUnit !== "kgCO2e") {
      return `${Number(result).toFixed(4)} ${resultUnit}`;
    }
    const inTonnes = result >= 1000;
    const val = inTonnes ? result / 1000 : result;
    const unit = inTonnes ? "tCO₂e" : "kgCO₂e";
    const precision = val >= 100 ? 2 : val >= 1 ? 3 : 4;
    return `${val.toFixed(precision)} ${unit}`;
  }, [result, resultUnit]);

  const hasEf = efMetadata.efValue > 0 && efMetadata.efSource !== "CUSTOM";
  const isNoData = efMetadata.noDataAvailable;
  const isCustom = efMetadata.isCustomOverride && efMetadata.efValue > 0;
  const activeEfLabel = isCustom
    ? "Custom"
    : hasEf
    ? SOURCE_LABELS[efMetadata.efSource] || efMetadata.efSource
    : null;

  const hasInputs = Object.keys(inputs).length > 0;

  if (compact) {
    return (
      <div className="border border-[#007a5a]/20 rounded-lg overflow-hidden bg-white shadow-sm">
        {/* Green banner header */}
        <div className="bg-[#007a5a] px-3 py-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-medium text-white/80 uppercase tracking-wide">
              Calculated Emissions
            </span>
            <div className="flex-shrink-0">
              {isNoData ? (
                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-white/20 text-white font-medium leading-none">
                  No Data
                </span>
              ) : isCustom ? (
                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-orange-200 text-orange-800 font-medium leading-none">
                  Custom EF
                </span>
              ) : hasEf ? (
                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-white/20 text-white font-medium leading-none">
                  EF Loaded
                </span>
              ) : (
                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-yellow-200 text-yellow-800 font-medium leading-none">
                  No EF
                </span>
              )}
            </div>
          </div>
          <div className="mt-0.5 text-lg font-bold text-white">{displayResult}</div>
        </div>

        {/* Source details row */}
        <div className="flex items-center gap-1.5 px-3 pt-1.5 text-[10px] text-gray-500 flex-wrap">
          {activeEfLabel && (
            <>
              <span className="font-medium text-gray-700">{activeEfLabel}</span>
              <span className="text-gray-300">·</span>
            </>
          )}
          {hasEf && (
            <span title={`${efMetadata.efValue} ${efMetadata.efUnit}`}>
              {efMetadata.efValue} {efMetadata.efUnit}
            </span>
          )}
          {isCustom && (
            <span className="text-orange-600">
              {efMetadata.efValue} {efMetadata.efUnit}
            </span>
          )}
          {efMetadata.efSource !== "CUSTOM" && efMetadata.efYear && (
            <>
              <span className="text-gray-300">·</span>
              <span>{efMetadata.efYear}</span>
            </>
          )}
          {efMetadata.efSource !== "CUSTOM" && efMetadata.efDatasetVersion && (
            <>
              <span className="text-gray-300">·</span>
              <span>v{efMetadata.efDatasetVersion}</span>
            </>
          )}
        </div>

        {/* Formula line */}
        <div className="overflow-x-auto whitespace-nowrap px-3 pb-1.5 pt-1 font-mono text-[11px] text-gray-600">
          {formula}
        </div>

        {/* Citation */}
        {efMetadata.efCitation && efMetadata.efSource !== "CUSTOM" && (
          <div className="px-3 pb-1.5 text-[10px] text-gray-400">
            <span className="font-medium text-gray-500">Citation:</span> {efMetadata.efCitation}
          </div>
        )}

        {/* Edge case banners */}
        {isNoData && (
          <div className="px-3 pb-1.5">
            <div className="flex items-center gap-1.5 rounded border border-yellow-200 bg-yellow-50 px-2 py-1 text-[10px] text-yellow-700">
              No emission factor available. Result defaults to zero.
            </div>
          </div>
        )}

        {isCustom && efMetadata.customOverrideJustification && (
          <div className="px-3 pb-1.5 text-[10px] text-gray-500">
            <span className="font-medium text-orange-600">Justification:</span>{" "}
            {efMetadata.customOverrideJustification}
          </div>
        )}

        {efMetadata.highUncertainty && (
          <div className="px-3 pb-1.5">
            <div className="flex items-center gap-1.5 rounded border border-yellow-200 bg-yellow-50 px-2 py-1 text-[10px] text-yellow-700">
              ⚠ High uncertainty — proxy or estimated factor used.
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="border border-[#007a5a]/20 rounded-lg overflow-hidden bg-white shadow-sm">
      <div className="bg-[#007a5a] px-4 py-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-white/80 uppercase tracking-wide">
            Calculated Emissions
          </span>
          <div className="flex-shrink-0">
            {isNoData ? (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/20 text-white font-medium leading-none">
                No Data
              </span>
            ) : isCustom ? (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-orange-200 text-orange-800 font-medium leading-none">
                Custom EF
              </span>
            ) : hasEf ? (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/20 text-white font-medium leading-none">
                EF Loaded
              </span>
            ) : (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-yellow-200 text-yellow-800 font-medium leading-none">
                No EF
              </span>
            )}
          </div>
        </div>
        <div className="mt-1 text-2xl font-bold text-white">{displayResult}</div>
      </div>

      <div className="flex items-center gap-2 px-4 pt-3 text-xs text-gray-500">
        {activeEfLabel && (
          <>
            <span className="font-medium text-gray-700">{activeEfLabel}</span>
            <span className="text-gray-300">·</span>
          </>
        )}
        {hasEf && (
          <span title={`${efMetadata.efValue} ${efMetadata.efUnit}`}>
            {efMetadata.efValue} {efMetadata.efUnit}
          </span>
        )}
        {isCustom && (
          <span className="text-orange-600">
            {efMetadata.efValue} {efMetadata.efUnit}
          </span>
        )}
        {efMetadata.efSource !== "CUSTOM" && efMetadata.efYear && (
          <>
            <span className="text-gray-300">·</span>
            <span>{efMetadata.efYear}</span>
          </>
        )}
        {efMetadata.efSource !== "CUSTOM" && efMetadata.efDatasetVersion && (
          <>
            <span className="text-gray-300">·</span>
            <span>v{efMetadata.efDatasetVersion}</span>
          </>
        )}
      </div>

      <div className="overflow-x-auto whitespace-nowrap px-4 pb-3 pt-2 font-mono text-xs text-gray-600">
        {formula}
      </div>

      {efMetadata.efCitation && efMetadata.efSource !== "CUSTOM" && (
        <div className="px-4 pb-3 text-xs text-gray-500">
          <span className="font-medium text-gray-600">Citation:</span> {efMetadata.efCitation}
        </div>
      )}

      {isNoData && (
        <div className="px-4 pb-3">
          <div className="flex items-center gap-2 rounded border border-yellow-200 bg-yellow-50 px-2.5 py-1.5 text-xs text-yellow-700">
            No emission factor available. Result defaults to zero.
          </div>
        </div>
      )}

      {isCustom && efMetadata.customOverrideJustification && (
        <div className="px-4 pb-3 text-xs text-gray-500">
          <span className="font-medium text-orange-600">Justification:</span>{" "}
          {efMetadata.customOverrideJustification}
        </div>
      )}

      {efMetadata.highUncertainty && (
        <div className="px-4 pb-3">
          <div className="flex items-center gap-2 rounded border border-yellow-200 bg-yellow-50 px-2.5 py-1.5 text-xs text-yellow-700">
            ⚠ High uncertainty — proxy or estimated factor used.
          </div>
        </div>
      )}

      {hasInputs && (
        <>
          <div className="border-t border-gray-100 px-4 py-3">
            <span className="text-xs font-medium uppercase tracking-wide text-gray-600">
              Inputs
            </span>
            <div className="mt-1 grid grid-cols-2 gap-x-4 gap-y-1">
              {Object.entries(inputs).map(([key, input]) => (
                <div key={key} className="flex justify-between text-xs">
                  <span className="text-gray-500">{input.label}</span>
                  <span className="font-mono text-black">
                    {input.value}
                    {input.unit ? ` ${input.unit}` : ""}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-gray-100 px-4 py-3">
            <span className="text-xs font-medium text-gray-600">Result</span>
            <span className="font-mono text-sm font-semibold text-[#007a5a]">
              {displayResult}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
