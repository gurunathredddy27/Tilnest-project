import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";



export async function GET() {
  try {
    const client = await clientPromise;
    const db = client.db("tilnest");

    const tenants = await db
      .collection("tenants")
      .find({})
      .sort({ createdAt: -1 })
      .toArray();

   const formattedTenants = tenants.map((tenant: any) => ({
      id: tenant.tenantId || tenant.id,
      organization: tenant.organization || "",
      email: tenant.email || "",

      consultant:
        tenant.consultantName ||
        tenant.consultant ||
        "",

      status: tenant.status || "Active",

      licenses: {
        current: tenant.licenses?.current || Math.floor((tenant.licenses?.allowed || 50) * 0.7),
        allowed: tenant.licenses?.allowed || 50,
      },

      frameworks:
        tenant.frameworks || [],

      integrations:
        tenant.integrations || [],

      aiAgent:
        tenant.aiAgent || "Idle",

      progress:
        tenant.progress || {
          onboarding: 0,
          ghg: 0,
          reporting: 0,
        },
    }));

    return NextResponse.json({
      success: true,
      tenants: formattedTenants,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch tenants",
      },
      { status: 500 }
    );
  }
}



export async function POST(req: Request) {
  try {
    const body = await req.json();

    const client = await clientPromise;
    const db = client.db("tilnest");

    const tenant = {
      ...body,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await db.collection("tenants").insertOne(tenant);

    return NextResponse.json({
      success: true,
      tenant,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to create tenant",
      },
      { status: 500 }
    );
  }
}