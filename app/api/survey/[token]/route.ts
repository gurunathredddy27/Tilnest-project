import { NextResponse } from "next/server";
import client from "@/lib/mongodb";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    if (!token) {
      return NextResponse.json(
        { success: false, message: "Missing token" },
        { status: 400 }
      );
    }

    await client.connect();
    const db = client.db("tilnest");

    const tokenDoc = await db.collection("materiality_survey_tokens").findOne({ token });
    if (!tokenDoc) {
      return NextResponse.json(
        { success: false, message: "Invalid or expired survey link" },
        { status: 404 }
      );
    }

    let approach: string | null = null;
    let company: string | null = null;
    let financialYear: string | null = null;
    if (tokenDoc.assessmentId) {
      const { ObjectId } = await import("mongodb");
      const assessment = await db
        .collection("materiality_assessments")
        .findOne({ _id: new ObjectId(tokenDoc.assessmentId) });
      if (assessment) {
        approach = assessment.approach || null;
        company = assessment.company || null;
        financialYear = assessment.financialYear || null;
      }
    }

    return NextResponse.json({
      success: true,
      stakeholderGroupName: tokenDoc.stakeholderGroupName,
      bucketTypes: tokenDoc.bucketTypes,
      activities: tokenDoc.activities,
      used: tokenDoc.used,
      submittedAt: tokenDoc.submittedAt || null,
      approach,
      company,
      financialYear,
    });
  } catch (error) {
    console.error("Survey fetch failed:", error);
    return NextResponse.json(
      { success: false, message: "Failed to load survey", error },
      { status: 500 }
    );
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    if (!token) {
      return NextResponse.json(
        { success: false, message: "Missing token" },
        { status: 400 }
      );
    }

    const body = await req.json();
    const { ratings } = body;

    if (!ratings || !Array.isArray(ratings) || ratings.length === 0) {
      return NextResponse.json(
        { success: false, message: "Missing or empty ratings" },
        { status: 400 }
      );
    }

    await client.connect();
    const db = client.db("tilnest");

    const tokenDoc = await db.collection("materiality_survey_tokens").findOne({ token });
    if (!tokenDoc) {
      return NextResponse.json(
        { success: false, message: "Invalid survey link" },
        { status: 404 }
      );
    }

    if (tokenDoc.used) {
      return NextResponse.json(
        { success: false, message: "This survey has already been submitted" },
        { status: 409 }
      );
    }

    const now = new Date();
    await db.collection("materiality_survey_responses").insertOne({
      token,
      assessmentId: tokenDoc.assessmentId,
      stakeholderGroupId: tokenDoc.stakeholderGroupId,
      stakeholderGroupName: tokenDoc.stakeholderGroupName,
      ratings,
      submittedAt: now,
    });

    await db.collection("materiality_survey_tokens").updateOne(
      { token },
      { $set: { used: true, submittedAt: now } }
    );

    const assessment = await db
      .collection("materiality_assessments")
      .findOne({ _id: tokenDoc.assessmentId });

    if (assessment?.stakeholders) {
      const updatedStakeholders = assessment.stakeholders.map((s: any) =>
        s.id === tokenDoc.stakeholderGroupId
          ? { ...s, surveySubmittedAt: now.toISOString() }
          : s
      );
      await db.collection("materiality_assessments").updateOne(
        { _id: tokenDoc.assessmentId },
        { $set: { stakeholders: updatedStakeholders, updatedAt: now } }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Survey submitted successfully",
    });
  } catch (error) {
    console.error("Survey submission failed:", error);
    return NextResponse.json(
      { success: false, message: "Failed to submit survey", error },
      { status: 500 }
    );
  }
}
