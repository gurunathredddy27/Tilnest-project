import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import client from "@/lib/mongodb";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const assessmentId = searchParams.get("assessmentId");
    if (!assessmentId) {
      return NextResponse.json({ success: false, message: "Missing assessmentId" }, { status: 400 });
    }

    await client.connect();
    const db = client.db("tilnest");
    const campaigns = await db
      .collection("materiality_campaigns")
      .find({ assessmentId })
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json({ success: true, campaigns });
  } catch (error) {
    return NextResponse.json({ success: false, message: "Failed to fetch campaigns", error }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { assessmentId, campaignName, deadline, reminderEnabled, recipients, emailTemplate } = body;

    if (!assessmentId || !campaignName) {
      return NextResponse.json({ success: false, message: "Missing assessmentId or campaignName" }, { status: 400 });
    }

    await client.connect();
    const db = client.db("tilnest");

    const now = new Date().toISOString();
    const campaign = {
      assessmentId,
      campaignName,
      deadline: deadline || null,
      reminderEnabled: reminderEnabled ?? false,
      recipients: recipients || [],
      status: "draft",
      emailTemplate: emailTemplate || { impact: "", financial: "", combined: "" },
      createdAt: now,
      updatedAt: now,
    };

    const result = await db.collection("materiality_campaigns").insertOne(campaign);

    return NextResponse.json({
      success: true,
      campaign: { ...campaign, _id: result.insertedId },
    });
  } catch (error) {
    return NextResponse.json({ success: false, message: "Failed to create campaign", error }, { status: 500 });
  }
}
