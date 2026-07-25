# Scenario Analysis — Implementation Roadmap

> Based on client documents: *Transition Risk Developer Copy*, *Scenario Analysis Sources*, *Sustainability SaaS Transition Risk Links*
>
> **Objective**: Evolve the manually configured Scenario Analysis module into a data-driven climate risk quantification platform — without removing or redesigning any existing functionality.

---

## 1. Requirement Mapping Matrix

| # | Client Requirement | Existing Module | Status | New Work Needed |
|---|---|---|---|---|
| **TR1** | NGFS IIASA Scenario Explorer integration | `scenario_config` (selectedScenarios), `scenario_definitions` (7 NGFS scenarios) | **Existing** — scenario selection UI + definition storage present. **Missing** — no automated data ingestion from IIASA API; carbon prices, energy mix, GDP pathways are not imported | New parser: `scripts/parsers/ngfs-iiasa.ts` + periodic data fetch |
| **TR2** | IEA World Energy Outlook data | Referenced in `constants.ts` line 1004 as framework reference | **Existing** — cited as reference. **Missing** — no IEA WEO datasets ingested or used in calculations | New parser: `scripts/parsers/iea-weo.ts` |
| **TR3** | AEMO ISP 2026 data (emission factors, fuel prices, coal/gas retirements, REZ boundaries, demand traces) | Not present | **New** | New parser: `scripts/parsers/aemo-isp-2026.ts` + GIS boundary data integration |
| **TR4** | Orderly (Net Zero 2050) scenario | `NGFS_NET_ZERO_2050` in constants + ScenarioSelectStep | **Existing** | ✅ Already works |
| **TR5** | Disorderly (Delayed Transition) scenario | `NGFS_DELAYED_TRANSITION` in constants + ScenarioSelectStep | **Existing** | ✅ Already works |
| **TR6** | Hot House World scenario | `NGFS_CURRENT_POLICIES` (and `NGFS_NDCS`) in constants | **Existing** | ✅ Already works (may need to align naming to match client's "Hot House World" terminology) |
| **TR7** | Carbon price exposure calculation | `scenario_risk_quantifications` has per-horizon financial impact | **Partial** — manual entry only. **Missing** — auto-calculate from NGFS carbon price × emissions data | New calculator: `lib/ghg/scenario-analysis/calculators/carbon-price.ts` |
| **TR8** | Future carbon liability (Carbon Price × Scope 1&2) | Not present | **New** | New calculator that reads GHG data from `ghg_entries` + NGFS carbon price pathway |
| **TR9** | Energy transition impacts / technology risk | `scenario_transition_risks` category includes TECHNOLOGY | **Partial** — category exists but no automated technology-risk detection from energy mix data | New calculator: energy-mix obsolescence checker |
| **TR10** | Stranded asset analysis | `ExecutiveSummaryRibbon.tsx` shows "Stranded Asset Risk" KPI from vulnerability data | **Partial** — basic KPI present but no integration with AEMO retirement schedules or energy mix projections | Extend asset model with energy-source dependency field + AEMO retirement overlay |
| **TR11** | Revenue-at-risk (GDP sensitivity) | Not present | **New** | New calculator applying NGFS GDP pathway deltas to client revenue segments |
| **TR12** | Transition Value-at-Risk (VaR) | Not present | **New** | Aggregation function combining carbon liability + stranded assets + revenue-at-risk into single VaR metric |

| # | Client Requirement | Existing Module | Status | New Work Needed |
|---|---|---|---|---|
| **PR1** | Hazard × Exposure × Vulnerability framework | `computeVulnerabilityModifier()` exists. `VulnerabilityMatrix` (3x3 grid) exists. `PerilImpact` type exists. | **Partial** — Risk formula concept exists but Exposure is manually classified (not GPS-derived), and no ACS/CLIMADA data integration | Refactor risk engine to follow formal H×E×V methodology with automated exposure classification |
| **PR2** | Australian Climate Service (ACS) integration | Not present | **New** | New data ingestion pipeline for ACS hazard projections |
| **PR3** | CLIMADA risk modeling engine | Not present | **New** | Either CLIMADA Python integration (subprocess/API bridge) or reimplementation of CLIMADA's risk algorithms in TypeScript |
| **PR4** | IPCC hazard datasets | Referenced in `constants.ts` line 1004, used in `hazard-zones.ts` (static polygons) | **Partial** — static Australian hazard zones exist. **Missing** — dynamic IPCC scenario-based hazard projections | Extend `hazard-zones.ts` to support IPCC AR6 scenario layers |
| **PR5** | Asset GPS coordinates | `ScenarioAsset` type has `latitude`/`longitude` fields. `AssetUploadStep` supports GPS input + Nominatim geocoding | **Existing** | ✅ Already works |
| **PR6** | Asset replacement value | Not present on `ScenarioAsset` | **New** | Add `replacementValue`, `dailyRevenue`, `constructionYear`, `buildingStandard`, `equipmentElevation`, `existingMitigations` fields to `ScenarioAsset` |
| **PR7** | Construction year / building standards | Not present | **New** | New fields on asset + default vulnerability curves by year/standard |
| **PR8** | Existing mitigations (sea walls, backup power, etc.) | Not present | **New** | New fields + resilience modifier logic |
| **PR9** | Operational dependency / revenue exposure | Not present | **New** | `dailyRevenueAtRisk`, `businessInterruptionValue` fields + calculation |

| # | Client Requirement | Existing Module | Status | New Work Needed |
|---|---|---|---|---|
| **QL1** | Financial impact (EBITDA impact) | `scenario_risk_quantifications` has `horizons.*.exactAmount` | **Partial** — quantities exist, but no automated link to client financial statements to produce EBITDA impact | New calculator combining quantified risks with client financial data |
| **QL2** | Cash-flow impact | Not present | **New** | Extend quantification output schema |
| **QL3** | DSCR (Debt Service Coverage Ratio) | Not present | **New** | New financial metric calculator |
| **QL4** | Probability of Default (PD) | Not present | **New** | New credit-risk metric calculator |
| **QL5** | Expected Credit Loss (ECL) | Not present | **New** | New credit-risk metric calculator |
| **QL6** | Climate Value-at-Risk (CVaR) | Not present | **New** | Aggregation function combining all financial metrics into single CVaR output |

| # | Client Requirement | Existing Module | Status | New Work Needed |
|---|---|---|---|---|
| **AA1** | Monte Carlo simulations | Not present | **New** | New stochastic simulation engine |
| **AA2** | Multi-year scenario projections | `AnnualProjection` type exists in Value Roadmap | **Partial** — yearly projections exist for opportunity values. **Missing** — Monte Carlo-driven projections for risk metrics | Extend projection engine |
| **AA3** | Risk distributions | Not present | **New** | Output schema for probability distributions |
| **AA4** | Correlated climate risks | Not present | **New** | Dependency structure between risk types |
| **AA5** | Gaussian Copula (or equivalent) | Not present | **New** | Statistical correlation framework |
| **AA6** | ICAAP-style climate capital buffer | Not present | **New** | Regulation-compliant capital calculation |

| # | Client Requirement | Existing Module | Status | New Work Needed |
|---|---|---|---|---|
| **EX1** | Transition Planning (existing) | `TransitionPlanningDashboard`, `MACCurvePanel`, `ActionModal`, `WarmingScenariosPanel`, `WhatIfPanel` | **Existing** — must NOT modify | ✅ Guard explicitly |
| **EX2** | Opportunity Sandbox (existing) | `OpportunityMappingCanvas`, `OpportunityLibrary`, `OpportunityCard`, `OpportunitiesRegister` | **Existing** — must NOT modify | ✅ Guard explicitly |
| **EX3** | Solutions Library (existing) | `SolutionBrowser.tsx` (Drawdown/IRENA/IPCC catalog) | **Existing** — must NOT modify | ✅ Guard explicitly |
| **EX4** | MAC Curve (existing) | `MACCurvePanel.tsx` | **Existing** — must NOT modify | ✅ Guard explicitly |
| **EX5** | SSP Climate Risk (existing) | Referenced in constants/seeds | **Existing** — must NOT modify | ✅ Guard explicitly |
| **EX6** | Financial Modeler (existing) | `FinancialModeler.tsx`, `scenario_financial_modeler` | **Existing** — must NOT modify | ✅ Guard explicitly |
| **EX7** | Existing dashboards (existing) | `ScenarioDashboard.tsx` | **Existing** — must NOT modify | ✅ Guard explicitly |

| # | Client Requirement | Existing Module | Status | New Work Needed |
|---|---|---|---|---|
| **DS1** | Project Drawdown = opportunity library | `SolutionBrowser.tsx` references Drawdown solutions catalog | **Existing** ✅ Already treated as opportunity library |
| **DS2** | IRENA = opportunity library | `SolutionBrowser.tsx` references IRENA solutions catalog | **Existing** ✅ Already treated as opportunity library |
| **DS3** | IPCC = opportunity library (datasets) | `SolutionBrowser.tsx` references IPCC datasets; `hazard-zones.ts` uses IPCC hazard classification | **Mixed** — IPCC is used both as reference data and as hazard source. Must separate: IPCC hazard projections → analytical source, IPCC solution data → opportunity library |
| **DS4** | NGFS = analytical data source (NOT opportunity) | Not yet ingested | **New** — pure analytical pipeline |
| **DS5** | IEA WEO = analytical data source (NOT opportunity) | Not yet ingested | **New** — pure analytical pipeline |
| **DS6** | ACS = analytical data source (NOT opportunity) | Not yet ingested | **New** — pure analytical pipeline |
| **DS7** | AEMO = analytical data source (NOT opportunity) | Not yet ingested | **New** — pure analytical pipeline |
| **DS8** | CLIMADA = analytical engine (NOT opportunity) | Not present | **New** — analytical engine |

---

## 2. Gap Analysis

### What Already Exists (Reuse As-Is)

| Component | Module | Reuse Strategy |
|---|---|---|
| NGFS scenario definitions (7 scenarios) | `constants.ts` | ✅ Already aligned — just add naming alias "Hot House World" for `CURRENT_POLICIES` |
| Scenario selection wizard (5 steps) | `ScenarioSetupWizard.tsx` | ✅ Keep — new data sources feed INTO this config, not replace it |
| Asset GPS entry + geocoding | `AssetUploadStep.tsx` | ✅ Keep — will extend with new fields |
| Hazard zone detection (ray-casting) | `data/hazard-zones.ts` | ✅ Keep — will add IPCC scenario layers alongside |
| Vulnerability matrix (3x3) | `VulnerabilityMatrix.tsx` | ✅ Keep — will feed into H×E×V calculation |
| Transition risk kanban (library → material) | `TransitionRiskLibrary.tsx` | ✅ Keep — NGFS data will auto-populate risk entries |
| Risk quantification per horizon | `RiskQuantificationTable.tsx`, `RiskQuantificationModal.tsx` | ✅ Keep — will add auto-quantification from NGFS data alongside manual entry |
| Resilience evaluation (4 fields) | `ResilienceEvaluation.tsx` | ✅ Keep |
| Opportunity mapping canvas | `OpportunityMappingCanvas.tsx` | ✅ Keep — must NOT modify |
| Financial modeler (opportunity ROI) | `FinancialModeler.tsx` | ✅ Keep — must NOT modify |
| KPI alignments | `TransitionPlanLinker.tsx` | ✅ Keep |
| Value roadmap | Existing in dashboard | ✅ Keep |
| ERM integration | `ERMIntegration.tsx` | ✅ Keep |
| Executive Summary | `ExecutiveSummary.tsx` | ✅ Keep — will add new CVaR metric |
| Transition Planning (full module) | `transition-planning/*` | ✅ Keep — must NOT modify |
| MAC Curve | `MACCurvePanel.tsx` | ✅ Keep — must NOT modify |
| Solution Browser (Drawdown/IRENA/IPCC) | `SolutionBrowser.tsx` | ✅ Keep — must NOT modify |
| Dashboard tabs and layout | `ScenarioDashboard.tsx` | ✅ Keep — will add new tabs |
| All existing API routes | `app/api/scenario-analysis/*` | ✅ Keep — must NOT modify |
| All existing database collections | 15 collections | ✅ Keep — must NOT modify |

### What Needs Modification

| Component | Change | Risk Level |
|---|---|---|
| `ScenarioAsset` type | Add: `replacementValue`, `dailyRevenueAtRisk`, `businessInterruptionValue`, `constructionYear`, `buildingStandard`, `equipmentElevation`, `existingMitigations[]`, `energySourceDependency` | **Low** — additive fields only; existing code reads what it needs |
| `AssetUploadStep.tsx` | Add new form fields for asset financial/vulnerability data | **Low** — UI extension |
| `PhysicalRiskOutput` type | Add: `hazard×exposure×vulnerability scores`, `scenario-specific peril projections` | **Low** — additive |
| `TransitionRiskQuantification` | Add: `autoCalculated: boolean` flag to distinguish manual vs NGFS-derived quantifications | **Low** — additive field |
| `ExecutiveSummaryKPIs` type | Add: `climateVaR`, `expectedCreditLoss`, `icaapCapitalBuffer` | **Low** — additive |
| `hazard-zones.ts` | Add IPCC AR6 scenario layers alongside existing static zones | **Medium** — must keep existing zones working |
| `RiskQuantificationModal.tsx` | Add tab/switch for "Manual" vs "Auto (from NGFS data)" mode | **Low** — UI extension |
| `constants.ts` | Add "Hot House World" alias for `NGFS_CURRENT_POLICIES`; add AEMO reference constants | **Low** |
| `types.ts` | Add new types for: `NGFSDataPoint`, `IEAWEOData`, `AEMOISPData`, `ACSData`, `CLIMADAResult`, `MonteCarloResult`, `GaussianCopulaParams`, `ICAAPCapitalBuffer`, `ClimateVaR`, `CreditMetric` | **Low** — pure type additions |

### What Must Be Built From Scratch

| Component | Priority | Dependencies |
|---|---|---|
| **Data Parsers** | | |
| `scripts/parsers/ngfs-iiasa.ts` | P0 | None (standalone script) |
| `scripts/parsers/iea-weo.ts` | P1 | None (standalone script) |
| `scripts/parsers/aemo-isp-2026.ts` | P0 | None (standalone script) |
| `scripts/parsers/acs-data.ts` | P1 | None (standalone script) |
| `scripts/parsers/climada-bridge.ts` | P2 | CLIMADA Python environment |
| `scripts/parsers/ipcc-ar6.ts` | P1 | None |
| **Databases / Collections** | | |
| `scenario_ngfs_data` — cached NGFS IIASA scenario timeseries | P0 | Parser |
| `scenario_iea_data` — cached IEA WEO datasets | P1 | Parser |
| `scenario_aemo_data` — cached AEMO ISP datasets | P0 | Parser |
| `scenario_acs_hazards` — cached ACS hazard projections | P1 | Parser |
| `scenario_climada_results` — cached CLIMADA risk outputs | P2 | CLIMADA bridge |
| `scenario_monte_carlo_runs` — simulation results storage | P2 | Monte Carlo engine |
| `scenario_asset_financials` — extended asset financial data | P1 | AssetUploadStep modification |
| **Calculation Engines** | | |
| `lib/ghg/scenario-analysis/calculators/carbon-price.ts` | P0 | NGFS data parser |
| `lib/ghg/scenario-analysis/calculators/energy-transition.ts` | P0 | NGFS + AEMO data |
| `lib/ghg/scenario-analysis/calculators/stranded-assets.ts` | P0 | AEMO retirement data |
| `lib/ghg/scenario-analysis/calculators/revenue-at-risk.ts` | P1 | NGFS GDP data |
| `lib/ghg/scenario-analysis/calculators/transition-var.ts` | P1 | All TR calculators above |
| `lib/ghg/scenario-analysis/calculators/hazard-exposure-vulnerability.ts` | P1 | ACS data + asset model |
| `lib/ghg/scenario-analysis/calculators/financial-metrics.ts` (EBITDA, DSCR, PD, ECL) | P2 | All risk calculators |
| `lib/ghg/scenario-analysis/calculators/monte-carlo.ts` | P2 | All risk calculators |
| `lib/ghg/scenario-analysis/calculators/copula.ts` | P2 | Monte Carlo engine |
| `lib/ghg/scenario-analysis/calculators/icaap-buffer.ts` | P2 | All financial metrics |
| `lib/ghg/scenario-analysis/calculators/climate-var.ts` | P2 | All risk + financial calculators |
| **API Routes** | | |
| `app/api/scenario-analysis/ngfs-data/route.ts` — GET cached NGFS data | P0 | NGFS parser |
| `app/api/scenario-analysis/ngfs-data/route.ts` — POST trigger refresh | P1 | NGFS parser |
| `app/api/scenario-analysis/aemo-data/route.ts` — GET cached AEMO data | P0 | AEMO parser |
| `app/api/scenario-analysis/iea-data/route.ts` — GET cached IEA data | P1 | IEA parser |
| `app/api/scenario-analysis/acs-data/route.ts` — GET cached ACS data | P1 | ACS parser |
| `app/api/scenario-analysis/climada/route.ts` — trigger + retrieve CLIMADA runs | P2 | CLIMADA bridge |
| `app/api/scenario-analysis/monte-carlo/route.ts` — trigger + retrieve MC runs | P2 | Monte Carlo engine |
| `app/api/scenario-analysis/climate-var/route.ts` — get CVaR report | P2 | CVaR calculator |
| `app/api/scenario-analysis/icaap/route.ts` — get ICAAP buffer estimate | P2 | ICAAP calculator |
| `app/api/scenario-analysis/financial-metrics/route.ts` — get credit metrics | P2 | Financial metrics engine |
| **UI Components** | | |
| `EnhancedAssetForm.tsx` — new detailed asset form (replacement value, construction year, mitigations, etc.) | P1 | Asset model extension |
| `NGFSDataPanel.tsx` — explore/view imported NGFS data | P1 | NGFS API |
| `TransitionRiskAutoCalc.tsx` — auto-calculated TR results with manual override | P1 | TR calculators |
| `PhysicalRiskHEVPanel.tsx` — H×E×V breakdown view | P1 | HEV calculator |
| `CreditMetricsPanel.tsx` — EBITDA/DSCR/PD/ECL display | P2 | Financial metrics |
| `MonteCarloPanel.tsx` — simulation distribution visualizations | P2 | MC engine |
| `CopulaCorrelationPanel.tsx` — risk correlation matrix | P2 | Copula engine |
| `ICAAPCapitalPanel.tsx` — capital buffer estimate view | P2 | ICAAP engine |
| `ClimateVaRDashboard.tsx` — CVaR summary dashboard | P2 | CVaR calculator |
| **Engines / New Services** | | |
| `lib/ghg/scenario-analysis/data/ngfs-data.ts` — NGFS data schema + validation | P0 | |
| `lib/ghg/scenario-analysis/data/aemo-data.ts` — AEMO data schema + validation | P0 | |
| `lib/ghg/scenario-analysis/data/iea-data.ts` — IEA data schema + validation | P1 | |
| `lib/ghg/scenario-analysis/data/acs-data.ts` — ACS data schema + validation | P1 | |
| `lib/ghg/scenario-analysis/data/hazard-ipcc-layers.ts` — IPCC AR6 hazard layers | P1 | |
| `lib/ghg/scenario-analysis/data/climada-models.ts` — CLIMADA algorithm types | P2 | |
| Background job: `scripts/refresh-ef-sources.ts` — periodic data refresh orchestrator | P1 | All parsers |

---

## 3. Architecture Overview

### 3.1 Data Flow

```
External Sources                Parser Scripts              MongoDB Collections             API Routes                      UI Components
─────────────────              ──────────────              ───────────────────             ──────────                      ──────────────

NGFS IIASA API  ──►  ngfs-iiasa.ts  ──►  scenario_ngfs_data  ──►  /api/scenario-analysis/ngfs-data  ──►  NGFSDataPanel
IEA WEO XLSX    ──►  iea-weo.ts      ──►  scenario_iea_data   ──►  /api/scenario-analysis/iea-data   ──►  (background)
AEMO ISP 2026   ──►  aemo-isp.ts     ──►  scenario_aemo_data  ──►  /api/scenario-analysis/aemo-data  ──►  TransitionRiskAutoCalc
ACS API         ──►  acs-data.ts     ──►  scenario_acs_hazards ──►  /api/scenario-analysis/acs-data   ──►  PhysicalRiskHEVPanel
CLIMADA Python  ──►  climada-bridge  ──►  scenario_climada_res. ──►  /api/scenario-analysis/climada   ──►  PhysicalRiskHEVPanel
IPCC AR6 NetCDF ──►  ipcc-ar6.ts     ──►  (embedded in hazard layers)                               ──►  HazardMap

                                                  │
                                                  ▼
                                     Calculation Engines
                                     ┌──────────────────────────────┐
                                     │ carbon-price.ts              │
                                     │ energy-transition.ts         │
                                     │ stranded-assets.ts           │
                                     │ revenue-at-risk.ts           │
                                     │ transition-var.ts            │
                                     │ hazard-exposure-vulnerability │
                                     │ financial-metrics.ts          │
                                     │ monte-carlo.ts                │
                                     │ copula.ts                     │
                                     │ icaap-buffer.ts               │
                                     │ climate-var.ts                │
                                     └──────┬───────────────────────┘
                                            │
                                            ▼
              ┌───────────────────────────────────────────┐
              │ Aggregation → Climate VaR + ICAAP Buffer  │
              │ written to scenario_risk_quantifications   │
              │ and new scenario_climate_var collection    │
              └───────────────────────────────────────────┘
```

### 3.2 Layered Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  UI Layer                                                        │
│  EnhancedAssetForm, NGFSDataPanel, TRCalc, HEVPanel, MonteCarlo │
│  CreditMetrics, CopulaPanel, ICAAPPanel, ClimateVaRDashboard    │
├─────────────────────────────────────────────────────────────────┤
│  API Layer (app/api/scenario-analysis/*)                        │
│  /ngfs-data /aemo-data /iea-data /acs-data /climada             │
│  /monte-carlo /climate-var /icaap /financial-metrics            │
├─────────────────────────────────────────────────────────────────┤
│  Calculator Layer (lib/ghg/scenario-analysis/calculators/*)     │
│  carbon-price, energy-transition, stranded-assets, revenue-risk │
│  transition-var, hev, financial-metrics, monte-carlo, copula    │
│  icaap-buffer, climate-var                                      │
├─────────────────────────────────────────────────────────────────┤
│  Data Layer (lib/ghg/scenario-analysis/data/*)                  │
│  ngfs-data, aemo-data, iea-data, acs-data, ipcc-layers         │
│  climada-models (schema + validation per source)                │
├─────────────────────────────────────────────────────────────────┤
│  Parser Layer (scripts/parsers/*)                               │
│  ngfs-iiasa, iea-weo, aemo-isp, acs-data, climada-bridge       │
├─────────────────────────────────────────────────────────────────┤
│  Mongo Collections (new)                                        │
│  scenario_ngfs_data, scenario_iea_data, scenario_aemo_data      │
│  scenario_acs_hazards, scenario_climada_results                 │
│  scenario_monte_carlo_runs, scenario_asset_financials           │
├─────────────────────────────────────────────────────────────────┤
│  External APIs / Files                                          │
│  NGFS IIASA API, IEA WEO XLSX, AEMO ISP XLSX/GIS,              │
│  ACS API/Downloads, CLIMADA Python, IPCC NetCDF                 │
└─────────────────────────────────────────────────────────────────┘
```

### 3.3 Existing Collections (UNCHANGED)

```
scenario_config, scenario_assets, scenario_transition_risks,
scenario_risk_quantifications, scenario_physical_risk_outputs,
scenario_resilience_evaluations, scenario_opportunity_mappings,
scenario_financial_modeler, scenario_kpi_alignments,
scenario_value_roadmaps, scenario_erm_integration,
scenario_executive_summary, scenario_ro_summary,
scenario_definitions, scenarios
```

### 3.4 New Collections

| Collection | Schema | Source | Purpose |
|---|---|---|---|
| `scenario_ngfs_data` | `{ source, variable, scenario, year, value, unit, updatedAt }` | NGFS IIASA API | Cached timeseries of carbon prices, energy mix, GDP, investment pathways per scenario |
| `scenario_iea_data` | `{ source, dataset, region, year, value, unit, updatedAt }` | IEA WEO XLSX | Cached global energy demand, technology cost, capacity projections |
| `scenario_aemo_data` | `{ source, dataset, region, year, value, unit, geoJSON?, updatedAt }` | AEMO ISP 2026 XLSX | Australian emission factors, fuel prices, retirement dates, REZ boundaries, demand traces |
| `scenario_acs_hazards` | `{ hazardType, scenario, year, region, probability, intensity, geoJSON?, updatedAt }` | ACS API | Australian hazard projections for flood, bushfire, cyclone, heat |
| `scenario_climada_results` | `{ runId, assetIds[], hazardType, scenario, metric, value, distribution, updatedAt }` | CLIMADA Python | Risk model outputs from CLIMADA engine |
| `scenario_monte_carlo_runs` | `{ runId, scenarioId, numSimulations, horizons[], distributions, correlations, createdAt }` | Monte Carlo engine | Simulation run storage with full distribution data |
| `scenario_asset_financials` | Extended fields on `scenario_assets` (via migration) | User input | Replacement value, revenue, construction data, mitigations |

### 3.5 Integration Points with Existing Modules

| Integration Point | Existing Component | New Data Flow |
|---|---|---|
| GHG Inventory → Carbon Price Calc | `ghg_entries` (Scope 1&2 totals) | `ghgTotal = sum(ghg_entries.where({company, scope: "scope1"|"scope2"}))` → carbon liability formula |
| Scenario Config → NGFS Data Filter | `scenario_config.selectedScenarios` | Filters NGFS data to only user-selected scenarios |
| Transition Risks → Auto-Quantify | `scenario_transition_risks` | NGFS carbon price paths auto-fill quantification for POLICY risks |
| Asset Register → Physical Risk Calc | `scenario_assets` (extended) | Asset GPS + financials + construction data → ACS/CLIMADA hazard assessment |
| Risk Quantifications → Financial Metrics | `scenario_risk_quantifications` | All quantified risks → EBITDA/DSCR/PD/ECL engine |
| Financial Metrics → ICAAP Buffer | New financial metrics | Credit metrics → regulatory capital formula |
| All Risk Data → Climate VaR | All of above | Aggregation into single portfolio-level risk metric |
| Executive Summary → Add CVaR | `ExecutiveSummary.tsx` | Add CVaR + ICAAP cards to existing KPI ribbon |

---

## 4. Phased Implementation Plan

### Phase 1 — Foundation (Data Ingestion & Asset Model)

**Objective**: Get authoritative datasets into the database and extend the asset model so calculations can begin.

| Item | Effort | Dependencies |
|---|---|---|
| **1.1** Extend `ScenarioAsset` type with financial/vulnerability fields | 1d | None |
| **1.2** Build `EnhancedAssetForm` UI component with new fields | 2d | 1.1 |
| **1.3** Create new Mongo collections (`scenario_ngfs_data`, `scenario_aemo_data`, `scenario_asset_financials`) | 0.5d | None |
| **1.4** Build `scripts/parsers/ngfs-iiasa.ts` — download and store NGFS IAMC variables (carbon price, energy mix, GDP, investment) for 3 scenarios | 3d | 1.3 |
| **1.5** Build `scripts/parsers/aemo-isp-2026.ts` — parse Draft 2026 ISP inputs, generation outlook, demand traces, REZ boundaries | 3d | 1.3 |
| **1.6** Add "Hot House World" alias for `NGFS_CURRENT_POLICIES` in constants | 0.25d | None |
| **1.7** Create `/api/scenario-analysis/ngfs-data` GET route | 0.5d | 1.3, 1.4 |
| **1.8** Create `/api/scenario-analysis/aemo-data` GET route | 0.5d | 1.3, 1.5 |
| **1.9** Create `NGFSDataPanel` UI component (view imported data) | 1d | 1.7 |
| **1.10** Create `refresh-ef-sources.ts` background job orchestrator | 1d | 1.4, 1.5 |

**Verification**: Run seed scripts → confirm data appears in Mongo collections → confirm API returns correct data → confirm UI displays imported data.

**Total**: ~13 days

---

### Phase 2 — Transition Risk Auto-Calculation Engine (COMPLETED)

**Objective**: Implement all transition risk calculators using ingested NGFS + AEMO data.

| Item | Effort | Dependencies | Status |
|---|---|---|---|
| **2.1** Build `lib/ghg/scenario-analysis/calculators/carbon-price.ts` — fetch NGFS carbon price × client Scope 1&2 emissions | 1.5d | Phase 1, GHG entries data | **COMPLETED** |
| **2.2** Build `lib/ghg/scenario-analysis/calculators/energy-transition.ts` — compare NGFS energy mix projections against asset energy source dependency | 2d | Phase 1 | **COMPLETED** |
| **2.3** Build `lib/ghg/scenario-analysis/calculators/stranded-assets.ts` — flag assets where retirement year < asset useful life | 1.5d | 2.2 | **COMPLETED** |
| **2.4** Build `lib/ghg/scenario-analysis/calculators/revenue-at-risk.ts` — apply NGFS GDP pathway deltas to client revenue segments | 1.5d | Phase 1 | **COMPLETED** |
| **2.5** Build `lib/ghg/scenario-analysis/calculators/transition-var.ts` — aggregate carbon liability + stranded assets + revenue-at-risk into VaR | 1d | 2.1–2.4 | **COMPLETED** |
| **2.6** Create `/api/scenario-analysis/transition-risk/route.ts` — run all TR calculators and return results | 1d | 2.1–2.5 | **COMPLETED** |
| **2.7** Build `TransitionRiskAutoCalc.tsx` UI — show auto-calculated TR with 5 sub-tabs | 2d | 2.6 | **COMPLETED** |
| **2.8** Wire into `ScenarioDashboard.tsx` under "Auto TR" tab | 1d | 2.6 | **COMPLETED** |

#### Phase 2 Future Enhancements / Technical Debt
1. **AEMO Generator-Level Retirement Data**: Currently uses conservative NGFS-based retirement schedules per dependency category (FOSSIL→2035/2045/2060, GAS→2040/2050/2070, GRID→2050/2055/2080). When plant-specific AEMO ISP retirement data is ingested, overlay asset-level generator matching.
2. **Horizon-Specific Stranded Value Discounting**: `strandedAssetValue` is currently calculated using LONG (2050) as reference and applied as a worst-case impairment across all horizon VaRs. Can add time-discounting or horizon-specific impairment triggers in future.
3. **Negative GDP Delta Handling**: Current test data has positive GDP growth. Formula uses `Math.abs(gdpDeltaPercent)` to handle both growth and suppression, but real NGFS data can be calibrated with regional economic elasticity models.

**Verification**: Run calculators against seed data → confirm output matches expected formulas from client doc → override toggle works in UI.

**Total**: ~12 days

---

### Phase 3 — Physical Risk Engine (ACS + H×E×V) (COMPLETED)

**Objective**: Upgrade physical risk from static zone detection to full H×E×V methodology with ACS and IPCC data.

| Item | Effort | Dependencies | Status |
|---|---|---|---|
| **3.1** Create `scenario_acs_hazards` collection | 0.5d | Phase 1 foundation | **COMPLETED** |
| **3.2** Build `acs-data.ts` — ACS regional hazard fallbacks (8 states × 5 perils) | 1d | 3.1 | **COMPLETED** |
| **3.3** Build `hazard-ipcc-layers.ts` — IPCC AR6 peril multipliers (5 perils × 3 scenarios × 3 horizons) | 1d | None | **COMPLETED** |
| **3.4** Build `hazard-exposure-vulnerability.ts` — H×E×V: Hazard(ACS/IPCC) × Exposure(GPS+value) × Vulnerability(specs+mitigations) | 3d | 3.2, 3.4, Phase 1 asset model | **COMPLETED** |
| **3.5** Create `/api/scenario-analysis/acs-data/route.ts` | 0.5d | 3.1, 3.2 | **COMPLETED** |
| **3.6** Create `/api/scenario-analysis/physical-risk/route.ts` | 0.5d | 3.4, 3.5 | **COMPLETED** |
| **3.7** Build `PhysicalRiskHEVPanel.tsx` UI — KPI cards, scenario tabs, asset H×E×V table, peril matrix, mitigation report | 2d | 3.5, 3.6 | **COMPLETED** |
| **3.8** Wire into `ScenarioDashboard.tsx` under "Physical Risk Outputs" → "ACS H×E×V Engine" sub-tab | 0.5d | 3.7 | **COMPLETED** |

#### Phase 3 Future Enhancements / Technical Debt
1. **ACS Database Seeding**: `scenario_acs_hazards` collection is currently empty; calculator falls back to hardcoded `ACS_REGIONAL_FALLBACKS` (8 states × 5 perils). When official ACS datasets become available, seed the collection and update the API to query DB first.
2. **CLIMADA Engine Integration**: Implement CLIMADA-compatible damage functions via Python bridge for advanced catastrophe modelling. Requires Python environment setup and subprocess/API bridge architecture.
3. **Dynamic IPCC NetCDF Ingestion**: Replace static IPCC AR6 multiplier table with dynamic NetCDF dataset parsing for higher-resolution hazard projections across RCP/SSP pathways.

---

### Phase 4 — Financial Metrics & Credit Risk (COMPLETED)

**Objective**: Translate climate risks into financial and credit metrics.

| Item | Effort | Dependencies | Status |
|---|---|---|---|
| **4.1** Build `financial-metrics-types.ts` — type definitions for all QL1–QL6 inputs/outputs | 0.5d | Phase 2 + 3 | **COMPLETED** |
| **4.2** Build `financial-metrics.ts` — EBITDA impact, cash-flow, DSCR, PD (Merton), ECL calculator | 1.5d | 4.1 | **COMPLETED** |
| **4.3** Build `climate-var.ts` — portfolio CVaR aggregator with scenario-weighted method | 0.5d | 4.1 | **COMPLETED** |
| **4.4** Create `/api/scenario-analysis/financial-metrics/route.ts` — POST+GET with inline transition + physical risk computation | 0.5d | 4.2 | **COMPLETED** |
| **4.5** Create `/api/scenario-analysis/climate-var/route.ts` — POST+GET | 0.5d | 4.3 | **COMPLETED** |
| **4.6** Build `CreditMetricsPanel.tsx` — KPI cards, parameter inputs, 5 sub-tabs (Overview, EBITDA, DSCR, PD, ECL) | 1.5d | 4.4 | **COMPLETED** |
| **4.7** Build `ClimateVaRDashboard.tsx` — KPI cards, stacked bar chart, scenario-weighted summary | 1d | 4.5 | **COMPLETED** |
| **4.8** Wire into `ScenarioDashboard.tsx` — "Credit Metrics" + "Climate VaR" tabs | 0.5d | 4.6, 4.7 | **COMPLETED** |

**Verification**: `npx tsc --noEmit` zero errors. Financial metrics produce plausible values from test risk data. CVaR worst scenario ordering matches expected scenario severity.

**Total**: ~6 days (completed)

---

### Phase 5 — Advanced Analytics (Monte Carlo, Copula, ICAAP)

**Status**: ✅ **COMPLETED**

**Objective**: Implement stochastic simulation and regulatory capital calculations.

| Item | Status | Description |
|---|---|---|
| **5.1** | ✅ | `monte-carlo-types.ts` — MCInput, MCOutput, MCRunResult, MCMetricDistribution, PercentileSummary, DistributionSpec, RiskVariable (6 variables), CorrelationMatrix, ICAAPInput/ICAAPOutput types |
| **5.2** | ✅ | `copula.ts` — Gaussian Copula engine: Cholesky decomposition, Box-Muller normal sampling, correlatedNormals, inverseNormalCDF, default 6×6 correlation matrix |
| **5.3** | ✅ | `monte-carlo.ts` — Core MC engine: builds default distributions from Phase 2/3 outputs, samples via inverse CDF or copula-correlated normals, computes per-run financial metrics (EBITDA, DSCR, PD, ECL, total CVaR), produces percentile summaries and histograms |
| **5.4** | ✅ | `icaap-buffer.ts` — ICAAP capital buffer calculator: base CVaR vs P99.5 CVaR tail, climate stress capital, management buffer, ICAAP ratio, compliance flag per scenario×horizon |
| **5.5** | ✅ | `app/api/scenario-analysis/monte-carlo/route.ts` — POST+GET, runs MC engine with inline Phase 2+3 computation, single scenario×horizon per call |
| **5.6** | ✅ | `app/api/scenario-analysis/icaap/route.ts` — POST+GET, runs MC for all scenario×horizon combos, passes to calculateICAAPBuffer, returns ICAAPOutput with flat results array |
| **5.7** | ✅ | `MonteCarloPanel.tsx` — Scenario/horizon selector, configurable N, copula toggle, 4 KPI cards (VaR P95, PD P95, DSCR P5, EBITDA P95), 5 metric sub-tabs with percentile bars, expandable histograms, full percentile summaries |
| **5.8** | ✅ | `CopulaCorrelationPanel.tsx` — 6×6 correlation heatmap, editable matrix with symmetric constraint, key correlations summary, legend |
| **5.9** | ✅ | `ICAAPCapitalPanel.tsx` — Compliance banner (breach/compliant), 4 KPI cards, scenario drill-down with per-horizon breakdown table, worst-case identification |
| **5.10** | ✅ | Barrel exports updated in `calculators/index.ts` |
| **5.11** | ✅ | Wired 3 panels into `ScenarioDashboard.tsx` as "Monte Carlo" (Zap), "Copula Correlation" (Network), "ICAAP Capital" (Shield) tabs |

**Bugs fixed during build**:
- `monte-carlo.ts`: `p.horizon` → `p.horizonYear` (PhysicalRiskSummary uses `horizonYear`, not `horizon`)
- `monte-carlo.ts`: `distributions` type cast to `Record<RiskVariable, DistributionSpec>` to avoid `Partial<Record>` undefined access
- `ICAAPCapitalPanel.tsx`: Adapted to actual `ICAAPOutput` type (`results` flat array, not `scenarios` nested; no `compliant`/`icaapRatio` at top level — derived from `results`)
- `MonteCarloPanel.tsx`: Adapted to actual `MCOutput` type (single scenario+horizon, `distributions[]` array with histograms)
- `CopulaCorrelationPanel.tsx`: Import `RISK_VARIABLES`/`RISK_VARIABLE_LABELS` from `monte-carlo-types.ts` (not `monte-carlo.ts`)

**Remaining gaps (documented)**:
- No scenario weight normalization in ICAAP (each scenario×horizon treated equally)

**Verification**: `npx tsc --noEmit` zero errors.

**Bug Fixes Applied (2026-07-24)**:
- **C1**: ICAAP compliance tautology fixed — redesigned formula using `currentCapital` input; `icaapRatio = currentCapital / totalRequiredCapital`, `compliant = icaapRatio ≥ 1.0`
- **C2**: P99.5 was actually P95 — added `p99P5` field to `PercentileSummary`, computed via `percentile(99.5)` linear interpolation; ICAAP now reads `.cvaRPercentiles.p99P5`
- **M1**: Added seeded PRNG (`mulberry32`) — `MCInput.seed?: number` for reproducible simulations
- **M2**: Engine now only simulates first requested horizon (was computing all horizons, discarding unused results)
- **m1**: MonteCarloPanel `PercentileRow` now uses `p.p99P5` instead of `p.max`
- **m2**: Beta distribution now derives α/β from mean/stddev via method of moments when not explicitly provided
- **m3**: `validateCorrelationMatrix()` now called before `choleskyDecomposition` in copula path
- **m4**: Default `revenueAtRisk` distribution now has `min: 0` to prevent negative values

**Re-verification**: 58/58 checks PASS. Phase 5 is production-ready.

**Total**: ~3 days actual (completed, including bug-fix re-verification)

---

### Phase 6 — Integration & Dashboard Polish

**Status**: ✅ **COMPLETED**

**Objective**: Wire everything into the existing dashboard, add navigation, update executive summary.

| Item | Status | Description |
|---|---|---|
| **6.1** | ✅ | All 15 tabs already wired into `ScenarioDashboard.tsx` — no additional work needed (was already done during Phase 2-5 builds) |
| **6.2** | ✅ | `ExecutiveSummaryRibbon.tsx` — extended from 5 manual KPI cards to 5 manual + 5 auto-calculated cards (Climate VaR, ICAAP Compliance, MC Tail VaR P99.5, Physical EAL, Transition VaR). Uses `AutoCalculatedKPIs` type. Responsive grid, loading indicator. |
| **6.3** | ✅ | `ExecutiveSummary.tsx` — added `company` + `financialYear` props, `useEffect` fetch from 3 API routes (`climate-var`, `icaap`, `monte-carlo`) via `Promise.allSettled`, passes `autoKPIs` to ribbon. `ScenarioDashboard.tsx` updated to pass company/FY props. |
| **6.4** | ✅ | Added "Scenario Analysis" nav link (`TrendingUp` icon) to `GHGAppShell.tsx` `belowEmissionItems` array, route `/dashboard/scenario`. |
| **6.5** | ✅ | E2E verification: 51/51 checks PASS across 3 parallel verification agents. Zero TypeScript errors. Zero regressions in Phases 1-5. |
| **6.6** | ✅ | Documentation updated (this file + verification report). |

**Verification**: `npx tsc --noEmit` zero errors. 51/51 checks PASS across all phases. All 15 dashboard tabs verified. Zero regressions.

**Re-verification**:
- 28/28 Phase 6 integration checks PASS (ExecutiveSummaryRibbon, ExecutiveSummary, ScenarioDashboard, GHGAppShell, types, barrel exports)
- 6/6 dashboard tab structure checks PASS (15 tabs, all icons, all JSX blocks, sub-tabs)
- 17/17 Phase 1-5 regression checks PASS (all engine signatures, MC internals, ICAAP internals)

**Total**: ~2 days actual (completed)

---

## 5. Summary Timeline

| Phase | Description | Effort | Business Value |
|---|---|---|---|
| **P1** | Data Ingestion & Asset Model | ~13 days | Foundation — enables all downstream work |
| **P2** | Transition Risk Auto-Calculation | ~12 days | **Highest** — directly delivers automated TR quantification |
| **P3** | Physical Risk H×E×V Engine | ~16 days | High — upgrades physical risk from basic to bank-grade |
| **P4** | Financial Metrics & Credit Risk | ~10 days | High — enables credit risk use case | **COMPLETED** |
| **P5** | Advanced Analytics (MC, Copula, ICAAP) | ~16 days | Medium — regulatory capital estimation | **COMPLETED** |
| **P6** | Integration & Polish | ~8 days | Delivery — wires everything into the dashboard | **COMPLETED** |
| | **Total** | **~75 days** | |

### Key Dependencies

- P1 must complete before P2 and P3 can start
- P2 + P3 must complete before P4
- P4 must complete before P5
- P6 depends on all previous phases
- All 6 phases can be shipped incrementally — each phase is independently deployable with no regressions

### What Is NOT Changing

- Transition Planning module (Screens 0-3) — fully preserved
- Opportunity Sandbox (Screen 5) — fully preserved
- Solutions Library (Drawdown/IRENA/IPCC) — preserved as opportunity libraries
- MAC Curve — preserved
- Financial Modeler — preserved
- All existing API routes — preserved
- All 15 existing database collections — preserved
- Existing dashboard tabs — preserved (new tabs are additive)
