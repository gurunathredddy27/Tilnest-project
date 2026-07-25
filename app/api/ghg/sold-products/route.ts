console.log("🔥🔥🔥 Sold Products API Route Hit 🔥🔥🔥");

import { NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { calculateSoldProduct } from "@/lib/ghg/soldProductsEngine";
import { buildRecord, handleDelete, handleDraftToFinal } from "@/lib/ghg/ef-route-helpers";
import { logEfAuditEvent, extractEfMetadata, normalizeEfMetadata } from "@/lib/ghg/ef-audit";

const COLLECTION = "ghg_sold_products";
const MODULE = "sold-products";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    await client.connect();
    const db = client.db("tilnest");

    console.log(`[API Route] Received POST request to /api/ghg/sold-products`);
    console.log(`[API Route] Request body:`, body);
    console.log(`[API Route] Collection: ${COLLECTION}, Module: ${MODULE}`);

    // Handle delete
    if (body._action === "delete") {
      console.log(`[API Route] Handling delete action for ID: ${body.id}, Company: ${body.company || 'N/A'}`);
      const deleteResponse = await handleDelete({ db, collection: COLLECTION, body, module: MODULE });
      console.log(`[API Route] handleDelete() returned:`, deleteResponse);

      // Read the body of the Response from handleDelete
      const deleteData = await deleteResponse.json();
      console.log(`[API Route] Parsed deleteResponse data:`, deleteData);

      if (deleteData.success) {
        console.log(`[API Route] Delete successful, returning success.`);
        return NextResponse.json({ success: true });
      } else {
        const errorMessage = deleteData.message || "Unknown reason for delete failure from handleDelete.";
        console.error(`[API Route] Delete failed via handleDelete. Reason: ${errorMessage}`);
        return NextResponse.json({ success: false, message: errorMessage }, { status: deleteResponse.status });
      }
    }

    const result = await calculateSoldProduct({
      classification: body.classification,
      cat10: body.cat10,
      cat11: body.cat11,
      cat12: body.cat12,
      efOverrides: body.efOverrides,
    });

    const company = body.company || body.companyId || "";

    // Handle update of existing record (edit any record, draft or final)
    if (body.id && body._action !== "delete") {
      const rawEf = extractEfMetadata(result, body);
      const persistedEf = normalizeEfMetadata(rawEf);
      await db.collection(COLLECTION).updateOne(
        { _id: new ObjectId(body.id) },
        {
          $set: {
            productName: body.productName || "",
            productId: body.productId || "",
            financialYear: body.financialYear || "FY2026",
            classification: body.classification,
            cat10Enabled: result.cat10Enabled,
            cat10Input: body.cat10 || null,
            cat10Result: result.cat10 || null,
            cat11Enabled: result.cat11Enabled,
            cat11Pathway: result.cat11Pathway || null,
            cat11Input: body.cat11 || null,
            cat11Result: result.cat11 || null,
            cat12Enabled: result.cat12Enabled,
            cat12Input: body.cat12 || null,
            cat12Result: result.cat12 || null,
            totalScope3CO2e: result.totalScope3CO2e,
            efMetadata: persistedEf,
            efOverrides: body.efOverrides || null,
            isDraft: body.isDraft === true,
            inputSnapshot: body,
            updatedAt: new Date(),
          },
        }
      );
      logEfAuditEvent({
        action: body.isDraft ? "draft_submitted" : "record_updated",
        target: "emission_record",
        companyId: company,
        userId: body.userEmail || "",
        module: MODULE,
        recordId: body.id,
        newValue: { efMetadata: persistedEf, isDraft: body.isDraft === true },
      }).catch(() => {});
      return NextResponse.json({ success: true, updatedId: body.id, calculation: result });
    }

    // Check draft→final update
    const draftUpdate = await handleDraftToFinal({ db, collection: COLLECTION, body });
    if (draftUpdate.isUpdate) {
      const rawEf = extractEfMetadata(result, body);
      const persistedEf = normalizeEfMetadata(rawEf);
      await db.collection(COLLECTION).updateOne(
        { _id: draftUpdate.id },
        {
          $set: {
            productName: body.productName || "",
            productId: body.productId || "",
            financialYear: body.financialYear || "FY2026",
            classification: body.classification,
            cat10Enabled: result.cat10Enabled,
            cat10Input: body.cat10 || null,
            cat10Result: result.cat10 || null,
            cat11Enabled: result.cat11Enabled,
            cat11Pathway: result.cat11Pathway || null,
            cat11Input: body.cat11 || null,
            cat11Result: result.cat11 || null,
            cat12Enabled: result.cat12Enabled,
            cat12Input: body.cat12 || null,
            cat12Result: result.cat12 || null,
            totalScope3CO2e: result.totalScope3CO2e,
            efMetadata: persistedEf,
            efOverrides: body.efOverrides || null,
            inputSnapshot: body,
            isDraft: false,
            updatedAt: new Date(),
          },
        }
      );
      logEfAuditEvent({
        action: "draft_to_final",
        target: "emission_record",
        companyId: company,
        userId: body.userEmail || "",
        module: MODULE,
        recordId: draftUpdate.id!.toHexString(),
      }).catch(() => {});
      return NextResponse.json({ success: true, updatedId: draftUpdate.id!.toHexString(), calculation: result });
    }

    const doc = buildRecord({
      db,
      collection: COLLECTION,
      body,
      engineResult: result,
      company,
      module: MODULE,
      extra: {
        companyId: company,
        productName: body.productName || "",
        productId: body.productId || "",
        financialYear: body.financialYear || "FY2026",
        classification: body.classification,
        cat10Enabled: result.cat10Enabled,
        cat10Input: body.cat10 || null,
        cat10Result: result.cat10 || null,
        cat11Enabled: result.cat11Enabled,
        cat11Pathway: result.cat11Pathway || null,
        cat11Input: body.cat11 || null,
        cat11Result: result.cat11 || null,
        cat12Enabled: result.cat12Enabled,
        cat12Input: body.cat12 || null,
        cat12Result: result.cat12 || null,
        totalScope3CO2e: result.totalScope3CO2e,
      },
    });

    const insertResult = await db.collection(COLLECTION).insertOne(doc);

    logEfAuditEvent({
      action: "record_created",
      target: "emission_record",
      companyId: company,
      userId: body.userEmail || "",
      module: MODULE,
      recordId: insertResult.insertedId.toHexString(),
      newValue: { efMetadata: doc.efMetadata, isDraft: doc.isDraft },
    }).catch(() => {});

    return NextResponse.json({
      success: true,
      insertedId: insertResult.insertedId,
      calculation: result,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to save sold product entry", error },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  try {
    await client.connect();
    const db = client.db("tilnest");

    const { searchParams } = new URL(req.url);
    const company = searchParams.get("company") || searchParams.get("companyId") || "";
    const financialYear = searchParams.get("financialYear") || "FY2026";
    const isDraftParam = searchParams.get("isDraft");

    const query: any = {};
    if (company) query.company = company;
    if (financialYear) query.financialYear = financialYear;
    if (isDraftParam !== null) {
      query.isDraft = isDraftParam === "true";
    } else {
      query.isDraft = false;
    }

    const records = await db
      .collection(COLLECTION)
      .find(query)
      .sort({ createdAt: -1 })
      .toArray();

    const total = records.reduce((sum, r) => sum + (r.totalScope3CO2e || 0), 0);
    const catCounts = {
      cat10: records.filter((r) => r.cat10Enabled).length,
      cat11: records.filter((r) => r.cat11Enabled).length,
      cat12: records.filter((r) => r.cat12Enabled).length,
    };
    const pathwayCounts: Record<string, number> = {};
    records.forEach((r) => {
      const p = r.cat11Pathway;
      if (p) pathwayCounts[p] = (pathwayCounts[p] || 0) + 1;
    });

    return NextResponse.json({
      success: true,
      records,
      summary: { total, recordCount: records.length, catCounts, pathwayCounts },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to fetch sold products", error },
      { status: 500 }
    );
  }
}
