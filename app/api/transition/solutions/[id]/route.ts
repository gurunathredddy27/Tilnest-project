import { NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { calculateSolution } from "@/lib/transition/solutions";

const COLLECTION = "transition_actions";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const body = await req.json();
    await client.connect();
    const db = client.db("tilnest");

    const result = await calculateSolution(body);

    const updateFields: any = {
      label: body.label || "",
      source: body.source,
      solutionName: body.solutionName,
      sector: result.solutions[0]?.sector || "",
      adoptionUnits: body.adoptionUnits,
      monthsActive: body.monthsActive || 12,
      annualReductionTCO2e: result.totalAnnualReductionTCO2e,
      totalReductionTCO2e: result.totalReductionTCO2e,
      highUncertainty: result.highUncertainty,
      inputSnapshot: body,
      updatedAt: new Date(),
    };

    if (body.isDraft !== undefined) {
      updateFields.isDraft = body.isDraft;
    }

    await db.collection(COLLECTION).updateOne(
      { _id: new ObjectId(id) },
      { $set: updateFields }
    );

    return NextResponse.json({ success: true, calculation: result });
  } catch (err: any) {
    console.error("PUT /api/transition/solutions/[id] error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    await client.connect();
    const db = client.db("tilnest");
    await db.collection(COLLECTION).deleteOne({ _id: new ObjectId(id) });
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
