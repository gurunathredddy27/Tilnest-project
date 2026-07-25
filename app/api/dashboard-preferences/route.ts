import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);

    const userEmail = searchParams.get("userEmail");
    const company = searchParams.get("company");
    const fy = searchParams.get("fy");

    if (!userEmail || !company || !fy) {
      return NextResponse.json(
        { success: false, error: "Missing params" },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db("tilnest");

    const preference = await db.collection("dashboardPreferences").findOne({
      userEmail,
      company,
      fy,
    });

    return NextResponse.json({
      success: true,
      data: preference,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: String(error) },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const { userEmail, company, fy, widgets, layout } = body;

    if (!userEmail || !company || !fy) {
      return NextResponse.json(
        { success: false, error: "Missing fields" },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db("tilnest");

    await db.collection("dashboardPreferences").updateOne(
      { userEmail, company, fy },
      {
        $set: {
          widgets,
          layout,
          updatedAt: new Date(),
        },
        $setOnInsert: {
          createdAt: new Date(),
        },
      },
      { upsert: true }
    );

    return NextResponse.json({
      success: true,
      message: "Dashboard layout saved",
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: String(error) },
      { status: 500 }
    );
  }
}