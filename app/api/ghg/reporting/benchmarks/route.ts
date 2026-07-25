import { NextResponse } from "next/server";
import client from "@/lib/mongodb";

const SEED_BENCHMARKS = [
  {
    framework: "IFRS_S2",
    sectionId: "governance",
    companyName: "Nordic Energy AS",
    sector: "Energy",
    year: 2024,
    content: "The Board has established a Climate & Sustainability Committee with quarterly reporting cadence. Climate KPIs are linked to executive remuneration, including Scope 1 and 2 reduction targets. The committee reviews climate scenario outputs annually and updates the transition plan accordingly.",
    sourceUrl: "#",
  },
  {
    framework: "IFRS_S2",
    sectionId: "strategy",
    companyName: "Boreal Logistics AB",
    sector: "Transport & Logistics",
    year: 2024,
    content: "Short-term strategy (2025-2030) targets a 42% reduction in Scope 1 emissions through fleet electrification and route optimization. Long-term scenario analysis indicates that a 1.5°C pathway requires full fleet transition by 2038. Capital allocation has been adjusted to prioritise zero-emission vehicles.",
    sourceUrl: "#",
  },
  {
    framework: "IFRS_S2",
    sectionId: "risk-management",
    companyName: "Copperleaf Mining Corp",
    sector: "Mining & Resources",
    year: 2024,
    content: "Climate risks are integrated into the enterprise risk register with dual materiality assessment. Carbon pricing scenarios at $75-$150/tCO₂e are stress-tested annually. Physical risk mapping covers all Tier 1 assets across flood, drought, and heat stress perils.",
    sourceUrl: "#",
  },
  {
    framework: "IFRS_S2",
    sectionId: "targets-and-metrics",
    companyName: "Sustainable Foods Ltd",
    sector: "Food & Beverage",
    year: 2024,
    content: "Scope 1: 12,450 tCO₂e, Scope 2 (market): 8,230 tCO₂e, Scope 3: 89,120 tCO₂e. SBTi-validated 1.5°C target: -50% absolute Scope 1+2 by 2030 (base year 2022). Intensity metric: 0.42 tCO₂e per tonne of product. Renewable energy share at 62% of total electricity consumption.",
    sourceUrl: "#",
  },
  {
    framework: "TCFD",
    sectionId: "climate-resilience",
    companyName: "Harbour Properties REIT",
    sector: "Real Estate",
    year: 2023,
    content: "Resilience testing under RCP 4.5 and RCP 8.5 scenarios shows 3.2% and 7.8% asset value at risk respectively by 2050. Adaptation capex of $14M over 5 years has been budgeted for flood defences and HVAC upgrades. Business continuity plans updated for extreme heat events.",
    sourceUrl: "#",
  },
  {
    framework: "TCFD",
    sectionId: "governance",
    companyName: "Meridian Bank Group",
    sector: "Financial Services",
    year: 2023,
    content: "Board-level climate oversight delegated to Risk Committee with dedicated climate risk officer reporting to CFO. Climate risk training mandated for all senior leadership. Annual TCFD report reviewed by external auditor. Green bond framework aligned with ICMA principles with $2.1B issuance.",
    sourceUrl: "#",
  },
  {
    framework: "TCFD",
    sectionId: "strategy",
    companyName: "Atlas Manufacturing Co",
    sector: "Manufacturing",
    year: 2023,
    content: "Scenario analysis covers orderly (1.5°C), disorderly (2°C), and hot house (3°C) pathways. Financial impacts modelled across a 15-year horizon. Under the 1.5°C scenario, transition costs total $45M but yield $120M in operational savings. Stranded asset risk identified for 2 fossil-fuel-dependent production lines.",
    sourceUrl: "#",
  },
  {
    framework: "TCFD",
    sectionId: "risk-management",
    companyName: "Pacific Retail Holdings",
    sector: "Retail",
    year: 2023,
    content: "Climate risk assessment covers 340 store locations across 12 countries. Top 3 physical risks: coastal flooding (18% of stores), extreme heat (24% of stores), and supply chain disruption (Tier 1 & 2 suppliers). Mitigation actions include building envelope upgrades, inventory diversification, and supplier engagement programme.",
    sourceUrl: "#",
  },
  {
    framework: "ASRS",
    sectionId: "governance",
    companyName: "Tasman Forestry Ltd",
    sector: "Agriculture & Forestry",
    year: 2024,
    content: "The Board receives monthly climate risk briefings. Sustainability committee includes 2 directors with climate science expertise. Executive KPIs include Scope 1+2 emissions reduction, biodiversity net gain, and water stewardship metrics. External assurance of GHG data by Big 4 auditor.",
    sourceUrl: "#",
  },
  {
    framework: "ASRS",
    sectionId: "strategy",
    companyName: "Southern Cross Healthcare",
    sector: "Healthcare",
    year: 2024,
    content: "Climate adaptation plan addresses heatwave impacts on staff welfare and facility operations. Decarbonisation pathway targets net-zero Scope 1+2 by 2035 through on-site solar, heat pump transition, and building retrofit programme. Total climate-related CAPEX: $18.5M over FY2025-FY2030. Co-benefits quantified: $4.2M annual energy savings.",
    sourceUrl: "#",
  },
  {
    framework: "ASRS",
    sectionId: "targets-and-metrics",
    companyName: "Redgum Agriculture Co-op",
    sector: "Agriculture",
    year: 2024,
    content: "Scope 1: 34,800 tCO₂e (livestock methane 62%, soil N₂O 28%, machinery 10%). Scope 2: 5,120 tCO₂e. Intensity: 1.8 tCO₂e per hectare. SBTi FLAG target: -30% Scope 1 by 2030 (base 2022) through feed additives, regenerative grazing, and precision fertiliser application. Soil carbon sequestration baseline established at 2.1 tC/ha/yr.",
    sourceUrl: "#",
  },
  {
    framework: "ASRS",
    sectionId: "risk-management",
    companyName: "Coral Coast Tourism Group",
    sector: "Tourism & Hospitality",
    year: 2024,
    content: "Physical risk assessment covers 6 resort properties across reef, coastal, and bushfire categories. Annual loss modelling shows $3.2M expected annual damage under current climate. Adaptation investments include elevated infrastructure, desalination capacity, and firebreak management. Supply chain risk mapped across 47 local tourism-dependent SMEs.",
    sourceUrl: "#",
  },
];

export async function GET(req: Request) {
  try {
    await client.connect();
    const db = client.db("tilnest");

    const { searchParams } = new URL(req.url);
    const framework = searchParams.get("framework") || "";
    const sectionId = searchParams.get("sectionId") || "";
    const sector = searchParams.get("sector") || "";
    const year = searchParams.get("year") || "";
    const company = searchParams.get("company") || "";

    const query: any = {};
    if (framework) query.framework = framework;
    if (sectionId) query.sectionId = sectionId;
    if (sector) query.sector = sector;
    if (year && !isNaN(Number(year))) query.year = Number(year);
    if (company) query.companyName = { $regex: company, $options: "i" };

    let records = await db
      .collection("reporting_peer_benchmarks")
      .find(query)
      .sort({ year: -1 })
      .toArray();

    if (records.length === 0) {
      const seedDocs = SEED_BENCHMARKS.map((b) => ({
        ...b,
        createdAt: new Date(),
        updatedAt: new Date(),
      }));

      await db.collection("reporting_peer_benchmarks").insertMany(seedDocs);

      records = await db
        .collection("reporting_peer_benchmarks")
        .find(query)
        .sort({ year: -1 })
        .toArray();
    }

    return NextResponse.json({ success: true, records });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to fetch peer benchmarks" },
      { status: 500 },
    );
  }
}
