import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);

    const email = searchParams.get("email");
    const company = searchParams.get("company");
    const fy = searchParams.get("fy");

    if (!email || !company || !fy) {
      return NextResponse.json(
        { success: false, error: "Missing email, company or fy" },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db("tilnest");

    const access = await db
      .collection("userModuleAccess")
      .find({
        email,
        company,
        fy,
        accessStatus: "active",
      })
      .toArray();

    return NextResponse.json({
      success: true,
      access: access.map((item) => ({
        moduleKey: item.moduleKey,
        role: item.role,
        deepLink: item.deepLink,
      })),
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: String(error) },
      { status: 500 }
    );
  }
}