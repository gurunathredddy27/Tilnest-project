"use client";

import { useMemo, useCallback } from "react";
import type {
  TransitionRisk,
  RiskQuantification,
  PerilImpact,
  MappedOpportunity,
  FinancialModelerRow,
  ReadinessStatus,
  TransitionRiskRegisterRow,
  PhysicalRiskRegisterRow,
  OpportunityRegisterRow,
} from "@/lib/ghg/scenario-analysis/types";
import {
  useHazardTypes,
  useFrameworkTagMap,
  usePhysicalFrameworkTags,
  useHazardCategoryMap,
} from "@/lib/ghg/scenario-analysis/useLciData";
import AssetExposureRibbon from "./AssetExposureRibbon";
import TransitionRiskRegister from "./TransitionRiskRegister";
import PhysicalRiskRegister from "./PhysicalRiskRegister";
import OpportunitiesRegister from "./OpportunitiesRegister";

type Props = {
  materialRisks: TransitionRisk[];
  quantifications: RiskQuantification[];
  perilImpacts: PerilImpact[];
  totalClimateImpact: number;
  opportunityMappings: MappedOpportunity[];
  financialRows: FinancialModelerRow[];
  readinessMap: Record<string, ReadinessStatus>;
  onReadinessChange: (opportunityId: string, status: ReadinessStatus) => void;
};

const HORIZON_WEIGHTS: Record<string, number> = { SHORT: 0.4, MEDIUM: 0.35, LONG: 0.25 };

function computeHeatLevel(amount: number, totalExposure: number): "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" {
  if (totalExposure === 0) return "LOW";
  const ratio = amount / totalExposure;
  if (ratio > 0.3) return "CRITICAL";
  if (ratio > 0.15) return "HIGH";
  if (ratio > 0.05) return "MEDIUM";
  return "LOW";
}

function computePhysicalHeat(impact: number, totalImpact: number): "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" {
  if (totalImpact === 0) return "LOW";
  const ratio = impact / totalImpact;
  if (ratio > 0.25) return "CRITICAL";
  if (ratio > 0.15) return "HIGH";
  if (ratio > 0.08) return "MEDIUM";
  return "LOW";
}

function computeImpactAmount(q: RiskQuantification): number {
  let total = 0;
  (["SHORT", "MEDIUM", "LONG"] as const).forEach((h) => {
    const Hz = q.horizons[h];
    if (!Hz) return;
    const weight = HORIZON_WEIGHTS[h];
    let amount = 0;
    if (Hz.impactMode === "EXACT" && Hz.exactAmount !== "") amount = Number(Hz.exactAmount);
    else if (Hz.impactMode === "RANGE" && Hz.minAmount !== "" && Hz.maxAmount !== "") amount = (Number(Hz.minAmount) + Number(Hz.maxAmount)) / 2;
    total += amount * weight;
  });
  return total;
}

function computeLikelihood(q: RiskQuantification): string {
  const Hz = q.horizons.SHORT || q.horizons.MEDIUM || q.horizons.LONG;
  return Hz?.likelihood?.replace(/_/g, " ") || "N/A";
}

export default function RisksOpportunitiesSummary({
  materialRisks,
  quantifications,
  perilImpacts,
  totalClimateImpact,
  opportunityMappings,
  financialRows,
  readinessMap,
  onReadinessChange,
}: Props) {
  const { data: HAZARD_TYPES } = useHazardTypes();
  const { data: FRAMEWORK_TAG_MAP } = useFrameworkTagMap();
  const { data: PHYSICAL_RISK_FRAMEWORK_TAGS } = usePhysicalFrameworkTags();
  const { data: HAZARD_CATEGORY_MAP } = useHazardCategoryMap();

  const quantMap = useMemo(() => {
    const map: Record<string, RiskQuantification> = {};
    quantifications.forEach((q) => { map[q.riskId] = q; });
    return map;
  }, [quantifications]);

  // Transition Risk Register rows
  const transRiskRows: TransitionRiskRegisterRow[] = useMemo(() => {
    return materialRisks
      .filter((r) => quantMap[r.riskId])
      .map((r) => {
        const q = quantMap[r.riskId];
        const impact = computeImpactAmount(q);
        const totalExposure = materialRisks.reduce((s, mr) => {
          const mq = quantMap[mr.riskId];
          return mq ? s + computeImpactAmount(mq) : s;
        }, 0);
        return {
          riskId: r.riskId,
          riskName: r.name,
          category: r.category,
          driver: r.description,
          timeHorizon: "Multi-horizon",
          likelihood: computeLikelihood(q),
          impactAmount: impact,
          heatLevel: computeHeatLevel(impact, totalExposure),
          frameworkTags: FRAMEWORK_TAG_MAP[r.riskId] || [],
        };
      });
  }, [materialRisks, quantMap]);

  // Physical Risk Register rows
  const physRiskRows: PhysicalRiskRegisterRow[] = useMemo(() => {
    return perilImpacts
      .filter((p) => p.financialImpact > 0)
      .map((p) => {
        const hazDef = HAZARD_TYPES.find((h) => h.id === p.hazardType);
        return {
          hazardType: p.hazardType,
          hazardLabel: hazDef?.label || p.hazardType,
          hazardCategory: (HAZARD_CATEGORY_MAP[p.hazardType] || "ACUTE") as "ACUTE" | "CHRONIC",
          driver: `${hazDef?.description || "Physical hazard"} — ${p.assetCount} asset(s) affected`,
          impactedAssets: p.assetCount,
          financialImpact: p.financialImpact,
          heatLevel: computePhysicalHeat(p.financialImpact, totalClimateImpact),
          frameworkTags: PHYSICAL_RISK_FRAMEWORK_TAGS[p.hazardType] || [],
        };
      });
  }, [perilImpacts, totalClimateImpact]);

  // Opportunities Register rows
  const oppRows: OpportunityRegisterRow[] = useMemo(() => {
    const finMap = new Map(financialRows.map((r) => [r.opportunityId, r]));
    return opportunityMappings
      .filter((m) => m.mappedRiskId && m.opportunityId)
      .map((m) => {
        const fin = finMap.get(m.opportunityId);
        const potentialValue = fin
          ? fin.implementationCapex + fin.short.opexSavings + fin.short.newRevenue + fin.medium.opexSavings + fin.medium.newRevenue + fin.long.opexSavings + fin.long.newRevenue
          : 0;
        return {
          opportunityId: m.opportunityId,
          opportunityName: m.opportunityName,
          category: m.category,
          potentialValue,
          readinessStatus: readinessMap[m.opportunityId] || "PLANNING",
          mappedRiskName: m.mappedRiskName,
        };
      });
  }, [opportunityMappings, financialRows, readinessMap]);

  // KPIs
  const physicalRiskAssets = useMemo(
    () => perilImpacts.reduce((s, p) => s + p.financialImpact, 0),
    [perilImpacts]
  );
  const transitionRiskAssets = useMemo(
    () => transRiskRows.reduce((s, r) => s + r.impactAmount, 0),
    [transRiskRows]
  );
  const climateOpportunities = useMemo(
    () => oppRows.reduce((s, r) => s + r.potentialValue, 0),
    [oppRows]
  );
  const maxPnlAdjustment = useMemo(
    () => -(physicalRiskAssets + transitionRiskAssets) + climateOpportunities,
    [physicalRiskAssets, transitionRiskAssets, climateOpportunities]
  );

  return (
    <div className="space-y-6">
      <AssetExposureRibbon
        physicalRiskAssets={physicalRiskAssets}
        transitionRiskAssets={transitionRiskAssets}
        climateOpportunities={climateOpportunities}
        maxPnlAdjustment={maxPnlAdjustment}
      />

      <TransitionRiskRegister rows={transRiskRows} />
      <PhysicalRiskRegister rows={physRiskRows} />
      <OpportunitiesRegister rows={oppRows} onStatusChange={onReadinessChange} />
    </div>
  );
}
