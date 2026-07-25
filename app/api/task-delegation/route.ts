import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const client = await clientPromise;
    const db = client.db("tilnest");

    await db.collection("taskDelegations").insertOne({
      ...body,
      status: "Assigned",
      createdAt: new Date(),
    });

    return NextResponse.json({
      success: true,
      message: "Task assigned",
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: String(error) },
      { status: 500 }
    );
  }
}