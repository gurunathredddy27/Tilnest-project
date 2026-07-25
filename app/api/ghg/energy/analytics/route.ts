import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";


function getLast12Months() {
  const months: { key: string; label: string }[] = [];
  const now = new Date();

  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);

    months.push({
      key: `${d.getFullYear()}-${d.getMonth() + 1}`,
      label: d.toLocaleString("en-US", { month: "short" }),
    });
  }

  return months;
}

export async function GET(req: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("tilnest");

    const { searchParams } = new URL(req.url);
    const company = searchParams.get("company") || "";
    const financialYear = searchParams.get("financialYear") || "FY2026";

    // -----------------------------
    // FETCH DATA
    // -----------------------------
    const query: any = { financialYear, isDraft: false };
    if (company) query.company = company;

    const records = await db
      .collection("ghg_energy_entries")
      .find(query)
      .toArray();

    // -----------------------------
    // INITIAL METRICS
    // -----------------------------
    let totalEmissions = 0;
    let scope1 = 0;
    let scope2 = 0;

    let electricity = 0;
    let gas = 0;
    let stationaryFuel = 0;
    let heatSteamCooling = 0;

    let scope3Total = 0;

    // -----------------------------
    // LOOP DATA
    // -----------------------------
    for (const r of records) {
      const emissions = r.emissionsKgCO2e || 0;

      totalEmissions += emissions;

      if (r.scope === 1) scope1 += emissions;
      if (r.scope === 2) scope2 += emissions;

      if (r.energyType === "PURCHASED_ELECTRICITY") electricity += emissions;
      if (r.energyType === "PURCHASED_GAS") gas += emissions;
      if (r.energyType === "STATIONARY_FUEL") stationaryFuel += emissions;
      if (r.energyType === "PURCHASED_HEAT_STEAM_COOLING") heatSteamCooling += emissions;
    }

    // -----------------------------
    // FETCH SCOPE 3
    // -----------------------------
    const scope3Records = await db
      .collection("ghg_scope3_cat3")
      .find({
        linkedEnergyId: { $in: records.map((r) => r._id) },
      })
      .toArray();

    for (const s3 of scope3Records) {
      scope3Total += s3.totalScope3Emissions || 0;
    }



const last12Months = getLast12Months();

const monthlyMap: Record<string, number> = {};

for (const m of last12Months) {
  monthlyMap[m.key] = 0;
}

for (const r of records) {
  const emissions = r.emissionsKgCO2e || 0;

  const date = new Date(r.billingStartDate || r.createdAt);
  const key = `${date.getFullYear()}-${date.getMonth() + 1}`;

  if (monthlyMap[key] !== undefined) {
    monthlyMap[key] += emissions;
  }
}

const monthlyTrend = last12Months.map((m) => ({
  month: m.label,          // ALWAYS label
  monthKey: m.key,
  emissions: monthlyMap[m.key] || 0,
}));


    // -----------------------------
    // RESPONSE
    // -----------------------------
    return NextResponse.json({
      success: true,

      financialYear,

      summary: {
        totalEmissions,
        scope1,
        scope2,
        scope3: scope3Total,
      },

      breakdown: {
        electricity,
        gas,
        stationaryFuel,
        heatSteamCooling,
      },

      monthlyTrend,

      meta: {
        totalRecords: records.length,
      },
    });

  } catch (error) {
    return NextResponse.json(
      { success: false, error },
      { status: 500 }
    );
  }
}