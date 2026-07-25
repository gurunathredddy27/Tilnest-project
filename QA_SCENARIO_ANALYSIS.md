# Tilnest — Scenario Analysis Manual QA Checklist

**Instructions:**
- Execute items **in order** from top to bottom
- Mark each item as `☐ Pass`, `☐ Fail`, or `☐ Needs Investigation`
- For Fail/Investigation items, note the URL, observed behavior, and expected behavior
- Clear browser cache between runs if odd behavior appears
- Test on **Chrome** at 1920×1080 default

**Prerequisites:** Logged in as CLIENT role with a configured company and completed organizational boundary.

---

## SECTION 1 — SCENARIO DASHBOARD & SETUP

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 1.1 | Navigate to `/dashboard/scenario` | Scenario dashboard loads; setup wizard or configuration tabs visible (Hazard Map, Risk Library, Financial Quantification, Auto TR, Physical Risk Outputs, Credit Metrics, Climate VaR, Monte Carlo, Copula, ICAAP, Opportunity, Scenario Data, ERM, Executive Summary, Risk & Opp. Registers) | ☐ |
| 1.2 | Verify **empty state** if no scenario configuration exists | Setup wizard prompts to begin; no crash or infinite load | ☐ |
| 1.3 | Run **Setup Wizard** (`ScenarioSetupWizard`): Step 1 — Time Horizon | Year range selector (2030, 2040, 2050); selectable | ☐ |
| 1.4 | Step 2 — Scenario Selection | NGFS scenario list loads (Net Zero 2050, Divergent Net Zero, Delayed Transition, Nationally Determined Contributions, Current Policies); select 1+ scenarios | ☐ |
| 1.5 | Step 3 — Asset Upload | Asset table; click "Add Asset" → `EnhancedAssetForm` opens; fill name, lat/lon, value, address, sector; save → asset appears in table | ☐ |
| 1.6 | Step 4 — Resilience | Strategy flexibility, diversification, readiness scores; sliders/inputs work | ☐ |
| 1.7 | Step 5 — Hazard Overlay | Hazard overlay step renders; perils listed (flood, heat, fire, storm, etc.); config saved | ☐ |
| 1.8 | Complete wizard | Configuration saved to `scenario_config`; dashboard tabs become active | ☐ |
| 1.9 | **Refresh page** → verify all setup data persists | Time horizon, selected scenarios, assets, resilience, hazard overlay all present | ☐ |

---

## SECTION 2 — PHYSICAL RISK

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 2.1 | Navigate to Physical Risk tab (or `PhysicalRiskHEVPanel`) | Hazard × Exposure × Vulnerability matrix renders; per-asset hazard exposure loads | ☐ |
| 2.2 | Verify `HazardMap` renders | Geographic hazard overlay; assets plotted on map | ☐ |
| 2.3 | Verify `HazardBreakdownCharts` | Charts per peril (flood, heat, fire, storm); values by scenario/horizon | ☐ |
| 2.4 | Verify `VulnerabilityMatrix` | Vulnerability scores by asset × peril; editable | ☐ |
| 2.5 | Run physical risk calculation | POST to `/api/scenario-analysis/physical-risk`; returns HxExV results for 3 NGFS scenarios at specified horizon years | ☐ |
| 2.6 | Save physical risk outputs | POST to `/api/scenario-analysis/physical-risk-outputs`; data persists | ☐ |
| 2.7 | **Refresh page** → physical risk outputs persist | Previously calculated data still visible | ☐ |

---

## SECTION 3 — TRANSITION RISK

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 3.1 | Navigate to Transition Risk tab (or `TransitionRiskRegister`) | Transition risk library loads from `lci_risk_library`; categories visible (Policy & Legal, Technology, Market, Reputation) | ☐ |
| 3.2 | Verify `TransitionRiskLibrary` search/filter | Search bar filters by risk name; category tabs filter | ☐ |
| 3.3 | Add a transition risk to register | Risk appears in register; probability, impact, time horizon fields editable | ☐ |
| 3.4 | Run `TransitionRiskAutoCalc` | VaR calculated for 3 NGFS scenarios; carbon liability, stranded assets, revenue at risk populate | ☐ |
| 3.5 | Verify `TransitionPlanLinker` | Links transition risks to transition planning actions (if any) | ☐ |
| 3.6 | Save transition risks | Bulk upsert to `scenario_transition_risks`; stale records cleaned up | ☐ |
| 3.7 | **Refresh page** → transition risks persist | All added risks and calculations remain | ☐ |

---

## SECTION 4 — OPPORTUNITY MAPPING (SCREEN 5)

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 4.1 | Navigate to Opportunity tab | `OpportunityMappingCanvas` renders: split view with left=Identified Risks, right=Mapped Opportunities | ☐ |
| 4.2 | Verify `RisksOpportunitiesSummary` at top | Summary KPIs: total risks, total opportunities, potential value ($250K placeholder per mapped opportunity) | ☐ |
| 4.3 | Verify risk filter dropdown | Filter risks by category; canvas updates | ☐ |
| 4.4 | Open `OpportunityLibrary` sidebar | Searchable; category filter buttons with counts; items grayed out if already mapped | ☐ |
| 4.5 | Click an opportunity from library → map to risk | `OpportunityCard` appears; risk dropdown shows "Compatible Risks" matching `mitigatesRiskCategories` at top, "Other Material Risks" dimmed below | ☐ |
| 4.6 | Select a risk from dropdown | Mapping saved; card shows "Mapped to: [Risk Name]" | ☐ |
| 4.7 | Verify `OpportunitiesRegister` table | Sortable columns: opportunity name, type, mapped risk, potential value, readiness status dropdown | ☐ |
| 4.8 | Change readiness status in register | Status updates via API; persists on refresh | ☐ |
| 4.9 | Click **Unmap** on an opportunity card | Mapping removed; backend `deleteMany({ opportunityId: { $nin: currentIds } })` syncs stale records | ☐ |
| 4.10 | Add notes to opportunity card | Notes input saves; persists on refresh | ☐ |
| 4.11 | **Refresh page** → all mappings persist | Mapped opportunities, unmapped state, notes, readiness status all restored | ☐ |

---

## SECTION 5 — RISK QUANTIFICATION

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 5.1 | Navigate to Financial Quantification tab | `RiskQuantificationTable` renders; lists all risks with financial impact columns | ☐ |
| 5.2 | Click a risk row → `RiskQuantificationModal` opens | Modal: financial impact values per scenario/horizon; currency fields | ☐ |
| 5.3 | Enter financial impact values; save | Values saved to `scenario_risk_quantifications`; table updates | ☐ |
| 5.4 | **Refresh page** → quantifications persist | Yes | ☐ |

---

## SECTION 6 — FINANCIAL MODELER

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 6.1 | Navigate to Financial Modeler tab | `FinancialModeler` renders; scenario-based financial rows; `FinancialImpactByScenario` chart | ☐ |
| 6.2 | Add a financial modeler row | Row appears; revenue/cost/EBITDA fields per scenario | ☐ |
| 6.3 | Save financial modeler data | Saved to `scenario_financial_modeler` | ☐ |
| 6.4 | **Refresh page** → financial modeler data persists | Yes | ☐ |

---

## SECTION 7 — MONTE CARLO SIMULATION

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 7.1 | Navigate to Monte Carlo tab | `MonteCarloPanel` renders; run parameters (iterations: 10K–100K) | ☐ |
| 7.2 | Run Monte Carlo simulation with 10K iterations | POST to `/api/scenario-analysis/monte-carlo`; loading state shows progress | ☐ |
| 7.3 | Verify distribution chart renders | Histogram/distribution curve; P5, P50, P95 percentiles displayed | ☐ |
| 7.4 | Run with 50K iterations | Runs successfully; distribution updates | ☐ |
| 7.5 | **Refresh page** → Monte Carlo results persist | Distribution and percentiles still visible | ☐ |

---

## SECTION 8 — COPULA CORRELATION

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 8.1 | Navigate to Copula Correlation tab | `CopulaCorrelationPanel` renders; correlation matrix | ☐ |
| 8.2 | Verify matrix shows scenario dependency modeling | Correlation values between risk factors/scenarios visible | ☐ |
| 8.3 | Adjust correlation values | Values update; dependent calculations reflect changes | ☐ |

---

## SECTION 9 — CLIMATE VAR

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 9.1 | Navigate to Climate VaR tab | `ClimateVaRDashboard` renders; scenario/horizon selectors | ☐ |
| 9.2 | Verify breakdown bars | Components: Carbon Liability, Stranded Assets, Revenue at Risk, Physical EAL; each shows tCO₂e or $ value | ☐ |
| 9.3 | Verify total VaR KPI | Aggregated VaR value prominent at top | ☐ |
| 9.4 | Switch scenario → breakdown bars update | Per-scenario comparison works | ☐ |
| 9.5 | Switch horizon year → data updates | Bars and totals reflect selected horizon | ☐ |
| 9.6 | **Refresh page** → Climate VaR persists | Previously calculated values restore | ☐ |

---

## SECTION 10 — ICAAP CAPITAL

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 10.1 | Navigate to ICAAP tab | `ICAAPCapitalPanel` renders | ☐ |
| 10.2 | Run ICAAP calculation | Capital buffer calculated from transition + physical + Monte Carlo outputs | ☐ |
| 10.3 | Verify capital breakdown | Component breakdown visible (transition risk buffer, physical risk buffer, Monte Carlo buffer) | ☐ |

---

## SECTION 11 — CREDIT METRICS

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 11.1 | Navigate to Credit Metrics tab | `CreditMetricsPanel` renders | ☐ |
| 11.2 | Verify credit impact assessment | EBITDA coverage, DSCR, LVR metrics display (from transition + physical risk outputs) | ☐ |

---

## SECTION 12 — ERM INTEGRATION

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 12.1 | Navigate to ERM Integration tab | `ERMIntegration` + `ERMMatrix` render | ☐ |
| 12.2 | Add ERM integration entry | Entry saved to `scenario_erm_integration` | ☐ |
| 12.3 | Verify matrix visualization | ERM alignment matrix renders correctly | ☐ |
| 12.4 | **Refresh page** → ERM entries persist | Yes | ☐ |

---

## SECTION 13 — EXECUTIVE SUMMARY

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 13.1 | Navigate to Executive Summary tab | `ExecutiveSummary` + `ExecutiveKPIRibbon` render | ☐ |
| 13.2 | Verify KPI ribbon | Aggregated values: total risks, total opportunities, VaR, capital impact | ☐ |
| 13.3 | Edit executive summary text | Summary text field editable; saves to `scenario_executive_summary` | ☐ |
| 13.4 | **Refresh page** → summary text persists | Previously saved text restores | ☐ |

---

## SECTION 14 — NGFS & EXTERNAL DATA

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 14.1 | Navigate to Scenario Data tab | `NGFSDataPanel` renders | ☐ |
| 14.2 | Select variable/region/year range filters | Data table updates; values load from `ngfs_data` collection | ☐ |
| 14.3 | Verify AEMO data panel (if applicable) | Australian energy data loads from `aemo_data` | ☐ |

---

## SECTION 15 — ASSET MANAGEMENT

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 15.1 | Navigate to asset table (within setup or dedicated tab) | All added assets listed; lat/lon, value, address, sector columns | ☐ |
| 15.2 | Edit an existing asset | `EnhancedAssetForm` opens pre-populated; save updates asset | ☐ |
| 15.3 | Delete an asset → confirm | Asset removed from list; related risk calculations reflect change | ☐ |
| 15.4 | CSV bulk upload assets | Upload via CSV; assets created in bulk | ☐ |
| 15.5 | **Refresh page** → assets persist | All assets present after refresh | ☐ |

---

## SECTION 16 — RESILIENCE EVALUATION

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 16.1 | Navigate to Resilience tab (or within setup) | `ResilienceEvaluation` renders | ☐ |
| 16.2 | Edit resilience strategy fields | Flexibility, diversification, readiness scores save | ☐ |
| 16.3 | Delete resilience evaluation | Confirm dialog; evaluation removed | ☐ |
| 16.4 | **Refresh page** → resilience data persists | Yes | ☐ |

---

## SECTION 17 — RISK & OPPORTUNITY REGISTERS SUMMARY

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 17.1 | Navigate to Risk & Opp. Registers tab | `RisksOpportunitiesSummary` renders | ☐ |
| 17.2 | Verify combined view shows all risks and mapped opportunities | Both registers rendered; counts match individual tabs | ☐ |

---

## SECTION 18 — API INTEGRATION VERIFICATION

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 18.1 | Open DevTools Network tab → verify GET `/api/scenario-analysis` returns config | Returns 200 with scenario configuration JSON | ☐ |
| 18.2 | Verify POST `/api/scenario-analysis/transition-risks` on save | 200 with `success: true` | ☐ |
| 18.3 | Verify POST `/api/scenario-analysis/physical-risk` on calculate | 200 with HxExV results | ☐ |
| 18.4 | Verify POST `/api/scenario-analysis/opportunity-mappings` on map/unmap | 200 with `success: true`; stale records cleaned | ☐ |
| 18.5 | Verify POST `/api/scenario-analysis/monte-carlo` on run | 200 with distribution results | ☐ |
| 18.6 | Verify POST `/api/scenario-analysis/climate-var` on calculate | 200 with VaR breakdown | ☐ |
| 18.7 | Verify POST `/api/scenario-analysis/icaap` on calculate | 200 with capital buffer | ☐ |
| 18.8 | Verify NGFS data: GET `/api/scenario-analysis/ngfs-data` | Returns array of NGFS scenario data points | ☐ |

---

## SECTION 19 — CROSS-CUTTING

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 19.1 | **Loading states**: simulate slow network (DevTools → Slow 3G) while loading any scenario tab | Spinner/skeleton visible; UI not blocked | ☐ |
| 19.2 | **Error messages**: disconnect backend → attempt to save scenario data | Toast or inline error shown; app does not crash | ☐ |
| 19.3 | **API errors**: submit invalid asset data (missing required fields) | Validation error shown; form not lost | ☐ |
| 19.4 | **Navigation**: click between all scenario tabs rapidly | Each tab loads without errors; no blank screens | ☐ |
| 19.5 | **Backend verification**: Open MongoDB Compass / `mongosh` | Collections: `scenario_config`, `scenario_transition_risks`, `scenario_physical_risk_outputs`, `scenario_risk_quantifications`, `scenario_opportunity_mappings`, `scenario_financial_modeler`, `scenario_assets`, `scenario_executive_summary`, `scenario_erm_integration`, `scenario_resilience_evaluations`, `scenario_kpi_alignments`, `scenario_ro_summary` all contain documents after testing | ☐ |

---

## MASTER SUMMARY

| Section | # of Tests | ☐ Pass | ☐ Fail | ☐ Needs Investigation |
|---------|-----------|--------|--------|----------------------|
| Dashboard & Setup | 9 | | | |
| Physical Risk | 7 | | | |
| Transition Risk | 7 | | | |
| Opportunity Mapping | 11 | | | |
| Risk Quantification | 4 | | | |
| Financial Modeler | 4 | | | |
| Monte Carlo | 5 | | | |
| Copula Correlation | 3 | | | |
| Climate VaR | 6 | | | |
| ICAAP Capital | 3 | | | |
| Credit Metrics | 2 | | | |
| ERM Integration | 4 | | | |
| Executive Summary | 4 | | | |
| NGFS & External Data | 3 | | | |
| Asset Management | 5 | | | |
| Resilience Evaluation | 4 | | | |
| Risk & Opp. Registers | 2 | | | |
| API Integration | 8 | | | |
| Cross-Cutting | 5 | | | |
| **TOTAL** | **~96** | | | |

---

**Instructions for completion:**
- Copy the ☐ column results from each section into this summary table
- Any ☐ Fail → fix before marking section as stable
- Any ☐ Needs Investigation → re-test with DevTools open
- When all sections show 100% Pass, the Scenario Analysis module is verified stable
