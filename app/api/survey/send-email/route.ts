import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import client from "@/lib/mongodb";
import { sendSurveyEmail } from "@/lib/email";

export async function POST(req: Request) {
  try {
    const { assessmentId, stakeholderGroupId, to } = await req.json();
    if (!assessmentId || !stakeholderGroupId || !to) {
      return NextResponse.json(
        { success: false, message: "Missing assessmentId, stakeholderGroupId, or recipient email" },
        { status: 400 }
      );
    }

    await client.connect();
    const db = client.db("tilnest");

    const assessment = await db
      .collection("materiality_assessments")
      .findOne({ _id: new ObjectId(assessmentId) });

    if (!assessment) {
      return NextResponse.json(
        { success: false, message: "Assessment not found" },
        { status: 404 }
      );
    }

    const stakeholders: any[] = assessment.stakeholders || [];
    const group = stakeholders.find((s: any) => s.id === stakeholderGroupId);
    if (!group) {
      return NextResponse.json(
        { success: false, message: "Stakeholder group not found" },
        { status: 404 }
      );
    }

    let token = group.surveyToken;

    if (!token) {
      token = crypto.randomUUID();
      const bucketTypes: string[] = [];
      if (group.impactBucket) bucketTypes.push("impact");
      if (group.financialBucket) bucketTypes.push("financial");

      const activities = (assessment.activities || []).map((a: any) => ({
        id: a.id,
        label: a.label,
        segment: a.segment,
      }));

      await db.collection("materiality_survey_tokens").insertOne({
        token,
        assessmentId,
        stakeholderGroupId,
        stakeholderGroupName: group.name,
        bucketTypes,
        activities,
        used: false,
        createdAt: new Date(),
      });

      const updatedStakeholders = stakeholders.map((s: any) =>
        s.id === stakeholderGroupId
          ? { ...s, surveyToken: token, surveySentAt: new Date().toISOString() }
          : s
      );

      await db.collection("materiality_assessments").updateOne(
        { _id: new ObjectId(assessmentId) },
        { $set: { stakeholders: updatedStakeholders, updatedAt: new Date() } }
      );
    }

    const origin = req.headers.get("origin") || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const surveyUrl = `${origin}/survey/${token}`;

    await sendSurveyEmail({
      to,
      stakeholderGroupName: group.name,
      surveyUrl,
      companyName: assessment.companyName || assessment.company || undefined,
    });

    const updatedStakeholders = stakeholders.map((s: any) =>
      s.id === stakeholderGroupId
        ? { ...s, surveyToken: token, surveySentAt: new Date().toISOString() }
        : s
    );

    await db.collection("materiality_assessments").updateOne(
      { _id: new ObjectId(assessmentId) },
      { $set: { stakeholders: updatedStakeholders, updatedAt: new Date() } }
    );

    return NextResponse.json({
      success: true,
      message: `Survey email sent to ${to}`,
    });
  } catch (error) {
    console.error("Survey email send failed:", error);
    return NextResponse.json(
      { success: false, message: "Failed to send survey email", error },
      { status: 500 }
    );
  }
}
