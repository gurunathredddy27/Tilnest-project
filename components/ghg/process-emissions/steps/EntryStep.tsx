"use client";

import type { ProcessTier, GasType, MassUnit, GwpVersion } from "@/lib/ghg/process-emissions";
import type { EfMetadata } from "@/lib/ghg/ef-metadata";
import type { EFCategory } from "@/scripts/ef-parsers/types";
import LiveCalcPreview from "@/components/ghg/shared/LiveCalcPreview";
import GatewayFooter from "@/components/ghg/shared/GatewayFooter";
import EmissionFactorBlock from "@/components/ghg/shared/EmissionFactorBlock";
import Tier1Form from "./Tier1Form";
import Tier2Form from "./Tier2Form";
import Tier3Form from "./Tier3Form";
import Tier4Form from "./Tier4Form";

type Props = {
  tier: ProcessTier | "";
  sector?: string;
  saving: boolean;
  efMetadata: EfMetadata;
  onEfMetadataChange: (v: EfMetadata) => void;
  previewResult: any;
  formula: string;
  tier1Props?: {
    gasType: GasType; onGasTypeChange: (v: GasType) => void;
    measuredMass: number; onMeasuredMassChange: (v: number) => void;
    massUnit: MassUnit; onMassUnitChange: (v: MassUnit) => void;
    gwpVersion: GwpVersion; onGwpVersionChange: (v: GwpVersion) => void;
  };
  tier2Props?: {
    materialType: string; onMaterialTypeChange: (v: string) => void;
    inputWeightKg: number; onInputWeightKgChange: (v: number) => void;
    purityFraction: number; onPurityFractionChange: (v: number) => void;
    fractionReacted: number; onFractionReactedChange: (v: number) => void;
    gasType: GasType; onGasTypeChange: (v: GasType) => void;
    hasAbatement: boolean; onHasAbatementChange: (v: boolean) => void;
    abatementEfficiency: number; onAbatementEfficiencyChange: (v: number) => void;
  };
  tier3Props?: {
    productType: string; onProductTypeChange: (v: string) => void;
    outputWeightKg: number; onOutputWeightKgChange: (v: number) => void;
    gasType: GasType; onGasTypeChange: (v: GasType) => void;
    hasAbatement: boolean; onHasAbatementChange: (v: boolean) => void;
    abatementEfficiency: number; onAbatementEfficiencyChange: (v: number) => void;
  };
  tier4Props?: {
    materialType: string; onMaterialTypeChange: (v: string) => void;
    financialSpend: number; onFinancialSpendChange: (v: number) => void;
    currency: string; onCurrencyChange: (v: string) => void;
    gasType: GasType; onGasTypeChange: (v: GasType) => void;
    hasAbatement: boolean; onHasAbatementChange: (v: boolean) => void;
    abatementEfficiency: number; onAbatementEfficiencyChange: (v: number) => void;
  };
  onSaveDraft?: () => void;
  onBack: () => void;
  onSave: () => void;
};

export default function EntryStep({
  tier, sector, saving, efMetadata, onEfMetadataChange,
  previewResult, formula,
  tier1Props, tier2Props, tier3Props, tier4Props,
  onSaveDraft, onBack, onSave,
}: Props) {
  const tierLabel = tier.replace("_", " ");
  const engineResult = previewResult?.scope1CO2e ?? 0;
  const efCategory: EFCategory = tier === "TIER_3" ? "INDUSTRIAL_PROCESS" : "GWP";

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col min-h-0">
      <div className="flex-1 overflow-y-auto min-h-0 space-y-5 pb-3">
        <button onClick={onBack} className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1 mb-2">← Back</button>

        <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#0f2f4a]">
              Process Emissions — {tierLabel}
            </h2>
            <span className="rounded bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">Scope 1</span>
          </div>

          {tier === "TIER_1" && tier1Props && (
            <Tier1Form
              gasType={tier1Props.gasType}
              onGasTypeChange={tier1Props.onGasTypeChange}
              measuredMass={tier1Props.measuredMass}
              onMeasuredMassChange={tier1Props.onMeasuredMassChange}
              massUnit={tier1Props.massUnit}
              onMassUnitChange={tier1Props.onMassUnitChange}
              gwpVersion={tier1Props.gwpVersion}
              onGwpVersionChange={tier1Props.onGwpVersionChange}
            />
          )}

          {tier === "TIER_2" && tier2Props && (
            <Tier2Form
              materialType={tier2Props.materialType}
              onMaterialTypeChange={tier2Props.onMaterialTypeChange}
              inputWeightKg={tier2Props.inputWeightKg}
              onInputWeightKgChange={tier2Props.onInputWeightKgChange}
              purityFraction={tier2Props.purityFraction}
              onPurityFractionChange={tier2Props.onPurityFractionChange}
              fractionReacted={tier2Props.fractionReacted}
              onFractionReactedChange={tier2Props.onFractionReactedChange}
              gasType={tier2Props.gasType}
              onGasTypeChange={tier2Props.onGasTypeChange}
              hasAbatement={tier2Props.hasAbatement}
              onHasAbatementChange={tier2Props.onHasAbatementChange}
              abatementEfficiency={tier2Props.abatementEfficiency}
              onAbatementEfficiencyChange={tier2Props.onAbatementEfficiencyChange}
            />
          )}

          {tier === "TIER_3" && tier3Props && (
            <Tier3Form
              productType={tier3Props.productType}
              onProductTypeChange={tier3Props.onProductTypeChange}
              outputWeightKg={tier3Props.outputWeightKg}
              onOutputWeightKgChange={tier3Props.onOutputWeightKgChange}
              gasType={tier3Props.gasType}
              onGasTypeChange={tier3Props.onGasTypeChange}
              hasAbatement={tier3Props.hasAbatement}
              onHasAbatementChange={tier3Props.onHasAbatementChange}
              abatementEfficiency={tier3Props.abatementEfficiency}
              onAbatementEfficiencyChange={tier3Props.onAbatementEfficiencyChange}
            />
          )}

          {tier === "TIER_4" && tier4Props && (
            <Tier4Form
              materialType={tier4Props.materialType}
              onMaterialTypeChange={tier4Props.onMaterialTypeChange}
              financialSpend={tier4Props.financialSpend}
              onFinancialSpendChange={tier4Props.onFinancialSpendChange}
              currency={tier4Props.currency}
              onCurrencyChange={tier4Props.onCurrencyChange}
              gasType={tier4Props.gasType}
              onGasTypeChange={tier4Props.onGasTypeChange}
              hasAbatement={tier4Props.hasAbatement}
              onHasAbatementChange={tier4Props.onHasAbatementChange}
              abatementEfficiency={tier4Props.abatementEfficiency}
              onAbatementEfficiencyChange={tier4Props.onAbatementEfficiencyChange}
            />
          )}

          <div className="mt-4">
            <EmissionFactorBlock
              category={efCategory}
              subcategory={tier === "TIER_3" ? sector : undefined}
              value={efMetadata}
              onChange={onEfMetadataChange}
            />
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
            map.months = { label: "Months Active", value: previewResult?.monthsActive ?? 12 };
            if (tier === "TIER_1" && tier1Props) {
              map.gas = { label: "Gas Type", value: tier1Props.gasType };
              map.mass = { label: "Measured Mass", value: tier1Props.measuredMass, unit: tier1Props.massUnit };
              map.gwp = { label: "GWP Version", value: tier1Props.gwpVersion };
            }
            if (tier === "TIER_2" && tier2Props) {
              map.material = { label: "Material", value: tier2Props.materialType || "—" };
              map.inputKg = { label: "Input Weight", value: tier2Props.inputWeightKg, unit: "kg" };
              map.purity = { label: "Purity", value: tier2Props.purityFraction };
              map.fraction = { label: "Fraction Reacted", value: tier2Props.fractionReacted };
              map.gas = { label: "Gas Type", value: tier2Props.gasType };
              if (tier2Props.hasAbatement) map.abatement = { label: "Abatement", value: `${(tier2Props.abatementEfficiency * 100).toFixed(0)}%` };
            }
            if (tier === "TIER_3" && tier3Props) {
              map.product = { label: "Product", value: tier3Props.productType || "—" };
              map.outputKg = { label: "Output Weight", value: tier3Props.outputWeightKg, unit: "kg" };
              map.gas = { label: "Gas Type", value: tier3Props.gasType };
              if (tier3Props.hasAbatement) map.abatement = { label: "Abatement", value: `${(tier3Props.abatementEfficiency * 100).toFixed(0)}%` };
            }
            if (tier === "TIER_4" && tier4Props) {
              map.material = { label: "Material", value: tier4Props.materialType || "—" };
              map.spend = { label: "Spend", value: tier4Props.financialSpend, unit: tier4Props.currency };
              map.gas = { label: "Gas Type", value: tier4Props.gasType };
              if (tier4Props.hasAbatement) map.abatement = { label: "Abatement", value: `${(tier4Props.abatementEfficiency * 100).toFixed(0)}%` };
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
          saveLabel="Calculate & Save"
        />
      </div>
    </div>
  );
}
