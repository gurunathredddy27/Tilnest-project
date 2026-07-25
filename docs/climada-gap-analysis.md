# CLIMADA Gap Analysis — Physical Risk Engine

## 1. Executive Summary

Our current Physical Risk engine implements a **deterministic H×E×V** (Hazard × Exposure × Vulnerability) framework with IPCC AR6 scenario multipliers, ACS regional hazard baselines, location-based exposure valuation, and asset-level mitigation discounts. This is a **standard industry approach** aligned with TCFD, ISSB S2, and CDP disclosure requirements.

CLIMADA (ETH Zurich) is an open-source **probabilistic event-based** risk assessment platform that can generate richer risk distributions but requires **significant architectural changes**, **Python runtime**, and **10–50× more computational resources**.

**Recommendation: Defer to Phase 2.** Current implementation satisfies all client business requirements. CLIMADA would add marginal scientific precision at disproportionate cost.

---

## 2. Current Implementation — What We Already Have

### 2.1 Hazard Layer
| Component | Source | Coverage |
|-----------|--------|----------|
| Peril definitions | `physical-risk-types.ts` | 5 perils: FLOOD, BUSHFIRE, CYCLONE, HEATWAVE, COASTAL_INUNDATION |
| IPCC AR6 multipliers | `hazard-ipcc-layers.ts` | 5 NGFS scenarios × 3 time horizons × 5 perils (75 data points) |
| ACS regional baselines | `acs-data.ts` | 8 Australian regions × 5 perils (40 fallback entries) |
| Spatial hazard zones | `hazard-zones.ts` | 7 polygon zones (coastal, riverine, urban, bushfire, etc.) |

### 2.2 Exposure Layer
- Asset replacement value (direct cost)
- Daily revenue at risk (business interruption)
- Location-derived exposure: lat/lng → region → ACS baseline

### 2.3 Vulnerability Layer
| Factor | Detail |
|--------|--------|
| Base MDR | Peril-specific mean damage ratios (0.15–0.50) |
| Construction year | Modifier: pre-1980=1.25x, post-2015=0.80x |
| Building standard | AS/NZS compliance = 0.75x, substandard = 1.30x |
| Equipment elevation | Floor-level modifier per peril |
| Mitigation discount | Per-peril discount (0–75%) from 8 mitigation types |

### 2.4 Output Metrics
- `hazardScore` (0–100)
- `directDamageUSD`
- `businessInterruptionUSD`
- `expectedAnnualLossUSD` (EAL)
- `mitigationSavingsUSD`
- `overallRiskScore` with LOW/MEDIUM/HIGH/EXTREME categorization
- Portfolio-level aggregation (top exposed asset, primary peril threat)

---

## 3. CLIMADA Capabilities

### 3.1 Core Architecture
- **Python** runtime (not TypeScript/Node.js)
- **Event-based probabilistic**: generates stochastic event sets (10,000–100,000 events) from historical distributions
- Object-oriented: Hazard, Exposure, Vulnerability, Impact classes
- Multi-hazard: simultaneous hazards on same exposure file

### 3.2 Hazard Capabilities
| Hazard | CLIMADA Approach | Our Approach |
|--------|------------------|--------------|
| Tropical Cyclones | Synthetic tracks from historical IBTrACS database, probabilistic wind field model | ACS base probability × IPCC multiplier |
| Riverine/Coastal Flood | Hydrological model from precipitation + elevation data | Same multiplier approach |
| Heatwave | Statistical distribution from ERA5 reanalysis | Same |
| Wildfire | Fire danger index + fuel load modeling | Same |
| Sea Level Rise | SLR bathtub model | Same |

### 3.3 Key Differentiators
1. **Probabilistic event sets**: Instead of a single EAL (our output), CLIMADA produces a **distribution** of EAL with return-period curves (1-in-10, 1-in-50, 1-in-100, 1-in-500 year events)
2. **Event-based correlation**: Captures multi-peril events (e.g., cyclone + flood surge) in a single event
3. **Adaptation cost-benefit**: Built-in optimization of adaptation measures against event distributions
4. **High-resolution global data**: Built-in readers for 10km global hazard data

---

## 4. Gap Analysis

### 4.1 Client Requirements Already Satisfied Without CLIMADA

| Requirement | Status | Evidence |
|-------------|--------|----------|
| Per-asset physical risk scoring | ✅ Complete | `AssetHEVResult` with scoring per asset |
| Multi-peril coverage (flood, fire, cyclone, heat, SLR) | ✅ Complete | All 5 perils × 5 NGFS scenarios |
| Scenario-based projections (2030/2040/2050) | ✅ Complete | `hazard-ipcc-layers.ts` with IPCC AR6 multipliers |
| Expected annual loss (USD) | ✅ Complete | `expectedAnnualLossUSD` in `PerilDamageResult` |
| Mitigation savings estimation | ✅ Complete | `mitigationSavingsUSD` |
| Portfolio-level aggregation | ✅ Complete | `PhysicalRiskSummary` |
| TCFD/ISSB-aligned risk categories | ✅ Complete | LOW/MEDIUM/HIGH/EXTREME mapping |
| ACS regional data integration | ✅ Complete | `acs-data.ts` MongoDB seed |

### 4.2 Features That Genuinely Require CLIMADA

| Feature | Impact | Estimated Effort to Build Natively |
|---------|--------|-----------------------------------|
| **Return-period loss curves** (1-in-10 to 1-in-500 yr) | Differentiates "frequent low-impact" vs "rare catastrophic" risk | 2–3 weeks (stochastic generator from hazard distributions) |
| **Event-based multi-peril correlation** | Single event affects multiple perils simultaneously | 3–4 weeks (copula-based dependence modeling) |
| **Stochastic event generation** | Thousands of synthetic events from historical data | 4–6 weeks (requires historical time series ingestion) |
| **Built-in global hazard reader** | Flood/cyclone/heat data for non-AU regions | Already partially covered by IPCC multipliers |
| **Adaptation optimization (cost-benefit)** | Optimal vs. current mitigation portfolio | 4–6 weeks (cost-benefit optimizer) |

### 4.3 What CLIMADA Cannot Provide That We Already Have

| Feature | We Have | CLIMADA |
|---------|---------|---------|
| NGFS scenario overlay | ✅ Direct IPCC→NGFS multiplier mapping | ⚠ Requires custom scenario loader |
| Company-specific asset registry | ✅ Full CRUD with location/V/C details | ❌ Generic exposure CSV input only |
| Multi-company portfolio | ✅ Tiered company context | ❌ Single-project scope |
| TypeScript/React dashboard | ✅ Full Tailwind UI | ❌ Python notebook only |
| MongoDB persistence | ✅ Existing `lci_` collections | ❌ CSV/NetCDF file output |

---

## 5. Architecture Changes Required for CLIMADA Integration

### 5.1 Python Runtime
- **New deployment target**: Python microservice (FastAPI/Flask)
- **Docker container**: climada-python image (needs GDAL, netCDF4, scipy)
- **API contract**: REST endpoint accepting GeoJSON exposure + hazard config → return impact distribution
- **CI/CD**: Separate pipeline for Python tests + Docker build

### 5.2 Data Pipeline
```
Current:    Asset Registry (MongoDB) → H×E×V Calculator (TS) → Dashboard (React)
CLIMADA:    Asset Registry (MongoDB) → GeoJSON Export → Python CLIMADA → Impact JSON → MongoDB → Dashboard (React)
```

### 5.3 Key Files to Create
- `services/climada-bridge/`: Python FastAPI service
- `services/climada-bridge/Dockerfile`
- `services/climada-bridge/requirements.txt`
- `lib/ghg/scenario-analysis/climada-service.ts`: TypeScript client
- `lib/ghg/scenario-analysis/calculators/physical-risk-eventset.ts`: Hybrid fallback

### 5.4 Effort Estimate
| Component | Effort | Dependencies |
|-----------|--------|-------------|
| Python microservice skeleton | 1 week | Docker, FastAPI |
| GeoJSON exposure converter | 0.5 week | MongoDB mapping |
| CLIMADA hazard loader config | 1 week | GIS data downloads (50+ GB) |
| Impact result parser → MongoDB | 0.5 week | Schema alignment |
| TypeScript API client | 0.5 week | Error handling, retry |
| Fallback to current engine | 0.5 week | Feature flag |
| **Total** | **4 weeks** | |

---

## 6. Recommendation

### ❌ Defer to Phase 2

**Rationale:**

1. **Current implementation satisfies all client business requirements.** No identified gap prevents TCFD/ISSB/CDP disclosure.

2. **CLIMADA adds probabilistic depth but not new hazard coverage.** Our deterministic approach already covers flood, bushfire, cyclone, heatwave, and coastal inundation across all 5 NGFS scenarios and 3 time horizons.

3. **Integration cost is disproportionate.** 4+ weeks to add a Python microservice, Docker, 50+ GB of hazard data, and new CI/CD. The value proposition (return-period curves and adaptation cost-benefit) is marginal for the current disclosure-focused use case.

4. **Existing engine provides more business-specific features** that CLIMADA cannot match: company asset registry, multi-tier vulnerability factors (construction year, building standard, equipment elevation), and direct MongoDB persistence.

### When to Revisit
- Client requests **insurance/reinsurance-grade risk metrics** (100-year return period loss curves)
- Client requests **cost-benefit optimization** of adaptation measures
- Client expands to **non-Australian geographies** where CLIMADA's global hazard data reduces manual data ingestion effort
- CLIMADA releases stable **TypeScript/JavaScript bindings** or a production-ready API
