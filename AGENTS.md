<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Goal
- Build and audit the Leased Assets (Screen 10), Franchises (Screen 11), Waste & Reuse (Screen 12), Employee Commuting & Teleworking (Screen 13), and Process Emissions (Screen 14) modules for Tilnest's GHG Assessment.

## Constraints & Preferences
- All new screens follow existing pattern: engine (`lib/ghg/*Engine.ts`) → API route → Gateway wizard (5-step) → Dashboard.
- MongoDB collections: `ghg_leased_assets`, `ghg_franchises`, `ghg_waste`, `ghg_employee_commuting`, `ghg_process_emissions`.
- 5-step wizard pattern: gate/routing → details → tier → entry → result. Employee Commuting adds a "baseline" step before tier selection.
- Dashboard must include chart cards, searchable table, modal form, tab splits.
- Postcode-to-region mapping reused across Leased Assets (intensity multipliers) and Employee Commuting (grid EF lookup).
- All gateway `handleSave` functions must check `data.success` before setting result.
- All result breakdowns must use `> 0` guards to hide zero values.
- Waste: Tier 2B Density Converter must push estimated weight into Tier 2A transport+treatment pipeline; Recycled/Reused treatment EF=0 but transport still calculated.
- Waste: Biogenic CO₂ must be tracked in "Outside of Scopes" memo (separate from Scope 3.5).
- Employee Commuting (Screen 13): WTW emission factors mandatory for SBTi compliance; WFH Splitter uses EcoAct method with postcode-grid EF, heating source radio button, and extrapolation firewall.
- Modules should be split into small single-responsibility files. Engine layer: `types.ts`, `constants.ts`, `data/`, `utils/`, `calculators/`, and `orchestrator.ts` with a barrel `index.ts`. UI layer: step components in `steps/`, shared widgets extracted as standalone files.

## Progress
### Done
- **Screen 10 — Leased Assets**: Full edit/draft support added. `[id]/route.ts` with PUT/DELETE endpoints (`app/api/ghg/leased-assets/[id]/route.ts`). Gateway rewritten: editRecord prop, pre-populates all routing/details/tier/entry state from `inputSnapshot`, live preview via `calculateLeasedAsset` (async with cancelled flag), `buildBody()` helper, draft→final promotion (`draftId` + POST), edit final (PUT), edit draft save-as-draft (PUT), pinned compact `LiveCalcPreview` + `GatewayFooter`, "← Back" closes modal when editing. Dashboard rewritten: edit/delete action buttons (`Edit3`/`Trash2`), drafts toggle ("Viewing Drafts"), standardized buttons (Import | Add Entry | Drafts), dedicated draft empty state, modal `flex flex-col min-h-0` layout, `isDraft` query param on fetch. *Bugs fixed*: duplicate sidebar (removed extra `<GHGAppShell>` from `app/dashboard/ghg/emissions/leased-assets/page.tsx`), `handleSave` now checks `data.success`.
- **Screen 11 — Franchises**: Engine, API, Gateway, Dashboard — all tier forms, QSR fugitive proxy, Tier 3 warning, Tier 1 warning. *Bugs fixed*: 404 route (created `app/dashboard/ghg/emissions/franchises/page.tsx`), `handleSave` now checks `data.success`.
- **Screen 12 — Waste & Reuse**: Fully built and audited. Engine (`lib/ghg/wasteEngine.ts`) with Solid Waste (Tier 1/2A/2B/3) and Wastewater (Tier 1/2/3). Constants for freight EF (tCO₂e/tonne-km), treatment EF (tCO₂e/tonne), density factors (kg/L), wastewater treatment EF (tCO₂e/kL), methane formula (COD × MCF × 0.25 × 28 / 1000). API route (`app/api/ghg/waste/route.ts`) stores `ghg_waste` collection. Gateway (`WasteGateway.tsx`) with Gate 1 → Details → Tier → Entry → Result. Dashboard (`WasteDashboard.tsx`) with Solid/Wastewater tabs, biogenic memo card. *Bugs fixed*: unit consistency (formulas now produce tCO₂e), `codMgPerLiter` falsy check (`&& input.codMgPerLiter` → `!== undefined`).
- **Screen 13 — Employee Commuting & Teleworking**: Refactored into modular architecture. Engine split into `lib/ghg/employee-commuting/types.ts`, `constants.ts`, `data/census.ts`, `data/postcode-grid.ts`, `data/national-averages.ts`, `utils/proration.ts`, `utils/grid-ef.ts`, `utils/wfh-splitter.ts`, `calculators/tier1.ts`, `calculators/tier2.ts`, `calculators/tier3.ts`, `orchestrator.ts`, with barrel `index.ts`. Gateway split into `steps/BaselineStep.tsx`, `steps/TierSelection.tsx`, `steps/EntryStep.tsx`, `steps/ResultStep.tsx`, `steps/Tier1Form.tsx`, `steps/Tier2Form.tsx`, `steps/Tier3Form.tsx`, plus shared `TierButton.tsx` and `EmployeeRow.tsx`. Engine features: WTW EFs, EcoAct WFH Splitter (IT 0.54 kWh/day, cooling 0.26 kWh/day, heating 35 MJ/day), postcode grid EF map (27 prefixes), 5 regional census datasets, 4 national average profiles, Tier 1 survey calculator with extrapolation firewall (15% threshold), Tier 2 regional averages, Tier 3 national averages. API route (`app/api/ghg/employee-commuting/route.ts`). Dashboard (`EmployeeCommutingDashboard.tsx`) with summary cards, trend chart, search/filter, records table. Route page at `app/dashboard/ghg/emissions/employee-commuting/page.tsx`.

### Done (continued)
- **Screen 14 — Process Emissions**: Full module built. Engine at `lib/ghg/process-emissions/` with types, constants (GWPs AR5/AR6, molecular weight ratios CO₂=44/12 CH₄=16/12 N₂O=44/28, 5 industry factors, 10 market prices), calculators/tier1 (CEMS: mass×GWP), calculators/tier2 (stoichiometry: input×purity×fractionReacted×MWR×GWP×(1-abatement)), calculators/tier3 (production intensity: outputTonnes×factor×GWP×(1-abatement)), calculators/tier4 (spend→estimatedWeight→tier2 pipeline), orchestrator. API route for `ghg_process_emissions`. UI with steps/DetailsStep (sector dropdown), steps/TierSelection, steps/EntryStep, steps/ResultStep, steps/Tier1Form, steps/Tier2Form, steps/Tier3Form, steps/Tier4Form (with abatement checkbox for T2/T3/T4). Gateway orchestrator (`ProcessEmissionsGateway.tsx`). Dashboard (`ProcessEmissionsDashboard.tsx`) with summary cards, trend chart, search/filter, sector filter, records table. Route page created at `app/dashboard/ghg/emissions/process-emissions/page.tsx`. *Bugs fixed*: unit consistency — Tiers 1/2/4 now divide by 1000 to output tCO₂e (matching Tier 3 and display label).
- **Purchased Goods & Capital Goods (Cat 1 & 2)**: Full edit/draft support added. Gateway (`PurchasedGoodsGateway.tsx`) rewritten: `onComplete`/`onCancel` props, "← Back" button at top of form when editing (closes modal), `handleSave` passes `draftId` (not `id`) when editing a draft to trigger `handleDraftToFinal` in API route, `handleSaveDraft` passes `id` when editing an existing draft to update in-place, edit final record passes `id` for direct update, result screen "Done" calls `onComplete`+`onClose`. FormModal (`PurchasedGoodsFormModal.tsx`) updated: passes `onComplete` and `onCancel` to gateway. Dashboard (`PurchasedGoodsDashboard.tsx`) updated: Import button in header, dedicated draft empty state ("You don't have any saved drafts yet."), `isDraft` query param on fetch. API route (`app/api/ghg/cat-1-2/route.ts`) already supports: POST with `id` for update, POST with `draftId` for draft→final promotion via `handleDraftToFinal`, POST with `isDraft: true` for new drafts, `_action: delete` for deletion. TypeScript: 0 errors.

### Done (continued)
- **Energy Dashboard persistence fix**: Debugged and fixed Save Entry + Save as Draft records not appearing in Dashboard. Root cause: `buildRecord` stores `body` only as `inputSnapshot` (nested), leaving `energyType`, `tier`, `unit`, `billingStartDate`, `billingEndDate`, `location` missing at top level. Dashboard's `tabMatch` checks `r.energyType` (undefined), filtering out all records. Fix: added these fields to `extra` in both main route (`app/api/ghg/energy/route.ts`) and submit route (`app/api/ghg/energy/submit/route.ts`). Also removed stale `efMetadata: persistedEf` from main route's `extra` (redundant — `buildRecord` generates it internally), fixing an out-of-scope TS error.
- **Materiality Screen 1 review**: Verified all 7 requirements (Company Name, Reporting Year, Standard Selector, Approach Selector, NLP Industry Mapping, AI Auto-Population Canvas, + Add Node). Fixed white-on-white / low-contrast text across all 6 materiality UI files — upgraded 20+ `text-gray-400` instances to `text-gray-500` (WCAG AA compliant), fixed inactive tab colors to `text-gray-600`. Fixed invisible input values — added `text-black` + `placeholder:text-gray-500` to all `<input>`, `<select>`, `<textarea>` elements lacking explicit text color. Replaced broken Gemini Flash LLM mapping with the shared embedding+`$vectorSearch` pipeline from onboarding (`/api/industry/classify`); deleted `lib/materiality/utils/llm-mapper.ts` and `app/api/materiality/map-industry/route.ts`. Made mapping behavior match onboarding exactly — now returns both NACE+GICS suggestion cards, does not auto-fill Industry Code input. Added Edit (Pencil icon) and Delete (Trash2 icon) action buttons in the dashboard table — Edit reopens the wizard pre-filled, Delete uses confirmation + `_action: "delete"` via the shared API route; both refresh the list immediately.
- **Materiality Wizard Steps**: All 6 steps fully built — CompanyProfileStep (setup + value chain), StakeholderStep (buckets, survey links, weights), IRORegisterStep (baseline aggregation, classification grid, ESRS reference tags), ScoringStep (impact + financial scoring with RBAC, deviation/divergence justification), FinancialStep (3-tier uncertainty modeler), ResultsStep (thresholds, SVG scatter matrix, audit trail, board sign-off).
- **Transition Planning (Screens 0-3)**: Full module built — Dashboard with action cards + table + trend chart + MAC curve + filters, External Trends panel with sparkline + intensity slider, MAC Curve with cumulative X-axis + color-coded bubbles + sorted table, Action modal with CRUD + ROI preview. API route for `ghg_transition_actions`. Engine at `lib/ghg/transition-planning/` with orchestrator, calculators (MAC, ROI, abatement, trends), constants, types. Dashboard at `components/ghg/transition-planning/`. Route page at `app/dashboard/ghg/emissions/transition-planning/`. *Bugs fixed*: paybackPeriod returns `Infinity` on zero, MAC formula uses useful life (not payback period), X-axis uses cumulative abatement, reference line labels repositioned to avoid overlap, context menu uses `position: fixed` + click-outside-to-close + Escape key, old default customNotes stripped on load, external trends chart recomputes client-side from local state.

- **EF Management System — Phase 1 (Infrastructure)**: Full pipeline built — shared types (`scripts/ef-parsers/types.ts`), hardcoded fallback constants (`scripts/ef-parsers/constants.ts`) with ~300+ factors migrated from all engine constants, NGA 2025 parser (`scripts/ef-parsers/nga-2025.ts`) handling 25 worksheets, seed orchestrator (`scripts/seed-ef-libraries.ts`) with idempotent bulkWrite upsert + compound unique index `{source, version, category, subcategory, region}`, EF service layer (`lib/ghg/ef-service.ts`) with 3-tier lookup (cache → MongoDB → hardcoded fallback), API route (`app/api/ghg/ef-libraries/route.ts`) with GET (query) + POST (custom override). MongoDB collection: `ef_libraries`. TSC compiles clean.

- **EF Management System — Phase 2 (Seeding)**: All 8 parsers executed — NGA 2025 (399 factors), DEFRA 2025 (6,847), IPCC AR5 (24), IPCC AR6 (24), EPA WARM v16 (638), USEEIO v2.5 (73), Google TIM v3 (36), Electricity Maps (120). Total: **2,139 unique docs** in `ef_libraries`. Source data files manually placed at `data/ef-sources/`.

- **EF Management System — Phase 3 (Engine Integration)**: All 13 engines consume `efService` via 3-tier (override → efService → fallback). `emissionFactors.ts` refactored — product EF lookups in purchased-goods orchestrator now route through `efService` with `MATERIAL` category fallback. PRODUCT_EF entries merged into MATERIAL fallback array in constants.ts. Zero TS errors.

### Done (continued)

- **Scenario Analysis — Screen 5 (Opportunity Sandbox)**: Full module audited and bug-fixed. Components: `OpportunityMappingCanvas.tsx` (split-view canvas with summary KPIs, risk filter, left=Identified Risks, right=Mapped Opportunities), `OpportunityLibrary.tsx` (searchable sidebar with category filter buttons, counts, click-to-add, grayed-out already-mapped items), `OpportunityCard.tsx` (card with category badge, mitigates-risk tags, dropdown to select risk — split into "Compatible Risks" matching `mitigatesRiskCategories` + "Other Material Risks" dimmed, unmap button, notes input), `OpportunitiesRegister.tsx` (sortable table with opportunity name, type, mapped risk, potential value, readiness status dropdown). API route at `app/api/scenario-analysis/opportunity-mappings/route.ts` with GET/POST/DELETE, MongoDB `scenario_opportunity_mappings` collection. Persistence via `handleOpportunityMappingsChange` in ScenarioDashboard. *Bug fixed*: stale record sync — POST now runs `deleteMany({ opportunityId: { $nin: currentIds } })` after bulkWrite upsert to remove deleted opportunities from DB. *Note*: `potentialValue` in `RisksOpportunitiesSummary.tsx` is hardcoded at $250K placeholder per mapped opportunity.

### Blocked
- (none)

## Key Decisions
- Waste engine units: constants and formulas produce tCO₂e (not kg CO₂e) to match display labeling; `/1000` dividers added to `calcTreatment`, `calcBiogenic`, and wastewater methane formula.
- Process Emissions units: Tiers 1/2/4 calculators divide by 1000 to output tCO₂e (not kg CO₂e) to match display labeling. Tier 3 already converts outputKg/1000 → tonnes. Metadata `beforeAbatementCO2e` kept in kg for audit trail.
- Wastewater Tier 2 industrial trade waste: `codMgPerLiter !== undefined` (not truthy check) so that explicit zero-COD industrial waste routes to methane formula correctly.
- Employee Commuting WFH Splitter uses EcoAct method: IT energy 0.54 kWh/day, cooling 0.26 kWh/day, heating 35 MJ/day; gas × 0.184 kg CO₂e/MJ, electric converted to kWh × grid EF.
- Working days standardised at 220 days.
- Opportunity-mappings POST uses `deleteMany({ opportunityId: { $nin: currentIds } })` after bulkWrite to sync removed opportunities from DB.
- Extrapolation firewall threshold at 15% response rate.
- Employee Commuting gateway uses a 4-step layout (baseline → tier → entry → result) instead of the usual 5, combining gate and details into a single baseline step with headcount, FY, months active, and fully remote checkbox.
- EF Management System uses 3-tier lookup: in-memory cache (5 min TTL) → MongoDB `ef_libraries` → hardcoded fallback constants. Engines remain synchronous with optional EF override injection.

## Next Steps
1. ✅ Energy persistence fixed — Save Entry / Save as Draft now stores top-level fields needed by Dashboard tab filter.
2. ✅ Verify Process Emissions module end-to-end — completed.
3. ✅ Build remaining wizard steps (IRO Register, Scoring, Financial, Results) — all 6 steps fully built.
4. ✅ Transition Planning (Screens 0-3) — fully built and audited.
5. ✅ Scenario Analysis Screen 5 (Opportunity Sandbox) — audited, stale-record sync bug fixed.
6. ✅ EF Management System Phase 1 — infrastructure built.
7. ✅ EF Management System Phase 2 — seed data loaded (2,139 docs across 6 libraries).
8. ✅ EF Management System Phase 3 — engine integration complete (all engines use efService via 3-tier).

## Notes
- Screen 3 (External Stakeholder Survey Portal) uses a separate `materiality_survey_tokens` collection for token management and `materiality_survey_responses` for storing responses.
- Token generation happens in StakeholderStep via "Generate Link" button → `POST /api/survey/generate-token` → stores token in both the stakeholder group and the tokens collection.
- Public survey page at `/survey/[token]` with dynamic rendering (impact questions vs financial questions based on token's bucketTypes).
- Impact survey: Scale, Scope, Irremediability (1-5 sliders). Financial survey: Strategic Risk, Enterprise Value (1-5 sliders).
- Token locking: `used: false` initially → set to `true` on submission in `POST /api/survey/[token]`; double submission returns 409.
- Survey page is mobile-responsive (single column, max-w-3xl).
- `materiality_survey_tokens` stores activity snapshot at generation time, so changing assessment activities later doesn't affect existing surveys.
- `StakeholderGroup` extended with `surveyToken`, `surveySentAt`, `surveySubmittedAt`.

## Critical Context
- TSC compiles clean across all existing code (zero errors).
- Two conflicting `Tier` type exports exist (`leasedAssetsEngine.ts` and `franchisesEngine.ts`) — currently no file imports both.
- Postcode-based grid EF lookup in employee commuting reuses the prefix-based approach from Leased Assets but maps to different values (kg CO₂e/kWh for grid, not building intensity).
- Nav links already exist for Waste & Reuse (`/dashboard/ghg/emissions/waste-reuse`), Employee Commuting (`/dashboard/ghg/emissions/employee-commuting`), and Process Emissions (`/dashboard/ghg/emissions/process-emissions`).
- Employee Commuting gateway uses 6th "baseline" step (combined with gate) for headcount + 100% WFH bypass.
- EF Management System: `ef_libraries` collection separate from existing `lci_emission_factors` (used by scenario analysis). NGA XLSX must be manually downloaded from DCCEEW due to network restrictions on the government domain.

## Relevant Files
- `scripts/ef-parsers/types.ts`: Shared types — EmissionFactor, ParserResult, EFSource, EFCategory (CREATED)
- `scripts/ef-parsers/constants.ts`: Consolidated hardcoded fallbacks from all engines (CREATED)
- `scripts/ef-parsers/nga-2025.ts`: NGA 2025 XLSX parser — 25 worksheet parsers + generic fallback (CREATED)
- `scripts/ef-parsers/index.ts`: Barrel export (CREATED)
- `scripts/seed-ef-libraries.ts`: Seed orchestrator — idempotent bulkWrite with compound unique index (CREATED)
- `lib/ghg/ef-service.ts`: Runtime EF lookup service — 3-tier: cache → MongoDB → hardcoded fallback (CREATED)
- `app/api/ghg/ef-libraries/route.ts`: API route — GET (query) + POST (custom override) (CREATED)
- `data/ef-sources/`: Directory for downloaded XLSX/CSV files (CREATED)
- `lib/ghg/leasedAssetsEngine.ts`: Leased Assets engine — routing, RE & V&E math, postcode regions
- `lib/ghg/franchisesEngine.ts`: Franchises engine — routing, QSR fugitive proxy, EEIO by sector
- `lib/ghg/wasteEngine.ts`: Waste & Reuse engine — Solid Waste (T1/2A/2B/3) and Wastewater (T1/2/3), density converters, methane formula
- `lib/ghg/process-emissions/index.ts`: Barrel for Process Emissions
- `lib/ghg/process-emissions/types.ts`, `constants.ts`: Types, GWPs, molecular weight ratios, industry factors, market prices
- `lib/ghg/process-emissions/calculators/tier1.ts`, `tier2.ts`, `tier3.ts`, `tier4.ts`: Tier calculators
- `lib/ghg/process-emissions/orchestrator.ts`: Main entry point (`calculateProcessEmissions`)
- `app/api/ghg/process-emissions/route.ts`: POST+GET for `ghg_process_emissions`
- `components/ghg/process-emissions/ProcessEmissionsGateway.tsx`, `ProcessEmissionsDashboard.tsx`: Gateway and Dashboard
- `components/ghg/process-emissions/steps/`: 7 step components (DetailsStep, TierSelection, EntryStep, ResultStep, Tier1Form, Tier2Form, Tier3Form, Tier4Form)
- `lib/ghg/employee-commuting/index.ts`: Barrel re-export for all public types and functions
- `lib/ghg/employee-commuting/types.ts`: Shared type definitions
- `lib/ghg/employee-commuting/constants.ts`: WTW EFs, EcoAct constants, working days
- `lib/ghg/employee-commuting/data/census.ts`, `data/postcode-grid.ts`, `data/national-averages.ts`: Data modules
- `lib/ghg/employee-commuting/utils/proration.ts`, `utils/grid-ef.ts`, `utils/wfh-splitter.ts`: Utility functions
- `lib/ghg/employee-commuting/calculators/tier1.ts`, `calculators/tier2.ts`, `calculators/tier3.ts`: Tier calculators
- `lib/ghg/employee-commuting/orchestrator.ts`: Main entry point (`calculateCommuting`)
- `components/ghg/employee-commuting/steps/` and `components/ghg/employee-commuting/TierButton.tsx`, `EmployeeRow.tsx`: Modular step and shared UI components
- `app/api/ghg/waste/route.ts`: POST+GET for `ghg_waste` collection
- `app/api/ghg/employee-commuting/route.ts`: POST+GET for `ghg_employee_commuting` collection
- `components/ghg/waste/WasteGateway.tsx`: 2-module gateway (solid/wastewater), all tier forms, result breakdowns
- `components/ghg/waste/WasteDashboard.tsx`: Tabbed dashboard (solid/wastewater), trend chart, biogenic memo card
- `components/ghg/employee-commuting/EmployeeCommutingGateway.tsx`: 4-step wizard (baseline → tier → entry → result), survey builder with extrapolation firewall, fully remote bypass
- `components/ghg/employee-commuting/EmployeeCommutingDashboard.tsx`: Dashboard with summary cards, trend chart, records table
- `app/dashboard/ghg/emissions/waste-reuse/page.tsx`: Route page (nav link at GHGAppShell.tsx line 49)
- `app/dashboard/ghg/emissions/employee-commuting/page.tsx`: Route page for Screen 13
- `app/dashboard/ghg/emissions/process-emissions/page.tsx`: Route page for Screen 14
- `app/dashboard/ghg/emissions/leased-assets/page.tsx`: Fixed — removed duplicate `<GHGAppShell>` wrapper
- `app/dashboard/ghg/emissions/franchises/page.tsx`: Fixed — created to resolve 404
- `components/scenario-analysis/OpportunityMappingCanvas.tsx`: split-view mapping canvas
- `components/scenario-analysis/OpportunityCard.tsx`: card with risk dropdown
- `components/scenario-analysis/OpportunityLibrary.tsx`: searchable sidebar with category filters
- `app/api/scenario-analysis/opportunity-mappings/route.ts`: GET/POST/DELETE for `scenario_opportunity_mappings`
