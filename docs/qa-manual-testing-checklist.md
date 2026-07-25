# Full Application Manual QA Checklist

**Instructions**: Execute modules in order. For each step, navigate to the URL, perform the action, mark Pass/Fail/Needs Investigation.

**Execution date**: \_\_\_\_\_\_\_\_\_\_\_\_  **Tester**: \_\_\_\_\_\_\_\_\_\_\_\_  **Browser**: \_\_\_\_\_\_\_\_\_\_\_\_

---

## 0. Pre-Flight Checks

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 0.1 | App loads | Navigate to `http://localhost:3000` | Root page renders without 500 error | ☐ |
| 0.2 | Console errors | Open DevTools Console | Zero 4xx/5xx network errors, zero React hydration errors | ☐ |
| 0.3 | Login page | Click login link or navigate to `/login` | Login form renders with email/password fields | ☐ |
| 0.4 | Forgot password | Click "Forgot Password" | `/login/forgot-password` loads with email field | ☐ |
| 0.5 | Successful login | Enter valid credentials, submit | Redirects to `/dashboard` | ☐ |
| 0.6 | Dashboard loads | After login, observe dashboard screen | KPI cards, charts, and navigation sidebar visible | ☐ |

---

## 1. Main Dashboard (`/dashboard`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 1.1 | KPI cards display | Load dashboard | Emissions total, scope breakdowns, progress % visible | ☐ |
| 1.2 | Charts render | Verify each chart element | Bar/line/pie charts render without SVG errors | ☐ |
| 1.3 | Scope breakdown tabs | Click Scope 1, 2, 3 tabs | Each tab shows filtered data | ☐ |
| 1.4 | Financial year selector | Change financial year dropdown | Dashboard data refreshes for selected year | ☐ |
| 1.5 | Navigation sidebar | Click each nav item | Routes resolve without 404 | ☐ |
| 1.6 | Progress bars | Observe launchpad/progress widgets | Bars animate to correct completion % | ☐ |
| 1.7 | Company switcher | Switch company from dropdown | Dashboard reloads with selected company's data | ☐ |
| 1.8 | Responsive layout | Resize browser to <768px width | Layout collapses to mobile-friendly single column | ☐ |

---

## 2. Onboarding (`/onboarding`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 2.1 | Onboarding form loads | Navigate to `/onboarding` | Company baseline, org boundary, reporting params sections visible | ☐ |
| 2.2 | Company details | Fill company name, industry, revenue | Form accepts input | ☐ |
| 2.3 | Industry classification | Type industry name, observe auto-suggest | NACE/GICS suggestions appear via API | ☐ |
| 2.4 | Org boundary | Set boundary type (Equity/Control) | Boundary tree renders | ☐ |
| 2.5 | Form validation | Submit with empty required fields | Validation errors shown | ☐ |
| 2.6 | Successful submission | Fill all fields, submit | Redirects to dashboard, data persisted | ☐ |

---

## 3. Organizational Boundary (`/org-mapping`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 3.1 | Boundary tree loads | Navigate to `/org-mapping` | Tree panel with parent/child nodes visible | ☐ |
| 3.2 | Add node | Click "+ Add Node" | Modal or inline form appears | ☐ |
| 3.3 | Edit node | Click existing node | Inspector panel shows node details | ☐ |
| 3.4 | Delete node | Delete a leaf node | Node removed, confirmation prompt shown | ☐ |
| 3.5 | Persistence | Refresh page after changes | Tree state restored from DB | ☐ |

---

## 4. Client Portal

### 4.1 Client Dashboard (`/dashboard/client`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 4.1.1 | Client modules load | Navigate to `/dashboard/client` | Module launchpad grid with cards visible | ☐ |
| 4.1.2 | Module cards | Click each module card | Routes to correct sub-page | ☐ |
| 4.1.3 | Progress tracking | Observe completion bars | % complete per module accurate | ☐ |

### 4.2 Client Operations (`/dashboard/client/operations`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 4.2.1 | Operations dashboard | Navigate to `/dashboard/client/operations` | Widgets, compliance status visible | ☐ |

### 4.3 Client Task Delegation (`/dashboard/client/task-delegation`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 4.3.1 | Task delegation screen | Load page | Team roster matrix + module overview grid visible | ☐ |
| 4.3.2 | Assign task | Select team member, assign module | Task appears in member's list | ☐ |
| 4.3.3 | Unassign task | Remove assignment | Confirmation, then removed | ☐ |

### 4.4 Client Org Mapping (`/dashboard/client/org-mapping`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 4.4.1 | Org mapping | Load page | Boundary builder with client's org visible | ☐ |

---

## 5. Consultant Portal

### 5.1 Consultant Dashboard (`/dashboard/consultant`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 5.1.1 | Consultant dashboard loads | Navigate to `/dashboard/consultant` | Tenant table, telemetry ribbon visible | ☐ |
| 5.1.2 | Tenant table | Search for a tenant | Results filter in real-time | ☐ |
| 5.1.3 | Tenant details | Click a tenant row | Drawer opens with config details | ☐ |
| 5.1.4 | Request new tenant | Click "Request Tenant" | Modal appears, form submits | ☐ |

### 5.2 Consultant Operations / Task Delegation / Org Mapping

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 5.2.1 | Operations | Navigate to `/dashboard/consultant/operations` | Operations widgets load | ☐ |
| 5.2.2 | Task delegation | Navigate to `/dashboard/consultant/task-delegation` | Delegation matrix loads | ☐ |
| 5.2.3 | Org mapping | Navigate to `/dashboard/consultant/org-mapping` | Boundary builder loads | ☐ |

---

## 6. Master Admin

### 6.1 Master Dashboard (`/dashboard/master`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 6.1.1 | Admin dashboard loads | Navigate to `/dashboard/master` | Telemetry ribbon, pending requests, tenant table visible | ☐ |
| 6.1.2 | Tenant table | Search, sort, paginate | Table responds correctly | ☐ |
| 6.1.3 | Add tenant | Click "Add Tenant" | Modal with form appears | ☐ |
| 6.1.4 | Suspend tenant | Suspend a test tenant | Confirmation, tenant status updates | ☐ |
| 6.1.5 | Impersonate tenant | Use impersonate feature | UI reflects impersonated tenant | ☐ |

### 6.2 Master Feature Flags & Audit

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 6.2.1 | Feature flags | Navigate to feature flags page | Toggle rows for each module/tenant | ☐ |
| 6.2.2 | Toggle module | Toggle a module OFF for a tenant | Tenant loses access to that module | ☐ |
| 6.2.3 | Audit logs | Navigate to audit logs | Timestamped entries visible | ☐ |
| 6.2.4 | Pending requests | Approve/reject a pending request | Request resolves, tenant updated | ☐ |

---

## 7. Employee Portal (`/dashboard/employee`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 7.1 | Employee dashboard | Navigate to `/dashboard/employee` | Notifications, tasks visible | ☐ |
| 7.2 | Tasks | Navigate to `/dashboard/employee/tasks` | Assigned tasks listed with status | ☐ |

---

## 8. Materiality Assessment

### 8.1 Materiality Dashboard (`/dashboard/materiality`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 8.1.1 | Materiality dashboard loads | Navigate to `/dashboard/materiality` | Assessment list, matrix preview, progress visible | ☐ |
| 8.1.2 | Create new assessment | Click "New Assessment" | Wizard opens with CompanyProfileStep | ☐ |
| 8.1.3 | Edit existing assessment | Click edit on list item | Wizard opens pre-filled | ☐ |
| 8.1.4 | Delete assessment | Delete from list | Confirmation, then removed from list | ☐ |
| 8.1.5 | Search/filter assessments | Use search bar | Results filter | ☐ |

### 8.2 Materiality Wizard — Step 1: Company Profile

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 8.2.1 | Company profile form | Fill company name, reporting year | Input accepted | ☐ |
| 8.2.2 | Standard selector | Select GRI/ISSB/SASB | Related framework tags load | ☐ |
| 8.2.3 | Approach selector | Select Double/Single materiality | UI adapts to selection | ☐ |
| 8.2.4 | NLP industry mapping | Type industry | AI suggestions appear (via NACE/GICS API) | ☐ |
| 8.2.5 | Value chain tab | Switch to Value Chain tab | Value chain editor renders with nodes | ☐ |
| 8.2.6 | Add value chain node | Click "+ Add Node" | New node appears in canvas | ☐ |
| 8.2.7 | Next step | Click "Next" | Validation passes, advances to StakeholderStep | ☐ |

### 8.3 Materiality Wizard — Step 2: Stakeholders

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 8.3.1 | Stakeholder buckets | Add stakeholder groups | Buckets appear with weight sliders | ☐ |
| 8.3.2 | Generate survey link | Click "Generate Link" | Token created, link appears | ☐ |
| 8.3.3 | Copy survey link | Click copy button | Link copied to clipboard | ☐ |
| 8.3.4 | Weight sliders | Adjust weights | Weights sum constraint enforced | ☐ |
| 8.3.5 | Next step | Click "Next" | Advances to IRORegisterStep | ☐ |

### 8.4 Materiality Wizard — Step 3: IRO Register

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 8.4.1 | IRO baseline | Load step | Baseline aggregation from framework tags visible | ☐ |
| 8.4.2 | Classification grid | Observe classification | IROs categorized by Impact/Financial | ☐ |
| 8.4.3 | ESRS reference tags | View ESRS mapping | Each IRO shows linked ESRS tag | ☐ |
| 8.4.4 | Next step | Click "Next" | Advances to ScoringStep | ☐ |

### 8.5 Materiality Wizard — Step 4: Scoring

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 8.5.1 | Impact scoring sliders | Adjust scale, scope, irremediability | Score updates in real-time | ☐ |
| 8.5.2 | Financial scoring sliders | Adjust strategic risk, enterprise value | Score updates in real-time | ☐ |
| 8.5.3 | RBAC | Verify role shows correct permissions | Correct users can edit scores | ☐ |
| 8.5.4 | Deviation justification | Change score significantly | Justification field appears | ☐ |
| 8.5.5 | Next step | Click "Next" | Advances to FinancialStep | ☐ |

### 8.6 Materiality Wizard — Step 5: Financial

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 8.6.1 | 3-tier uncertainty modeler | Toggle between tiers | Different uncertainty inputs per tier | ☐ |
| 8.6.2 | Confidence intervals | Adjust range | Output updates | ☐ |
| 8.6.3 | Next step | Click "Next" | Advances to ResultsStep | ☐ |

### 8.7 Materiality Wizard — Step 6: Results

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 8.7.1 | Materiality matrix (SVG) | Observe scatter plot | SVG renders with IROs plotted by impact vs financial score | ☐ |
| 8.7.2 | Threshold lines | Verify materiality threshold | Threshold line visible, items above/below correctly colored | ☐ |
| 8.7.3 | Audit trail | Scroll to audit trail | Timestamped scoring changes visible | ☐ |
| 8.7.4 | Board sign-off | Click sign-off | Signature field appears, sign-off recorded | ☐ |
| 8.7.5 | Save assessment | Click "Save" | Data persisted, redirect to dashboard | ☐ |

### 8.8 Materiality Campaign Manager (`/dashboard/materiality/campaign`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 8.8.1 | Campaign list | Load page | Campaign directory visible | ☐ |
| 8.8.2 | Setup campaign | Click "New Campaign" | SetupScreen with recipient management | ☐ |
| 8.8.3 | Add recipients | Upload/add email addresses | Recipients added to campaign | ☐ |
| 8.8.4 | Send campaign | Click "Send" | Emails dispatched, tracking starts | ☐ |
| 8.8.5 | Campaign tracking | Observe tracking screen | Response rate, completion stats update | ☐ |

### 8.9 Survey Portal (`/survey/[token]`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 8.9.1 | Survey loads | Open a survey token URL | Welcome screen with assessment info | ☐ |
| 8.9.2 | Impact questions | Complete first section | Rating tiles interactive, sliders work | ☐ |
| 8.9.3 | Financial questions | Complete second section | Questions adapt based on bucket type | ☐ |
| 8.9.4 | Progress tracking | Observe progress bar | Progress advances as questions answered | ☐ |
| 8.9.5 | Submit survey | Click "Submit" | Success screen, token locked (409 on re-submit) | ☐ |
| 8.9.6 | Double-submit protection | Submit twice | 409 response, "already completed" message | ☐ |

---

## 9. GHG Inventory — General Navigation

### 9.1 GHG Dashboard (`/dashboard/ghg`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 9.1.1 | GHG dashboard loads | Navigate to `/dashboard/ghg` | Summary cards, scope totals, charts visible | ☐ |
| 9.1.2 | Scope 1/2/3 tabs | Click each scope tab | Filtered view per scope | ☐ |
| 9.1.3 | Total emissions header | Observe header | Total tCO₂e updates in real-time | ☐ |
| 9.1.4 | Sidebar navigation | Expand "Emissions" dropdown | All emission category links visible | ☐ |
| 9.1.5 | Click each emission link | Click each sidebar link | Page loads without 404 | ☐ |

### 9.2 GHG Scope Pages (`/dashboard/ghg/scope-1`, `/scope-2`, `/scope-3`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 9.2.1 | Scope 1 | Navigate to `/dashboard/ghg/scope-1` | Scope 1 categories listed with totals | ☐ |
| 9.2.2 | Scope 2 | Navigate to `/dashboard/ghg/scope-2` | Scope 2 categories listed | ☐ |
| 9.2.3 | Scope 3 | Navigate to `/dashboard/ghg/scope-3` | Scope 3 categories listed | ☐ |

---

## 10. GHG — Energy (`/dashboard/ghg/emissions/energy`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 10.1 | Dashboard loads | Load page | Summary cards, chart, records table visible | ☐ |
| 10.2 | Add entry | Click "Add Entry" | Gateway wizard opens | ☐ |
| 10.3 | Wizard step 1: Type | Select energy type | Next step unlocked | ☐ |
| 10.4 | Wizard step 2: Details | Fill billing period, location, unit | Inputs accepted | ☐ |
| 10.5 | Wizard step 3: Tier | Select Tier 1/2/3/4 | Correct form renders per tier | ☐ |
| 10.6 | Wizard step 4: Entry | Fill consumption data, EF | Preview calculation updates | ☐ |
| 10.7 | Wizard step 5: Result | Observe calculated emissions | Breakdown by scope, EF source shown | ☐ |
| 10.8 | Save entry | Click "Save" | Entry persisted, dashboard updates | ☐ |
| 10.9 | Save as draft | Click "Save as Draft" | Draft appears in dashboard | ☐ |
| 10.10 | Import | Click "Import" | Import modal appears, CSV upload works | ☐ |
| 10.11 | Edit entry | Click edit on existing record | Wizard pre-filled with saved data | ☐ |
| 10.12 | Delete entry | Delete a record | Confirmation, then removed from table | ☐ |
| 10.13 | Search table | Use search bar | Results filter in real-time | ☐ |
| 10.14 | Chart updates | Add a new entry | Chart reflects new data after save | ☐ |
| 10.15 | Backend verification | Check MongoDB `ghg_energy` | Document saved with correct fields | ☐ |
| 10.16 | Refresh persistence | Refresh page | Data still visible in table | ☐ |

---

## 11. GHG — Mobile Combustion / Vehicle & Equipment Registry

### 11.1 Vehicle Registry (`/dashboard/ghg/vehicle-registry`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 11.1.1 | Registry loads | Navigate to `/dashboard/ghg/vehicle-registry` | Vehicle table, summary cards visible | ☐ |
| 11.1.2 | Add vehicle | Click "Add Vehicle" | Modal with form opens | ☐ |
| 11.1.3 | Fill vehicle details | Enter make, model, year, fuel type, VIN | Form accepts input | ☐ |
| 11.1.4 | Save vehicle | Submit form | Vehicle appears in table | ☐ |
| 11.1.5 | Edit vehicle | Edit existing vehicle | Modal pre-filled, save updates row | ☐ |
| 11.1.6 | Delete vehicle | Delete vehicle | Confirmation, row removed | ☐ |
| 11.1.7 | Import vehicles | Click "Import" | CSV import works | ☐ |
| 11.1.8 | Search/filter | Use search bar + filters | Table filters correctly | ☐ |

### 11.2 Equipment Registry (`/dashboard/ghg/equipment-registry`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 11.2.1 | Registry loads | Navigate to `/dashboard/ghg/equipment-registry` | Equipment table, summary cards visible | ☐ |
| 11.2.2 | Add/Edit/Delete/Import | Same as vehicle registry workflow | CRUD operations work correctly | ☐ |

### 11.3 Mobile Combustion Dashboard (`/dashboard/ghg/emissions/mobile-combustion`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 11.3.1 | Dashboard loads | Load page | Emissions from vehicles/equipment shown | ☐ |
| 11.3.2 | Filters | Filter by vehicle type, fuel, year | Data updates | ☐ |

---

## 12. GHG — Refrigerants (Fugitive Emissions) (`/dashboard/ghg/emissions/fugitive-emissions-ac`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 12.1 | Dashboard loads | Load page | Summary cards, chart, table visible | ☐ |
| 12.2 | Add entry | Click "Add Entry" | Gateway opens | ☐ |
| 12.3 | Path A (Inventory Change) | Select Path A, fill data | Calculation complete | ☐ |
| 12.4 | Path B (Screening) | Select Path B | Screening calculation works | ☐ |
| 12.5 | Path C (Custom) | Select Path C | Custom fields appear | ☐ |
| 12.6 | Save entry | Save | Record appears in dashboard table | ☐ |
| 12.7 | Edit/Delete | Edit or delete record | CRUD works | ☐ |
| 12.8 | Import | Click "Import" | Import modal works | ☐ |
| 12.9 | Persistence | Refresh page | Data persists | ☐ |

---

## 13. GHG — Purchased Goods / Capital Goods (Cat 1 & 2) (`/dashboard/ghg/emissions/goods-services`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 13.1 | Dashboard loads | Load page | Summary cards, chart, records table visible | ☐ |
| 13.2 | Add entry | Click "Add Entry" | Gateway wizard opens | ☐ |
| 13.3 | Wizard — Item type | Select goods/services/capital | Correct form renders | ☐ |
| 13.4 | Wizard — Details | Fill category, supplier, amount | Input accepted | ☐ |
| 13.5 | Wizard — Tier | Select Tier 1/2/3/4 | Correct form per tier | ☐ |
| 13.6 | Wizard — Entry | Fill data | Preview calc updates | ☐ |
| 13.7 | Wizard — Result | Observe result | Breakdown visible | ☐ |
| 13.8 | Save | Save | Dashboard updates with new record | ☐ |
| 13.9 | Draft | Save as draft | Draft appears | ☐ |
| 13.10 | Edit | Edit record | Modal pre-filled | ☐ |
| 13.11 | Delete | Delete record | Confirmation, removed | ☐ |
| 13.12 | Search | Search table | Real-time filter | ☐ |
| 13.13 | Persistence | Refresh | Data persisted | ☐ |

---

## 14. GHG — Business Travel (`/dashboard/ghg/emissions/business-travel`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 14.1 | Dashboard loads | Load page | Summary cards, table visible | ☐ |
| 14.2 | Add entry | Click "Add Entry" | Gateway opens | ☐ |
| 14.3 | Fill travel details | Enter distance, mode, class | Calculation preview updates | ☐ |
| 14.4 | Save entry | Save | Record in table | ☐ |
| 14.5 | Import | Import CSV | Bulk import works | ☐ |
| 14.6 | Edit/Delete | Modify or remove | CRUD works | ☐ |
| 14.7 | Persistence | Refresh | Data persisted | ☐ |

---

## 15. GHG — Transportation & Distribution (`/dashboard/ghg/emissions/transportation-distribution`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 15.1 | Dashboard loads | Load page | Summary cards, table visible | ☐ |
| 15.2 | Add entry | Gateway opens | Upstream/downstream selection | ☐ |
| 15.3 | Fill transport data | Mode, distance, weight | Calculation updates | ☐ |
| 15.4 | Save/Edit/Delete | CRUD operations | All work correctly | ☐ |
| 15.5 | Import | Import modal | CSV upload works | ☐ |
| 15.6 | Persistence | Refresh | Data persisted | ☐ |

---

## 16. GHG — Sold Products (Cat 10, 11, 12) (`/dashboard/ghg/emissions/sold-products`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 16.1 | Dashboard loads | Load page | Summary cards, chart, table visible | ☐ |
| 16.2 | Add entry | Click "Add Entry" | Classification wizard opens | ☐ |
| 16.3 | Cat 10 (Processing) | Fill data for sold product processing | Calculation works | ☐ |
| 16.4 | Cat 11 (Use of sold products) | Fill usage data | Calculation works | ☐ |
| 16.5 | Cat 12 (End-of-life) | Fill disposal data | Calculation works | ☐ |
| 16.6 | Save | Save | Record appears in table | ☐ |
| 16.7 | Edit | Edit record | Pre-filled correctly | ☐ |
| 16.8 | Delete | Delete | Confirmation, row removed | ☐ |
| 16.9 | Import | Import CSV | Bulk import works | ☐ |
| 16.10 | Chart | Observe chart after adding data | Chart updates | ☐ |
| 16.11 | Persistence | Refresh | Data persisted | ☐ |

---

## 17. GHG — Leased Assets (`/dashboard/ghg/emissions/leased-assets`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 17.1 | Dashboard loads | Load page | Summary cards, chart, table visible | ☐ |
| 17.2 | Add entry | Click "Add Entry" | Gateway opens | ☐ |
| 17.3 | Wizard — Routing | Select Lessor/Lessee + Asset Type | Next step unlocks | ☐ |
| 17.4 | Wizard — Details | Fill asset value, location, postcode | Input accepted | ☐ |
| 17.5 | Wizard — Tier | Select Tier 1/2/3 | Correct form renders | ☐ |
| 17.6 | Wizard — Entry | Fill consumption/energy data | Live preview calculates | ☐ |
| 17.7 | Wizard — Result | Observe breakdown | Emissions displayed | ☐ |
| 17.8 | Save entry | Save | Dashboard updates | ☐ |
| 17.9 | Save as draft | Save as draft | Draft entry in dashboard | ☐ |
| 17.10 | Edit | Edit existing record | Pre-populated correctly | ☐ |
| 17.11 | Delete | Delete record | Confirmation, removed | ☐ |
| 17.12 | Import | Import CSV | Bulk import works | ☐ |
| 17.13 | Draft/Final toggle | Toggle "Viewing Drafts" | Draft/final entries filter | ☐ |
| 17.14 | Search | Search table | Real-time filter | ☐ |
| 17.15 | Persistence | Refresh | Data persisted | ☐ |

---

## 18. GHG — Franchises (`/dashboard/ghg/emissions/franchises`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 18.1 | Dashboard loads | Load page | Summary cards, chart, table visible | ☐ |
| 18.2 | Add entry | Open gateway | Franchise details form | ☐ |
| 18.3 | Routing | Select franchise type (QSR/retail/etc) | Correct tier path | ☐ |
| 18.4 | Tier 1 | Select Tier 1 (EEIO by sector) | Warning displayed, calculation works | ☐ |
| 18.5 | Tier 2 | Select Tier 2 (QSR fugitive proxy) | Calculation uses proxy EF | ☐ |
| 18.6 | Tier 3 | Select Tier 3 (Custom) | Warning displayed | ☐ |
| 18.7 | Save/Edit/Delete | CRUD | All work | ☐ |
| 18.8 | Import | Import | CSV import works | ☐ |
| 18.9 | Persistence | Refresh | Data persisted | ☐ |

---

## 19. GHG — Investments (`/dashboard/ghg/emissions/investments`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 19.1 | Dashboard loads | Load page | Summary cards, chart, table visible | ☐ |
| 19.2 | Add entry | Gateway opens | Investment type, value, sector | ☐ |
| 19.3 | Fill data | Enter investment details | Calculation by equity/share method | ☐ |
| 19.4 | Save/Edit/Delete | CRUD operations | All work correctly | ☐ |
| 19.5 | Import | Import CSV | Bulk import works | ☐ |
| 19.6 | Persistence | Refresh | Data persisted | ☐ |

---

## 20. GHG — Waste & Reuse (`/dashboard/ghg/emissions/waste-reuse`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 20.1 | Dashboard loads | Load page | Solid Waste / Wastewater tabs visible | ☐ |
| 20.2 | Solid Waste tab | Click tab | Solid waste entries shown | ☐ |
| 20.3 | Wastewater tab | Click tab | Wastewater entries shown | ☐ |
| 20.4 | Biogenic memo card | Observe card | "Outside of Scopes" biogenic CO₂ tracked | ☐ |
| 20.5 | Add Solid Waste entry | Open Solid Waste gateway | Tier selection (1/2A/2B/3) | ☐ |
| 20.6 | Tier 2B Density Converter | Fill waste volume → density conversion | Estimated weight pushed into T2A pipeline | ☐ |
| 20.7 | Recycled/Reused | Set treatment to Recycled | Transport still calculated, treatment EF=0 | ☐ |
| 20.8 | Add Wastewater entry | Open Wastewater gateway | Tier 1/2/3 selection | ☐ |
| 20.9 | Tier 2 with COD | Enter COD mg/L (industrial trade waste) | Methane formula: COD × MCF × 0.25 × 28 / 1000 | ☐ |
| 20.10 | Save/Edit/Delete | CRUD | All work | ☐ |
| 20.11 | Chart updates | Add waste data | Chart updates with new total | ☐ |
| 20.12 | Import | Import CSV | Bulk import works | ☐ |
| 20.13 | Persistence | Refresh | Data persisted | ☐ |

---

## 21. GHG — Water Usage (`/dashboard/ghg/emissions/water`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 21.1 | Dashboard loads | Load page | Water consumption summary, chart, table | ☐ |
| 21.2 | Gateway | Add entry | Water source, volume, treatment details | ☐ |
| 21.3 | Save/Edit/Delete | CRUD | All work correctly | ☐ |
| 21.4 | Calculation | Verify tCO₂e from water | Scope 3.5 emission calculated | ☐ |
| 21.5 | Chart | Observe water trend chart | Chart renders | ☐ |
| 21.6 | Search/Filter | Use search | Table filters | ☐ |
| 21.7 | Persistence | Refresh | Data persisted | ☐ |

---

## 22. GHG — Employee Commuting (`/dashboard/ghg/emissions/employee-commuting`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 22.1 | Dashboard loads | Load page | Summary cards, trend chart, records table | ☐ |
| 22.2 | Add entry | Click "Add Entry" | Gateway opens (4-step) | ☐ |
| 22.3 | Step 1: Baseline | Enter headcount, FY, months | 100% WFH checkbox available | ☐ |
| 22.4 | 100% WFH bypass | Check "Fully Remote" | Skips to result with WFH only calculation | ☐ |
| 22.5 | Step 2: Tier | Select Tier 1/2/3 | Correct form renders | ☐ |
| 22.6 | Tier 1 (Survey) | Fill survey response data | Extrapolation firewall triggers at <15% | ☐ |
| 22.7 | Tier 1 extrapolation | Submit with <15% response | Warning shown, result capped | ☐ |
| 22.8 | Tier 2 (Regional) | Select Tier 2 | Uses census-based regional averages | ☐ |
| 22.9 | Tier 3 (National) | Select Tier 3 | Uses national average profiles | ☐ |
| 22.10 | Step 3: Entry | Fill transport mode, distance, days | WTW EFs applied for SBTi compliance | ☐ |
| 22.11 | Step 4: Result | Observe breakdown | Commuting + WFH split shown | ☐ |
| 22.12 | WFH Splitter | Verify WFH calc | EcoAct method: IT 0.54 kWh/day, cooling 0.26 kWh/day, heating 35 MJ/day | ☐ |
| 22.13 | WFH heating source | Select gas vs electric | Gas: × 0.184 kg/MJ, Electric: kWh × grid EF | ☐ |
| 22.14 | Postcode grid EF | Enter postcode | Grid EF looked up from postcode prefix | ☐ |
| 22.15 | Save/Edit/Delete | CRUD | All work correctly | ☐ |
| 22.16 | Import | Import CSV | Bulk import works | ☐ |
| 22.17 | Search/Filter | Search table, filter by mode | Results filter | ☐ |
| 22.18 | Chart | Add commuting data | Trend chart updates | ☐ |
| 22.19 | Persistence | Refresh | Data persisted | ☐ |

---

## 23. GHG — Process Emissions (`/dashboard/ghg/emissions/process-emissions`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 23.1 | Dashboard loads | Load page | Summary cards, chart, table | ☐ |
| 23.2 | Add entry | Gateway opens | DetailsStep with sector dropdown | ☐ |
| 23.3 | Tier 1 (CEMS) | Select Tier 1, enter mass × GWP | tCO₂e = mass × GWP / 1000 | ☐ |
| 23.4 | Tier 2 (Stoichiometry) | Input × purity × fractionReacted × MWR × GWP | ÷1000 to output tCO₂e | ☐ |
| 23.5 | Tier 3 (Production) | Output tonnes × factor × GWP | Already in tCO₂e | ☐ |
| 23.6 | Tier 4 (Spend) | Spend → estimated weight → Tier 2 pipeline | Abatement checkbox works | ☐ |
| 23.7 | Abatement checkbox | Check abatement for T2/T3/T4 | (1 - abatement) factor applied | ☐ |
| 23.8 | Save/Edit/Delete | CRUD | All work correctly | ☐ |
| 23.9 | Sector filter | Filter by sector | Table updates | ☐ |
| 23.10 | Search | Search by name | Real-time filter | ☐ |
| 23.11 | Import | Import CSV | Bulk import works | ☐ |
| 23.12 | Persistence | Refresh | Data persisted | ☐ |

---

## 24. GHG — Agricultural Emissions (`/dashboard/ghg/emissions/agricultural-emissions`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 24.1 | Dashboard loads | Load page | Summary cards, table visible | ☐ |
| 24.2 | Gateway | Add entry | Livestock/crop/soil sub-types | ☐ |
| 24.3 | Tier selection | Select Tier 1/2/3 | Correct form | ☐ |
| 24.4 | Save/Edit/Delete | CRUD | All work | ☐ |
| 24.5 | Import | Import CSV | Bulk import works | ☐ |
| 24.6 | Persistence | Refresh | Data persisted | ☐ |

---

## 25. GHG — Solutions Library (`/dashboard/ghg/emissions/solutions`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 25.1 | Dashboard loads | Load page | Solutions catalog, applied solutions table | ☐ |
| 25.2 | Browse catalog | Scroll through catalog | Drawdown/IRENA/IPCC solutions listed | ☐ |
| 25.3 | Search catalog | Search by name/keyword | Results filter | ☐ |
| 25.4 | Apply solution | Click "Apply" on a solution | Solution added to dashboard | ☐ |
| 25.5 | Custom solution | Add custom solution | Custom fields appear | ☐ |
| 25.6 | Removal abatement | Observe calculated abatement | tCO₂e reduction estimated | ☐ |
| 25.7 | Save/Edit/Delete | CRUD | All work | ☐ |

---

## 26. GHG — Supplier Emissions (`/dashboard/ghg/supplier-emissions`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 26.1 | Dashboard loads | Load page | KPI ribbon, supplier grid, insights | ☐ |
| 26.2 | Supplier grid | Scroll grid | Suppliers listed with emission data | ☐ |
| 26.3 | Filters | Filter by industry, spend tier | Grid updates | ☐ |
| 26.4 | Supplier insights | Click supplier row | Insights panel shows supplier details | ☐ |
| 26.5 | Export | Click export | CSV download | ☐ |

---

## 27. GHG — Reports (`/dashboard/ghg/reports`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 27.1 | Reports dashboard loads | Load page | Report cards (Summary, Scope Breakdown, Category Detail, Executive Summary, Audit Evidence) | ☐ |
| 27.2 | Summary report | Click "Summary Report" | SummaryBox renders with totals | ☐ |
| 27.3 | Scope breakdown | Click "Scope Breakdown" | Scope 1/2/3 breakdown report | ☐ |
| 27.4 | Category detail | Click "Category Detail" | Per-category breakdown | ☐ |
| 27.5 | Executive summary | Click "Executive Summary" | Executive summary report | ☐ |
| 27.6 | Audit evidence | Click "Audit Evidence" | Evidence pack with timestamps | ☐ |

---

## 28. Reporting (Smart Canvas) (`/dashboard/report`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 28.1 | Report landing loads | Load page | ReportLanding with setup options | ☐ |
| 28.2 | Create report | Click "New Report" | SetupModal opens | ☐ |
| 28.3 | Smart Canvas | After setup, SmartCanvas opens | SectionNav, drag-and-drop sections | ☐ |
| 28.4 | Intelligence sidebar | Open sidebar | PeerBenchmarkTab, PolicyVaultTab visible | ☐ |
| 28.5 | Export report | Export to PDF/other | Download initiates | ☐ |

---

## 29. Transition Planning (`/dashboard/transition-planning`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 29.1 | Dashboard loads | Load page | Action cards, table, trend chart, MAC curve | ☐ |
| 29.2 | MAC Curve | Observe MAC curve | Cumulative X-axis, color-coded bubbles, sorted table | ☐ |
| 29.3 | Action table | Scroll table | Actions listed with abatement, cost, ROI | ☐ |
| 29.4 | Trend chart | Observe trend | Abatement trajectory over time | ☐ |
| 29.5 | Add action | Click "Add Action" | ActionModal opens | ☐ |
| 29.6 | Fill action details | Name, category, cost, abatement, life | ROI calculated automatically | ☐ |
| 29.7 | Save action | Save | Action appears in table and MAC curve | ☐ |
| 29.8 | Edit action | Edit existing action | Modal pre-filled | ☐ |
| 29.9 | Delete action | Delete | Confirmation, removed from everything | ☐ |
| 29.10 | External trends panel | Open external trends | Sparklines, intensity slider | ☐ |
| 29.11 | External trends interaction | Adjust intensity slider | Reference line updates on MAC curve | ☐ |
| 29.12 | Warming scenarios panel | Open warming scenarios | Scenario comparison | ☐ |
| 29.13 | What-if panel | Adjust what-if parameters | Abatement forecast updates | ☐ |
| 29.14 | Filter actions | Filter by category, cost range | Table and MAC curve filter | ☐ |
| 29.15 | Action context menu | Right-click/long-press action | Context menu with edit/delete (fixed position) | ☐ |
| 29.16 | Context menu close | Click outside or press Escape | Context menu closes | ☐ |
| 29.17 | Persistence | Refresh | All actions persisted | ☐ |
| 29.18 | MAC curve bubble sort | Click column header | Table and bubbles sort correctly | ☐ |

---

## 30. Scenario Analysis — Setup (`/dashboard/scenario`)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 30.1 | Dashboard loads | Load page | ScenarioDashboard with all panels | ☐ |
| 30.2 | NGFS Data Panel | Observe panel | NGFS scenario data, carbon price trajectories | ☐ |
| 30.3 | Setup Wizard | Click "New Scenario" | ScenarioSetupWizard opens | ☐ |
| 30.4 | Step 1: Scenarios | Select NGFS scenarios | Multi-select works | ☐ |
| 30.5 | Step 2: Time Horizon | Set horizon year (2030/2040/2050) | Accepted | ☐ |
| 30.6 | Step 3: Assets | Upload/download assets (CSV) | Asset upload step works | ☐ |
| 30.7 | Asset form | Add asset manually (name, value, lat/lng) | EnhancedAssetForm validates | ☐ |
| 30.8 | Step 4: Hazard overlay | Select hazards to include | HazardOverlayStep works | ☐ |
| 30.9 | Step 5: Resilience | Set existing mitigations | ResilienceStep accepts inputs | ☐ |
| 30.10 | Run scenario | Click "Run" | Calculation executes, results load | ☐ |

---

## 31. Scenario Analysis — Physical Risk

### 31.1 Physical Risk HEV Panel

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 31.1.1 | HEV panel loads | After running scenario | Per-asset hazard scores, EAL breakdown | ☐ |
| 31.1.2 | Peril breakdown tabs | Click each peril tab (Flood, Bushfire, Cyclone, Heatwave, Coastal) | Filtered results per peril | ☐ |
| 31.1.3 | Hazard map | Observe map | SVG/GeoJSON hazard overlay renders | ☐ |
| 31.1.4 | Asset exposure ribbon | Observe ribbon | Total assets, value at risk, primary peril | ☐ |
| 31.1.5 | Risk register | Click "Risk Register" | PhysicalRiskRegister with sortable table | ☐ |
| 31.1.6 | Asset detail | Click asset row | PerAssetHazardExposure detail view | ☐ |
| 31.1.7 | Vulnerability matrix | Observe VM | Vulnerability factors per asset per peril | ☐ |

### 31.2 Physical Risk Outputs API

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 31.2.1 | Results persisted | Re-run scenario | Previous results cached/retrievable | ☐ |

---

## 32. Scenario Analysis — Transition Risk

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 32.1 | Transition Risk panel | Load panel | TransitionRiskRegister with risk items | ☐ |
| 32.2 | Auto-calc transition | Click "Auto-Calculate" | TransitionRiskAutoCalc runs | ☐ |
| 32.3 | Risk library | Browse risk library | TransitionRiskLibrary with categorized risks | ☐ |
| 32.4 | Add custom risk | Add manual risk entry | Custom risk added to register | ☐ |
| 32.5 | Carbon price impact | Observe carbon price projection | Chart shows $/tCO₂e trajectory | ☐ |
| 32.6 | Asset impact | Per-asset transition risk | Cost/revenue impact per scenario | ☐ |

---

## 33. Scenario Analysis — Financial Metrics & Modeler

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 33.1 | Financial impact | Load panel | FinancialImpactByScenario table | ☐ |
| 33.2 | Revenue at risk | Observe charts | Revenue at risk per peril/scenario | ☐ |
| 33.3 | Financial modeler | Open modeler | Discounted cash flow, NPV, IRR inputs | ☐ |
| 33.4 | Adjust assumptions | Modify discount rate, growth rate | Outputs recalculate | ☐ |
| 33.5 | Financial flow widget | Observe financial flow diagram | Sankey/cash flow visualization | ☐ |

---

## 34. Scenario Analysis — Monte Carlo

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 34.1 | Monte Carlo panel | Load panel | MonteCarloPanel with run controls | ☐ |
| 34.2 | Run simulation | Set iterations (100/1000/10000) | Simulation runs, progress bar shown | ☐ |
| 34.3 | Distribution chart | Observe output | Histogram/density plot of outcomes | ☐ |
| 34.4 | Percentile results | View P5/P50/P95 | Confidence intervals displayed | ☐ |
| 34.5 | Re-run with different params | Change iteration count | Chart updates | ☐ |

---

## 35. Scenario Analysis — Copula

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 35.1 | Copula panel | Load panel | CopulaCorrelationPanel with correlation matrix | ☐ |
| 35.2 | Correlation matrix | Adjust correlation pairs | Matrix updates | ☐ |
| 35.3 | Run copula | Run with selected copula type | Scenario dependencies modeled | ☐ |

---

## 36. Scenario Analysis — ICAAP

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 36.1 | ICAAP panel | Load panel | ICAAPCapitalPanel with capital adequacy | ☐ |
| 36.2 | Capital at risk | Observe capital projections | Capital depletion per scenario | ☐ |
| 36.3 | RWA impact | Scroll to RWA section | Risk-weighted asset impact | ☐ |
| 36.4 | Stress test | Run stress scenario | Capital ratio after stress | ☐ |

---

## 37. Scenario Analysis — Climate VaR

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 37.1 | Climate VaR panel | Load panel | ClimateVaRDashboard with VaR metrics | ☐ |
| 37.2 | VaR by scenario | Toggle scenarios | VaR changes per scenario | ☐ |
| 37.3 | Physical vs Transition VaR | Toggle risk type | Physical/Transition VaR breakdown | ☐ |
| 37.4 | Time series | Observe VaR over time | Chart shows VaR trajectory 2025-2050 | ☐ |

---

## 38. Scenario Analysis — Executive Summary

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 38.1 | Executive Summary | Load panel | ExecutiveSummary with KPI ribbon | ☐ |
| 38.2 | Risk-opportunity summary | Observe summary | RisksOpportunitiesSummary visible | ☐ |
| 38.3 | Top risks | Scroll to top exposures | Top assets at risk listed | ☐ |
| 38.4 | Export summary | Click export | CSV/PDF download | ☐ |

### 38.5 Opportunity Mapping Canvas

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 38.5.1 | Opportunity canvas | Open canvas | Split view: Identified Risks (left) → Mapped Opportunities (right) | ☐ |
| 38.5.2 | Risk filter | Filter by risk category | Left panel filters | ☐ |
| 38.5.3 | Opportunity library | Open library sidebar | Searchable category-filtered list | ☐ |
| 38.5.4 | Map opportunity | Drag opportunity to risk | Mapping created | ☐ |
| 38.5.5 | Unmap opportunity | Click unmap | Mapping removed | ☐ |
| 38.5.6 | Edit notes | Enter notes on mapped opportunity | Notes saved | ☐ |
| 38.5.7 | Opportunities register | Open register | Sortable table with status dropdown | ☐ |
| 38.5.8 | Persistence | Refresh | All mappings persisted | ☐ |

---

## 39. GHG — Water Usage (`/dashboard/ghg/emissions/water`) — EF Service Integration

*(This duplicates section 21, but adds EF Service verification)*

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 39.1 | EF service lookup | Add water entry | EF lookup hits 3-tier: cache → MongoDB ef_libraries → hardcoded fallback | ☐ |
| 39.2 | EF source displayed | Check result breakdown | EF source (NGA/DEFRA/IPCC/override) shown | ☐ |

---

## 40. EF Management Integration (Cross-cutting)

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 40.1 | EF Libraries API | `GET /api/ghg/ef-libraries?source=NGA` | Returns EF docs from MongoDB | ☐ |
| 40.2 | Custom override | `POST /api/ghg/ef-libraries` with custom EF | Custom EF stored, used in calculations | ☐ |
| 40.3 | EF cache TTL | After 5 min, verify fresh fetch | Cache invalidates, re-fetches from DB | ☐ |
| 40.4 | Energy EF lookup | Add energy entry, check result | EF source from ef_service shown | ☐ |
| 40.5 | Purchased goods EF | Add purchased goods entry | MATERIAL category EF lookup via ef_service | ☐ |
| 40.6 | Employee commuting EF | Add commuting entry | Grid EF from postcode lookup | ☐ |

---

## 41. Cross-Cutting UI/UX Verification

### 41.1 Navigation

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 41.1.1 | Sidebar navigation all links | Click every link in GHG sidebar | All resolve without 404 | ☐ |
| 41.1.2 | Active link highlighting | Click a link, observe | Link highlighted as active | ☐ |
| 41.1.3 | Emissions sub-menu collapse | Collapse and expand "Emissions" | Sub-menu toggles open/closed | ☐ |
| 41.1.4 | Back button browser | Navigate deep, press Back | Browser back works correctly | ☐ |

### 41.2 Loading & Empty States

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 41.2.1 | Loading skeletons | Navigate to a page with no data | Loading spinner or skeleton visible | ☐ |
| 41.2.2 | Empty state — no entries | Visit empty GHG module | "No entries yet" / "Add your first entry" message | ☐ |
| 41.2.3 | Empty state — no drafts | Toggle drafts view when none | "You don't have any saved drafts yet." message | ☐ |
| 41.2.4 | Error states | Trigger API error (stop server) | Error message, retry option | ☐ |

### 41.3 Tables

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 41.3.1 | Table renders | Load any dashboard with table | Table headers, rows visible | ☐ |
| 41.3.2 | Column sorting | Click column header | Rows sort ascending/descending | ☐ |
| 41.3.3 | Pagination | Scroll to bottom | Page controls visible (if > N rows) | ☐ |
| 41.3.4 | Search | Type in search bar | Real-time filter | ☐ |
| 41.3.5 | Row selection | Click checkbox | Row selected | ☐ |

### 41.4 Buttons & Actions

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 41.4.1 | Import button | Click "Import" | Import modal opens | ☐ |
| 41.4.2 | Add Entry button | Click "Add Entry" | Gateway/modal opens | ☐ |
| 41.4.3 | Edit button | Click edit icon (pencil) | Edit mode/form pre-filled | ☐ |
| 41.4.4 | Delete button | Click delete icon (trash) | Confirmation dialog | ☐ |
| 41.4.5 | Save as Draft | Click "Save as Draft" | Draft saved, toast notification | ☐ |
| 41.4.6 | Back button in wizard | Click "← Back" | Previous step or modal closes | ☐ |

### 41.5 Modals

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 41.5.1 | Modal opens | Trigger modal | Modal overlays with backdrop | ☐ |
| 41.5.2 | Modal closes | Click X, Cancel, or backdrop | Modal closes | ☐ |
| 41.5.3 | Modal form validation | Submit with empty required | Validation errors shown | ☐ |
| 41.5.4 | Escape key | Press Escape while modal open | Modal closes | ☐ |

### 41.6 Charts

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 41.6.1 | Chart renders | Load any page with a chart | SVG/canvas element visible | ☐ |
| 41.6.2 | Chart tooltip | Hover over data point | Tooltip shows value | ☐ |
| 41.6.3 | Chart updates | Add/delete data | Chart refreshes | ☐ |
| 41.6.4 | Empty chart | View chart with no data | Empty state or "no data" message | ☐ |

### 41.7 KPI Cards

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 41.7.1 | Cards display | Load dashboard | KPI cards with values, icons | ☐ |
| 41.7.2 | Values correct | Cross-reference with table | Sum of table matches KPI total | ☐ |
| 41.7.3 | Trend indicators | Observe arrows/colors | Up/down trend shown | ☐ |

### 41.8 Error Handling

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 41.8.1 | Form validation | Submit empty form | Red border, error text | ☐ |
| 41.8.2 | API error toast | Trigger API 500 | Toast notification with error | ☐ |
| 41.8.3 | Network error | Disconnect network | Graceful error, retry option | ☐ |
| 41.8.4 | Duplicate submission | Submit form twice rapidly | Second submission prevented | ☐ |

### 41.9 Mobile Responsiveness

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 41.9.1 | Mobile menu | Resize to mobile width | Hamburger menu or collapsed nav | ☐ |
| 41.9.2 | Table horizontal scroll | Observe table on mobile | Horizontal scroll works | ☐ |
| 41.9.3 | Modal on mobile | Open modal on mobile | Modal fits screen, scrollable | ☐ |
| 41.9.4 | Charts on mobile | Observe chart on small screen | Chart resizes, responsive | ☐ |

---

## 42. Backend / Data Persistence Verification

For each module, execute this verification pattern once:

| # | Check | Action | Expected | ☐ |
|---|---|---|---|---|
| 42.1 | POST new record | Create entry via UI | 200/201 response, ID returned | ☐ |
| 42.2 | Verify MongoDB | Check `mongo` or API directly | Document exists with all fields | ☐ |
| 42.3 | Refresh page | F5 | Data still visible in dashboard | ☐ |
| 42.4 | Edit record | Modify fields, save | Updated in UI and DB | ☐ |
| 42.5 | Verify edit in DB | Re-check MongoDB | `updatedAt` changed, fields updated | ☐ |
| 42.6 | Refresh after edit | F5 | Updated data persists | ☐ |
| 42.7 | Delete record | Delete, confirm | Removed from UI | ☐ |
| 42.8 | Verify delete in DB | Re-check MongoDB | Document gone (or `deletedAt` set) | ☐ |
| 42.9 | Draft → Final | Promote draft to final | Draft removed, final entry appears | ☐ |
| 42.10 | Edit final record | Edit a final, non-draft entry | Edit saves correctly | ☐ |

Apply this 10-point pattern for these modules:
- ☐ Energy
- ☐ Mobile Combustion
- ☐ Refrigerants
- ☐ Purchased Goods
- ☐ Business Travel
- ☐ Transportation & Distribution
- ☐ Sold Products
- ☐ Leased Assets
- ☐ Franchises
- ☐ Investments
- ☐ Waste & Reuse
- ☐ Water Usage
- ☐ Employee Commuting
- ☐ Process Emissions
- ☐ Agricultural Emissions
- ☐ Transition Planning actions
- ☐ Scenario Analysis assets
- ☐ Materiality assessments

---

## 43. Final Certification

| # | Module | Total Checks | ☐ Pass | ☐ Fail | ☐ Needs Investigation |
|---|---|---|---|---|---|
| 43.1 | Pre-flight & Auth | 6 | ☐ | ☐ | ☐ |
| 43.2 | Main Dashboard | 8 | ☐ | ☐ | ☐ |
| 43.3 | Onboarding | 6 | ☐ | ☐ | ☐ |
| 43.4 | Org Boundary | 5 | ☐ | ☐ | ☐ |
| 43.5 | Client Portal | 8 | ☐ | ☐ | ☐ |
| 43.6 | Consultant Portal | 7 | ☐ | ☐ | ☐ |
| 43.7 | Master Admin | 8 | ☐ | ☐ | ☐ |
| 43.8 | Employee Portal | 2 | ☐ | ☐ | ☐ |
| 43.9 | Materiality (Dashboard + Wizard 6 steps + Survey + Campaign) | 42 | ☐ | ☐ | ☐ |
| 43.10 | GHG Navigation | 5 | ☐ | ☐ | ☐ |
| 43.11 | GHG Energy | 16 | ☐ | ☐ | ☐ |
| 43.12 | GHG Mobile Combustion / Vehicle & Equipment | 14 | ☐ | ☐ | ☐ |
| 43.13 | GHG Refrigerants | 9 | ☐ | ☐ | ☐ |
| 43.14 | GHG Purchased Goods | 13 | ☐ | ☐ | ☐ |
| 43.15 | GHG Business Travel | 7 | ☐ | ☐ | ☐ |
| 43.16 | GHG Transportation & Distribution | 6 | ☐ | ☐ | ☐ |
| 43.17 | GHG Sold Products | 11 | ☐ | ☐ | ☐ |
| 43.18 | GHG Leased Assets | 15 | ☐ | ☐ | ☐ |
| 43.19 | GHG Franchises | 9 | ☐ | ☐ | ☐ |
| 43.20 | GHG Investments | 6 | ☐ | ☐ | ☐ |
| 43.21 | GHG Waste & Reuse | 13 | ☐ | ☐ | ☐ |
| 43.22 | GHG Water Usage | 7 | ☐ | ☐ | ☐ |
| 43.23 | GHG Employee Commuting | 19 | ☐ | ☐ | ☐ |
| 43.24 | GHG Process Emissions | 12 | ☐ | ☐ | ☐ |
| 43.25 | GHG Agricultural Emissions | 6 | ☐ | ☐ | ☐ |
| 43.26 | GHG Solutions Library | 7 | ☐ | ☐ | ☐ |
| 43.27 | GHG Supplier Emissions | 5 | ☐ | ☐ | ☐ |
| 43.28 | GHG Reports Dashboard | 6 | ☐ | ☐ | ☐ |
| 43.29 | Reporting (Smart Canvas) | 5 | ☐ | ☐ | ☐ |
| 43.30 | Transition Planning | 18 | ☐ | ☐ | ☐ |
| 43.31 | Scenario Analysis — Setup | 10 | ☐ | ☐ | ☐ |
| 43.32 | Scenario Analysis — Physical Risk | 9 | ☐ | ☐ | ☐ |
| 43.33 | Scenario Analysis — Transition Risk | 6 | ☐ | ☐ | ☐ |
| 43.34 | Scenario Analysis — Financial Metrics | 5 | ☐ | ☐ | ☐ |
| 43.35 | Scenario Analysis — Monte Carlo | 5 | ☐ | ☐ | ☐ |
| 43.36 | Scenario Analysis — Copula | 3 | ☐ | ☐ | ☐ |
| 43.37 | Scenario Analysis — ICAAP | 4 | ☐ | ☐ | ☐ |
| 43.38 | Scenario Analysis — Climate VaR | 4 | ☐ | ☐ | ☐ |
| 43.39 | Scenario Analysis — Executive Summary | 12 | ☐ | ☐ | ☐ |
| 43.40 | EF Management Integration | 6 | ☐ | ☐ | ☐ |
| 43.41 | Cross-cutting Navigation | 4 | ☐ | ☐ | ☐ |
| 43.42 | Cross-cutting Loading & Empty States | 4 | ☐ | ☐ | ☐ |
| 43.43 | Cross-cutting Tables | 5 | ☐ | ☐ | ☐ |
| 43.44 | Cross-cutting Buttons & Actions | 6 | ☐ | ☐ | ☐ |
| 43.45 | Cross-cutting Modals | 4 | ☐ | ☐ | ☐ |
| 43.46 | Cross-cutting Charts | 4 | ☐ | ☐ | ☐ |
| 43.47 | Cross-cutting KPI Cards | 3 | ☐ | ☐ | ☐ |
| 43.48 | Cross-cutting Error Handling | 4 | ☐ | ☐ | ☐ |
| 43.49 | Cross-cutting Mobile | 4 | ☐ | ☐ | ☐ |
| 43.50 | Backend Persistence (17 modules × 10 = 170) | 170 | ☐ | ☐ | ☐ |

### Final Sign-Off

| | |
|---|---|
| **Total checks** | **~580** |
| **Total Passed** | |
| **Total Failed** | |
| **Total Needs Investigation** | |
| | |
| **QA Engineer Signature** | \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_ |
| **Date** | \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_ |
| **Decision** | ☐ Release Ready / ☐ Blocked / ☐ Conditional Pass |

---

*End of QA Checklist*
