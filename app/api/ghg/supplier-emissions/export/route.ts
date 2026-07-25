import { NextRequest, NextResponse } from "next/server";
import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI as string;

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

    const match: any = {
      financialYear,
    };

    if (userEmail) match.userEmail = userEmail;
    if (company) match.company = company;

    const rows = await db
      .collection("ghg_cat_1_2_entries")
      .find(match)
      .toArray();

    return NextResponse.json({
      success: true,
      rows,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { success: false },
      { status: 500 }
    );
  } finally {
    if (client) {
      await client.close();
    }
  }
}