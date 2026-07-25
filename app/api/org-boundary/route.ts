import { NextResponse } from "next/server";
import client from "@/lib/mongodb";

export async function POST(req: Request) {
  try {
    await client.connect();
    const db = client.db("tilnest");
    const body = await req.json();

    const company = body.company || body.companyId || "";
    const { reportingYear, consolidation, tree } = body;

    if (!company) {
      return NextResponse.json(
        { success: false, message: "Missing company" },
        { status: 400 }
      );
    }

    await db.collection("organizational_boundaries").updateOne(
      { company, reportingYear },
      {
        $set: {
          company,
          companyId: company,
          reportingYear,
          consolidation,
          tree,
          updatedAt: new Date(),
        },
      },
      { upsert: true }
    );

    if (body.userEmail) {
      await db.collection("users").updateOne(
        { email: body.userEmail },
        {
          $set: {
            orgMappingCompleted: true,
            onboardingCompleted: true,
            updatedAt: new Date(),
          },
        }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Boundary saved successfully",
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to save boundary", error },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  try {
    await client.connect();
    const db = client.db("tilnest");

    const { searchParams } = new URL(req.url);

    const company = searchParams.get("company") || searchParams.get("companyId") || "";
    const reportingYear = searchParams.get("reportingYear");

    if (!company) {
      return NextResponse.json(
        { success: false, message: "Missing company" },
        { status: 400 }
      );
    }

    const boundary = await db.collection("organizational_boundaries").findOne({
      company,
      reportingYear,
    });

    return NextResponse.json({
      success: true,
      boundary,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to load boundary", error },
      { status: 500 }
    );
  }
}