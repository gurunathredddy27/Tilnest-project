"use client";

import type { AgriculturalTier, Tier4Category, AnimalType, AmendmentType, ClimateRegion, ManureSystem, LandUseType } from "@/lib/ghg/agricultural-emissions";
import { ANIMAL_LABELS, MANURE_SYSTEM_LABELS, AMENDMENT_LABELS, LAND_USE_LABELS } from "@/lib/ghg/agricultural-emissions";
import type { EfMetadata } from "@/lib/ghg/ef-metadata";
import EmissionFactorBlock from "../../shared/EmissionFactorBlock";
import LiveCalcPreview from "../../shared/LiveCalcPreview";
import GatewayFooter from "../../shared/GatewayFooter";

const n = (v: any) => Number(v);

type Props = {
  tier: AgriculturalTier | "";
  saving: boolean;
  efMetadata: EfMetadata;
  onEfMetadataChange: (meta: EfMetadata) => void;
  onSaveDraft: () => void;
  previewResult: any;
  formula: string;
  tier1Props?: {
    activityDate: string; onActivityDateChange: (v: string) => void;
    measuredCO2e: number; onMeasuredCO2eChange: (v: number) => void;
    evidenceUrl: string; onEvidenceUrlChange: (v: string) => void;
  };
  tier2LivestockProps?: {
    animalType: AnimalType; onAnimalTypeChange: (v: AnimalType) => void;
    headCount: number; onHeadCountChange: (v: number) => void;
    climateRegion: ClimateRegion; onClimateRegionChange: (v: ClimateRegion) => void;
    manureSystem: ManureSystem; onManureSystemChange: (v: ManureSystem) => void;
  };
  tier2CropProps?: {
    amendmentType: AmendmentType; onAmendmentTypeChange: (v: AmendmentType) => void;
    appliedMassKg: number; onAppliedMassKgChange: (v: number) => void;
    nitrogenFraction: number; onNitrogenFractionChange: (v: number) => void;
  };
  tier3Props?: {
    landUseType: LandUseType; onLandUseTypeChange: (v: LandUseType) => void;
    hectares: number; onHectaresChange: (v: number) => void;
    climateRegion: ClimateRegion; onClimateRegionChange: (v: ClimateRegion) => void;
  };
  tier4Props?: {
    spendAmount: number; onSpendAmountChange: (v: number) => void;
    currency: string; onCurrencyChange: (v: string) => void;
    category: Tier4Category; onCategoryChange: (v: Tier4Category) => void;
    animalType: AnimalType; onAnimalTypeChange: (v: AnimalType) => void;
    amendmentType: AmendmentType; onAmendmentTypeChange: (v: AmendmentType) => void;
    climateRegion: ClimateRegion; onClimateRegionChange: (v: ClimateRegion) => void;
    manureSystem: ManureSystem; onManureSystemChange: (v: ManureSystem) => void;
  };
  monthsActive: number;
  onBack: () => void;
  onSave: () => void;
};

const ANIMAL_OPTIONS = Object.entries(ANIMAL_LABELS).map(([k, v]) => ({ value: k, label: v }));
const MANURE_OPTIONS = Object.entries(MANURE_SYSTEM_LABELS).map(([k, v]) => ({ value: k, label: v }));
const AMENDMENT_OPTIONS = Object.entries(AMENDMENT_LABELS).map(([k, v]) => ({ value: k, label: v }));
const LAND_USE_OPTIONS = Object.entries(LAND_USE_LABELS).map(([k, v]) => ({ value: k, label: v }));

export default function EntryStep({
  tier, saving, efMetadata, onEfMetadataChange, onSaveDraft,
  previewResult, formula,
  tier1Props, tier2LivestockProps, tier2CropProps, tier3Props, tier4Props,
  monthsActive, onBack, onSave,
}: Props) {
  const isNitrogen = tier2CropProps?.amendmentType === "SYNTHETIC_NITROGEN" || tier2CropProps?.amendmentType === "ORGANIC_MANURE";
  const tierLabel = tier.replace(/_/g, " ");
  const engineResult = previewResult?.scope1CO2e ?? 0;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col min-h-0">
      <div className="flex-1 overflow-y-auto min-h-0 space-y-5 pb-3">
        <button onClick={onBack} className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1 mb-2">← Back</button>

        <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#0f2f4a]">Agricultural Emissions — {tierLabel}</h2>
            <span className="rounded bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">Scope 1</span>
          </div>

          {tier === "TIER_4" && (
            <div className="mb-4 rounded-lg border border-red-300 bg-red-50 p-3">
              <p className="text-sm font-medium text-red-700">WARNING: Using financial data for Scope 1 Direct Emissions does not meet standard GHG Protocol compliance. Use only for internal screening.</p>
            </div>
          )}

          {tier === "TIER_4" && tier4Props && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Category</label>
                  <select value={tier4Props.category} onChange={(e) => tier4Props.onCategoryChange(e.target.value as Tier4Category)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                    <option value="LIVESTOCK">Livestock</option>
                    <option value="FERTILIZER">Fertilizer / Amendment</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Currency</label>
                  <select value={tier4Props.currency} onChange={(e) => tier4Props.onCurrencyChange(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                    <option>USD</option><option>EUR</option><option>GBP</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Spend Amount</label>
                <input type="number" step="0.01" value={tier4Props.spendAmount} onChange={(e) => tier4Props.onSpendAmountChange(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
              </div>
              {tier4Props.category === "LIVESTOCK" && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Animal Type</label>
                    <select value={tier4Props.animalType} onChange={(e) => tier4Props.onAnimalTypeChange(e.target.value as AnimalType)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                      {ANIMAL_OPTIONS.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Climate Region</label>
                    <select value={tier4Props.climateRegion} onChange={(e) => tier4Props.onClimateRegionChange(e.target.value as ClimateRegion)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                      <option value="TEMPERATE">Temperate</option>
                      <option value="TROPICAL">Tropical</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Manure System</label>
                    <select value={tier4Props.manureSystem} onChange={(e) => tier4Props.onManureSystemChange(e.target.value as ManureSystem)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                      {MANURE_OPTIONS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                    </select>
                  </div>
                </div>
              )}
              {tier4Props.category === "FERTILIZER" && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Amendment Type</label>
                  <select value={tier4Props.amendmentType} onChange={(e) => tier4Props.onAmendmentTypeChange(e.target.value as AmendmentType)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                    {AMENDMENT_OPTIONS.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
                  </select>
                </div>
              )}
            </div>
          )}

          {tier === "TIER_1" && tier1Props && (
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Activity Date</label>
                <input type="date" value={tier1Props.activityDate} onChange={(e) => tier1Props.onActivityDateChange(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Measured CO₂e (tCO₂e)</label>
                <input type="number" step="0.01" value={tier1Props.measuredCO2e} onChange={(e) => tier1Props.onMeasuredCO2eChange(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Evidence URL</label>
                <input type="url" value={tier1Props.evidenceUrl} onChange={(e) => tier1Props.onEvidenceUrlChange(e.target.value)} placeholder="https://..." className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
              </div>
            </div>
          )}

          {tier === "TIER_2_LIVESTOCK" && tier2LivestockProps && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Animal Type</label>
                  <select value={tier2LivestockProps.animalType} onChange={(e) => tier2LivestockProps.onAnimalTypeChange(e.target.value as AnimalType)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                    {ANIMAL_OPTIONS.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Head Count</label>
                  <input type="number" min={0} value={tier2LivestockProps.headCount} onChange={(e) => tier2LivestockProps.onHeadCountChange(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Climate Region</label>
                  <select value={tier2LivestockProps.climateRegion} onChange={(e) => tier2LivestockProps.onClimateRegionChange(e.target.value as ClimateRegion)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                    <option value="TEMPERATE">Temperate</option>
                    <option value="TROPICAL">Tropical</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Manure Management System</label>
                  <select value={tier2LivestockProps.manureSystem} onChange={(e) => tier2LivestockProps.onManureSystemChange(e.target.value as ManureSystem)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                    {MANURE_OPTIONS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                  </select>
                </div>
              </div>
            </div>
          )}

          {tier === "TIER_2_CROP" && tier2CropProps && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Amendment Type</label>
                  <select value={tier2CropProps.amendmentType} onChange={(e) => tier2CropProps.onAmendmentTypeChange(e.target.value as AmendmentType)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                    {AMENDMENT_OPTIONS.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Applied Mass (kg)</label>
                  <input type="number" step="0.1" value={tier2CropProps.appliedMassKg} onChange={(e) => tier2CropProps.onAppliedMassKgChange(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                </div>
              </div>
              {isNitrogen && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Nitrogen Fraction (%)</label>
                  <input type="number" min={0} max={100} step={0.1} value={tier2CropProps.nitrogenFraction} onChange={(e) => tier2CropProps.onNitrogenFractionChange(n(e.target.value))} placeholder="e.g. 46 for synthetic N" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                </div>
              )}
            </div>
          )}

          {tier === "TIER_3" && tier3Props && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Land Use Type</label>
                  <select value={tier3Props.landUseType} onChange={(e) => tier3Props.onLandUseTypeChange(e.target.value as LandUseType)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                    {LAND_USE_OPTIONS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Hectares</label>
                  <input type="number" step="0.1" value={tier3Props.hectares} onChange={(e) => tier3Props.onHectaresChange(n(e.target.value))} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600" />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Climate Region</label>
                <select value={tier3Props.climateRegion} onChange={(e) => tier3Props.onClimateRegionChange(e.target.value as ClimateRegion)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600">
                  <option value="TEMPERATE">Temperate</option>
                  <option value="TROPICAL">Tropical</option>
                </select>
              </div>
            </div>
          )}

          <div className="mt-6 space-y-4">
            <EmissionFactorBlock category="MATERIAL" value={efMetadata} onChange={onEfMetadataChange} />
          </div>
        </div>
      </div>

      {/* Pinned bottom: preview + footer */}
      <div className="flex-shrink-0 border-t border-gray-200 bg-[#f7fafc] pt-3 pb-1">
        <LiveCalcPreview
          compact
          efMetadata={efMetadata}
          inputs={(() => {
            const map: Record<string, { label: string; value: string | number; unit?: string }> = {};
            map.months = { label: "Months Active", value: n(monthsActive) };
            if (tier === "TIER_1" && tier1Props) map.measured = { label: "Measured CO₂e", value: tier1Props.measuredCO2e, unit: "tCO₂e" };
            if (tier === "TIER_2_LIVESTOCK" && tier2LivestockProps) {
              map.animal = { label: "Animal", value: ANIMAL_LABELS[tier2LivestockProps.animalType] || tier2LivestockProps.animalType };
              map.heads = { label: "Head Count", value: tier2LivestockProps.headCount };
              map.climate = { label: "Climate", value: tier2LivestockProps.climateRegion };
              map.manure = { label: "Manure System", value: MANURE_SYSTEM_LABELS[tier2LivestockProps.manureSystem] || tier2LivestockProps.manureSystem };
            }
            if (tier === "TIER_2_CROP" && tier2CropProps) {
              map.amendment = { label: "Amendment", value: AMENDMENT_LABELS[tier2CropProps.amendmentType] || tier2CropProps.amendmentType };
              map.mass = { label: "Applied Mass", value: tier2CropProps.appliedMassKg, unit: "kg" };
              map.nitrogen = { label: "N Fraction", value: tier2CropProps.nitrogenFraction, unit: "%" };
            }
            if (tier === "TIER_3" && tier3Props) {
              map.land = { label: "Land Use", value: LAND_USE_LABELS[tier3Props.landUseType] || tier3Props.landUseType };
              map.hectares = { label: "Hectares", value: tier3Props.hectares };
              map.climate = { label: "Climate", value: tier3Props.climateRegion };
            }
            if (tier === "TIER_4" && tier4Props) {
              map.spend = { label: "Spend", value: tier4Props.spendAmount, unit: tier4Props.currency };
              map.category = { label: "Category", value: tier4Props.category };
            }
            return map;
          })()}
          formula={formula}
          result={engineResult}
        />
        <GatewayFooter
          onCancel={onBack}
          onSaveDraft={onSaveDraft}
          onSave={onSave}
          saving={saving}
        />
      </div>
    </div>
  );
}
