/**
 * Seed script for Scenario Analysis reference data.
 * Run: npx tsx scripts/seed-scenario-analysis.ts
 *
 * Idempotent — checks if data exists before inserting.
 * Re-run to reset to defaults from constants.ts.
 */
import { MongoClient } from "mongodb";
import * as dotenv from "dotenv";
import { resolve } from "path";

import {
  NGFS_DATA_COLLECTION,
  NGFS_COLLECTION_INDEXES,
  NGFSVariable,
} from "../lib/ghg/scenario-analysis/data/ngfs-data";
import { ACS_DATA_COLLECTION, ACS_REGIONAL_FALLBACKS, ACSHazardDoc } from "../lib/ghg/scenario-analysis/data/acs-data";
import { IPCC_AR6_PERIL_MULTIPLIERS } from "../lib/ghg/scenario-analysis/data/hazard-ipcc-layers";
import { SCENARIO_NGFS_MAP } from "../lib/ghg/scenario-analysis/calculators/transition-risk-types";
import { produceACSFloodDocs, parseACSFloodCSV } from "./parsers/acs-hazard-flood";
import { produceACSFireDocs, parseACSFireCSV } from "./parsers/acs-hazard-fire";
import type { NGFSScenarioId } from "../lib/ghg/scenario-analysis/types";
import type { PhysicalPeril } from "../lib/ghg/scenario-analysis/calculators/physical-risk-types";

dotenv.config({ path: resolve(__dirname, "../.env.local") });

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is missing");

async function run() {
  const client = new MongoClient(uri!);
  await client.connect();
  const db = client.db("tilnest");

  // ── 1. Hazard Types ──
  const hazardTypes = [
    { id: "COASTAL_FLOODING", label: "Coastal Flooding", color: "#2563EB", description: "Storm surge and tidal flooding affecting coastal assets", category: "ACUTE" },
    { id: "RIVERINE_FLOODING", label: "Riverine Flooding", color: "#0EA5E9", description: "River overflow from extreme precipitation events", category: "ACUTE" },
    { id: "URBAN_FLOOD", label: "Urban Flood", color: "#06B6D4", description: "Surface water flooding in built-up areas from intense rainfall", category: "ACUTE" },
    { id: "BUSHFIRE", label: "Bushfire / Wildfire", color: "#DC2626", description: "Wildfire risk to assets in fire-prone vegetation zones", category: "ACUTE" },
    { id: "EXTREME_HEAT", label: "Extreme Heat", color: "#EA580C", description: "Prolonged heatwaves exceeding infrastructure design tolerances", category: "CHRONIC" },
    { id: "SEA_LEVEL_RISE", label: "Sea Level Rise", color: "#7C3AED", description: "Long-term coastal inundation from rising sea levels", category: "CHRONIC" },
    { id: "DROUGHT", label: "Drought", color: "#D97706", description: "Prolonged water scarcity affecting operations, agriculture, and supply chains", category: "CHRONIC" },
  ];

  const hazardCatMap = [
    { key: "COASTAL_FLOODING", category: "ACUTE" },
    { key: "RIVERINE_FLOODING", category: "ACUTE" },
    { key: "URBAN_FLOOD", category: "ACUTE" },
    { key: "BUSHFIRE", category: "ACUTE" },
    { key: "EXTREME_HEAT", category: "CHRONIC" },
    { key: "SEA_LEVEL_RISE", category: "CHRONIC" },
    { key: "DROUGHT", category: "CHRONIC" },
  ];

  // ── 2. Framework Tags ──
  const frameworkTagMap: Record<string, string[]> = {
    "POL-01": ["ISSB S2 §22(a)", "TCFD Metrics 1a"],
    "POL-02": ["ISSB S2 §10(a)", "TCFD Strategy B1"],
    "POL-03": ["ISSB S2 §22(b)", "TCFD Strategy B2"],
    "POL-04": ["TCFD Strategy B3", "CDP C12.1"],
    "POL-05": ["ISSB S2 §27(a)", "TCFD Metrics 3a"],
    "TEC-01": ["TCFD Strategy C1", "SBTi CC3.1"],
    "TEC-02": ["ISSB S2 §22(c)", "TCFD Strategy C2"],
    "TEC-03": ["TCFD Strategy C3", "TCFD Metrics 3b"],
    "TEC-04": ["TCFD Strategy C4", "CDP C8.1"],
    "TEC-05": ["ISSB S2 §27(b)", "TCFD Strategy C5"],
    "MKT-01": ["ISSB S2 §22(d)", "TCFD Strategy D1"],
    "MKT-02": ["TCFD Strategy D2", "CDP C4.1"],
    "MKT-03": ["ISSB S2 §27(c)", "TCFD Metrics 4a"],
    "MKT-04": ["TCFD Strategy D3", "CDP C6.1"],
    "MKT-05": ["ISSB S2 §22(e)", "TCFD Strategy D4"],
    "LEG-01": ["ISSB S2 §22(f)", "TCFD Strategy E1"],
    "LEG-02": ["TCFD Strategy E2", "CDP C17.1"],
    "LEG-03": ["ISSB S2 §27(d)", "TCFD Strategy E3"],
    "LEG-04": ["TCFD Strategy E4", "CDP C17.2"],
    "LEG-05": ["ISSB S2 §22(g)", "TCFD Metrics 5a"],
  };

  const physicalFrameworkTags: Record<string, string[]> = {
    COASTAL_FLOODING: ["ISSB S2 §23(a)", "TCFD Metrics 2a", "IPCC AR6 WGI §11.4"],
    RIVERINE_FLOODING: ["ISSB S2 §23(b)", "TCFD Metrics 2b", "IPCC AR6 WGI §11.5"],
    URBAN_FLOOD: ["TCFD Metrics 2c", "CDP C2.1", "IPCC AR6 WGI §11.6"],
    BUSHFIRE: ["ISSB S2 §23(c)", "TCFD Metrics 2d", "IPCC AR6 WGI §11.7"],
    EXTREME_HEAT: ["TCFD Metrics 2e", "CDP C2.2", "IPCC AR6 WGI §11.8"],
    SEA_LEVEL_RISE: ["ISSB S2 §23(d)", "TCFD Metrics 2f", "IPCC AR6 WGI §11.9"],
  };

  // ── 3. Scenario Matrix ──
  const scenarioMatrix = [
    { scenarioId: "NGFS_NET_ZERO_2050", macroImpact: "Orderly transition with moderate policy tightening. Green investment surge creates new markets while phased fossil fuel phase-out limits stranded assets. GDP impact minimal (-0.5% to +0.2%).", transitionRiskLevel: "MEDIUM", physicalRiskLevel: "LOW" },
    { scenarioId: "NGFS_DELAYED_TRANSITION", macroImpact: "Abrupt policy shift post-2030 causes sharp repricing. Carbon prices spike 3–5×, stranded asset risk elevated. GDP shock of -1% to -3% during transition period.", transitionRiskLevel: "VERY_HIGH", physicalRiskLevel: "MEDIUM" },
    { scenarioId: "NGFS_BELOW_2C", macroImpact: "Ambitious, early action. Highest near-term transition costs but lowest physical risk long-term. Strong green industrial policy. GDP impact: -1% near-term, +0.5% by 2050.", transitionRiskLevel: "HIGH", physicalRiskLevel: "LOW" },
    { scenarioId: "NGFS_CURRENT_POLICIES", macroImpact: "No additional action. Lowest transition cost near-term but severe physical damages by 2040+. GDP loss of -10% to -23% by 2100 from unmitigated warming.", transitionRiskLevel: "LOW", physicalRiskLevel: "VERY_HIGH" },
  ];

  // ── 4. Default Assumptions ──
  const defaultAssumptions = [
    {
      variable: "CARBON_PRICE",
      label: "Carbon Price ($/tCO₂e)",
      unit: "$/tCO₂e",
      values: {
        NGFS_NET_ZERO_2050: "50 → 250",
        NGFS_DELAYED_TRANSITION: "0 → 350 (post-2030 spike)",
        NGFS_BELOW_2C: "75 → 300",
        NGFS_NDCS: "25 → 80",
        NGFS_CURRENT_POLICIES: "10 → 25",
      },
      frameworkReference: "NGFS Phase IV Scenarios / World Bank Carbon Pricing Dashboard 2024",
    },
    {
      variable: "RENEWABLE_SHARE",
      label: "Renewable Energy Share (%)",
      unit: "%",
      values: {
        NGFS_NET_ZERO_2050: "30% → 85%",
        NGFS_DELAYED_TRANSITION: "30% → 70% (delayed to 2030)",
        NGFS_BELOW_2C: "30% → 90%",
        NGFS_NDCS: "30% → 55%",
        NGFS_CURRENT_POLICIES: "30% → 40%",
      },
      frameworkReference: "IEA World Energy Outlook 2024 / IRENA Renewable Energy Statistics 2024",
    },
    {
      variable: "EXTREME_WEATHER_FREQ",
      label: "Extreme Weather Frequency (× baseline)",
      unit: "× baseline",
      values: {
        NGFS_NET_ZERO_2050: "1.5× by 2050",
        NGFS_DELAYED_TRANSITION: "1.8× by 2050",
        NGFS_BELOW_2C: "1.3× by 2050",
        NGFS_NDCS: "2.2× by 2050",
        NGFS_CURRENT_POLICIES: "2.8× by 2050",
      },
      frameworkReference: "IPCC AR6 WG1 Chapter 11 / Swiss Re Institute Economics of Climate Change 2024",
    },
    {
      variable: "ENERGY_INTENSITY",
      label: "Energy Intensity Improvement (%/yr)",
      unit: "%/yr",
      values: {
        NGFS_NET_ZERO_2050: "3.5%",
        NGFS_DELAYED_TRANSITION: "1.5% → 4.0% (post-2030)",
        NGFS_BELOW_2C: "3.0%",
        NGFS_NDCS: "2.0%",
        NGFS_CURRENT_POLICIES: "1.2%",
      },
      frameworkReference: "IEA WEO 2024 / BloombergNEF Energy Transition Investment Trends 2024",
    },
    {
      variable: "STRANDED_ASSET_PCT",
      label: "Stranded Asset Risk (% of fossil fuel book)",
      unit: "%",
      values: {
        NGFS_NET_ZERO_2050: "20–40%",
        NGFS_DELAYED_TRANSITION: "40–60%",
        NGFS_BELOW_2C: "30–50%",
        NGFS_NDCS: "10–20%",
        NGFS_CURRENT_POLICIES: "5–10%",
      },
      frameworkReference: "Carbon Tracker Initiative / IEA Net Zero Roadmap 2024 Update",
    },
  ];

  // ── 5. Transition Risk Library ──
  const transitionRiskLibrary = [
    { id: "POL-01", name: "Increased pricing of GHG emissions", category: "POLICY", description: "Carbon taxes, emissions trading schemes, or levies that directly increase the cost of emitting greenhouse gases across operations and supply chain.", applicableTo: ["DIRECT_OPERATIONS", "UPSTREAM", "DOWNSTREAM"], source: "NGFS / TCFD" },
    { id: "POL-02", name: "Mandatory climate-related financial disclosures", category: "POLICY", description: "Regulators requiring TCFD/ISSB-aligned disclosure of climate risks and opportunities, impacting reporting costs and data infrastructure.", applicableTo: ["DIRECT_OPERATIONS"], source: "ISSB / SEC" },
    { id: "POL-03", name: "Transition to low-carbon energy sources", category: "POLICY", description: "Government mandates or incentives requiring a shift from fossil fuels to renewable energy in operations and procurement.", applicableTo: ["DIRECT_OPERATIONS", "UPSTREAM"], source: "NGFS" },
    { id: "POL-04", name: "Fuel efficiency standards for vehicles", category: "POLICY", description: "Tightening fuel economy or zero-emission vehicle mandates affecting fleet and logistics costs.", applicableTo: ["DIRECT_OPERATIONS", "DOWNSTREAM"], source: "IEA / NGFS" },
    { id: "POL-05", name: "Embodied carbon regulations in construction", category: "POLICY", description: "Limits on the carbon intensity of building materials (steel, cement) affecting capital expenditure and supply chain.", applicableTo: ["DIRECT_OPERATIONS", "UPSTREAM"], source: "RMI / NGFS" },
    { id: "POL-06", name: "Ban on single-use plastics / packaging mandates", category: "POLICY", description: "Regulatory restrictions on packaging materials driving redesign costs across downstream product delivery.", applicableTo: ["DOWNSTREAM"], source: "UNEP" },
    { id: "TEC-01", name: "Cost decline in renewable energy technologies", category: "TECHNOLOGY", description: "Rapidly falling solar, wind, and battery costs disrupting fossil fuel economics and creating switching opportunities.", applicableTo: ["DIRECT_OPERATIONS"], source: "IRENA / NGFS" },
    { id: "TEC-02", name: "Green hydrogen emergence", category: "TECHNOLOGY", description: "Hydrogen becoming cost-competitive for industrial processes, transport, and energy storage, displacing natural gas.", applicableTo: ["DIRECT_OPERATIONS", "UPSTREAM"], source: "IEA" },
    { id: "TEC-03", name: "Carbon capture, utilization and storage (CCUS)", category: "TECHNOLOGY", description: "Mature CCUS technology enabling continued operation of high-emission assets with reduced climate impact.", applicableTo: ["DIRECT_OPERATIONS"], source: "NGFS" },
    { id: "TEC-04", name: "Electrification of transport fleet", category: "TECHNOLOGY", description: "EV technology reaching cost parity with ICE vehicles, disrupting fleet economics and fuel procurement.", applicableTo: ["DIRECT_OPERATIONS", "DOWNSTREAM"], source: "BloombergNEF" },
    { id: "TEC-05", name: "Alternative materials and circular design", category: "TECHNOLOGY", description: "Low-carbon material substitutes (bioplastics, green steel) and design-for-recycling reducing embodied emissions.", applicableTo: ["UPSTREAM", "DOWNSTREAM"], source: "Ellen MacArthur Foundation" },
    { id: "TEC-06", name: "Energy efficiency tech adoption", category: "TECHNOLOGY", description: "Smart building systems, IoT monitoring, and AI-driven optimization reducing energy intensity across operations.", applicableTo: ["DIRECT_OPERATIONS"], source: "IEA" },
    { id: "MKT-01", name: "Shifting consumer preferences toward sustainable products", category: "MARKET", description: "Growing demand for low-carbon, ethically sourced, and transparently labeled products reshaping market share dynamics.", applicableTo: ["DOWNSTREAM"], source: "McKinsey / NGFS" },
    { id: "MKT-02", name: "Volatility in fossil fuel and energy prices", category: "MARKET", description: "Price instability in oil, gas, and electricity markets driven by geopolitical events and energy transition uncertainty.", applicableTo: ["DIRECT_OPERATIONS", "UPSTREAM"], source: "IEA" },
    { id: "MKT-03", name: "Stranded asset risk for fossil-fuel infrastructure", category: "MARKET", description: "Premature write-down of coal, oil, and gas assets as demand peaks and policy tightens.", applicableTo: ["DIRECT_OPERATIONS", "UPSTREAM"], source: "Carbon Tracker" },
    { id: "MKT-04", name: "Rising cost of climate-related insurance", category: "MARKET", description: "Escalating premiums and reduced coverage for assets exposed to physical climate hazards.", applicableTo: ["DIRECT_OPERATIONS"], source: "Swiss Re" },
    { id: "MKT-05", name: "Supply chain disruption from climate events", category: "MARKET", description: "Extreme weather disrupting logistics, raw material availability, and supplier continuity.", applicableTo: ["UPSTREAM", "DOWNSTREAM"], source: "WEF" },
    { id: "MKT-06", name: "Green premium / brown discount on products", category: "MARKET", description: "Price differentiation emerging between high-carbon and low-carbon products as buyers factor in emissions.", applicableTo: ["DOWNSTREAM"], source: "BCG / NGFS" },
    { id: "LEG-01", name: "Climate litigation against corporates", category: "LEGAL", description: "Lawsuits alleging failure to mitigate or disclose climate risks, seeking damages or injunctions.", applicableTo: ["DIRECT_OPERATIONS"], source: "Grantham Research Institute" },
    { id: "LEG-02", name: "Supply chain due diligence legislation", category: "LEGAL", description: "Laws requiring companies to monitor and report on environmental and human rights impacts across supply chains.", applicableTo: ["UPSTREAM"], source: "EU CSDDD" },
    { id: "LEG-03", name: "Greenwashing enforcement actions", category: "LEGAL", description: "Regulatory crackdowns on misleading environmental claims, leading to fines and reputational damage.", applicableTo: ["DIRECT_OPERATIONS", "DOWNSTREAM"], source: "FTC / EU Green Claims Directive" },
    { id: "LEG-04", name: "Director liability for climate risk oversight", category: "LEGAL", description: "Emerging fiduciary duty standards requiring boards to actively manage and disclose climate risks.", applicableTo: ["DIRECT_OPERATIONS"], source: "TCFD / ISSB" },
  ];

  // ── 6. Opportunity Library ──
  const opportunityLibrary = [
    { id: "OPS-01", name: "Low-carbon product line", category: "PRODUCTS_SERVICES", description: "Develop and market products with significantly lower lifecycle carbon intensity, capturing green premium demand.", mitigatesRiskCategories: ["MARKET", "POLICY"], source: "McKinsey / NGFS" },
    { id: "OPS-02", name: "Climate advisory & consulting services", category: "PRODUCTS_SERVICES", description: "Offer climate risk assessment, TCFD reporting, and transition planning services to other organisations.", mitigatesRiskCategories: ["POLICY", "LEGAL"], source: "TCFD" },
    { id: "OPS-03", name: "Circular economy service offerings", category: "PRODUCTS_SERVICES", description: "Product-as-a-service, take-back schemes, and remanufacturing models that reduce material intensity.", mitigatesRiskCategories: ["POLICY", "MARKET"], source: "Ellen MacArthur Foundation" },
    { id: "OPS-04", name: "Carbon-neutral logistics offering", category: "PRODUCTS_SERVICES", description: "Premium logistics service using EV fleet, optimised routing, and verified carbon offsets.", mitigatesRiskCategories: ["POLICY", "TECHNOLOGY"], source: "BloombergNEF" },
    { id: "ENG-01", name: "On-site renewable energy generation", category: "ENERGY_SOURCE", description: "Install solar PV, wind, or battery storage to reduce grid dependence and hedge against energy price volatility.", mitigatesRiskCategories: ["POLICY", "MARKET", "TECHNOLOGY"], source: "IRENA" },
    { id: "ENG-02", name: "Power Purchase Agreement (PPA) portfolio", category: "ENERGY_SOURCE", description: "Lock in long-term renewable energy PPAs to stabilise energy costs and reduce Scope 2 emissions.", mitigatesRiskCategories: ["MARKET", "POLICY"], source: "BloombergNEF" },
    { id: "ENG-03", name: "Green hydrogen integration", category: "ENERGY_SOURCE", description: "Transition industrial heating and heavy transport to green hydrogen where electrification is impractical.", mitigatesRiskCategories: ["POLICY", "TECHNOLOGY"], source: "IEA" },
    { id: "ENG-04", name: "Battery storage & demand response", category: "ENERGY_SOURCE", description: "Deploy battery storage and participate in demand response markets to monetise energy flexibility.", mitigatesRiskCategories: ["MARKET", "TECHNOLOGY"], source: "BloombergNEF" },
    { id: "RES-01", name: "Water recycling & process optimisation", category: "RESOURCE_EFFICIENCY", description: "Implement closed-loop water systems and process improvements to reduce freshwater extraction and wastewater.", mitigatesRiskCategories: ["POLICY", "MARKET"], source: "CDP" },
    { id: "RES-02", name: "Waste-to-value streams", category: "RESOURCE_EFFICIENCY", description: "Convert manufacturing waste into revenue-generating by-products (e.g. slag for construction, organic waste for biogas).", mitigatesRiskCategories: ["POLICY", "MARKET"], source: "Ellen MacArthur Foundation" },
    { id: "RES-03", name: "Energy efficiency retrofit programme", category: "RESOURCE_EFFICIENCY", description: "Systematic building envelope upgrades, HVAC modernisation, and LED lighting to reduce energy intensity 20–40%.", mitigatesRiskCategories: ["POLICY", "MARKET", "TECHNOLOGY"], source: "IEA" },
    { id: "RES-04", name: "Sustainable packaging redesign", category: "RESOURCE_EFFICIENCY", description: "Transition to mono-material, recyclable, or compostable packaging to meet upcoming packaging mandates.", mitigatesRiskCategories: ["POLICY", "LEGAL"], source: "UNEP" },
    { id: "MKT-01", name: "Green bond / sustainability-linked financing", category: "MARKETS", description: "Access lower-cost capital through green bonds, sustainability-linked loans, or climate-focused investor engagement.", mitigatesRiskCategories: ["MARKET", "POLICY"], source: "ICMA" },
    { id: "MKT-02", name: "Carbon credit generation & trading", category: "MARKETS", description: "Generate verified carbon credits through nature-based solutions or technology removal, creating a new revenue stream.", mitigatesRiskCategories: ["POLICY", "MARKET"], source: "Verra / Gold Standard" },
    { id: "MKT-03", name: "Emerging market expansion for climate solutions", category: "MARKETS", description: "Enter high-growth markets where climate adaptation and mitigation infrastructure demand is accelerating.", mitigatesRiskCategories: ["MARKET"], source: "IEA" },
    { id: "MKT-04", name: "Strategic M&A for climate tech capabilities", category: "MARKETS", description: "Acquire or partner with climate tech startups to accelerate capability development and market positioning.", mitigatesRiskCategories: ["TECHNOLOGY", "MARKET"], source: "BCG" },
  ];

  // ── 7. LCI Emission Factors (AusLCI + DEFRA) ──
  const emissionFactors = [
    // Grid electricity (Australia)
    { category: "grid_ef", region: "AU", key: "AU-NSW", label: "New South Wales Grid", value: 0.66, unit: "kgCO2e/kWh", source: "AusLCI / AEMO 2024" },
    { category: "grid_ef", region: "AU", key: "AU-VIC", label: "Victoria Grid", value: 0.85, unit: "kgCO2e/kWh", source: "AusLCI / AEMO 2024" },
    { category: "grid_ef", region: "AU", key: "AU-QLD", label: "Queensland Grid", value: 0.72, unit: "kgCO2e/kWh", source: "AusLCI / AEMO 2024" },
    { category: "grid_ef", region: "AU", key: "AU-SA", label: "South Australia Grid", value: 0.45, unit: "kgCO2e/kWh", source: "AusLCI / AEMO 2024" },
    { category: "grid_ef", region: "AU", key: "AU-WA", label: "Western Australia Grid", value: 0.55, unit: "kgCO2e/kWh", source: "AusLCI / AEMO 2024" },
    { category: "grid_ef", region: "AU", key: "AU-TAS", label: "Tasmania Grid", value: 0.15, unit: "kgCO2e/kWh", source: "AusLCI / AEMO 2024" },
    { category: "grid_ef", region: "AU", key: "AU-NATIONAL", label: "Australia National Average", value: 0.63, unit: "kgCO2e/kWh", source: "AusLCI / DCCEEW 2024" },
    // Transport (DEFRA 2024)
    { category: "transport_ef", region: "GLOBAL", key: "road_freight_tonne_km", label: "Road Freight", value: 0.000102, unit: "tCO2e/tonne-km", source: "DEFRA 2024" },
    { category: "transport_ef", region: "GLOBAL", key: "rail_freight_tonne_km", label: "Rail Freight", value: 0.000022, unit: "tCO2e/tonne-km", source: "DEFRA 2024" },
    { category: "transport_ef", region: "GLOBAL", key: "sea_freight_tonne_km", label: "Sea Freight", value: 0.000016, unit: "tCO2e/tonne-km", source: "DEFRA 2024" },
    { category: "transport_ef", region: "GLOBAL", key: "air_freight_tonne_km", label: "Air Freight", value: 0.001130, unit: "tCO2e/tonne-km", source: "DEFRA 2024" },
    // Waste treatment (AusLCI)
    { category: "waste_ef", region: "AU", key: "landfill_general", label: "Landfill (General Waste)", value: 0.45, unit: "tCO2e/tonne", source: "AusLCI / National Waste Report 2024" },
    { category: "waste_ef", region: "AU", key: "incineration_general", label: "Incineration (General)", value: 0.38, unit: "tCO2e/tonne", source: "AusLCI 2024" },
    { category: "waste_ef", region: "AU", key: "recycling_steel", label: "Recycling (Steel)", value: 0.02, unit: "tCO2e/tonne", source: "ICE Database / AusLCI" },
    { category: "waste_ef", region: "AU", key: "recycling_paper", label: "Recycling (Paper)", value: 0.01, unit: "tCO2e/tonne", source: "AusLCI 2024" },
    { category: "waste_ef", region: "AU", key: "recycling_plastic", label: "Recycling (Plastic)", value: 0.05, unit: "tCO2e/tonne", source: "AusLCI 2024" },
    { category: "waste_ef", region: "AU", key: "composting_organic", label: "Composting (Organic)", value: 0.01, unit: "tCO2e/tonne", source: "AusLCI 2024" },
    // Materials (ICE Database / AusLCI)
    { category: "material_ef", region: "GLOBAL", key: "steel_primary", label: "Primary Steel", value: 1.46, unit: "tCO2e/tonne", source: "ICE Database v4" },
    { category: "material_ef", region: "GLOBAL", key: "steel_recycled", label: "Recycled Steel (EAF)", value: 0.42, unit: "tCO2e/tonne", source: "ICE Database v4" },
    { category: "material_ef", region: "GLOBAL", key: "concrete", label: "Concrete", value: 0.13, unit: "tCO2e/tonne", source: "ICE Database v4" },
    { category: "material_ef", region: "GLOBAL", key: "aluminum", label: "Aluminum", value: 8.24, unit: "tCO2e/tonne", source: "ICE Database v4" },
    { category: "material_ef", region: "GLOBAL", key: "glass", label: "Glass", value: 0.86, unit: "tCO2e/tonne", source: "ICE Database v4" },
    { category: "material_ef", region: "GLOBAL", key: "cement", label: "Cement", value: 0.73, unit: "tCO2e/tonne", source: "ICE Database v4" },
    { category: "material_ef", region: "GLOBAL", key: "timber", label: "Timber (Softwood)", value: -1.64, unit: "tCO2e/tonne", source: "ICE Database v4" },
  ];

  // ── Seed all collections ──
  let totalSeeded = 0;

  async function seedCollection(name: string, docs: any[], uniqueKey?: string) {
    const coll = db.collection(name);
    const existing = await coll.countDocuments();
    if (existing > 0) {
      console.log(`  ${name}: ${existing} docs exist, dropping and re-seeding`);
      await coll.drop();
    }
    if (uniqueKey) {
      await coll.createIndex({ [uniqueKey]: 1 }, { unique: true });
    }
    const result = await coll.insertMany(docs);
    totalSeeded += result.insertedCount;
    console.log(`  ${name}: seeded ${result.insertedCount} docs`);
  }

  // Reference data (hazard types + category map + scenario matrix + assumptions)
  const referenceDocs = [
    ...hazardTypes.map((h) => ({ ...h, dataType: "hazard_type" })),
    ...hazardCatMap.map((h) => ({ ...h, dataType: "hazard_category" })),
    ...scenarioMatrix.map((s) => ({ ...s, dataType: "scenario_matrix" })),
    ...defaultAssumptions.map((a) => ({ ...a, dataType: "default_assumption" })),
  ];

  await seedCollection("lci_reference_data", referenceDocs);

  // Framework tags
  const fwTagDocs = [
    ...Object.entries(frameworkTagMap).map(([riskId, tags]) => ({ riskId, tags, type: "transition" })),
    ...Object.entries(physicalFrameworkTags).map(([hazardId, tags]) => ({ hazardId, tags, type: "physical" })),
  ];
  await seedCollection("lci_framework_tags", fwTagDocs);

  // Risk library
  await seedCollection("lci_risk_library", transitionRiskLibrary, "id");

  // Opportunity library
  await seedCollection("lci_opportunity_library", opportunityLibrary, "id");

  // Emission factors
  await seedCollection("lci_emission_factors", emissionFactors);

  // ── 8. Seed NGFS Scenario Data ──
  {
    const coll = db.collection(NGFS_DATA_COLLECTION);
    const existingNgfs = await coll.countDocuments();
    if (existingNgfs > 0) {
      console.log(`  ${NGFS_DATA_COLLECTION}: ${existingNgfs} docs exist, dropping and re-seeding`);
      await coll.drop();
    }
    for (const idx of NGFS_COLLECTION_INDEXES) {
      try { await coll.createIndex(idx.key as Record<string, 1 | -1>, { unique: idx.unique }); } catch { }
    }

    const SCENARIO_KEYS = Object.keys(SCENARIO_NGFS_MAP) as NGFSScenarioId[];

    // Carbon price ($/tCO₂e) trajectories per scenario
    const CARBON_PRICE_TRAJECTORY: Record<NGFSScenarioId, Record<number, number>> = {
      NGFS_NET_ZERO_2050: { 2025: 50, 2030: 100, 2035: 150, 2040: 200, 2045: 225, 2050: 250 },
      NGFS_DELAYED_TRANSITION: { 2025: 5, 2030: 10, 2035: 75, 2040: 200, 2045: 275, 2050: 350 },
      NGFS_CURRENT_POLICIES: { 2025: 10, 2030: 15, 2035: 18, 2040: 20, 2045: 22, 2050: 25 },
      NGFS_NDCS: { 2025: 25, 2030: 35, 2035: 50, 2040: 60, 2045: 70, 2050: 80 },
      NGFS_BELOW_2C: { 2025: 75, 2030: 125, 2035: 175, 2040: 225, 2045: 265, 2050: 300 },
    };

    // Electricity share (EJ/yr) — higher = more electrification
    const ELECTRICITY_TRAJECTORY: Record<NGFSScenarioId, Record<number, number>> = {
      NGFS_NET_ZERO_2050: { 2025: 100, 2030: 125, 2035: 145, 2040: 165, 2045: 175, 2050: 185 },
      NGFS_DELAYED_TRANSITION: { 2025: 100, 2030: 110, 2035: 125, 2040: 145, 2045: 160, 2050: 170 },
      NGFS_CURRENT_POLICIES: { 2025: 100, 2030: 108, 2035: 115, 2040: 125, 2045: 132, 2050: 140 },
      NGFS_NDCS: { 2025: 100, 2030: 118, 2035: 130, 2040: 140, 2045: 148, 2050: 155 },
      NGFS_BELOW_2C: { 2025: 100, 2030: 130, 2035: 150, 2040: 170, 2045: 180, 2050: 190 },
    };

    // Emissions CO₂ (GtCO₂/yr) — declining
    const EMISSIONS_TRAJECTORY: Record<NGFSScenarioId, Record<number, number>> = {
      NGFS_NET_ZERO_2050: { 2025: 35, 2030: 25, 2035: 15, 2040: 8, 2045: 4, 2050: 1 },
      NGFS_DELAYED_TRANSITION: { 2025: 38, 2030: 37, 2035: 25, 2040: 12, 2045: 5, 2050: 2 },
      NGFS_CURRENT_POLICIES: { 2025: 38, 2030: 36, 2035: 34, 2040: 32, 2045: 30, 2050: 28 },
      NGFS_NDCS: { 2025: 37, 2030: 32, 2035: 28, 2040: 25, 2045: 22, 2050: 20 },
      NGFS_BELOW_2C: { 2025: 35, 2030: 22, 2035: 12, 2040: 6, 2045: 3, 2050: 0.5 },
    };

    // GDP PPP (trillion USD) — growing
    const GDP_TRAJECTORY: Record<NGFSScenarioId, Record<number, number>> = {
      NGFS_NET_ZERO_2050: { 2025: 100, 2030: 113, 2035: 128, 2040: 145, 2045: 163, 2050: 183 },
      NGFS_DELAYED_TRANSITION: { 2025: 100, 2030: 108, 2035: 115, 2040: 128, 2045: 148, 2050: 168 },
      NGFS_CURRENT_POLICIES: { 2025: 100, 2030: 108, 2035: 115, 2040: 115, 2045: 110, 2050: 105 },
      NGFS_NDCS: { 2025: 100, 2030: 110, 2035: 120, 2040: 130, 2045: 138, 2050: 145 },
      NGFS_BELOW_2C: { 2025: 100, 2030: 110, 2035: 125, 2040: 142, 2045: 160, 2050: 180 },
    };

    const YEARS = [2025, 2030, 2035, 2040, 2045, 2050];
    const NGFS_VARIABLE_MAP: Record<string, { trajectory: Record<NGFSScenarioId, Record<number, number>>; unit: string }> = {
      "Price|Carbon": { trajectory: CARBON_PRICE_TRAJECTORY, unit: "$/tCO₂e" },
      "Secondary Energy|Electricity": { trajectory: ELECTRICITY_TRAJECTORY, unit: "EJ/yr" },
      "Emissions|CO2": { trajectory: EMISSIONS_TRAJECTORY, unit: "GtCO₂/yr" },
      "GDP|PPP": { trajectory: GDP_TRAJECTORY, unit: "trillion USD" },
    };

    let ngfsSeeded = 0;
    for (const [variable, cfg] of Object.entries(NGFS_VARIABLE_MAP)) {
      for (const [scenarioId, yearValues] of Object.entries(cfg.trajectory)) {
        const ngfsScenario = SCENARIO_NGFS_MAP[scenarioId as NGFSScenarioId];
        for (const year of YEARS) {
          const value = yearValues[year];
          if (value === undefined) continue;
          await coll.updateOne(
            { source: "NGFS", variable, scenario: ngfsScenario, year },
            { $set: { source: "NGFS", variable, scenario: ngfsScenario, region: "World", unit: cfg.unit, year, value, updatedAt: new Date() } },
            { upsert: true }
          );
          ngfsSeeded++;
        }
      }
    }
    totalSeeded += ngfsSeeded;
    console.log(`  ${NGFS_DATA_COLLECTION}: seeded ${ngfsSeeded} docs`);
  }

  // ── 9. Seed ACS Hazard Data ──
  {
    const coll = db.collection(ACS_DATA_COLLECTION);
    const existingAcs = await coll.countDocuments();
    if (existingAcs > 0) {
      console.log(`  ${ACS_DATA_COLLECTION}: ${existingAcs} docs exist, dropping and re-seeding`);
      await coll.drop();
    }
    // Create collection anew by inserting first doc
    const SCENARIO_KEYS = Object.keys(SCENARIO_NGFS_MAP);
    const ACS_YEARS = [2030, 2040, 2050];
    const ACS_REGIONS = Object.keys(ACS_REGIONAL_FALLBACKS);
    const allDocs: ACSHazardDoc[] = [];

    // 9a. Flood hazard docs from ACS parser (SA2-level gridded data)
    const floodCsv = parseACSFloodCSV();
    const floodDocs = produceACSFloodDocs(floodCsv.length > 0 ? floodCsv : undefined);
    allDocs.push(...floodDocs);

    // 9b. Bushfire hazard docs from ACS parser (FFDI-based SA2-level data)
    const fireCsv = parseACSFireCSV();
    const fireDocs = produceACSFireDocs(fireCsv.length > 0 ? fireCsv : undefined);
    allDocs.push(...fireDocs);

    // 9c. Other perils (cyclone, heatwave, coastal inundation) — regional fallback only
    const OTHER_PERILS = ["CYCLONE", "HEATWAVE", "COASTAL_INUNDATION"] as const;
    for (const region of ACS_REGIONS) {
      for (const peril of OTHER_PERILS) {
        const fb = ACS_REGIONAL_FALLBACKS[region]?.[peril];
        if (!fb) continue;
        for (const scenarioId of SCENARIO_KEYS) {
          for (const year of ACS_YEARS) {
            const ipccMult = IPCC_AR6_PERIL_MULTIPLIERS[scenarioId as NGFSScenarioId]?.[year]?.[peril as PhysicalPeril] ?? 1.0;
            allDocs.push({
              region,
              peril: peril as any,
              scenario: scenarioId,
              year,
              baseProbability: Math.min(1.0, fb.baseProbability * ipccMult),
              intensityMultiplier: ipccMult,
              expectedDaysInterruption: Math.round(fb.interruptionDays * ipccMult),
              source: "ACS_HARDCODED",
              updatedAt: new Date(),
            });
          }
        }
      }
    }

    // Batch insert in chunks to avoid document size limits
    const BATCH_SIZE = 500;
    for (let i = 0; i < allDocs.length; i += BATCH_SIZE) {
      const batch = allDocs.slice(i, i + BATCH_SIZE);
      await coll.insertMany(batch as any, { ordered: false });
    }

    // Create indexes (non-unique — multiple SA2s share region+peril+scenario+year)
    try { await coll.createIndex({ region: 1, peril: 1, scenario: 1, year: 1 }); } catch { }
    try { await coll.createIndex({ sa2Code: 1, peril: 1, scenario: 1, year: 1 }, { sparse: true }); } catch { }
    try { await coll.createIndex({ latitude: 1, longitude: 1, peril: 1 }); } catch { }

    totalSeeded += allDocs.length;
    const otherCount = allDocs.length - floodDocs.length - fireDocs.length;
    console.log(`  ${ACS_DATA_COLLECTION}: seeded ${allDocs.length} docs (${floodDocs.length} flood, ${fireDocs.length} fire, ${otherCount} other perils)`);
  }

  console.log(`\nDone. Total documents seeded: ${totalSeeded}`);
  await client.close();
}

run().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
