import type {
  StakeholderGroup,
  SurveyActivityRating,
  ImpactWeights,
  FinancialWeights,
  ActivityBaseline,
} from "../types";

function calcVulnerabilityWeight(iw?: ImpactWeights): number {
  if (!iw) return 1;
  return (iw.proximity + iw.dependency + iw.inabilityToRecover) / 3;
}

function calcFinancialWeight(fw?: FinancialWeights): number {
  if (!fw) return 1;
  return (fw.capitalExposure + fw.strategicInfluence + fw.businessDependency) / 3;
}

function weightedAverage(values: { score: number; weight: number }[]): number {
  const totalWeight = values.reduce((s, v) => s + v.weight, 0);
  if (totalWeight === 0) return 0;
  return values.reduce((s, v) => s + v.score * v.weight, 0) / totalWeight;
}

export function computeBaselines(
  activities: { id: string; label: string; segment: string }[],
  stakeholders: StakeholderGroup[],
  surveyResponses: { stakeholderGroupId: string; ratings: SurveyActivityRating[] }[]
): {
  activities: ActivityBaseline[];
  overallImpactScore: number;
  overallFinancialScore: number;
  respondentCount: number;
} {
  if (!activities.length || !surveyResponses.length) {
    return {
      activities: activities.map((a) => ({
        activityId: a.id,
        activityLabel: a.label,
        segment: a.segment as any,
        impactScale: 0,
        impactScope: 0,
        impactIrremediability: 0,
        financialStrategicRisk: 0,
        financialEnterpriseValue: 0,
        respondentCount: 0,
      })),
      overallImpactScore: 0,
      overallFinancialScore: 0,
      respondentCount: 0,
    };
  }

  const groupWeightMap = new Map<string, { impactWeight: number; financialWeight: number }>();
  for (const g of stakeholders) {
    groupWeightMap.set(g.id, {
      impactWeight: calcVulnerabilityWeight(g.impactWeights),
      financialWeight: calcFinancialWeight(g.financialWeights),
    });
  }

  const baselines: ActivityBaseline[] = activities.map((activity) => {
    const impactScale: { score: number; weight: number }[] = [];
    const impactScope: { score: number; weight: number }[] = [];
    const impactIrremediability: { score: number; weight: number }[] = [];
    const financialStrategicRisk: { score: number; weight: number }[] = [];
    const financialEnterpriseValue: { score: number; weight: number }[] = [];

    let respondentCount = 0;

    for (const response of surveyResponses) {
      const rating = response.ratings.find((r) => r.activityId === activity.id);
      if (!rating) continue;

      const weights = groupWeightMap.get(response.stakeholderGroupId);

      if (rating.impact) {
        const w = weights?.impactWeight ?? 1;
        impactScale.push({ score: rating.impact.scale, weight: w });
        impactScope.push({ score: rating.impact.scope, weight: w });
        impactIrremediability.push({ score: rating.impact.irremediability, weight: w });
      }

      if (rating.financial) {
        const w = weights?.financialWeight ?? 1;
        financialStrategicRisk.push({ score: rating.financial.strategicRisk, weight: w });
        financialEnterpriseValue.push({ score: rating.financial.enterpriseValue, weight: w });
      }

      respondentCount++;
    }

    return {
      activityId: activity.id,
      activityLabel: activity.label,
      segment: activity.segment as any,
      impactScale: Number(weightedAverage(impactScale).toFixed(2)),
      impactScope: Number(weightedAverage(impactScope).toFixed(2)),
      impactIrremediability: Number(weightedAverage(impactIrremediability).toFixed(2)),
      financialStrategicRisk: Number(weightedAverage(financialStrategicRisk).toFixed(2)),
      financialEnterpriseValue: Number(weightedAverage(financialEnterpriseValue).toFixed(2)),
      respondentCount,
    };
  });

  const impactScores = baselines
    .filter((b) => b.impactScale > 0 || b.impactScope > 0 || b.impactIrremediability > 0)
    .map((b) => (b.impactScale + b.impactScope + b.impactIrremediability) / 3);
  const overallImpactScore = impactScores.length
    ? Number((impactScores.reduce((s, v) => s + v, 0) / impactScores.length).toFixed(2))
    : 0;

  const financialScores = baselines
    .filter((b) => b.financialStrategicRisk > 0 || b.financialEnterpriseValue > 0)
    .map((b) => (b.financialStrategicRisk + b.financialEnterpriseValue) / 2);
  const overallFinancialScore = financialScores.length
    ? Number((financialScores.reduce((s, v) => s + v, 0) / financialScores.length).toFixed(2))
    : 0;

  return {
    activities: baselines,
    overallImpactScore,
    overallFinancialScore,
    respondentCount: surveyResponses.length,
  };
}
