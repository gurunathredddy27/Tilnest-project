import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";

export async function GET() {
  try {
    const client = await clientPromise;
    const db = client.db("tilnest");

    const logs = await db
      .collection("auditLogs")
      .find({})
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray();

    return NextResponse.json({
      success: true,
      logs,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { success: false, error: "Failed to fetch audit logs" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const client = await clientPromise;
    const db = client.db("tilnest");

    const log = {
      action: body.action,
      type: body.type,
      tenantId: body.tenantId || null,
      tenantName: body.tenantName || "Global Platform",
      performedBy: body.performedBy || "master@gmail.com",
      metadata: body.metadata || {},
      createdAt: new Date(),
    };

    await db.collection("auditLogs").insertOne(log);

    return NextResponse.json({
      success: true,
      log,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { success: false, error: "Failed to create audit log" },
      { status: 500 }
    );
  }
}