import { NextRequest, NextResponse } from "next/server";
import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI as string;

function getRiskLevel(
  intensity: number,
  dataTier: string
): "High" | "Medium" | "Low" {
  if (dataTier === "Tier 4" && intensity > 5) return "High";
  if (dataTier === "Tier 4" && intensity > 3) return "Medium";
  if (dataTier === "Tier 3" && intensity > 8) return "High";
  if (dataTier === "Tier 3" && intensity > 5) return "Medium";
  if (intensity > 10) return "High";
  if (intensity > 5) return "Medium";
  return "Low";
}

function getScope3Category(category: string) {
  const value = (category || "").toLowerCase();

  if (
    value.includes("logistics") ||
    value.includes("transport") ||
    value.includes("shipping")
  ) {
    return "Cat 4: Upstream Transport";
  }

  if (value.includes("lease") || value.includes("leased")) {
    return "Cat 8: Leased Assets";
  }

  if (
    value.includes("service") ||
    value.includes("software") ||
    value.includes("marketing")
  ) {
    return "Cat 1: Purchased Services";
  }

  return "Cat 1: Purchased Goods";
}

function getBestDataTier(tiers: string[]) {
  if (tiers.includes("TIER_1")) return "Tier 1";
  if (tiers.includes("TIER_2")) return "Tier 2";
  if (tiers.includes("TIER_3")) return "Tier 3";
  return "Tier 4";
}

export async function GET(req: NextRequest) {
  let client: MongoClient | null = null;

  try {
    const { searchParams } = new URL(req.url);

    const userEmail = searchParams.get("userEmail") || "";
    const company = searchParams.get("company") || "";
    const financialYear = searchParams.get("fy") || "FY2026";

    client = new MongoClient(uri);
    await client.connect();

    const db = client.db("tilnest");

    const match: any = { financialYear };

    if (userEmail) match.userEmail = userEmail;
    if (company) match.company = company;

    const rows = await db
      .collection("ghg_cat_1_2_entries")
      .aggregate([
        { $match: match },
        {
          $group: {
            _id: "$supplierName",
            category: { $first: "$itemCategory" },
            spend: { $sum: { $ifNull: ["$totalSpendAmount", 0] } },
            carbonImpact: { $sum: { $ifNull: ["$emissionsKgCO2e", 0] } },
            tiers: { $addToSet: "$tier" },
          },
        },
        { $sort: { carbonImpact: -1 } },
      ])
      .toArray();

    const suppliers = rows.map((r) => {
      const supplierName = r._id || "Unknown Supplier";
      const carbonTCO2e = (r.carbonImpact || 0) / 1000;
      const spend = r.spend || 0;
      const intensity = spend > 0 ? (carbonTCO2e * 1000) / spend : 0;
      const dataTier = getBestDataTier(r.tiers || []);

      const status = dataTier === "Tier 1" || dataTier === "Tier 2"
        ? "Engaged"
        : "Pending";

      const riskLevel = getRiskLevel(intensity, dataTier);

      return {
        supplierName,
        category: r.category || "Purchased Goods",
        scope3Category: getScope3Category(r.category || ""),
        spend,
        carbonImpact: Number(carbonTCO2e.toFixed(3)),
        intensity: Number(intensity.toFixed(3)),
        dataTier,
        status,
        riskLevel,
        riskReason:
          riskLevel === "High" && dataTier === "Tier 4"
            ? "High intensity with spend-based estimate — prioritize data collection"
            : riskLevel === "High" && dataTier === "Tier 3"
            ? "High intensity with industry average data — request supplier-specific data"
            : riskLevel === "High"
            ? "Very high emission intensity relative to spend"
            : riskLevel === "Medium" && dataTier === "Tier 4"
            ? "Moderate intensity with spend-based data — consider upgrading data tier"
            : riskLevel === "Medium"
            ? "Moderate intensity — review for potential data gaps"
            : "Verified supplier with acceptable profile",
      };
    });

    const totalSpend = suppliers.reduce((sum, s) => sum + s.spend, 0);
    const totalCarbon = suppliers.reduce((sum, s) => sum + s.carbonImpact, 0);

    return NextResponse.json({
      success: true,
      suppliers,
      kpis: {
        totalSuppliers: suppliers.length,
        totalSpend,
        totalCarbon,
        avgIntensity:
          totalSpend > 0 ? Number(((totalCarbon * 1000) / totalSpend).toFixed(6)) : 0,
      },
    });
  } catch (error) {
    console.error("Supplier emissions error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to load supplier emissions" },
      { status: 500 }
    );
  } finally {
    if (client) {
      await client.close();
    }
  }
}