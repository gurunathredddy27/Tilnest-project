import client from "@/lib/mongodb";
import { NextResponse } from "next/server";
import crypto from "crypto";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const db = client.db("tilnest");
const result = await db.collection("companies").updateOne(
  { legalEntityName: body.legalEntityName },
  {
    $set: {
      ...body,
      onboardingCompleted: true,
      selectedIndustry: body.selectedIndustry?.label || "other",
      updatedAt: new Date(),
    },
    $setOnInsert: {
      createdAt: new Date(),
    },
  },
  { upsert: true }
);

if (body.userEmail) {
  await db.collection("users").updateOne(
    { email: body.userEmail },
    {
      $set: {
        email: body.userEmail,
        role: body.userRole || "MASTER",
        companyName: body.legalEntityName,
        onboardingCompleted: true,
        updatedAt: new Date(),
      },
      $setOnInsert: {
        createdAt: new Date(),
      },
    },
    { upsert: true }
  );
}

await db.collection("tenants").updateOne(
  { organization: body.legalEntityName },
  {
    $set: {
      organization: body.legalEntityName,
      email: body.userEmail || "",
      status: "Active",
      frameworks: body.frameworks || [],
      progress: { onboarding: 100, ghg: 0, reporting: 0 },
      updatedAt: new Date(),
    },
    $setOnInsert: {
      tenantId: crypto.randomUUID(),
      createdAt: new Date(),
    },
  },
  { upsert: true }
);

    return NextResponse.json({
      success: true,
      message: "Onboarding saved successfully",
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: String(error),
      },
      { status: 500 }
    );
  }
}