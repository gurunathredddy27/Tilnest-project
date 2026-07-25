import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import client from "@/lib/mongodb";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await client.connect();
    const db = client.db("tilnest");
    const campaign = await db.collection("materiality_campaigns").findOne({ _id: new ObjectId(id) });
    if (!campaign) {
      return NextResponse.json({ success: false, message: "Campaign not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, campaign });
  } catch (error) {
    return NextResponse.json({ success: false, message: "Failed to fetch campaign", error }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const update: Record<string, any> = { updatedAt: new Date().toISOString() };
    if (body.status) update.status = body.status;
    if (body.campaignName) update.campaignName = body.campaignName;
    if (body.deadline !== undefined) update.deadline = body.deadline;
    if (body.reminderEnabled !== undefined) update.reminderEnabled = body.reminderEnabled;
    if (body.recipients) update.recipients = body.recipients;
    if (body.emailTemplate) update.emailTemplate = body.emailTemplate;

    await client.connect();
    const db = client.db("tilnest");
    await db.collection("materiality_campaigns").updateOne({ _id: new ObjectId(id) }, { $set: update });

    const campaign = await db.collection("materiality_campaigns").findOne({ _id: new ObjectId(id) });
    return NextResponse.json({ success: true, campaign });
  } catch (error) {
    return NextResponse.json({ success: false, message: "Failed to update campaign", error }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await client.connect();
    const db = client.db("tilnest");
    await db.collection("materiality_campaigns").deleteOne({ _id: new ObjectId(id) });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ success: false, message: "Failed to delete campaign", error }, { status: 500 });
  }
}
