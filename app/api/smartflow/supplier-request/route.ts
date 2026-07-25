import { NextRequest, NextResponse } from "next/server";
import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI as string;

export async function POST(req: NextRequest) {
  let client: MongoClient | null = null;

  try {
    const body = await req.json();

    client = new MongoClient(uri);
    await client.connect();

    const db = client.db("tilnest");

    await db.collection("smartflowRequests").insertOne({
      supplierName: body.supplierName,
      company: body.company,
      financialYear: body.financialYear,
      status: "PENDING_RESPONSE",
      requestType: "SUPPLIER_EMISSIONS",
      createdAt: new Date(),
    });

    return NextResponse.json({
      success: true,
      message: "Smartflow request created",
    });
  } catch (error) {
    console.error("Smartflow supplier request error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to create Smartflow request" },
      { status: 500 }
    );
  } finally {
    if (client) {
      await client.close();
    }
  }
}