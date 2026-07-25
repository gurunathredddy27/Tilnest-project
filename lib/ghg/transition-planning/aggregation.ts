import client from "@/lib/mongodb";

function isScope1(scope: string) {
  return scope === "scope1" || scope === "scope-1";
}

function isScope2(scope: string) {
  return scope === "scope2" || scope === "scope-2";
}

function isScope3(scope: string) {
  return scope === "scope3" || scope === "scope-3";
}

type ScopeAccum = { scope1: number; scope2: number; scope3: number };

async function queryCollection(
  db: any,
  collection: string,
  company: string,
  financialYear: string,
  mapFn: (doc: any) => { scope: string; emissions: number } | null
): Promise<number[]> {
  try {
    const docs = await db
      .collection(collection)
      .find({ company, financialYear })
      .toArray();
    const totals = [0, 0, 0]; // [scope1, scope2, scope3]
    for (const doc of docs) {
      const mapped = mapFn(doc);
      if (!mapped || mapped.emissions <= 0) continue;
      if (isScope1(mapped.scope)) totals[0] += mapped.emissions;
      else if (isScope2(mapped.scope)) totals[1] += mapped.emissions;
      else if (isScope3(mapped.scope)) totals[2] += mapped.emissions;
    }
    return totals;
  } catch {
    return [0, 0, 0];
  }
}

async function sumScopes(
  db: any,
  company: string,
  financialYear: string
): Promise<ScopeAccum> {
  let scope1 = 0, scope2 = 0, scope3 = 0;

  // Energy (scope1 or scope2 based on doc.scope)
  const energy = await queryCollection(db, "ghg_energy_entries", company, financialYear, (doc) => ({
    scope: doc.scope === 1 || doc.scope === "1" ? "scope1" : "scope2",
    emissions: Number(doc.emissionsKgCO2e || 0) / 1000,
  }));
  scope1 += energy[0]; scope2 += energy[1]; scope3 += energy[2];

  // Process emissions (scope1)
  const process = await queryCollection(db, "ghg_process_emissions", company, financialYear, (doc) => ({
    scope: "scope1",
    emissions: Number(doc.totalScope1CO2e || 0),
  }));
  scope1 += process[0]; scope2 += process[1]; scope3 += process[2];

  // Agricultural emissions (scope1)
  const agri = await queryCollection(db, "ghg_agricultural_emissions", company, financialYear, (doc) => ({
    scope: "scope1",
    emissions: Number(doc.totalScope1CO2e || 0),
  }));
  scope1 += agri[0]; scope2 += agri[1]; scope3 += agri[2];

  // Refrigerants (scope1)
  const refrig = await queryCollection(db, "ghg_refrigerants", company, financialYear, (doc) => ({
    scope: "scope1",
    emissions: Number(doc.scope1CO2e || 0),
  }));
  scope1 += refrig[0]; scope2 += refrig[1]; scope3 += refrig[2];

  // Business travel (scope3)
  const travel = await queryCollection(db, "ghg_business_travel", company, financialYear, (doc) => ({
    scope: "scope3",
    emissions: Number(doc.totalScope3CO2e || 0),
  }));
  scope1 += travel[0]; scope2 += travel[1]; scope3 += travel[2];

  // Waste (scope3)
  const waste = await queryCollection(db, "ghg_waste", company, financialYear, (doc) => ({
    scope: "scope3",
    emissions: Number(doc.totalScope3CO2e || 0),
  }));
  scope1 += waste[0]; scope2 += waste[1]; scope3 += waste[2];

  // Employee commuting (scope3)
  const commuting = await queryCollection(db, "ghg_employee_commuting", company, financialYear, (doc) => ({
    scope: "scope3",
    emissions: Number(doc.totalScope3CO2e || 0),
  }));
  scope1 += commuting[0]; scope2 += commuting[1]; scope3 += commuting[2];

  // Leased assets (scope1+scope3)
  const leased = await queryCollection(db, "ghg_leased_assets", company, financialYear, (doc) => ({
    scope: doc.routingDestination === "SCOPE_3_CAT_8" || doc.routingDestination === "SCOPE_3_CAT_13" ? "scope3" : "scope1",
    emissions: doc.routingDestination === "SCOPE_3_CAT_8" || doc.routingDestination === "SCOPE_3_CAT_13"
      ? Number(doc.totalScope3CO2e || 0)
      : Number(doc.totalScope1_2CO2e || 0),
  }));
  scope1 += leased[0]; scope2 += leased[1]; scope3 += leased[2];

  // Franchises (scope1+scope3)
  const franchises = await queryCollection(db, "ghg_franchises", company, financialYear, (doc) => ({
    scope: doc.routingDestination === "SCOPE_3_CAT_14" ? "scope3" : "scope1",
    emissions: doc.routingDestination === "SCOPE_3_CAT_14"
      ? Number(doc.totalScope3CO2e || 0)
      : Number(doc.totalScope1_2CO2e || 0),
  }));
  scope1 += franchises[0]; scope2 += franchises[1]; scope3 += franchises[2];

  // Transport (scope3)
  const transport = await queryCollection(db, "ghg_transport", company, financialYear, (doc) => ({
    scope: "scope3",
    emissions: Number(doc.totalScope3CO2e || 0),
  }));
  scope1 += transport[0]; scope2 += transport[1]; scope3 += transport[2];

  // Legacy entries
  const legacy = await queryCollection(db, "ghg_entries", company, financialYear, (doc) => ({
    scope: doc.scope || "scope3",
    emissions: Number(doc.emissions || 0),
  }));
  scope1 += legacy[0]; scope2 += legacy[1]; scope3 += legacy[2];

  return { scope1, scope2, scope3 };
}

export async function fetchBaseline(
  company: string,
  financialYear: string
): Promise<{ scope1: number; scope2: number; scope3: number; total: number }> {
  await client.connect();
  const db = client.db("tilnest");
  const s = await sumScopes(db, company, financialYear);
  return { ...s, total: s.scope1 + s.scope2 + s.scope3 };
}

export async function fetchHistorical(
  company: string,
  currentFY: string
): Promise<{ year: number; scope1: number; scope2: number; scope3: number }[]> {
  await client.connect();
  const db = client.db("tilnest");

  const fyMatch = currentFY.match(/FY(\d{4})/);
  const currentYear = fyMatch ? parseInt(fyMatch[1]) : new Date().getFullYear();
  const years = [currentYear - 3, currentYear - 2, currentYear - 1, currentYear];

  const results: { year: number; scope1: number; scope2: number; scope3: number }[] = [];

  for (const year of years) {
    const fy = `FY${year}`;
    const s = await sumScopes(db, company, fy);
    if (s.scope1 > 0 || s.scope2 > 0 || s.scope3 > 0) {
      results.push({ year, scope1: s.scope1, scope2: s.scope2, scope3: s.scope3 });
    }
  }

  return results;
}
