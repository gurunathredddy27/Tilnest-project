import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import client from "@/lib/mongodb";
import { sendSurveyEmail } from "@/lib/email";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { stakeholderGroupId } = await req.json();

    if (!stakeholderGroupId) {
      return NextResponse.json({ success: false, message: "Missing stakeholderGroupId" }, { status: 400 });
    }

    await client.connect();
    const db = client.db("tilnest");

    const campaign = await db.collection("materiality_campaigns").findOne({ _id: new ObjectId(id) });
    if (!campaign) {
      return NextResponse.json({ success: false, message: "Campaign not found" }, { status: 404 });
    }

    const assessment = await db.collection("materiality_assessments").findOne({ _id: new ObjectId(campaign.assessmentId) });
    if (!assessment) {
      return NextResponse.json({ success: false, message: "Assessment not found" }, { status: 404 });
    }

    const stakeholders: any[] = assessment.stakeholders || [];
    const group = stakeholders.find((s: any) => s.id === stakeholderGroupId);
    if (!group) {
      return NextResponse.json({ success: false, message: "Stakeholder group not found" }, { status: 404 });
    }

    const token = crypto.randomUUID();
    const bucketTypes: string[] = [];
    if (group.impactBucket) bucketTypes.push("impact");
    if (group.financialBucket) bucketTypes.push("financial");

    const activities = (assessment.activities || []).map((a: any) => ({
      id: a.id, label: a.label, segment: a.segment,
    }));

    await db.collection("materiality_survey_tokens").insertOne({
      token,
      assessmentId: campaign.assessmentId,
      stakeholderGroupId: group.id,
      stakeholderGroupName: group.name,
      bucketTypes,
      activities,
      campaignId: id,
      used: false,
      createdAt: new Date(),
    });

    const updatedStakeholders = stakeholders.map((s: any) =>
      s.id === group.id ? { ...s, surveyToken: token, surveySentAt: new Date().toISOString() } : s
    );
    await db.collection("materiality_assessments").updateOne(
      { _id: new ObjectId(campaign.assessmentId) },
      { $set: { stakeholders: updatedStakeholders, updatedAt: new Date() } }
    );

    const origin = req.headers.get("origin") || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const surveyUrl = `${origin}/survey/${token}`;
    const companyName = assessment.companyName || assessment.company || "Tilnest";

    const recipient = campaign.recipients.find((r: any) => r.stakeholderGroupId === stakeholderGroupId);
    const email = recipient?.email || "";

    if (email) {
      await sendSurveyEmail({ to: email, stakeholderGroupName: group.name, surveyUrl, companyName });
    }

    const updatedRecipients = campaign.recipients.map((r: any) =>
      r.stakeholderGroupId === stakeholderGroupId
        ? { ...r, status: "sent", token, sentAt: new Date().toISOString() }
        : r
    );

    await db.collection("materiality_campaigns").updateOne(
      { _id: new ObjectId(id) },
      { $set: { recipients: updatedRecipients, updatedAt: new Date().toISOString() } }
    );

    return NextResponse.json({ success: true, token, surveyUrl });
  } catch (error) {
    return NextResponse.json({ success: false, message: "Failed to resend", error }, { status: 500 });
  }
}
