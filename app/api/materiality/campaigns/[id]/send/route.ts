import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import client from "@/lib/mongodb";
import { sendSurveyEmail } from "@/lib/email";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { recipientIds } = await req.json();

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
    const origin = req.headers.get("origin") || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const companyName = assessment.companyName || assessment.company || "Tilnest";

    const toSend = campaign.recipients.filter((r: any) =>
      recipientIds ? recipientIds.includes(r.stakeholderGroupId) : true
    );

    let sentCount = 0;
    const updatedRecipients = [...campaign.recipients];

    for (const recipient of toSend) {
      const group = stakeholders.find((s: any) => s.id === recipient.stakeholderGroupId);
      if (!group) continue;

      let token = group.surveyToken;
      if (!token) {
        token = crypto.randomUUID();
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
      }

      const surveyUrl = `${origin}/survey/${token}`;
      const emailResult = await sendSurveyEmail({
        to: recipient.email || "",
        stakeholderGroupName: group.name,
        surveyUrl,
        companyName,
      });

      if (emailResult) {
        sentCount++;
        const idx = updatedRecipients.findIndex((r: any) => r.stakeholderGroupId === recipient.stakeholderGroupId);
        if (idx >= 0) {
          updatedRecipients[idx] = {
            ...updatedRecipients[idx],
            status: "sent",
            token,
            sentAt: new Date().toISOString(),
          };
        }
      }
    }

    await db.collection("materiality_campaigns").updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          recipients: updatedRecipients,
          status: "active",
          sentAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      }
    );

    return NextResponse.json({ success: true, sentCount, total: toSend.length });
  } catch (error) {
    return NextResponse.json({ success: false, message: "Failed to send campaign", error }, { status: 500 });
  }
}
