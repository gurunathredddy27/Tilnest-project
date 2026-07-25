"use client";

import { useMemo, useCallback, useState, useEffect } from "react";
import type {
  ScenarioConfig,
  TransitionRisk,
  RiskQuantification,
  MappedOpportunity,
  FinancialModelerRow,
  ScenarioAssumption,
  ExecutiveSummaryKPIs,
  AutoCalculatedKPIs,
  ScenarioFinancialImpact,
  NGFSScenarioId,
} from "@/lib/ghg/scenario-analysis/types";
import { NGFS_SCENARIOS } from "@/lib/ghg/scenario-analysis/constants";
import { useScenarioMatrix, useDefaultAssumptions } from "@/lib/ghg/scenario-analysis/useLciData";
import ExecutiveSummaryRibbon from "./ExecutiveSummaryRibbon";
import ScenarioMatrixPanel from "./ScenarioMatrixPanel";
import FinancialImpactByScenario from "./FinancialImpactByScenario";
import ScenarioAssumptionsGrid from "./ScenarioAssumptionsGrid";

type Props = {
  config: ScenarioConfig;
  materialRisks: TransitionRisk[];
  quantifications: RiskQuantification[];
  opportunityMappings: MappedOpportunity[];
  financialRows: FinancialModelerRow[];
  assumptions: ScenarioAssumption[];
  onAssumptionsChange: (assumptions: ScenarioAssumption[]) => void;
  company: string;
  financialYear: string;
};

const HORIZON_WEIGHTS: Record<string, number> = { SHORT: 0.4, MEDIUM: 0.35, LONG: 0.25 };

export default function ExecutiveSummary({
  config,
  materialRisks,
  quantifications,
  opportunityMappings,
  financialRows,
  assumptions,
  onAssumptionsChange,
  company,
  financialYear,
}: Props) {
  const { data: EXEC_SUMMARY_SCENARIO_MATRIX } = useScenarioMatrix();
  const { data: EXEC_SUMMARY_DEFAULT_ASSUMPTIONS } = useDefaultAssumptions();
  const quantMap = useMemo(() => {
    const map: Record<string, RiskQuantification> = {};
    quantifications.forEach((q) => { map[q.riskId] = q; });
    return map;
  }, [quantifications]);

  // Fetch auto-calculated metrics from Phase 2-5 engines
  const [autoKPIs, setAutoKPIs] = useState<AutoCalculatedKPIs | null>(null);
  const [autoLoading, setAutoLoading] = useState(false);

  useEffect(() => {
    if (!company) return;
    let cancelled = false;
    setAutoLoading(true);

    const fetchAutoKPIs = async () => {
      try {
        const [cvarRes, icaapRes, mcRes] = await Promise.allSettled([
          fetch(`/api/scenario-analysis/climate-var?company=${encodeURIComponent(company)}&financialYear=${encodeURIComponent(financialYear)}`),
          fetch(`/api/scenario-analysis/icaap?company=${encodeURIComponent(company)}&financialYear=${encodeURIComponent(financialYear)}&currentCapital=0`),
          fetch(`/api/scenario-analysis/monte-carlo?company=${encodeURIComponent(company)}&financialYear=${encodeURIComponent(financialYear)}&numRuns=5000`),
        ]);

        if (cancelled) return;

        let climateVaR = 0;
        let transitionVaR = 0;
        let physicalEAL = 0;
        if (cvarRes.status === "fulfilled") {
          const json = await cvarRes.value.json();
          if (json.success && json.cvaR) {
            const results = json.cvaR.results ?? [];
            climateVaR = results.reduce((sum: number, r: { totalClimateVaR: number }) => sum + r.totalClimateVaR, 0);
            physicalEAL = results.reduce((sum: number, r: { physicalEAL: number }) => sum + r.physicalEAL, 0);
            transitionVaR = climateVaR - physicalEAL;
          }
        }

        let icaapRatio = 0;
        let icaapCompliant = true;
        if (icaapRes.status === "fulfilled") {
          const json = await icaapRes.value.json();
          if (json.success && json.icaap) {
            icaapRatio = json.icaap.worstICAAPRatio ?? 0;
            icaapCompliant = json.icaap.results?.every((r: { compliant: boolean }) => r.compliant) ?? true;
          }
        }

        let mcP995VaR = 0;
        if (mcRes.status === "fulfilled") {
          const json = await mcRes.value.json();
          if (json.success && json.result) {
            mcP995VaR = json.result.cvaRPercentiles?.p99P5 ?? 0;
          }
        }

        if (!cancelled) {
          setAutoKPIs({ climateVaR, icaapRatio, icaapCompliant, mcP995VaR, physicalEAL, transitionVaR });
        }
      } catch {
        if (!cancelled) setAutoKPIs(null);
      } finally {
        if (!cancelled) setAutoLoading(false);
      }
    };

    fetchAutoKPIs();
    return () => { cancelled = true; };
  }, [company, financialYear]);

  // Compute manual KPIs from aggregated data
  const kpis: ExecutiveSummaryKPIs = useMemo(() => {
    let totalFootprint = 0;
    let carbonPriceExposure = 0;
    let strandedAssetRisk = 0;

    materialRisks.forEach((r) => {
      const q = quantMap[r.riskId];
      if (!q) return;

      const horizons = ["SHORT", "MEDIUM", "LONG"] as const;
      let riskTotal = 0;
      horizons.forEach((h) => {
        const Hz = q.horizons[h];
        if (!Hz) return;
        const weight = HORIZON_WEIGHTS[h];
        let amount = 0;
        if (Hz.impactMode === "EXACT" && Hz.exactAmount !== "") {
          amount = Number(Hz.exactAmount);
        } else if (Hz.impactMode === "RANGE" && Hz.minAmount !== "" && Hz.maxAmount !== "") {
          amount = (Number(Hz.minAmount) + Number(Hz.maxAmount)) / 2;
        }
        riskTotal += amount * weight;
      });

      totalFootprint += riskTotal;
      carbonPriceExposure += riskTotal * 0.15;

      if (r.category === "POLICY" || r.category === "TECHNOLOGY") {
        strandedAssetRisk += riskTotal * 0.3;
      }
    });

    const transitionOpportunity = financialRows.reduce(
      (sum, r) => sum + r.short.opexSavings + r.short.newRevenue + r.medium.opexSavings + r.medium.newRevenue + r.long.opexSavings + r.long.newRevenue,
      0
    );

    return {
      totalFootprint,
      strandedAssetRisk,
      carbonPriceExposure,
      transitionOpportunity,
      tfcdScenarioCount: config.selectedScenarios.length,
    };
  }, [materialRisks, quantMap, opportunityMappings, financialRows, config.selectedScenarios]);

  // Compute financial impact per scenario
  const allScenarioIds = NGFS_SCENARIOS.map((s) => s.id);
  const financialImpacts: ScenarioFinancialImpact[] = useMemo(() => {
    return EXEC_SUMMARY_SCENARIO_MATRIX.map((entry) => {
        const scenario = NGFS_SCENARIOS.find((s) => s.id === entry.scenarioId);
        const scenarioIndex = NGFS_SCENARIOS.findIndex((s) => s.id === entry.scenarioId);
        const multiplier = [1.2, 0.9, 1.0, 0.6, 0.4][scenarioIndex] || 1.0;

        let revenueUpside = 0;
        let revenueDownside = 0;
        materialRisks.forEach((r) => {
          const q = quantMap[r.riskId];
          if (!q) return;
          const horizons = ["SHORT", "MEDIUM", "LONG"] as const;
          let riskAmount = 0;
          horizons.forEach((h) => {
            const Hz = q.horizons[h];
            if (!Hz) return;
            const weight = HORIZON_WEIGHTS[h];
            let amount = 0;
            if (Hz.impactMode === "EXACT" && Hz.exactAmount !== "") amount = Number(Hz.exactAmount);
            else if (Hz.impactMode === "RANGE" && Hz.minAmount !== "" && Hz.maxAmount !== "") amount = (Number(Hz.minAmount) + Number(Hz.maxAmount)) / 2;
            riskAmount += amount * weight;
          });
          revenueDownside += riskAmount * multiplier;
        });

        const totalRevenue = financialRows.reduce(
          (sum, r) => sum + r.short.opexSavings + r.short.newRevenue + r.medium.opexSavings + r.medium.newRevenue + r.long.opexSavings + r.long.newRevenue,
          0
        );
        revenueUpside = totalRevenue * multiplier;
        const carbonCostExposure = kpis.carbonPriceExposure * multiplier;

        return {
          scenarioId: entry.scenarioId,
          label: scenario?.shortLabel || entry.scenarioId,
          color: scenario?.color || "#6B7280",
          revenueUpside,
          revenueDownside,
          carbonCostExposure,
        };
      });
  }, [materialRisks, quantMap, financialRows, kpis.carbonPriceExposure]);

  return (
    <div className="space-y-6">
      {/* KPI Ribbons: Manual + Auto-Calculated */}
      <ExecutiveSummaryRibbon kpis={kpis} autoKPIs={autoKPIs} />

      {/* Loading indicator for auto metrics */}
      {autoLoading && (
        <div className="text-[10px] text-gray-400 text-center -mt-2">
          Fetching engine-calculated metrics...
        </div>
      )}

      {/* Scenario Matrix + Financial Impact */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ScenarioMatrixPanel selectedScenarios={allScenarioIds} />
        <FinancialImpactByScenario impacts={financialImpacts} />
      </div>

      {/* Assumptions Grid */}
      <ScenarioAssumptionsGrid
        selectedScenarios={allScenarioIds}
        assumptions={assumptions}
        onAssumptionsChange={onAssumptionsChange}
      />
    </div>
  );
}
