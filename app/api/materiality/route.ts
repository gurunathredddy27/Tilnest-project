import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import client from "@/lib/mongodb";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    await client.connect();
    const db = client.db("tilnest");

    if (body._action === "signoff") {
      const id = body.id;
      if (!id) {
        return NextResponse.json({ success: false, message: "Missing id" }, { status: 400 });
      }
      let objectId: ObjectId;
      try {
        objectId = new ObjectId(id);
      } catch {
        return NextResponse.json({ success: false, message: "Invalid assessment ID" }, { status: 400 });
      }

      const existing = await db.collection("materiality_assessments").findOne({ _id: objectId });
      if (!existing) {
        return NextResponse.json({ success: false, message: "Record not found" }, { status: 404 });
      }

      const userEmail = body.userEmail || "";
      const signOffDoc = {
        signedBy: userEmail,
        signedAt: new Date(),
      };

      const snapshot = { ...existing, _id: undefined };
      delete snapshot._id;

      const existingLog = Array.isArray(existing.changeLog) ? existing.changeLog : [];
      const newLogEntry = {
        timestamp: new Date(),
        action: "signoff" as const,
        changedBy: userEmail,
      };

      const updateResult = await db.collection("materiality_assessments").updateOne(
        { _id: objectId },
        {
          $set: {
            status: "approved",
            signOff: signOffDoc,
            thresholdConfig: body.thresholdConfig || {},
            snapshot,
            changeLog: [...existingLog, newLogEntry],
            updatedAt: new Date(),
          },
        }
      );
      if (updateResult.matchedCount === 0) {
        return NextResponse.json({ success: false, message: "Record not found" }, { status: 404 });
      }
      return NextResponse.json({ success: true, signOff: signOffDoc, thresholdConfig: body.thresholdConfig || {} });
    }

    if (body._action === "delete") {
      let objectId: ObjectId;
      try {
        objectId = new ObjectId(body.id);
      } catch {
        return NextResponse.json({ success: false, message: "Invalid assessment ID" }, { status: 400 });
      }
      const result = await db.collection("materiality_assessments").deleteOne({
        _id: objectId,
      });
      if (result.deletedCount === 0) {
        return NextResponse.json(
          { success: false, message: "Record not found" },
          { status: 404 }
        );
      }
      return NextResponse.json({ success: true });
    }

    if (body._action === "update") {
      const id = body.id;
      if (!id) {
        return NextResponse.json(
          { success: false, message: "Missing id" },
          { status: 400 }
        );
      }

      let objectId: ObjectId;
      try {
        objectId = new ObjectId(id);
      } catch {
        return NextResponse.json({ success: false, message: "Invalid assessment ID" }, { status: 400 });
      }

      const existing = await db.collection("materiality_assessments").findOne({ _id: objectId });
      if (!existing) {
        return NextResponse.json({ success: false, message: "Record not found" }, { status: 404 });
      }
      if (existing.status === "approved") {
        return NextResponse.json({ success: false, message: "Cannot edit a signed-off assessment" }, { status: 403 });
      }

      const trackedFields = [
        "company", "standard", "approach", "geography",
        "industryCodeType", "industryCode", "industryDescription",
        "activities", "stakeholders", "iroEntries",
        "scoringEntries", "financialEntries",
      ];
      const changes: Record<string, { before: unknown; after: unknown }> = {};
      for (const field of trackedFields) {
        const before = JSON.stringify(existing[field]);
        const after = JSON.stringify(body[field]);
        if (before !== after) {
          changes[field] = { before: existing[field], after: body[field] };
        }
      }

      const updateDoc: Record<string, unknown> = {
        $set: {
          company: body.company || "",
          userEmail: body.userEmail || "",
          financialYear: body.financialYear || "2026",
          standard: body.standard || "GRI",
          approach: body.approach || "DOUBLE",
          geography: body.geography || "",
          industryCodeType: body.industryCodeType || "GICS",
          industryCode: body.industryCode || "",
          industryDescription: body.industryDescription || "",
          activities: body.activities || [],
          stakeholders: body.stakeholders || [],
          iroEntries: body.iroEntries || [],
          scoringEntries: body.scoringEntries || [],
          financialEntries: body.financialEntries || [],
          status: body.status || "draft",
          lastStep: body.lastStep || null,
          updatedAt: new Date(),
        },
      };

      if (Object.keys(changes).length > 0) {
        const userEmail = body.userEmail || "";
        const existingLog = Array.isArray(existing.changeLog) ? existing.changeLog : [];
        const newLogEntry = {
          timestamp: new Date(),
          action: "updated" as const,
          changedBy: userEmail,
          changes,
        };
        updateDoc.$push = { changeLog: newLogEntry };
      }

      const result = await db
        .collection("materiality_assessments")
        .updateOne({ _id: objectId }, updateDoc);

      return NextResponse.json({ success: true, updatedId: id });
    }

    const doc = {
      company: body.company || "",
      userEmail: body.userEmail || "",
      financialYear: body.financialYear || "2026",
      standard: body.standard || "GRI",
      approach: body.approach || "DOUBLE",
      geography: body.geography || "",
      industryCodeType: body.industryCodeType || "GICS",
      industryCode: body.industryCode || "",
      industryDescription: body.industryDescription || "",
      activities: body.activities || [],
      stakeholders: body.stakeholders || [],
      iroEntries: body.iroEntries || [],
      scoringEntries: body.scoringEntries || [],
      financialEntries: body.financialEntries || [],
      status: body.status || "draft",
      lastStep: body.lastStep || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const insertResult = await db.collection("materiality_assessments").insertOne(doc);

    return NextResponse.json({ success: true, insertedId: insertResult.insertedId });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to save assessment", error },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  try {
    await client.connect();
    const db = client.db("tilnest");

    const { searchParams } = new URL(req.url);
    const company = searchParams.get("company") || "";
    const financialYear = searchParams.get("financialYear") || "";

    const query: any = {};
    if (company) query.company = company;
    if (financialYear) query.financialYear = financialYear;

    const records = await db
      .collection("materiality_assessments")
      .find(query)
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json({ success: true, records, total: records.length });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to fetch assessments", error },
      { status: 500 }
    );
  }
}
