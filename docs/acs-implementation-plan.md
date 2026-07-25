# ACS Gridded Hazard Data — Implementation Plan

## Overview
Retrofit ACS (Australian Climate Service) gridded NetCDF/CSV hazard data into the existing Scenario Analysis H×E×V calculator. The existing architecture already supports 3-tier lookup; this plan improves Tier 1 by replacing generic regional fallbacks with SA2-level (Statistical Area Level 2) gridded data for Flood and Bushfire perils.

**Do not change the H × Exposure × Vulnerability formulas.** Improve only the quality of the hazard inputs.

---

## Architecture (Current)

```
HEV Calculator
  ↓
Tier 1: acsDocs from MongoDB (scenario_acs_hazards)
  ↓ match by d.peril === peril && d.region === locationKey
Tier 2: ACS_REGIONAL_FALLBACKS (in-memory, 8 regions)
  ↓
Tier 3: getIPCCPerilMultiplier() — scenario × year multiplier
```

The weakness: Tier 1 matches only by region (NSW, QLD, ...). An asset in Lismore (flood risk 0.12 AEP) gets the same base probability as an asset in Broken Hill (flood risk 0.01 AEP) because both are in NSW.

## Phase 1 — SA2-level Flood + Fire (This PR)

### Data Flow
```
ACS NetCDF/CSV  ──→  parsers/acs-hazard-flood.ts  ──→  scenario_acs_hazards (MongoDB)
  (or hardcoded        parsers/acs-hazard-fire.ts         sa2Code, lat, lng,
   NCRA data)                                             ffdiExtremeDays, floodDepthM ...
```

### Changes

| File | Change |
|------|--------|
| `lib/.../data/acs-data.ts` | Extended `ACSHazardDoc` with `sa2Code`, `sa2Name`, `latitude`, `longitude`, `ffdiExtremeDays`, `ffdiCatastrophicDays`, `floodDepthM`, `source` fields. Added `ACSFloodInput` and `ACSFireInput` types. |
| `scripts/parsers/acs-hazard-flood.ts` | **NEW.** CSV parser + hardcoded SA2-level data for 38 flood-prone SA2s across all states/territories (Lismore, Brisbane, Maribyrnong, Townsville, Darwin, etc.). Uses AEP (Annual Exceedance Probability) → baseProbability with scenario-dependent multipliers. |
| `scripts/parsers/acs-hazard-fire.ts` | **NEW.** CSV parser + hardcoded SA2-level FFDI (Forest Fire Danger Index) data for 38 fire-prone SA2s (Blue Mountains, East Gippsland, Adelaide Hills, Alice Springs, etc.). FFDI Extreme+Catastrophic days → baseProbability. |
| `lib/.../acs-service.ts` | **NEW.** Spatial-aware lookup service with `findClosestSA2Match()` (Haversine distance, 50 km radius), `getBaseProbability()` (Tier 1: SA2 → Tier 2: region → Tier 3: fallback), and `fetchACSDocs()`. |
| `lib/.../calculators/...hev.ts` | Updated to use `getBaseProbability()` from acs-service (spatial) instead of simple `d.region === locationKey` match. |
| `scripts/seed-scenario-analysis.ts` | Section 9 split: (a) flood docs from parser, (b) fire docs from parser, (c) other perils (cyclone/heatwave/coastal) from regional fallback. Added sparse index on `sa2Code`. |

### Hardcoded Data Sources
- **Flood AEPs**: Calibrated to NCRA (National Climate Risk Assessment) priority regions and published BOM flood studies.
- **FFDI values**: Calibrated to Bureau of Meteorology seasonal FFDI climatology (1981–2022 baseline) and NCRA projections.
- **Scenario multipliers**: Derived from IPCC AR6 WG1 SREX regional projections, consistent with existing `hazard-ipcc-layers.ts`.

### Validation
- `npx tsc --noEmit` — **zero errors**.
- Seed re-run: drops existing `scenario_acs_hazards` collection, re-seeds with (38 flood × 5 scenarios × 3 years) + (38 fire × 5 scenarios × 3 years) + (8 regions × 3 perils × 5 scenarios × 3 years) = **1,140 + 1,140 + 360 = 2,640 docs**.

---

## Phase 2 — NetCDF Pipeline

### When to do
When ACS start serving gridded NetCDF/CSV at `data.acs.gov.au/hazards/{peril}/{scenario}/{year}.nc`

### What changes
1. `scripts/parsers/acs-netcdf.ts` — Parse NetCDF (using `netcdfjs` or `@toscm/netcdf`) into `ACSFloodInput[]` / `ACSFireInput[]` arrays.
2. Add `scripts/download-acs.sh` — curl/rsync from ACS S3 bucket.
3. The existing `acsService.getBaseProbability()` already handles SA2 matching via `findClosestSA2Match()` — no change needed.

### Effort
- NetCDF parsing: 2–3 days
- Download orchestration: 1 day
- Validation: 1 day

---

## Phase 3 — Full Peril Coverage + Real-Time

### When to do
When the product requires real-time hazard ingestion or the remaining 3 perils (Cyclone, Heatwave, Coastal Inundation) get gridded ACS data.

### What changes
1. Similar parser for each new peril.
2. Real-time watcher (cron or Change Stream) to auto-ingest new ACS releases.
3. Dashboard widget showing last ACS data refresh timestamp and SA2 coverage stats.

### Effort
5–8 days per peril, depending on data complexity.

---

## Key Design Decisions

1. **No formula changes.** The existing `H × Exposure × Vulnerability` math is untouched. Only the `baseProbability`, `interruptionDays`, and `regionalMultiplier` inputs improve.
2. **Backward compatibility.** Assets without lat/lng or outside SA2-matched zones fall through to region-level → fallback, exactly as before.
3. **SA2 as spatial unit.** ABS Statistical Area Level 2 (~2,310 across Australia) is the finest common geography across ACS, ABS, and insurance risk models.
4. **Haversine nearest-neighbor.** For Phase 1, simple distance-based matching is sufficient. Phase 2 can upgrade to proper polygon intersection.
5. **Parser pattern matches NGFS-IIASA.** CSV-first, hardcoded fallback, seed via bulkWrite upsert.
