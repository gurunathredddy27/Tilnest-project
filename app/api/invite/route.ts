import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { sendDelegationEmail } from "@/lib/email";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email, moduleName, role, tasks, deepLink, company, fy } = body;

    if (!email) {
      return NextResponse.json(
        { success: false, error: "Missing email" },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db("tilnest");

    await db.collection("notifications").insertOne({
      email,
      type: "INVITATION",
      title: `Invitation: ${moduleName}`,
      message: `You have been invited to work on ${moduleName} as ${role}`,
      moduleKey: moduleName?.toLowerCase().includes("ghg")
        ? "ghg"
        : moduleName?.toLowerCase().includes("materiality")
        ? "materiality"
        : moduleName?.toLowerCase().includes("transition")
        ? "transition"
        : moduleName?.toLowerCase().includes("scenario")
        ? "scenario"
        : "general",
      deepLink: deepLink || "/dashboard/employee",
      read: false,
      createdAt: new Date(),
    });

    const emailSent = await sendDelegationEmail({
      to: email,
      moduleName,
      role,
      tasks: tasks || [],
      deepLink,
    });

    return NextResponse.json({
      success: true,
      emailSent,
      message: "Invitation sent",
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: String(error) },
      { status: 500 }
    );
  }
}
