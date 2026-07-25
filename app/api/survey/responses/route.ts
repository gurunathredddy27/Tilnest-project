import { NextResponse } from "next/server";
import client from "@/lib/mongodb";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const assessmentId = searchParams.get("assessmentId");
    if (!assessmentId) {
      return NextResponse.json(
        { success: false, message: "Missing assessmentId" },
        { status: 400 }
      );
    }

    await client.connect();
    const db = client.db("tilnest");

    const responses = await db
      .collection("materiality_survey_responses")
      .find({ assessmentId })
      .toArray();

    return NextResponse.json({ success: true, responses });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to fetch survey responses", error },
      { status: 500 }
    );
  }
}
