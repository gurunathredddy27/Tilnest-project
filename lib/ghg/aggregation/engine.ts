import type {
  NormalizedEntry,
  Summary,
  TopSource,
  MonthlyEmissions,
  TrendDataRow,
} from "./types";
import {
  UPSTREAM_CATEGORIES,
  DOWNSTREAM_CATEGORIES,
  FINANCIAL_MONTHS,
} from "./types";

export async function collectAllEntries(
  db: any,
  company: string,
  financialYear: string
): Promise<{ entries: NormalizedEntry[]; allEntries: NormalizedEntry[] }> {
  const entries: NormalizedEntry[] = [];
  const allEntries: NormalizedEntry[] = [];
  const fy = financialYear;

  const push = (
    scope: string,
    category: string,
    emissionsTco2e: number,
    createdAt: Date | string | undefined,
    year: string,
    type?: string
  ) => {
    if (!emissionsTco2e || emissionsTco2e <= 0) return;
    const parsedDate = createdAt ? new Date(createdAt) : new Date();
    const validDate = isNaN(parsedDate.getTime()) ? new Date() : parsedDate;
    const e: NormalizedEntry = {
      scope,
      category,
      emissions: emissionsTco2e,
      createdAt: validDate,
      financialYear: year,
      type,
    };
    allEntries.push(e);
    if (year === fy) entries.push(e);
  };

  const legacy = await db.collection("ghg_entries").find({ company }).toArray();
  for (const doc of legacy) {
    push(
      doc.scope,
      doc.category || "Uncategorized",
      Number(doc.emissions || 0),
      doc.createdAt,
      doc.financialYear,
      doc.type
    );
  }

  const energy = await db
    .collection("ghg_energy_entries")
    .find({ company })
    .toArray();
  for (const doc of energy) {
    const scope = doc.scope === 1 || doc.scope === "1" ? "scope1" : "scope2";
    push(
      scope,
      "Energy",
      Number(doc.emissionsKgCO2e || 0) / 1000,
      doc.createdAt,
      doc.financialYear || fy
    );
  }

  const bizTravel = await db
    .collection("ghg_business_travel")
    .find({ company })
    .toArray();
  for (const doc of bizTravel) {
    push(
      "scope3",
      "Business Travel",
      Number(doc.totalScope3CO2e || 0) / 1000,
      doc.createdAt,
      doc.financialYear || fy
    );
  }

  const waste = await db
    .collection("ghg_waste")
    .find({ company })
    .toArray();
  for (const doc of waste) {
    push(
      "scope3",
      "Waste Generated in Operations",
      Number(doc.totalScope3CO2e || 0),
      doc.createdAt,
      doc.financialYear || fy
    );
  }

  const leased = await db
    .collection("ghg_leased_assets")
    .find({ company })
    .toArray();
  for (const doc of leased) {
    const isUpstream = doc.routingDestination !== "SCOPE_3_CAT_13";
    const cat = isUpstream
      ? "Upstream Leased Assets"
      : "Downstream Leased Assets";
    push(
      "scope1",
      cat + " (Scope 1+2)",
      Number(doc.totalScope1_2CO2e || 0),
      doc.createdAt,
      doc.financialYear || fy
    );
    push(
      "scope3",
      cat,
      Number(doc.totalScope3CO2e || 0),
      doc.createdAt,
      doc.financialYear || fy
    );
  }

  const franchises = await db
    .collection("ghg_franchises")
    .find({ company })
    .toArray();
  for (const doc of franchises) {
    push(
      "scope1",
      "Franchises (Scope 1+2)",
      Number(doc.totalScope1_2CO2e || 0),
      doc.createdAt,
      doc.financialYear || fy
    );
    push(
      "scope3",
      "Franchises",
      Number(doc.totalScope3CO2e || 0),
      doc.createdAt,
      doc.financialYear || fy
    );
  }

  const commuting = await db
    .collection("ghg_employee_commuting")
    .find({ company })
    .toArray();
  for (const doc of commuting) {
    push(
      "scope3",
      "Employee Commuting",
      Number(doc.totalScope3CO2e || 0) / 1000,
      doc.createdAt,
      doc.financialYear || fy
    );
  }

  const refrigerants = await db
    .collection("ghg_refrigerants")
    .find({ company })
    .toArray();
  for (const doc of refrigerants) {
    push(
      "scope1",
      "Fugitive Emissions",
      Number(doc.scope1CO2e || 0) / 1000,
      doc.createdAt,
      doc.financialYear || fy
    );
  }

  const processEm = await db
    .collection("ghg_process_emissions")
    .find({ company })
    .toArray();
  for (const doc of processEm) {
    push(
      "scope1",
      "Process Emissions",
      Number(doc.totalScope1CO2e || 0),
      doc.createdAt,
      doc.financialYear || fy
    );
  }

  const cat12 = await db
    .collection("ghg_cat_1_2_entries")
    .find({ company })
    .toArray();
  for (const doc of cat12) {
    push(
      "scope3",
      "Purchased Goods & Capital Goods",
      Number(doc.emissionsKgCO2e || 0) / 1000,
      doc.createdAt,
      doc.financialYear || fy
    );
  }

  const vehicles = await db
    .collection("vehicles")
    .find({ company })
    .toArray();
  for (const doc of vehicles) {
    const s1 = Number(doc.emissionsScope1 || 0) / 1000;
    const s2 = Number(doc.emissionsScope2 || 0) / 1000;
    const s3 = Number(doc.emissionsScope3_3 || 0) / 1000;
    const year = doc.financialYear || fy;
    push("scope1", "Mobile Combustion - Vehicles", s1, doc.createdAt, year);
    push("scope2", "Mobile Combustion - Vehicles", s2, doc.createdAt, year);
    push("scope3", "Mobile Combustion - Vehicles", s3, doc.createdAt, year);
  }

  const equipment = await db
    .collection("equipment")
    .find({ company })
    .toArray();
  for (const doc of equipment) {
    const s1 = Number(doc.scope1 || 0) / 1000;
    const s2 = Number(doc.scope2 || 0) / 1000;
    const s3 = Number(doc.scope3_3 || 0) / 1000;
    const year = doc.financialYear || fy;
    push(
      "scope1",
      "Mobile Combustion - Equipment",
      s1,
      doc.createdAt,
      year
    );
    push(
      "scope2",
      "Mobile Combustion - Equipment",
      s2,
      doc.createdAt,
      year
    );
    push(
      "scope3",
      "Mobile Combustion - Equipment",
      s3,
      doc.createdAt,
      year
    );
  }

  const transport = await db
    .collection("ghg_transport")
    .find({ company })
    .toArray();
  for (const doc of transport) {
    push(
      "scope3",
      "Transportation & Distribution",
      Number(doc.totalScope3CO2e || 0),
      doc.createdAt,
      doc.financialYear || fy
    );
  }

  const soldProducts = await db
    .collection("ghg_sold_products")
    .find({ company })
    .toArray();
  for (const doc of soldProducts) {
    push(
      "scope3",
      "Use of Sold Products",
      Number(doc.totalScope3CO2e || 0) / 1000,
      doc.createdAt,
      doc.financialYear || fy
    );
  }

  const investments = await db
    .collection("ghg_investments")
    .find({ company })
    .toArray();
  for (const doc of investments) {
    push(
      "scope3",
      "Investments",
      Number(doc.totalScope3CO2e || 0),
      doc.createdAt,
      doc.financialYear || fy
    );
  }

  const agri = await db
    .collection("ghg_agricultural_emissions")
    .find({ company })
    .toArray();
  for (const doc of agri) {
    push(
      "scope1",
      "Agricultural Emissions",
      Number(doc.totalScope1CO2e || 0),
      doc.createdAt,
      doc.financialYear || fy
    );
  }

  return { entries, allEntries };
}

function isScope1(scope: string) {
  return scope === "scope1" || scope === "scope-1";
}

function isScope2(scope: string) {
  return scope === "scope2" || scope === "scope-2";
}

function isScope3(scope: string) {
  return scope === "scope3" || scope === "scope-3";
}

export async function computeSummary(
  db: any,
  company: string,
  financialYear: string
): Promise<Summary> {
  const { entries, allEntries } = await collectAllEntries(
    db,
    company,
    financialYear
  );

  const scope1 = entries
    .filter((e: NormalizedEntry) => isScope1(e.scope))
    .reduce(
      (sum: number, e: NormalizedEntry) => sum + Number(e.emissions || 0),
      0
    );

  const scope2 = entries
    .filter((e: NormalizedEntry) => isScope2(e.scope))
    .reduce(
      (sum: number, e: NormalizedEntry) => sum + Number(e.emissions || 0),
      0
    );

  const scope3 = entries
    .filter((e: NormalizedEntry) => isScope3(e.scope))
    .reduce(
      (sum: number, e: NormalizedEntry) => sum + Number(e.emissions || 0),
      0
    );

  const totalEmissions = scope1 + scope2 + scope3;

  let emissionIntensity = 0;
  try {
    const companyDoc = await db
      .collection("companies")
      .findOne(
        { legalEntityName: company },
        { projection: { employeeHeadcount: 1 } }
      );
    const headcount = Number(companyDoc?.employeeHeadcount || 0);
    emissionIntensity = headcount > 0 ? totalEmissions / headcount : 0;
  } catch {
    emissionIntensity = 0;
  }

  const totalOffsets = entries
    .filter((e: NormalizedEntry) => e.type === "offset")
    .reduce(
      (sum: number, e: NormalizedEntry) => sum + Math.abs(Number(e.emissions || 0)),
      0
    );

  const offsetPercentage =
    totalEmissions > 0
      ? Number(((totalOffsets / totalEmissions) * 100).toFixed(2))
      : 0;

  const measuredScope1 = new Set(
    entries
      .filter((e: NormalizedEntry) => isScope1(e.scope))
      .map((e: NormalizedEntry) => e.category)
  ).size;

  const measuredScope2 = new Set(
    entries
      .filter((e: NormalizedEntry) => isScope2(e.scope))
      .map((e: NormalizedEntry) => e.category)
  ).size;

  const measuredScope3 = new Set(
    entries
      .filter((e: NormalizedEntry) => isScope3(e.scope))
      .map((e: NormalizedEntry) => e.category)
  ).size;

  const upstreamMeasured = new Set(
    entries
      .filter(
        (e: NormalizedEntry) =>
          isScope3(e.scope) && UPSTREAM_CATEGORIES.includes(e.category)
      )
      .map((e: NormalizedEntry) => e.category)
  ).size;

  const downstreamMeasured = new Set(
    entries
      .filter(
        (e: NormalizedEntry) =>
          isScope3(e.scope) && DOWNSTREAM_CATEGORIES.includes(e.category)
      )
      .map((e: NormalizedEntry) => e.category)
  ).size;

  const topSources: TopSource[] = entries
    .reduce((acc: TopSource[], entry: NormalizedEntry) => {
      const existing = acc.find(
        (item) => item.category === entry.category
      );
      if (existing) {
        existing.emissions += Number(entry.emissions || 0);
      } else {
        acc.push({
          category: entry.category,
          scope: entry.scope,
          emissions: Number(entry.emissions || 0),
          percentage: 0,
        });
      }
      return acc;
    }, [])
    .map((item: TopSource) => ({
      ...item,
      percentage:
        totalEmissions > 0
          ? Number(((item.emissions / totalEmissions) * 100).toFixed(2))
          : 0,
    }))
    .sort((a: TopSource, b: TopSource) => b.emissions - a.emissions)
    .slice(0, 7);

  const monthlyMap = new Map<string, MonthlyEmissions>();

  entries.forEach((entry: NormalizedEntry) => {
    const date = entry.createdAt instanceof Date && !isNaN(entry.createdAt.getTime())
      ? entry.createdAt
      : new Date();
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const key = `${y}-${m}`;
    let row = monthlyMap.get(key);
    if (!row) {
      row = { month: key, scope1: 0, scope2: 0, scope3: 0, offsets: 0 };
      monthlyMap.set(key, row);
    }
    const value = Number(entry.emissions || 0);
    if (isScope1(entry.scope)) row.scope1 += value;
    if (isScope2(entry.scope)) row.scope2 += value;
    if (isScope3(entry.scope)) row.scope3 += value;
    if (entry.type === "offset") {
      row.offsets += Math.abs(value);
    }
  });

  const monthlyEmissions = Array.from(monthlyMap.values()).sort((a, b) =>
    a.month.localeCompare(b.month)
  );

  const trendYears = ["FY2026", "FY2025", "FY2024", "FY2023"];

  const trendData: TrendDataRow[] = trendYears.map((year) => {
    const yearEntries = allEntries.filter(
      (entry: NormalizedEntry) => entry.financialYear === year
    );

    const months = FINANCIAL_MONTHS.map((month) => {
      const monthTotal = yearEntries
        .filter((entry: NormalizedEntry) => {
          const date = entry.createdAt instanceof Date && !isNaN(entry.createdAt.getTime())
            ? entry.createdAt
            : new Date();
          const monthName = date.toLocaleString("en-US", {
            month: "short",
          });
          return monthName === month;
        })
        .reduce(
          (sum: number, entry: NormalizedEntry) =>
            sum + Number(entry.emissions || 0),
          0
        );

      return { month, emissions: monthTotal };
    });

    const total = months.reduce(
      (sum: number, item) => sum + item.emissions,
      0
    );

    return { year, months, total };
  });

  const categoryTable = [
    {
      category: "Scope 1",
      emissions: scope1,
      percentage:
        totalEmissions > 0
          ? Number(((scope1 / totalEmissions) * 100).toFixed(2))
          : 0,
      children: topSources.filter((item: TopSource) => isScope1(item.scope)),
    },
    {
      category: "Scope 2",
      emissions: scope2,
      percentage:
        totalEmissions > 0
          ? Number(((scope2 / totalEmissions) * 100).toFixed(2))
          : 0,
      children: topSources.filter((item: TopSource) => isScope2(item.scope)),
    },
    {
      category: "Scope 3",
      emissions: scope3,
      percentage:
        totalEmissions > 0
          ? Number(((scope3 / totalEmissions) * 100).toFixed(2))
          : 0,
      children: topSources.filter((item: TopSource) => isScope3(item.scope)),
    },
  ];

  return {
    scope1,
    scope2,
    scope3,
    total: totalEmissions,
    measuredScope1,
    measuredScope2,
    measuredScope3,
    upstreamMeasured,
    downstreamMeasured,
    entryCount: entries.length,
    dataCoverage: Math.round(
      ((measuredScope1 + measuredScope2 + measuredScope3) / 24) * 100
    ),
    emissionIntensity,
    topSources,
    monthlyEmissions,
    categoryTable,
    trendData,
    totalOffsets,
    offsetPercentage,
  };
}
