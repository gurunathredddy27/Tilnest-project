import { NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { NGFS_SCENARIOS } from "@/lib/ghg/scenario-analysis/constants";

export async function GET() {
  try {
    await client.connect();
    const db = client.db("tilnest");

    let scenarios = await db
      .collection("scenario_definitions")
      .find({})
      .sort({ order: 1 })
      .toArray();

    if (scenarios.length === 0) {
      const docs = NGFS_SCENARIOS.map((s, i) => ({
        ...s,
        order: i,
        createdAt: new Date(),
        updatedAt: new Date(),
      }));
      await db.collection("scenario_definitions").insertMany(docs);

      scenarios = await db
        .collection("scenario_definitions")
        .find({})
        .sort({ order: 1 })
        .toArray();
    }

    const clean = scenarios.map(({ _id, ...rest }) => rest);

    return NextResponse.json({
      success: true,
      scenarios: clean,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to fetch scenario definitions" },
      { status: 500 }
    );
  }
}
