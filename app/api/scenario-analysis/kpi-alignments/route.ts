import { NextResponse } from "next/server";
import client from "@/lib/mongodb";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const company = searchParams.get("company") || "";
    const financialYear = searchParams.get("financialYear") || "FY2026";

    if (!company) {
      return NextResponse.json({ success: false, message: "Missing company" }, { status: 400 });
    }

    await client.connect();
    const db = client.db("tilnest");
    const alignments = await db
      .collection("scenario_kpi_alignments")
      .find({ company, financialYear })
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json({ success: true, alignments });
  } catch {
    return NextResponse.json({ success: false, message: "Failed to fetch KPI alignments" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { company, financialYear, alignments } = body;

    if (!company || !financialYear || !Array.isArray(alignments)) {
      return NextResponse.json({ success: false, message: "Missing required fields" }, { status: 400 });
    }

    await client.connect();
    const db = client.db("tilnest");

    const ops = alignments.map((a: any) => ({
      updateOne: {
        filter: { company, financialYear, opportunityId: a.opportunityId, kpiId: a.kpiId },
        update: {
          $set: {
            company, financialYear,
            opportunityId: a.opportunityId,
            opportunityName: a.opportunityName,
            kpiId: a.kpiId,
            kpiName: a.kpiName,
            contributionValue: a.contributionValue || 0,
            contributionUnit: a.contributionUnit || "",
            notes: a.notes || "",
            updatedAt: new Date(),
          },
          $setOnInsert: { createdAt: new Date() },
        },
        upsert: true,
      },
    }));

    await db.collection("scenario_kpi_alignments").bulkWrite(ops);
    return NextResponse.json({ success: true, count: alignments.length });
  } catch {
    return NextResponse.json({ success: false, message: "Failed to save KPI alignments" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const company = searchParams.get("company");
    const financialYear = searchParams.get("financialYear");
    const opportunityId = searchParams.get("opportunityId");

    if (!company || !financialYear || !opportunityId) {
      return NextResponse.json({ success: false, message: "Missing required params" }, { status: 400 });
    }

    await client.connect();
    const db = client.db("tilnest");
    await db.collection("scenario_kpi_alignments").deleteOne({ company, financialYear, opportunityId });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, message: "Failed to delete alignment" }, { status: 500 });
  }
}
