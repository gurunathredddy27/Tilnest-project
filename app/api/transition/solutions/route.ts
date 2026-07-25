import { NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { calculateSolution } from "@/lib/transition/solutions";
import { buildRecord, handleDelete, handleDraftToFinal } from "@/lib/ghg/ef-route-helpers";
import { extractEfMetadata, normalizeEfMetadata } from "@/lib/ghg/ef-audit";
import { querySolutions } from "@/lib/transition/solutions";

const COLLECTION = "transition_actions";
const MODULE = "solutions";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    if (body._action === "delete") {
      await client.connect();
      const db = client.db("tilnest");
      return await handleDelete({ db, collection: COLLECTION, body, module: MODULE });
    }

    await client.connect();
    const db = client.db("tilnest");

    const result = await calculateSolution(body);
    const company = body.company || "";

    const draftUpdate = await handleDraftToFinal({ db, collection: COLLECTION, body });
    if (draftUpdate.isUpdate) {
      await db.collection(COLLECTION).updateOne(
        { _id: draftUpdate.id },
        {
          $set: {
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
          },
          $unset: { isDraft: "" },
        }
      );
      return NextResponse.json({ success: true });
    }

    if (body.id) {
      await db.collection(COLLECTION).updateOne(
        { _id: new ObjectId(body.id) },
        {
          $set: {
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
          },
        }
      );
      return NextResponse.json({ success: true });
    }

    const doc = buildRecord({
      db,
      collection: COLLECTION,
      body,
      engineResult: result,
      company,
      module: MODULE,
      extra: {
        source: body.source,
        solutionName: body.solutionName,
        sector: result.solutions[0]?.sector || "",
        cluster: result.solutions[0]?.cluster || "",
        adoptionUnit: result.solutions[0]?.adoptionUnit || "",
        adoptionUnits: body.adoptionUnits,
        monthsActive: body.monthsActive || 12,
        annualReductionTCO2e: result.totalAnnualReductionTCO2e,
        totalReductionTCO2e: result.totalReductionTCO2e,
        effectivenessTCO2ePerUnit: result.solutions[0]?.effectivenessTCO2ePerUnit ?? null,
        costUsdPerTCO2e: result.solutions[0]?.costUsdPerTCO2e ?? null,
        classification: result.solutions[0]?.classification ?? "COMING_SOON",
        highUncertainty: result.highUncertainty,
      },
    });

    const insertResult = await db.collection(COLLECTION).insertOne(doc);
    return NextResponse.json({ success: true, calculation: result, id: insertResult.insertedId });
  } catch (err: any) {
    console.error("POST /api/transition/solutions error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const company = searchParams.get("company");
    const financialYear = searchParams.get("financialYear");
    const isDraft = searchParams.get("isDraft") === "true";

    if (!company) {
      return NextResponse.json({ success: false, error: "company is required" }, { status: 400 });
    }

    await client.connect();
    const db = client.db("tilnest");

    const query: any = { company, isDraft: isDraft ? true : { $ne: true } };
    if (financialYear) query.financialYear = financialYear;

    const records = await db.collection(COLLECTION).find(query).sort({ createdAt: -1 }).toArray();

    const summary = {
      totalReduction: records.reduce((s: number, r: any) => s + (r.totalReductionTCO2e || 0), 0),
      totalAnnualReduction: records.reduce((s: number, r: any) => s + (r.annualReductionTCO2e || 0), 0),
      totalEntries: records.length,
    };

    return NextResponse.json({ success: true, records, summary });
  } catch (err: any) {
    console.error("GET /api/transition/solutions error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
