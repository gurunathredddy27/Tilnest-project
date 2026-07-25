"use client";

import type { CommutingTier, CommuteMode, WFHHeatingSource } from "@/lib/ghg/employee-commuting";
import type { EfMetadata } from "@/lib/ghg/ef-metadata";
import EmissionFactorBlock from "@/components/ghg/shared/EmissionFactorBlock";
import DataExceptions from "@/components/ghg/shared/DataExceptions";
import LiveCalcPreview from "@/components/ghg/shared/LiveCalcPreview";
import GatewayFooter from "@/components/ghg/shared/GatewayFooter";
import Tier1Form from "./Tier1Form";
import Tier2Form from "./Tier2Form";
import Tier3Form from "./Tier3Form";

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
  tier: CommutingTier | "";
  isFullyRemote: boolean;
  totalCompanyHeadcount: number;
  saving: boolean;
  employees: EmployeeData[];
  facilityRegion: string;
  assumedWFHPercentage: number;
  countryId: string;
  efMetadata: EfMetadata;
  previewResult: any;
  formula: string;
  onEfMetadataChange: (v: EfMetadata) => void;
  onAddEmployee: () => void;
  onRemoveEmployee: (id: number) => void;
  onUpdateEmployee: (id: number, field: string, value: any) => void;
  onRegionChange: (v: string) => void;
  onWFHPercentageChange: (v: number) => void;
  onCountryChange: (v: string) => void;
  onBack: () => void;
  onCancel: () => void;
  onSave: () => void;
  onSaveDraft?: () => void;
};

const n = (v: any) => Number(v);

export default function EntryStep({
  tier, isFullyRemote, totalCompanyHeadcount, saving,
  employees, facilityRegion, assumedWFHPercentage, countryId,
  efMetadata, previewResult, formula,
  onEfMetadataChange, onAddEmployee, onRemoveEmployee, onUpdateEmployee,
  onRegionChange, onWFHPercentageChange, onCountryChange,
  onBack, onCancel, onSave, onSaveDraft,
}: Props) {
  const tierLabel = tier.replace("_", " ");
  const canSave = tier === "TIER_1" ? employees.length > 0 && totalCompanyHeadcount > 0 : totalCompanyHeadcount > 0;
  const engineResult = (previewResult?.scope3CO2e ?? 0) * 1000;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col min-h-0">
      <div className="flex-1 overflow-y-auto min-h-0 space-y-4 pb-3">
        <button onClick={onBack} className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1 mb-2">← Back to tier selection</button>

        <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#0f2f4a]">
              Employee Commuting — {tierLabel}
            </h2>
            <span className="rounded bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">Scope 3, Cat 7</span>
          </div>

          {isFullyRemote && (
            <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50 p-3">
              <p className="text-sm text-blue-700">Fully remote workforce — WFH emissions will be calculated for all {totalCompanyHeadcount} employees with the EcoAct WFH Splitter. Commute emissions set to zero.</p>
            </div>
          )}

          {tier === "TIER_1" && (
            <Tier1Form
              employees={employees}
              isFullyRemote={isFullyRemote}
              totalCompanyHeadcount={totalCompanyHeadcount}
              onAddEmployee={onAddEmployee}
              onRemoveEmployee={onRemoveEmployee}
              onUpdateEmployee={onUpdateEmployee}
            />
          )}

          {tier === "TIER_2" && (
            <Tier2Form
              facilityRegion={facilityRegion}
              onRegionChange={onRegionChange}
              assumedWFHPercentage={assumedWFHPercentage}
              onWFHPercentageChange={onWFHPercentageChange}
            />
          )}

          {tier === "TIER_3" && (
            <Tier3Form
              countryId={countryId}
              onCountryChange={onCountryChange}
            />
          )}

          {tier !== "TIER_1" && isFullyRemote && (
            <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50 p-3">
              <p className="text-sm text-blue-700">Fully remote workforce — commuting emissions set to zero, WFH calculated for all {totalCompanyHeadcount} employees.</p>
            </div>
          )}

          <div className="mt-6 space-y-4">
            <EmissionFactorBlock category="GRID_EF" value={efMetadata} onChange={onEfMetadataChange} />
            <DataExceptions value={efMetadata} onChange={onEfMetadataChange} />
          </div>
        </div>
      </div>

      <div className="flex-shrink-0 border-t border-gray-200 bg-[#f7fafc] pt-3 pb-1">
        <LiveCalcPreview
          compact
          efMetadata={efMetadata}
          inputs={(() => {
            const map: Record<string, { label: string; value: string | number; unit?: string }> = {};
            map.headcount = { label: "Headcount", value: n(totalCompanyHeadcount) };
            if (tier === "TIER_1") map.responses = { label: "Survey Responses", value: employees.length };
            if (tier === "TIER_2") map.region = { label: "Region", value: facilityRegion };
            if (tier === "TIER_3") map.country = { label: "Country", value: countryId };
            return map;
          })()}
          formula={formula}
          result={engineResult}
        />
        <GatewayFooter
          onCancel={onCancel}
          onSaveDraft={onSaveDraft}
          onSave={onSave}
          saving={saving}
          disabled={!canSave}
        />
      </div>
    </div>
  );
}
