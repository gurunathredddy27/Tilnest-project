import type { SSPScenarioDef, SSPFactorCategory } from "./types";

export const SSP_SCENARIOS: SSPScenarioDef[] = [
  {
    id: "SSP1-2.6",
    warmingClass: "<2°C",
    label: "SSP1-2.6 — Sustainable Development",
    description:
      "Aggressive global decarbonization. Net-zero grid by 2040, accelerated Montreal Protocol phase-down of HFCs, circular economy mandates, and rapid EV adoption. Global warming limited to 1.5–2°C above pre-industrial levels.",
    businessImplication:
      "Strongest policy and regulatory pressure. Companies face carbon pricing, mandatory disclosures, and stranded-asset risk for fossil infrastructure. Early movers gain competitive advantage.",
    color: "#10B981",
    annualReductionPct: 0.045,
    factors: [
      { category: "Utilities Electricity Grid", method: "NetZeroGrid2040" },
      { category: "Fuel Natural Gas", method: "GreenHydrogen2040" },
      { category: "Air Travel", method: "SAF50Blend2040" },
      { category: "Refrigerants", method: "MontrealAccelerated" },
      { category: "Company Vehicle", method: "EV80Fleet2035" },
      { category: "Waste", method: "CircularEconomyMandate" },
      { category: "Purchased Goods & Services", method: "SupplyChainSBTi2035" },
      { category: "Business Travel", method: "SAF50Blend2040" },
      { category: "Commuting", method: "RemoteFirst2030" },
      { category: "Upstream Transportation", method: "ElectricLogistics2040" },
    ],
  },
  {
    id: "SSP2-4.5",
    warmingClass: "2-3°C",
    label: "SSP2-4.5 — Middle of the Road",
    description:
      "Moderate policy action. Grid reaches 60% renewable by 2045, gradual HFC phase-down per current Kigali Amendment timelines, linear EV adoption, and incremental waste diversion improvements.",
    businessImplication:
      "Moderate regulatory tightening. Carbon markets expand but pricing remains below social cost of carbon. Supply chain sustainability requirements emerge slowly. Transition risk is manageable but non-zero.",
    color: "#3B82F6",
    annualReductionPct: 0.025,
    factors: [
      { category: "Utilities Electricity Grid", method: "ModerateRenewable2045" },
      { category: "Fuel Natural Gas", method: "NaturalGasBridge" },
      { category: "Air Travel", method: "SAF20Blend2045" },
      { category: "Refrigerants", method: "MontrealBaseline" },
      { category: "Company Vehicle", method: "EV50Fleet2040" },
      { category: "Waste", method: "GradualDiversion" },
      { category: "Purchased Goods & Services", method: "BaselineImprovement" },
      { category: "Business Travel", method: "SAF20Blend2045" },
      { category: "Commuting", method: "HybridTransition2035" },
      { category: "Upstream Transportation", method: "ModalShift2040" },
    ],
  },
  {
    id: "SSP3-7.0",
    warmingClass: "3-4°C",
    label: "SSP3-7.0 — Regional Rivalry",
    description:
      "Fragmented policy response. Grid remains >50% fossil through 2050, weak international coordination on HFCs, slow EV adoption in developing markets, and continued linear waste management.",
    businessImplication:
      "Physical climate risks dominate (extreme weather, supply chain disruptions). Regulatory divergence across jurisdictions creates compliance complexity. Stranded-asset risk for long-lived infrastructure.",
    color: "#F59E0B",
    annualReductionPct: 0.012,
    factors: [
      { category: "Utilities Electricity Grid", method: "FossilDominantGrid" },
      { category: "Fuel Natural Gas", method: "GasPersistence" },
      { category: "Air Travel", method: "SAF5Blend2050" },
      { category: "Refrigerants", method: "WeakCompliance" },
      { category: "Company Vehicle", method: "EV25Fleet2045" },
      { category: "Waste", method: "LinearEconomyPartial" },
      { category: "Purchased Goods & Services", method: "StatusQuoTrends" },
      { category: "Business Travel", method: "SAF5Blend2050" },
      { category: "Commuting", method: "BaselineCommuting" },
      { category: "Upstream Transportation", method: "DieselDominant" },
    ],
  },
  {
    id: "SSP5-8.5",
    warmingClass: ">4°C",
    label: "SSP5-8.5 — Fossil-Fueled Development",
    description:
      "No climate policy action. Grid remains >70% fossil through 2050, no HFC phase-down beyond Montreal Protocol baseline, ICE vehicles dominate, and waste continues on linear disposal pathway.",
    businessImplication:
      "Extreme physical risks and abrupt policy correction risk. Companies face sudden carbon taxes, stranded assets, and reputational damage. Insurance costs escalate. Worst-case transition scenario.",
    color: "#EF4444",
    annualReductionPct: 0.003,
    factors: [
      { category: "Utilities Electricity Grid", method: "FossilContinuation" },
      { category: "Fuel Natural Gas", method: "CoalContinuation" },
      { category: "Air Travel", method: "NoSAFAdoption" },
      { category: "Refrigerants", method: "MontrealBaselineOnly" },
      { category: "Company Vehicle", method: "ICEDominant2050" },
      { category: "Waste", method: "LinearEconomy" },
      { category: "Purchased Goods & Services", method: "IncreasedEmissions" },
      { category: "Business Travel", method: "NoSAFAdoption" },
      { category: "Commuting", method: "PrePandemicBaseline" },
      { category: "Upstream Transportation", method: "FossilFuelLogistics" },
    ],
  },
];

export const SSP_FACTOR_ROWS: readonly SSPFactorCategory[] = [
  "Utilities Electricity Grid",
  "Fuel Natural Gas",
  "Air Travel",
  "Refrigerants",
  "Company Vehicle",
  "Waste",
  "Purchased Goods & Services",
  "Business Travel",
  "Commuting",
  "Upstream Transportation",
] as const;

export const SSP_COLORS: Record<string, string> = Object.fromEntries(
  SSP_SCENARIOS.map((s) => [s.id, s.color])
);
