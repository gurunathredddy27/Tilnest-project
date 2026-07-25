import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { sendDelegationEmail } from "@/lib/email";

function getModuleKey(selectedId: string, selectedName: string, deepLink: string) {
  const value = `${selectedId} ${selectedName} ${deepLink}`.toLowerCase();

  if (value.includes("ghg")) return "ghg";
  if (value.includes("materiality")) return "materiality";
  if (value.includes("transition")) return "transition";
  if (value.includes("scenario")) return "scenario";

  return "general";
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const client = await clientPromise;
    const db = client.db("tilnest");

    const moduleKey = getModuleKey(
      body.selectedId,
      body.selectedName,
      body.deepLink
    );
    const delegation = {
      ...body,
      moduleKey,
      status: "Assigned",
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await db.collection("delegations").insertOne(delegation);

    if (body.inviteEmail) {
      await db.collection("userModuleAccess").updateOne(
        {
          email: body.inviteEmail,
          company: body.company,
          fy: body.fy,
          moduleKey,
        },
        {
          $set: {
            email: body.inviteEmail,
            company: body.company,
            fy: body.fy,
            moduleKey,
            role: body.role,
            accessStatus: "active",
            deepLink: body.deepLink,
            updatedAt: new Date(),
          },
          $setOnInsert: {
            createdAt: new Date(),
          },
        },
        { upsert: true }
      );

      await db.collection("notifications").insertOne({
        email: body.inviteEmail,
        type: "TASK_ASSIGNED",
        title: `New Task: ${body.selectedName}`,
        message: `You have been assigned to ${body.selectedName} as ${body.role}`,
        moduleKey,
        deepLink: body.deepLink,
        read: false,
        createdAt: new Date(),
      });

      await sendDelegationEmail({
        to: body.inviteEmail,
        moduleName: body.selectedName,
        role: body.role,
        tasks: body.selectedTasks || [],
        deepLink: body.deepLink,
      });
    }

    await db.collection("auditTrail").insertOne({
      eventType: "TASK_DELEGATION_CREATED",
      delegationId: result.insertedId,
      actor: "admin-manager",
      description: `Delegation created for ${body.selectedName}`,
      email: body.inviteEmail,
      company: body.company,
      fy: body.fy,
      moduleKey,
      role: body.role,
      deepLink: body.deepLink,
      createdAt: new Date(),
    });

    return NextResponse.json({
      success: true,
      message: "Delegation saved and access updated",
      id: result.insertedId,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: String(error) },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();

    const client = await clientPromise;
    const db = client.db("tilnest");

    const { delegationId, role, status, inviteEmail, company, fy } = body;

    const existing = await db.collection("delegations").findOne({ _id: new ObjectId(delegationId) });

    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Delegation not found" },
        { status: 404 }
      );
    }

    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (role) updates.role = role;
    if (status) updates.status = status;

    await db.collection("delegations").updateOne(
      { _id: new ObjectId(delegationId) },
      { $set: updates }
    );

    if (role && existing.inviteEmail) {
      await db.collection("userModuleAccess").updateOne(
        { email: existing.inviteEmail, company, fy, moduleKey: existing.moduleKey },
        { $set: { role, updatedAt: new Date() } }
      );

      await db.collection("auditTrail").insertOne({
        eventType: "DELEGATION_ROLE_CHANGED",
        delegationId,
        actor: "admin-manager",
        description: `Role changed from ${existing.role} to ${role} for ${existing.selectedName}`,
        email: existing.inviteEmail,
        company,
        fy,
        moduleKey: existing.moduleKey,
        previousRole: existing.role,
        newRole: role,
        createdAt: new Date(),
      });
    }

    if (status && status === "Completed" && existing.inviteEmail) {
      await db.collection("auditTrail").insertOne({
        eventType: "DELEGATION_TASK_COMPLETED",
        delegationId,
        actor: "admin-manager",
        description: `Task completed for ${existing.selectedName}`,
        email: existing.inviteEmail,
        company,
        fy,
        moduleKey: existing.moduleKey,
        createdAt: new Date(),
      });
    }

    if (role && existing.inviteEmail) {
      await db.collection("notifications").insertOne({
        email: existing.inviteEmail,
        type: "ROLE_CHANGED",
        title: `Role Updated: ${existing.selectedName}`,
        message: `Your role has been changed from ${existing.role} to ${role}`,
        moduleKey: existing.moduleKey,
        deepLink: existing.deepLink,
        read: false,
        createdAt: new Date(),
      });
    }

    return NextResponse.json({
      success: true,
      message: "Delegation updated",
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: String(error) },
      { status: 500 }
    );
  }
}