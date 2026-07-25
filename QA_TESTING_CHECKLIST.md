# Tilnest — Master Manual QA Testing Checklist

**Purpose:** End-to-end browser verification of every screen, workflow, API integration, CRUD operation, and calculation before continuing new development.

**Instructions:**
- Execute items **in order** from top to bottom
- Mark each item as `☐ Pass`, `☐ Fail`, or `☐ Needs Investigation`
- For Fail/Investigation items, note the URL, observed behavior, and expected behavior
- Clear browser cache between major sections if odd behavior appears
- Test on **Chrome** at 1920×1080 default; spot-check mobile at 375×812 for responsive sections

---

## PREPARATION

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| P1 | Open `http://localhost:3000` | Redirects to `/login` | ☐ |
| P2 | Verify login page renders: email field, password field, sign-in button, "Forgot Password?" link, marketing panel (right side) | All elements visible, properly styled, no layout breakage | ☐ |
| P3 | Click "Forgot Password?" | Navigates to `/login/forgot-password`; email field present; submit sends reset email | ☐ |
| P4 | Log in with valid credentials (CLIENT role) | Redirects to `/dashboard`; no console errors; cookie set | ☐ |
| P5 | If first-time login / no company created → verify `/onboarding` page | Company name, industry, reporting year fields present; form submits successfully | ☐ |
| P6 | If `orgMappingCompleted` is false → verify `/org-mapping` page | Org boundary tree loads; consolidation method selector works; nodes can be added/edited | ☐ |

---

## SECTION 1 — ROLE-BASED DASHBOARD HOMES

### 1A. Client Dashboard (`/dashboard`)

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 1.1 | Navigate to `/dashboard` as CLIENT role | Loads `TopNavbar`, `GHGSummary`, `QuickActions`, `ModuleLaunchpad` / `OperationsDashboard` | ☐ |
| 1.2 | Verify KPI cards: Total emissions, Scope 1/2/3 totals | Numbers load and are non-zero if data exists; formatting uses tCO₂e | ☐ |
| 1.3 | Verify `ModuleLaunchpad` shows all module cards (Dashboard, Energy, Refrigerants, Waste, etc.) | Cards are visible; clicking each navigates to correct route | ☐ |
| 1.4 | Verify `OperationsDashboard` widget grid (if enabled) | Widgets render; drag/resize works; layout persists on refresh | ☐ |
| 1.5 | Toggle financial year selector (if present) | Dashboard data updates to reflect selected year | ☐ |

### 1B. Master Admin Dashboard (`/dashboard/master`)

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 1.6 | Log out; log in as MASTER role | Redirects to `/dashboard/master` | ☐ |
| 1.7 | Verify `TelemetryRibbon` KPI cards | Server load, API calls, AI token usage load with mock data | ☐ |
| 1.8 | Verify `TenantTable` | Lists all tenants; search filters table; status badges render | ☐ |
| 1.9 | Click tenant row → `TenantConfigDrawer` opens | Shows tenant details; feature flags toggle; status can be changed | ☐ |
| 1.10 | Click "Add Tenant" → `AddTenantModal` opens | Form submits; new tenant appears in table | ☐ |
| 1.11 | Click "Pending Requests" → `PendingRequestsPanel` | Pending requests list; Approve/Reject buttons work; reject requires reason | ☐ |
| 1.12 | Toggle impersonation for a tenant | Session switches; redirects to impersonated user's dashboard | ☐ |

### 1C. Consultant Dashboard (`/dashboard/consultant`)

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 1.13 | Log in as CONSULTANT role | Redirects to `/dashboard/consultant` | ☐ |
| 1.14 | Verify `ConsultantTelemetry` KPIs | Metrics load (active, pending, rejected, suspended counts) | ☐ |
| 1.15 | Verify `ConsultantTenantTable` | Lists assigned tenants; search + status filters work | ☐ |
| 1.16 | Click tenant → `TenantDetailsDrawer` opens | Shows assigned tenant details | ☐ |
| 1.17 | Click "Request Tenant" → `RequestTenantModal` | Form submits; new request appears in pending | ☐ |

### 1D. Employee Dashboard (`/dashboard/employee`)

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 1.18 | Log in as EMPLOYEE role | Redirects to `/dashboard/employee` | ☐ |
| 1.19 | Verify task list loads | Assigned tasks display; no 404/500 errors | ☐ |

---

## SECTION 2 — MAIN GHG DASHBOARD (`/dashboard/ghg`)

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 2.1 | Navigate to `/dashboard/ghg` | `GHGAppShell` sidebar renders; main dashboard content loads | ☐ |
| 2.2 | Verify sidebar navigation links — click each: Dashboard, Locations, Vehicle Registry, Equipment Registry | Each navigates to correct route without 404 | ☐ |
| 2.3 | Expand "Emissions" section in sidebar | All 16 emission category links visible | ☐ |
| 2.4 | Verify sidebar shows company name, financial year, total tCO₂e badge | Values populated correctly | ☐ |
| 2.5 | Verify main dashboard: `MetricBadge` grid (total, scope1, scope2, scope3) | Values load; formatting correct | ☐ |
| 2.6 | Verify `DonutChart` renders Scope 1/2/3 segments | Colors correct (green/orange/blue); center total shows tCO₂e | ☐ |
| 2.7 | Verify `ScopeCard` for Scope 1 → click | Navigates to `/dashboard/ghg/scope-1` | ☐ |
| 2.8 | Verify `ScopeCard` for Scope 2 → click | Navigates to `/dashboard/ghg/scope-2` | ☐ |
| 2.9 | Verify `ScopeCard` for Scope 3 → click | Navigates to `/dashboard/ghg/scope-3` | ☐ |
| 2.10 | Verify `StackedMonthlyChart` | Bars visible; month/year toggle works; scope visibility toggles work; hover tooltip shows values | ☐ |
| 2.11 | Verify `MultiYearTrendChart` | Grouped bars for FY2023-FY2026; financial/calendar toggle works; hover tooltips | ☐ |
| 2.12 | Verify `TrendFilterRibbon` | Location dropdown populates; category dropdown populates; year toggle buttons work | ☐ |
| 2.13 | Verify `TrendDataMatrix` | Table shows years × months; totals per year correct | ☐ |
| 2.14 | Verify `TopSourcesPanel` | Stacked bar renders; ranked source list shows name, scope, percentage, tCO₂e; empty state if no data | ☐ |
| 2.15 | Verify `CategoryTable` | Expandable rows; click category → child line items appear; empty state for no children | ☐ |
| 2.16 | Verify year selector buttons change data | Clicking different FY re-fetches and updates all charts + KPIs | ☐ |
| 2.17 | Verify Scope 1 detail page (`/dashboard/ghg/scope-1`) | Lists scope 1 emission categories; totals display; category links work | ☐ |
| 2.18 | Verify Scope 2 detail page (`/dashboard/ghg/scope-2`) | Lists scope 2 categories; totals display | ☐ |
| 2.19 | Verify Scope 3 detail page (`/dashboard/ghg/scope-3`) | Lists scope 3 categories; totals display | ☐ |

---

## SECTION 3 — ENERGY MODULE

### 3A. Energy Dashboard (`/dashboard/ghg/emissions/energy`)

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 3.1 | Navigate to Energy dashboard | KPI cards (total, scope2, scope1), monthly trend chart, records table render | ☐ |
| 3.2 | Verify tab filters: Electricity / Gas / Stationary Fuel / Heat Steam Cooling | Clicking each tab filters table and updates KPIs + chart | ☐ |
| 3.3 | Type in search bar | Table filters by text match; clears filter when empty | ☐ |
| 3.4 | Verify **empty state** when no records exist | "No entries yet" or equivalent message displays; Import / Add Entry buttons visible | ☐ |
| 3.5 | Verify **loading state** (slow network) | Skeleton/spinner displays while fetching | ☐ |

### 3B. Energy — Add Entry via Gateway

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 3.6 | Click "Add Entry" | `EnergyFormModal` opens with `EnergyGateway`; step 1 (form) shows energy type selector, tier selector | ☐ |
| 3.7 | Select "Electricity" energy type | Region/postcode fields appear; building type dropdown appears; tier selector updates | ☐ |
| 3.8 | Select Tier 1 | Tier 1 form fields appear (metered consumption, % renewable, on-site generation) | ☐ |
| 3.9 | Fill form; verify `LiveCalcPreview` updates in real-time | Calculation preview shows input variables, formula, EF source, calculated result | ☐ |
| 3.10 | Click "Save as Draft" | Modal closes; toast "Draft saved"; draft appears in Dashboard when "Viewing Drafts" toggled | ☐ |
| 3.11 | Click "Save Entry" | Modal closes; toast "Entry saved"; record appears in Dashboard (non-draft view) | ☐ |
| 3.12 | Repeat for Tier 2, Tier 3, Tier 4 (Stationary Fuel, Gas, Heat/Cooling) | Each tier form renders correctly; calculations produce non-zero tCO₂e | ☐ |
| 3.13 | Verify `EmissionFactorBlock` component shows EF source (NGA/DEFRA/Custom) | Dropdown filters by source; auto-selects default; shows category/subcategory | ☐ |
| 3.14 | Verify `DataExceptions` "Advanced Options" panel | Checkboxes for "No EF available", "High uncertainty", "Custom override" toggle custom EF fields | ☐ |

### 3C. Energy — Edit Records

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 3.15 | Click **Edit (Pencil)** icon on an existing record | Modal re-opens with all fields pre-populated; `editRecord` prop populates state | ☐ |
| 3.16 | Change a field; click "Save Entry" | Record updates; toast confirms; table shows updated data | ☐ |
| 3.17 | Click **Edit** on a **draft** | Modal opens pre-populated; "Save as Draft" updates in-place; "Save Entry" promotes draft→final | ☐ |

### 3D. Energy — Delete Records

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 3.18 | Click **Delete (Trash)** icon on a record | Confirmation dialog appears | ☐ |
| 3.19 | Confirm delete | Toast "Deleted"; record removed from table; KPI cards + chart update | ☐ |
| 3.20 | Cancel delete | Dialog closes; record remains | ☐ |

### 3E. Energy — Drafts

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 3.21 | Toggle "Drafts" switch to ON | Table shows only draft records; dedicated empty state if no drafts ("You don't have any saved drafts yet.") | ☐ |
| 3.22 | Toggle "Drafts" switch to OFF | Table shows final/promoted records only | ☐ |
| 3.23 | Promote a draft (Edit → Save Entry) | Draft disappears from drafts view; appears in final view; `draftId` → POST promotes correctly | ☐ |

### 3F. Energy — Import CSV

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 3.24 | Click "Import" button | Import modal opens with "Download CSV Template" link | ☐ |
| 3.25 | Download template; verify headers | Headers match expected import columns | ☐ |
| 3.26 | Upload a valid CSV with 2-3 sample rows | Toast shows "Imported: N, Errors: 0"; records appear in dashboard | ☐ |
| 3.27 | Upload a CSV with invalid data | Toast shows import errors; error details expandable; no partial imports | ☐ |

### 3G. Energy — Persistence & Refresh

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 3.28 | Add entry; **refresh the page** | Record still visible in dashboard; KPI totals match pre-refresh | ☐ |
| 3.29 | Edit record; refresh page | Edited values persist | ☐ |
| 3.30 | Delete record; refresh page | Record remains deleted | ☐ |

### 3H. Energy — Analytics API (`/api/ghg/energy/analytics`)

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 3.31 | Open DevTools Network tab; load Energy dashboard | Verify GET to `/api/ghg/energy/analytics` returns scope1/2 totals, breakdown by type, monthly trend, scope3 cat3 totals | ☐ |

---

## SECTION 4 — BUSINESS TRAVEL MODULE

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 4.1 | Navigate to `/dashboard/ghg/emissions/business-travel` | Dashboard loads; KPI cards; bucket filter tabs (Air Travel / Road Rail / Accommodation / Event Spaces) | ☐ |
| 4.2 | Verify **empty state** | "No entries yet" message | ☐ |
| 4.3 | Click "Add Entry" → `BusinessTravelGateway` opens | Step 1: bucket selector; Step 2: details; Step 3: tier; Step 4: entry; Step 5: result | ☐ |
| 4.4 | Select "Air Travel" bucket; fill Tier 1/2/3 fields | Calculation produces tCO₂e; result breakdown shows per-passenger values | ☐ |
| 4.5 | Repeat for Road Rail, Accommodation, Event Spaces | Each bucket has correct tier forms; calculations produce results | ☐ |
| 4.6 | Save as Draft → toggle Drafts view | Draft appears; promote to final works | ☐ |
| 4.7 | Save Entry → record appears in table | KPI cards update | ☐ |
| 4.8 | Edit record → verify pre-population | All fields restore correctly | ☐ |
| 4.9 | Delete record → confirm → record removed | Table + KPIs update | ☐ |
| 4.10 | Import CSV → template download → upload | Import modal works; records created | ☐ |
| 4.11 | **Refresh page** → verify persistence | All records, edits, deletes persist | ☐ |

---

## SECTION 5 — PURCHASED GOODS (Cat 1 & 2) MODULE

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 5.1 | Navigate to `/dashboard/ghg/emissions/goods-services` | Dashboard loads; KPI cards (total, avg intensity, count); category/type filter tabs | ☐ |
| 5.2 | Verify **empty state** | "No entries yet" message | ☐ |
| 5.3 | Click "Add Entry" → `PurchasedGoodsFormModal` opens with `PurchasedGoodsGateway` | Step 1: item type selector + tier selector; Step 2: entry form + transport section | ☐ |
| 5.4 | Select "Goods" item type; select Tier 1 | Tier 1 form: spend-based calculation fields | ☐ |
| 5.5 | Fill form; verify `LiveCalcPreview` updates | Calculated tCO₂e for goods + transport | ☐ |
| 5.6 | Select Tier 2 (supplier-specific); verify supplier EF fields | Supplier EF input + EF block | ☐ |
| 5.7 | Select Tier 3 (average product); verify product category selector | Category dropdown loads from constants | ☐ |
| 5.8 | Select Tier 4 (BOM); verify BOM table | Add row; material, quantity, unit fields work; multiple rows aggregate | ☐ |
| 5.9 | Save Entry → verify record appears in table | KPI cards update; tier badge shows correct tier color | ☐ |
| 5.10 | Edit record → verify pre-population | All tier data, transport section, BOM rows restore | ☐ |
| 5.11 | Delete record → confirm → removed | Table + KPIs update | ☐ |
| 5.12 | Toggle Drafts → create draft → promote | Draft lifecycle works end-to-end | ☐ |
| 5.13 | **Refresh page** → verify all records persist | Yes | ☐ |

---

## SECTION 6 — WASTE & REUSE MODULE

### 6A. Waste Dashboard (`/dashboard/ghg/emissions/waste-reuse`)

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 6.1 | Navigate to Waste dashboard | KPI cards (total scope3, biogenic CO₂); module tabs (Solid Waste / Wastewater); monthly trend chart; records table | ☐ |
| 6.2 | Verify **empty state** | "No entries yet" for both Solid and Wastewater tabs | ☐ |
| 6.3 | Switch between Solid Waste / Wastewater tabs | Table filters; chart updates; KPI cards update | ☐ |

### 6B. Waste — Add Entry via Gateway

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 6.4 | Click "Add Entry" → `WasteGateway` opens | Step 1 (Gate): Solid Waste or Wastewater selector; Step 2: Details; Step 3: Tier; Step 4: Entry; Step 5: Result | ☐ |
| 6.5 | Select **Solid Waste** → select Tier 1 | Tier 1: waste type, weight (tonnes), % recycled/landfill/incinerated/compos | ☐ |
| 6.6 | Fill Tier 1; verify calculation | tCO₂e = sum(weight × fraction × treatmentEF); biogenic CO₂ tracked separately | ☐ |
| 6.7 | Select **Solid Waste** → select Tier 2A | Transport + treatment pipeline; EF selectors for both freight and treatment | ☐ |
| 6.8 | Select **Solid Waste** → select Tier 2B | Density converter (volume→weight); pushes estimated weight into Tier 2A pipeline | ☐ |
| 6.9 | Select **Solid Waste** → select Tier 3 | Supplier-specific EFs; manual override | ☐ |
| 6.10 | Select **Wastewater** → select Tier 1 | Flow rate + avg COD + population equivalent; methane formula: COD × MCF × 0.25 × 28 / 1000 | ☐ |
| 6.11 | Select **Wastewater** → select Tier 2 | Industrial trade waste flag; `codMgPerLiter` field; explicit 0 → methane formula still runs | ☐ |
| 6.12 | Select **Wastewater** → select Tier 3 | Direct methane measurement; flow + CH₄ concentration | ☐ |
| 6.13 | Verify result breakdown hides zero values | Non-zero components shown; zero components hidden via `> 0` guard | ☐ |
| 6.14 | Verify "Outside of Scopes" memo card shows biogenic CO₂ | Separate from Scope 3.5 total | ☐ |

### 6C. Waste — CRUD + Persistence

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 6.15 | Save as Draft → toggle Drafts view | Draft appears; dedicated empty state when no drafts | ☐ |
| 6.16 | Save Entry → record in table | KPI cards + chart update | ☐ |
| 6.17 | Edit record → pre-population | All step data restores (gate selection, tier, entry values) | ☐ |
| 6.18 | Delete record → confirm → removed | Table + KPIs update | ☐ |
| 6.19 | Import CSV → template → upload | Import modal works | ☐ |
| 6.20 | **Refresh page** → all data persists | Yes | ☐ |

---

## SECTION 7 — EMPLOYEE COMMUTING & TELEWORKING MODULE

### 7A. Employee Commuting Dashboard (`/dashboard/ghg/emissions/employee-commuting`)

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 7.1 | Navigate to Employee Commuting dashboard | KPI cards (total, commute, WFH, headcount); monthly trend chart; records table with tier + mode badges | ☐ |
| 7.2 | Verify **empty state** | "No entries yet" | ☐ |
| 7.3 | Verify search bar filters table | Text match on mode/location/notes | ☐ |

### 7B. Employee Commuting — Add Entry via Gateway

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 7.4 | Click "Add Entry" → `EmployeeCommutingGateway` opens | Step 1 (Baseline): headcount, FY, months active, fully remote checkbox | ☐ |
| 7.5 | **Fully Remote scenario**: check "100% remote" → skip to result | WFH splitter calculates emissions: IT 0.54 kWh/day, cooling 0.26 kWh/day, heating 35 MJ/day; grid EF from postcode | ☐ |
| 7.6 | **Normal scenario**: enter headcount, uncheck fully remote | Step 2 (Tier Selection): Tier 1 (Survey), Tier 2 (Regional), Tier 3 (National) | ☐ |
| 7.7 | Select Tier 1 → Step 3 (Entry): survey builder | Add rows for each mode (car, bus, train, cycle, walk); %, distance, days/week; verify extrapolation firewall at 15% threshold | ☐ |
| 7.8 | Submit Tier 1 with <15% response rate | Warning shown; results extrapolated | ☐ |
| 7.9 | Select Tier 2 → Step 3 (Entry): regional averages | Postcode selector; 5 census datasets; auto-populates regional mode shares | ☐ |
| 7.10 | Select Tier 3 → Step 3 (Entry): national averages | 4 national profiles; auto-populates defaults | ☐ |
| 7.11 | Verify Step 4 (Result): WTW breakdown | Tank-to-wheel AND well-to-wheel emissions shown (SBTi compliance); WFH component shown separately | ☐ |

### 7C. Employee Commuting — CRUD + Persistence

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 7.12 | Save as Draft → verify draft view | Draft appears; dedicated empty state | ☐ |
| 7.13 | Save Entry → record in table | KPI cards update; headcount reflects in KPI | ☐ |
| 7.14 | Edit record → verify pre-population | Baseline data, tier selection, entry values, WFH data all restore | ☐ |
| 7.15 | Delete record → confirm → removed | Table + KPIs update | ☐ |
| 7.16 | Import CSV → template → upload | Import works | ☐ |
| 7.17 | **Refresh page** → all data persists | Yes | ☐ |

---

## SECTION 8 — LEASED ASSETS MODULE

### 8A. Leased Assets Dashboard (`/dashboard/ghg/emissions/leased-assets`)

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 8.1 | Navigate to Leased Assets dashboard | Asset category tabs (Real Estate / Vehicles & Equipment); KPI cards; trend chart; records table | ☐ |
| 8.2 | Verify **empty state** | "No entries yet" | ☐ |
| 8.3 | Switch between Real Estate / Vehicles & Equipment tabs | Table filters; KPIs update; chart updates | ☐ |

### 8B. Leased Assets — Add Entry via Gateway (5-step wizard)

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 8.4 | Click "Add Entry" → `LeasedAssetsGateway` opens | Step 1 (Routing): Upstream/Downstream, Control Method (Operating/Finance, Lessor) | ☐ |
| 8.5 | Select Real Estate + Operating Lease → Step 2 (Details): postcode, floor area, building class | Postcode→region mapping auto-selects intensity multiplier; building class dropdown (A, B, C) | ☐ |
| 8.6 | Step 3 (Tier): select Tier 1/2/3 | Tier 1: area-based; Tier 2: energy consumption; Tier 3: direct meter | ☐ |
| 8.7 | Step 4 (Entry): fill form fields | Real-time preview via `calculateLeasedAsset` with cancelled flag | ☐ |
| 8.8 | Step 5 (Result): breakdown display | Scope 1+2 vs Scope 3 breakdown; zero values hidden | ☐ |
| 8.9 | Select Vehicles & Equipment + Finance Lease | Step 2 shows different fields (vehicle type, engine, fuel, usage) | ☐ |
| 8.10 | Complete entry; verify `LiveCalcPreview` updates | Async calculation cancels previous on re-input | ☐ |

### 8C. Leased Assets — CRUD + Persistence

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 8.11 | Save as Draft → toggle Drafts | Dedicated draft empty state; draft→final promotion works | ☐ |
| 8.12 | Save Entry → record in table | KPIs + chart update | ☐ |
| 8.13 | Edit record → all 5 steps pre-populated | `inputSnapshot` restores routing, details, tier, entry state; "← Back" button closes modal when editing | ☐ |
| 8.14 | Delete record → confirm → removed | Table + KPIs update | ☐ |
| 8.15 | Import CSV → template → upload | Import works | ☐ |
| 8.16 | **Refresh page** → all data persists | Yes | ☐ |

---

## SECTION 9 — FRANCHISES MODULE

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 9.1 | Navigate to `/dashboard/ghg/emissions/franchises` | Dashboard loads; KPI cards; destination breakdown bars; trend chart; records table | ☐ |
| 9.2 | Verify **empty state** | "No entries yet" | ☐ |
| 9.3 | Click "Add Entry" → 5-step `FranchisesGateway` | Step 1 (Routing): Operator selection; Step 2 (Details): franchise count, sector | ☐ |
| 9.4 | Select "QSR (Quick Service Restaurant)" sector | QSR fugitive proxy applies; warning shown | ☐ |
| 9.5 | Step 3 (Tier): select Tier 1/2/3 | Tier 1 warning about spend proxy; Tier 3 warning about primary data requirements | ☐ |
| 9.6 | Select Tier 2 → Step 4 (Entry): EEIO by sector | Sector×spend→emissions formula; EF from `efService` | ☐ |
| 9.7 | Save Entry → record appears | Destination breakdown bar updates | ☐ |
| 9.8 | Edit record → all steps pre-populated | Yes | ☐ |
| 9.9 | Delete record → confirm → removed | Table + bars update | ☐ |
| 9.10 | Drafts toggle → draft→final promotion | Works | ☐ |
| 9.11 | Import CSV → template → upload | Works | ☐ |
| 9.12 | **Refresh page** → all data persists | Yes | ☐ |

---

## SECTION 10 — PROCESS EMISSIONS MODULE

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 10.1 | Navigate to `/dashboard/ghg/emissions/process-emissions` | Dashboard loads; sector filter dropdown; KPI cards (total, entries, abatement); trend chart; records table | ☐ |
| 10.2 | Verify **empty state** | "No entries yet" | ☐ |
| 10.3 | Click "Add Entry" → 4-step `ProcessEmissionsGateway` | Step 1 (Details): sector dropdown; Step 2 (Tier): T1/T2/T3/T4 selection | ☐ |
| 10.4 | Select **Tier 1** (CEMS) → Step 3 (Entry): pollutant × concentration × flow rate | Formula: mass × GWP / 1000 → tCO₂e | ☐ |
| 10.5 | Select **Tier 2** (Stoichiometry) → Step 3 (Entry): input material, purity, fraction reacted | Formula: input × purity × fractionReacted × MWR × GWP × (1-abatement) / 1000 | ☐ |
| 10.6 | Select **Tier 3** (Production intensity) → Step 3 (Entry): output tonnes, industry factor | Formula: outputTonnes × factor × GWP × (1-abatement); already in tCO₂e | ☐ |
| 10.7 | Select **Tier 4** (Spend) → Step 3 (Entry): spend amount, market price | Pipeline: spend → estimatedWeight → Tier 2 stoichiometry; /1000 for tCO₂e | ☐ |
| 10.8 | Enable "Abatement" checkbox on Tier 2/3/4 | Abatement % field appears; result shows `beforeAbatementCO2e` in kg (audit trail) | ☐ |
| 10.9 | Save Entry → record in table | Sector badge, tier badge, abatement indicator display correctly | ☐ |
| 10.10 | Edit record → all steps pre-populated | Sector, tier, entry values, abatement toggle all restore | ☐ |
| 10.11 | Delete record → confirm → removed | Yes | ☐ |
| 10.12 | Drafts → draft→final promotion | Works | ☐ |
| 10.13 | Import CSV → template → upload | Works | ☐ |
| 10.14 | **Refresh page** → all data persists | Yes | ☐ |

---

## SECTION 11 — SOLD PRODUCTS MODULE (Cat 10/11/12)

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 11.1 | Navigate to `/dashboard/ghg/emissions/sold-products` | Dashboard loads; KPI cards; product breakdown bars; trend chart; records table | ☐ |
| 11.2 | Verify **empty state** | "No entries yet" | ☐ |
| 11.3 | Click "Add Entry" → `SoldProductsGateway` | 3-category wizard: Cat 10 (Sold), Cat 11 (Use), Cat 12 (End-of-life) | ☐ |
| 11.4 | Select **Cat 10**: fill product classification, quantity, lifetime | Tier calculation for processing of sold products | ☐ |
| 11.5 | Select **Cat 11**: fill usage profile, energy consumption | Use-phase emissions calculation | ☐ |
| 11.6 | Select **Cat 12**: fill disposal method, weight, %recycled/landfill | End-of-life treatment calculation | ☐ |
| 11.7 | Save Entry → record appears; verify product classification badge | All 3 categories calculate independently; badge shows cat number | ☐ |
| 11.8 | Edit record → verify pre-population | All category data restores | ☐ |
| 11.9 | Delete record → confirm → removed | Yes | ☐ |
| 11.10 | Drafts → promote; Import → CSV | Both work | ☐ |
| 11.11 | **Refresh page** → data persists | Yes | ☐ |

---

## SECTION 12 — INVESTMENTS MODULE (Cat 15)

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 12.1 | Navigate to `/dashboard/ghg/emissions/investments` | Dashboard loads; KPI cards; asset class breakdown bars; trend chart; records table | ☐ |
| 12.2 | Click "Add Entry" → 4-step `InvestmentsGateway` | Details → Tier → Entry → Result | ☐ |
| 12.3 | Select asset class (Equity/Debt/Sovereign/Project Finance) | Tier options change per asset class | ☐ |
| 12.4 | Fill Tier 1/2/3 fields | Financed emissions, facilitated emissions, insurance-associated emissions; DQ scores | ☐ |
| 12.5 | Save Entry → record appears | Breakdown bars update; DQ score indicators show | ☐ |
| 12.6 | Edit/Delete/Draft/Import/Refresh | All CRUD operations work | ☐ |

---

## SECTION 13 — AGRICULTURAL EMISSIONS MODULE

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 13.1 | Navigate to `/dashboard/ghg/emissions/agricultural-emissions` | Dashboard loads; tier filter tabs; KPI cards; records table | ☐ |
| 13.2 | Click "Add Entry" → 4-step gateway | Details → Tier → Entry → Result | ☐ |
| 13.3 | Select Tier 1 (livestock): headcount × emission factor per animal type | Enter cattle/sheep/pigs count; EF from constants | ☐ |
| 13.4 | Select Tier 2 Livestock: detailed diet/manure management | Advanced livestock model | ☐ |
| 13.5 | Select Tier 2 Crop: fertilizer × crop type × area | N₂O from fertilizer calculation | ☐ |
| 13.6 | Select Tier 3/4: direct measurement / spend-based | Tier forms render correctly | ☐ |
| 13.7 | Edit/Delete/Draft/Import/Refresh | All CRUD works | ☐ |

---

## SECTION 14 — TRANSPORTATION & DISTRIBUTION MODULE

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 14.1 | Navigate to `/dashboard/ghg/emissions/transportation-distribution` | Dashboard loads; Freight/Warehousing tabs; KPI cards; records table | ☐ |
| 14.2 | Click "Add Entry" → 5-step `TransportGateway` | Routing → Details → Tier → Entry → Result | ☐ |
| 14.3 | Select Freight + Inbound/Outbound + Who-paid | Routing logic correct for Scope 3 category selection | ☐ |
| 14.4 | Fill Tier 1 (distance×weight×EF) / Tier 2 (fuel-based) / Tier 3 (spend) | Calculations produce tCO₂e | ☐ |
| 14.5 | Select Warehousing: warehouse area × energy intensity × grid EF | Warehousing emissions calculate | ☐ |

---

## SECTION 15 — REFRIGERANTS MODULE

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 15.1 | Navigate to `/dashboard/ghg/emissions/fugitive-emissions-ac` | Dashboard loads; search; path filter; refrigerant type filter; KPI card; records table | ☐ |
| 15.2 | Click "Add Entry" → `RefrigerantsGateway` | 3-step: Path selection → Details → Result | ☐ |
| 15.3 | Select Path A (Routine Maintenance): gas type, charge size, leak rate | Refrigerant GWP from lookup; leakage × GWP = tCO₂e | ☐ |
| 15.4 | Select Path B (Equipment Disposal): gas type, charge size, disposal method | Disposal emissions based on recovery efficiency | ☐ |
| 15.5 | Select Path C (Annual Estimation): gas type, annual consumption | Simplified annual estimation method | ☐ |
| 15.6 | Edit: verify pre-population in `RefrigerantFormModal` | All path data restores | ☐ |

---

## SECTION 16 — WATER USAGE MODULE

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 16.1 | Navigate to `/dashboard/ghg/emissions/water` | Dashboard loads; source filter; trend chart; records table | ☐ |
| 16.2 | Click "Add Entry" → 4-step `WaterUsageGateway` | Details → Tier → Entry → Result | ☐ |
| 16.3 | Select water source (Municipal/Groundwater/Surface/Recycled) | Tier options per source | ☐ |
| 16.4 | Fill Tier 1 (volume) / Tier 2 (volume + energy intensity) / Tier 3 (supplier-specific) | Calculations produce tCO₂e | ☐ |

---

## SECTION 17 — SUPPLIER EMISSIONS / SUPPLY CHAIN

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 17.1 | Navigate to `/dashboard/ghg/supplier-emissions` | Dashboard loads; `SupplierKpiRibbon` (total spend, total carbon, avg intensity); `SupplierFilters`; `SupplierGrid` | ☐ |
| 17.2 | Verify search filters table | Text match on supplier name | ☐ |
| 17.3 | Verify category/status/risk/data-tier filter dropdowns | Each filters the supplier grid | ☐ |
| 17.4 | Verify "Last Updated" timestamp shows | Date/time visible | ☐ |

---

## SECTION 18 — VEHICLE & EQUIPMENT REGISTRY

### 18A. Vehicle Registry (`/dashboard/ghg/vehicle-registry`)

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 18.1 | Navigate to `/dashboard/ghg/vehicle-registry` | Vehicle table loads; search; class filter; fuel filter; KPI summary cards | ☐ |
| 18.2 | Click "Add Vehicle" → `AddVehicleModal` | Form: vehicle type, fuel type, engine size, annual km, fuel consumption; calculation runs | ☐ |
| 18.3 | Save vehicle → appears in table | Annual tCO₂e calculated; mobile combustion emissions stored | ☐ |
| 18.4 | Edit vehicle → pre-populated; save updates | Works | ☐ |
| 18.5 | Delete vehicle → confirm → removed | Yes | ☐ |
| 18.6 | Import CSV → vehicles created in bulk | Import modal works | ☐ |
| 18.7 | Toggle Drafts | Draft vehicles shown/hidden | ☐ |
| 18.8 | **Refresh page** → all data persists | Yes | ☐ |

### 18B. Equipment Registry (`/dashboard/ghg/equipment-registry`)

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 18.9 | Navigate to `/dashboard/ghg/equipment-registry` | Equipment table loads; search; class/fuel filters; summary cards | ☐ |
| 18.10 | CRUD operations (Add/Edit/Delete/Draft/Import) | Same pattern as Vehicle Registry; equipment-specific fields (hours, fuel consumption, spend) | ☐ |

---

## SECTION 19 — MATERIALITY ASSESSMENT

### 19A. Materiality Dashboard (`/dashboard/materiality`)

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 19.1 | Navigate to `/dashboard/materiality` | Assessment table loads; search bar; standard/approach badges; Pencil/Trash2 action buttons | ☐ |
| 19.2 | Verify **empty state** | "No assessments yet"; "Create Assessment" button | ☐ |
| 19.3 | Click "Create Assessment" | Navigates to `/dashboard/materiality/assess` | ☐ |

### 19B. Materiality Wizard (6 steps)

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 19.4 | **Step 1 — Company Profile**: fill company name, reporting year; select Standard (ISSB/GRI/ESRS) and Approach (Impact/Financial/Double); click "Map Industry" | Industry auto-suggest from NACE/GICS `$vectorSearch`; suggestion cards appear; no auto-fill (user selects) | ☐ |
| 19.5 | Add value chain activity nodes; drag to arrange | Nodes have Edit/Delete; │ "Add Node" button works | ☐ |
| 19.6 | Verify all text is readable (no white-on-white) | All inputs have `text-black`; placeholders are `text-gray-500`; inactive tabs are `text-gray-600` | ☐ |
| 19.7 | **Step 2 — Stakeholder**: add stakeholder buckets; generate survey link; set weights | Token generation via `/api/survey/generate-token` works; survey link copies to clipboard | ☐ |
| 19.8 | **Step 3 — IRO Register**: baseline aggregation of material topics; classification grid with ESRS reference tags | IROs listed; classification (Actual/Potential, Financial/Impact) selectable; ESRS tags visible | ☐ |
| 19.9 | **Step 4 — Scoring**: impact scoring (Scale, Scope, Irremediability 1-5); financial scoring (Strategic Risk, Enterprise Value 1-5); deviation justification field | RBAC enforced if scoring locked; deviation must have text justification; thresholds auto-calculate | ☐ |
| 19.10 | **Step 5 — Financial**: 3-tier uncertainty modeler | Tier 1 (optimistic), Tier 2 (most likely), Tier 3 (pessimistic) with weighted probability; quantified financial ranges | ☐ |
| 19.11 | **Step 6 — Results**: threshold sliders (X/Y axis); SVG scatter matrix of material topics; audit trail; board sign-off toggle | Scatter matrix renders correctly; dragging threshold sliders re-classifies topics; audit trail shows changes | ☐ |
| 19.12 | Click "Save" or "Complete" | Assessment saved; redirects to dashboard; record appears in table | ☐ |

### 19C. Materiality — Edit + Delete

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 19.13 | Click **Pencil** (Edit) on an existing assessment | Wizard opens pre-populated with all 6 steps' data | ☐ |
| 19.14 | Modify a field; re-save | Changes persist; dashboard table updates | ☐ |
| 19.15 | Click **Trash** (Delete) → confirm | Assessment removed from table; backend deletes from `materiality_assessments` | ☐ |

### 19D. Materiality — Survey Campaign

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 19.16 | Navigate to `/dashboard/materiality/campaign?id=...` | Campaign manager loads; Setup/Directory/Tracking tabs | ☐ |
| 19.17 | Create campaign; add stakeholders; send survey | Emails sent (or logged); tokens generated; `materiality_survey_tokens` populated | ☐ |
| 19.18 | Open survey link `/survey/[token]` in incognito | Welcome → Assessment → Review → Success flow works | ☐ |
| 19.19 | Submit survey → verify 409 on double-submit | First submit: success. Second submit: 409 "Survey already submitted" | ☐ |

---

## SECTION 20 — SCENARIO ANALYSIS

### 20A. Scenario Dashboard (`/dashboard/scenario`)

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 20.1 | Navigate to `/dashboard/scenario` | Scenario dashboard loads; setup wizard or scenario configuration tabs visible | ☐ |
| 20.2 | Run **Setup Wizard** (`ScenarioSetupWizard`): select time horizon, NGFS scenarios | Step 1→2→3→4→5 flow works; config saves to `scenario_config` | ☐ |
| 20.3 | Add assets via `EnhancedAssetForm` | Asset added; appears in asset table; lat/lon + value fields | ☐ |
| 20.4 | Run **Physical Risk** → verify `HazardMap` + `PhysicalRiskHEVPanel` | HxExV calculation runs; hazard exposure by asset shows; 3 NGFS scenarios, 3 horizons | ☐ |
| 20.5 | Verify `HazardBreakdownCharts` | Charts render per peril (flood, heat, fire, storm, etc.) | ☐ |
| 20.6 | Run **Transition Risk** → `TransitionRiskRegister` + `TransitionRiskLibrary` | Library loads from `lci_risk_library`; auto-calc runs; VaR values populate | ☐ |
| 20.7 | Run **Opportunity Mapping** (Screen 5): open `OpportunityMappingCanvas` | Left: identified risk cards; Right: mapped opportunities; searchable `OpportunityLibrary` sidebar | ☐ |
| 20.8 | Click opportunity from library → map to risk | Risk dropdown shows "Compatible Risks" (matching `mitigatesRiskCategories`) + "Other Material Risks" (dimmed) | ☐ |
| 20.9 | Verify `OpportunitiesRegister` table | Sortable; opportunity name, type, mapped risk, potential value ($250K placeholder), readiness status | ☐ |
| 20.10 | Unmap opportunity → `OpportunityCard` shows | Unmap removes mapping; backend `deleteMany` syncs stale records | ☐ |
| 20.11 | Run **Risk Quantification** → `RiskQuantificationTable` + `RiskQuantificationModal` | Financial impact values per scenario/horizon; save to `scenario_risk_quantifications` | ☐ |
| 20.12 | Run **Financial Modeler** → `FinancialModeler` + `FinancialImpactByScenario` | Scenario-based rows; saves to `scenario_financial_modeler` | ☐ |
| 20.13 | Run **Monte Carlo** → `MonteCarloPanel` | 10K-100K runs; distribution chart renders; percentiles (P5, P50, P95) display | ☐ |
| 20.14 | Verify **Copula** → `CopulaCorrelationPanel` | Correlation matrix renders; scenario dependency modeling | ☐ |
| 20.15 | Verify **Climate VaR** → `ClimateVaRDashboard` | VaR breakdown bars (Carbon Liability, Stranded Assets, Revenue at Risk, Physical EAL); total VaR KPI; per-scenario comparison | ☐ |
| 20.16 | Verify **ICAAP** → `ICAAPCapitalPanel` | Capital buffer calculation from transition + physical + Monte Carlo outputs | ☐ |
| 20.17 | Verify **Credit Metrics** → `CreditMetricsPanel` | Credit impact assessment loads | ☐ |
| 20.18 | Verify **ERM Integration** → `ERMIntegration` + `ERMMatrix` | ERM entries save/load; matrix visualization renders | ☐ |
| 20.19 | Verify **Executive Summary** → `ExecutiveSummary` + `ExecutiveKPIRibbon` | Summary text saves; KPI ribbon shows aggregated values | ☐ |
| 20.20 | Verify **Resilience Evaluation** → `ResilienceEvaluation` | Strategy flexibility, diversification, readiness scores | ☐ |

### 20B. Scenario Analysis — Persistence

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 20.21 | Add/change data in any scenario panel → **refresh page** | All configurations, assets, risks, quantifications, mappings persist | ☐ |
| 20.22 | Verify NGFS data panel | Scenario variables render; filters for region/year/variable work | ☐ |

---

## SECTION 21 — TRANSITION PLANNING MODULE

### 21A. Transition Planning Dashboard (`/dashboard/transition-planning`)

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 21.1 | Navigate to `/dashboard/transition-planning` | Dashboard loads; 4 tabs (Actions / External Trends / MAC Curve / Warming Scenarios); 4 KPI cards (total abatement, savings, avg payback, action count) | ☐ |
| 21.2 | Verify **empty state** when no actions | "No actions yet"; empty table; zero KPIs | ☐ |

### 21B. Transition Planning — Actions CRUD

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 21.3 | Click "Add Action" → `ActionModal` opens | Form: name, description, category, scope, capital investment, energy savings, emission reduction %, useful life, solution browser integration | ☐ |
| 21.4 | Fill form; verify ROI preview updates in real-time | MAC ($/tCO₂e), payback period (years), total abatement (tCO₂e), net savings ($) calculated | ☐ |
| 21.5 | Save Action → appears in table | KPI cards update; MAC curve point appears | ☐ |
| 21.6 | Click **Edit** (context menu or three-dot) | Modal opens pre-populated; save updates chart | ☐ |
| 21.7 | Click **Delete** (context menu) → confirm | Action removed; KPI cards + MAC curve update | ☐ |
| 21.8 | Open context menu; test click-outside closes; test Escape key closes | Both work; no sticky menus | ☐ |
| 21.9 | **Duplicate** action via context menu | Copies action with slightly modified name | ☐ |

### 21C. Transition Planning — MAC Curve

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 21.10 | Navigate to MAC Curve tab | Scatter chart renders; X-axis = cumulative abatement (tCO₂e); Y-axis = MAC ($/tCO₂e); bubbles color-coded by scope/category | ☐ |
| 21.11 | Verify sorted table below chart | Rows sorted by MAC ascending; cumulative abatement column sums correctly | ☐ |
| 21.12 | Verify reference line labels do not overlap | Labels repositioned to avoid collision | ☐ |
| 21.13 | Verify zero payback does not show Infinity | Actions with zero investment show "N/A" or "0" | ☐ |

### 21D. Transition Planning — External Trends

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 21.14 | Navigate to External Trends tab | 3 trend toggles (Grid Decarbonization, Fleet EV, Supply Chain); sparkline preview; intensity slider | ☐ |
| 21.15 | Toggle Grid Decarbonization → adjust intensity slider | Chart updates; custom notes field saves/loads; old default notes stripped | ☐ |
| 21.16 | **Refresh page** → external trends config persists | Slider positions, toggles, custom notes restored | ☐ |

### 21E. Transition Planning — Warming Scenarios

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 21.17 | Navigate to Warming Scenarios tab | SSP comparison chart (recharts ComposedChart); scenario selector; scope breakdown; reference lines | ☐ |

---

## SECTION 22 — SOLUTIONS LIBRARY (DRAWDOWN, IRENA, IPCC)

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 22.1 | Navigate to `/dashboard/ghg/emissions/solutions` | Solutions Dashboard loads; sector filter tabs; search; KPI cards (total reduction, annual reduction, entries, cost efficiency) | ☐ |
| 22.2 | Click "Add Entry" → 4-step `SolutionsGateway` | Catalog → Details → Entry → Result | ☐ |
| 22.3 | Browse solution catalog; search by name/category | Catalog loads from `ghg_solutions`; search filters; classification badges show (Highly Recommended / Worthwhile / Keep Watching / Not Recommended / Coming Soon) | ☐ |
| 22.4 | Select a solution; fill adoption parameters | Reduction calculation runs; tCO₂e reduction per year | ☐ |
| 22.5 | Save Entry → record in table | KPI cards update; classification badge shows | ☐ |
| 22.6 | Edit/Delete/Draft | All CRUD works | ☐ |

---

## SECTION 23 — REPORTING MODULE

### 23A. Report Generator (`/dashboard/report`)

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 23.1 | Navigate to `/dashboard/report` | `ReportingDashboard` loads; landing view with "Create New Report" button | ☐ |
| 23.2 | Click "Create New Report" → `SetupModal` opens | Framework selector cards (IFRS S1/S2, TCFD, ASRS); sync animation; step counter | ☐ |
| 23.3 | Select framework → Smart Canvas editor opens | Section navigation sidebar; intelligence sidebar; auto-save with debounce; section status badges (empty/draft/review/complete) | ☐ |
| 23.4 | Add content to sections; toggle status | Status updates persist; auto-save fires on change | ☐ |
| 23.5 | **Refresh page** → report content persists | Yes | ☐ |

### 23B. GHG Reports (`/dashboard/ghg/reports`)

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 23.6 | Navigate to `/dashboard/ghg/reports` | Tab navigation (Summary/Trends/Inventory/Scope3); scope visibility toggles; DonutChart; StackedMonthlyChart; MultiYearTrendChart; TrendFilterRibbon | ☐ |
| 23.7 | Switch between Summary / Trends / Inventory / Scope3 tabs | Each tab loads correct charts/tables | ☐ |
| 23.8 | Verify Print/Download button | Triggers print or CSV download | ☐ |

---

## SECTION 24 — EF MANAGEMENT (EMISSION FACTOR LIBRARY)

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 24.1 | Open DevTools Network tab; navigate to any emission module (e.g., Energy) | Verify GET to `/api/ghg/ef-libraries` returns EF data (3-tier: cache→MongoDB→fallback) | ☐ |
| 24.2 | Verify `EmissionFactorBlock` component shows source label | NGA/DEFRA/IPCC/EPA/Google/Electricity Maps/Custom badge displayed | ☐ |
| 24.3 | Hover over EF source label | Tooltip or sub-label with source version (e.g., "NGA 2025", "DEFRA 2025") | ☐ |
| 24.4 | Select "Custom EF" override in `EmissionFactorBlock` | Custom value input field appears; saved with record | ☐ |
| 24.5 | POST custom EF to `/api/ghg/ef-libraries` | Custom EF stored in `ef_libraries`; retrievable via GET | ☐ |

---

## SECTION 25 — CROSS-CUTTING CONCERNS

### 25A. Navigation

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 25.1 | Click every link in `GHGAppShell` sidebar | Each navigates to correct route; no 404s; no console errors | ☐ |
| 25.2 | Verify sidebar "Emissions" section collapses/expands | Toggle works; state persists during session | ☐ |
| 25.3 | Navigate to `/` → redirects to `/login` (unauthenticated) or `/dashboard` (authenticated) | Correct redirect behavior | ☐ |

### 25B. Search, Filter, Sort, Pagination

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 25.4 | **Search**: type in search bar on any dashboard with records | Table filters in real-time; clears when empty | ☐ |
| 25.5 | **Tab filters**: click each tab on Energy (Electricity/Gas/Stationary Fuel/Heat) | Data, KPIs, chart filter correctly | ☐ |
| 25.6 | **Sector filter**: Process Emissions sector dropdown | Filters table by sector; KPIs update | ☐ |
| 25.7 | **Page refresh**: apply filters, refresh, verify filters persist | URL params persist if implemented; otherwise filters reset (acceptable) | ☐ |

### 25C. Import / Export

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 25.8 | Click **Import** on any module → template download | CSV template downloads with correct headers | ☐ |
| 25.9 | Upload valid CSV → import success toast | Records appear in dashboard | ☐ |
| 25.10 | Upload invalid CSV → error toast with details | Error messages user-friendly; no partial import | ☐ |
| 25.11 | Click **Export/Download** on GHG Reports | CSV/print triggers correctly | ☐ |

### 25D. Draft Functionality

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 25.12 | Verify ALL modules have Drafts toggle | Energy, Business Travel, Purchased Goods, Waste, Employee Commuting, Leased Assets, Franchises, Process Emissions, Sold Products, Investments, Agricultural Emissions, Transport, Refrigerants, Water Usage | ☐ |
| 25.13 | Create draft → toggle to Drafts view → verify dedicated empty state ("You don't have any saved drafts yet.") when no drafts | Text renders correctly | ☐ |
| 25.14 | Promote draft to final → verify record moves from draft view to final view | Correct lifecycle | ☐ |
| 25.15 | Edit final record → save → verify updates (not creating duplicate) | `id` passed in POST, not `draftId` | ☐ |
| 25.16 | Edit draft → Save as Draft → verify in-place update | Same draft ID updated | ☐ |

### 25E. Error Messages, Loading States, Empty States

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 25.17 | **Loading states**: simulate slow network (DevTools → Slow 3G) | Spinner/skeleton visible on every data-fetching dashboard | ☐ |
| 25.18 | **Empty states**: browse to every module with no data | Each shows "No entries yet" or equivalent contextual message; Add/Import buttons visible | ☐ |
| 25.19 | **Error messages**: disconnect backend → trigger action | Toast or inline error shown; app does not crash | ☐ |
| 25.20 | **API errors**: submit invalid form data | Validation error shown; form not lost | ☐ |

### 25F. Mobile Responsiveness (Spot Check)

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 25.21 | Open DevTools device toolbar; set to iPhone 375×812 | Sidebar collapses/hamburger appears; tables scroll horizontally; cards stack vertically | ☐ |
| 25.22 | Test Energy dashboard at mobile width | Content reflows; buttons remain tappable; no overflow | ☐ |
| 25.23 | Test Materiality wizard at mobile width | Steps render in single column; sliders work on touch | ☐ |
| 25.24 | Test public survey page at mobile width | Single column, max-w-3xl, touch-friendly sliders | ☐ |

### 25G. Data Persistence (Final Verification)

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 25.25 | Open MongoDB Compass / `mongosh` → verify each collection has documents after creating records | Collections: `ghg_energy_entries`, `ghg_waste`, `ghg_employee_commuting`, `ghg_leased_assets`, `ghg_franchises`, `ghg_process_emissions`, `ghg_sold_products`, `ghg_investments`, `ghg_refrigerants`, `ghg_transport`, `ghg_business_travel`, `ghg_water_usage`, `ghg_agricultural_emissions`, `ghg_cat_1_2_entries`, `vehicles`, `equipment`, `materiality_assessments`, `scenario_config`, `scenario_transition_risks`, `scenario_physical_risk_outputs`, `scenario_risk_quantifications`, `scenario_opportunity_mappings`, `scenario_financial_modeler`, `scenario_assets`, `ghg_transition_actions`, `ef_libraries` | ☐ |
| 25.26 | Check that `handleSave` always verifies `data.success` before setting result | Browser console shows no "success: false" silent failures | ☐ |

---

## SECTION 26 — GHG CARBON CALCULATION ACCURACY (SPOT CHECK)

| # | Action | Expected | ☐ |
|---|--------|----------|----|
| 26.1 | Energy (Electricity, Tier 1): Enter 100,000 kWh consumption, 0.5 kg CO₂e/kWh EF | Expected: 100,000 × 0.5 / 1000 = 50.0 tCO₂e. Verify dashboard shows 50.0 | ☐ |
| 26.2 | Waste (Solid, Tier 1): Enter 10 tonnes, 100% landfill, landfill EF 0.6 tCO₂e/t | Expected: 10 × 1.0 × 0.6 = 6.0 tCO₂e. Verify result breakdown | ☐ |
| 26.3 | Employee Commuting (Tier 1): 100 employees, 50% car, 10 km, 220 days, 0.15 kg CO₂e/km | Expected: 100 × 0.5 × 10 × 0.15 × 220 / 1000 = 16.5 tCO₂e (WTW). Verify result screen | ☐ |
| 26.4 | Process Emissions (Tier 1): CO₂, 1000 kg | Expected: 1000 × 1 / 1000 = 1.0 tCO₂e | ☐ |
| 26.5 | Process Emissions (Tier 2): 100 kg input, purity 0.98, fraction 0.9, MWR 3.67, GWP 1, no abatement | Expected: 100 × 0.98 × 0.9 × 3.67 × 1 / 1000 = 0.324 tCO₂e. Verify | ☐ |

---

## MASTER SUMMARY

| Module | # of Tests | ☐ Pass | ☐ Fail | ☐ Needs Investigation |
|--------|-----------|--------|--------|----------------------|
| Preparation | 6 | | | |
| Role Dashboards | 19 | | | |
| Main GHG Dashboard | 19 | | | |
| Energy | 31 | | | |
| Business Travel | 11 | | | |
| Purchased Goods | 13 | | | |
| Waste & Reuse | 20 | | | |
| Employee Commuting | 17 | | | |
| Leased Assets | 16 | | | |
| Franchises | 12 | | | |
| Process Emissions | 14 | | | |
| Sold Products | 11 | | | |
| Investments | 6 | | | |
| Agricultural Emissions | 7 | | | |
| Transport & Distribution | 5 | | | |
| Refrigerants | 6 | | | |
| Water Usage | 4 | | | |
| Supplier Emissions | 4 | | | |
| Vehicle Registry | 8 | | | |
| Equipment Registry | 1 | | | |
| Materiality | 19 | | | |
| Scenario Analysis | 22 | | | |
| Transition Planning | 17 | | | |
| Solutions Library | 6 | | | |
| Reporting | 8 | | | |
| EF Management | 5 | | | |
| Cross-Cutting | 26 | | | |
| Calculation Accuracy | 5 | | | |
| **TOTAL** | **~350** | | | |

---

**Instructions for completion:**
- Copy the ☐ column results from each section into this summary table
- Any ☐ Fail items must be fixed before marking the module as stable
- Any ☐ Needs Investigation items require a second pass with DevTools open
- When all sections show 100% Pass, the current implementation is verified stable
