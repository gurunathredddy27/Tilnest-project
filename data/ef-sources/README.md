# EF Source Files — Manual Download Required

These data sources cannot be fetched automatically. Download the files below and place them
in this directory before running the corresponding seed scripts.

## 1. NGA 2025
- **Source**: DCCEEW National Greenhouse Account Factors 2025
- **URL**: https://www.dcceew.gov.au/climate-change/publications/national-greenhouse-account-factors-2025
- **File**: `nga-2025.xlsx`
- **Seed**: `npx tsx scripts/seed-ef-libraries.ts`

## 2. NGFS IIASA Scenario Data
- **Source**: NGFS Scenario Explorer (IIASA)
- **URL**: https://data.ene.iiasa.ac.at/ngfs/ — export CSV for:
  - Variables: `Price|Carbon`, `Secondary Energy|Electricity`, `GDP|PPP`, `Price|Energy`
  - Scenarios: `Net Zero 2050`, `Delayed Transition`, `Current Policies`
  - Region: `World`
  - Years: `2020–2100`
- **File**: `ngfs-iiasa.csv`
- **Seed**: `npx tsx scripts/parsers/ngfs-iiasa.ts`

## 3. AEMO ISP 2026
- **Source**: AEMO Integrated System Plan 2026
- **URL**: https://aemo.com.au/energy-systems/major-publications/integrated-system-plan-isp/2026-integrated-system-plan-isp
- **Files**: Place CSV exports in `aemo-isp-2026/` subdirectory.
  - Naming convention: files containing `input`, `generation`, `demand`, or `rez` in the name
    are auto-detected by the parser.
- **Seed**: `npx tsx scripts/parsers/aemo-isp-2026.ts`

## 4. Batch refresh
- `npx tsx scripts/refresh-ef-sources.ts` — runs all parsers and reports summary.