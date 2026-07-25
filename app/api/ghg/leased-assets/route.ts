import { NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { calculateLeasedAsset } from "@/lib/ghg/leasedAssetsEngine";
import { buildRecord, handleDelete, handleDraftToFinal } from "@/lib/ghg/ef-route-helpers";
import { logEfAuditEvent, extractEfMetadata, normalizeEfMetadata } from "@/lib/ghg/ef-audit";

const COLLECTION = "ghg_leased_assets";
const MODULE = "leased-assets";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    await client.connect();
    const db = client.db("tilnest");

    // Handle delete
    if (body._action === "delete") {
      return await handleDelete({ db, collection: COLLECTION, body, module: MODULE });
    }

    const result = await calculateLeasedAsset(body);

    const company = body.company || "";

    // Check draft→final update
    const draftUpdate = await handleDraftToFinal({ db, collection: COLLECTION, body });
    if (draftUpdate.isUpdate) {
      const rawEf = extractEfMetadata(result, body);
      const persistedEf = normalizeEfMetadata(rawEf);
      await db.collection(COLLECTION).updateOne(
        { _id: draftUpdate.id },
        {
          $set: {
            controlMethod: body.controlMethod,
            assetDirection: body.assetDirection,
            leaseType: body.leaseType || null,
            hasOperationalControl: body.hasOperationalControl ?? null,
            assetCategory: body.assetCategory,
            tier: result.tier,
            monthsActive: body.monthsActive || 12,
            routingDestination: result.routingDestination,
            totalScope3CO2e: result.scope3CO2e,
            totalScope1_2CO2e: result.scope1_2CO2e,
            inputSnapshot: body,
            realEstateResult: result.realEstateResult || null,
            vehiclesEquipmentResult: result.vehiclesEquipmentResult || null,
            efMetadata: persistedEf,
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
        controlMethod: body.controlMethod,
        assetDirection: body.assetDirection,
        leaseType: body.leaseType || null,
        hasOperationalControl: body.hasOperationalControl ?? null,
        assetCategory: body.assetCategory,
        tier: result.tier,
        monthsActive: body.monthsActive || 12,
        routingDestination: result.routingDestination,
        totalScope3CO2e: result.scope3CO2e,
        totalScope1_2CO2e: result.scope1_2CO2e,
        realEstateResult: result.realEstateResult || null,
        vehiclesEquipmentResult: result.vehiclesEquipmentResult || null,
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
      { success: false, message: "Failed to save leased asset entry", error },
      { status: 500 },
    );
  }
}

export async function GET(req: Request) {
  try {
    await client.connect();
    const db = client.db("tilnest");

    const { searchParams } = new URL(req.url);
    const company = searchParams.get("company") || "";
    const financialYear = searchParams.get("financialYear") || "FY2026";
    const assetCategory = searchParams.get("assetCategory") || "";
    const isDraftParam = searchParams.get("isDraft");

    const query: any = {};
    if (company) query.company = company;
    if (financialYear) query.financialYear = financialYear;
    if (assetCategory) query.assetCategory = assetCategory;
    if (isDraftParam !== null) query.isDraft = isDraftParam === "true";

    const records = await db
      .collection(COLLECTION)
      .find(query)
      .sort({ createdAt: -1 })
      .toArray();

    let totalScope3CO2e = 0;
    let totalScope1_2CO2e = 0;
    let realEstateCount = 0;
    let vehiclesEquipmentCount = 0;

    records.forEach((r) => {
      totalScope3CO2e += r.totalScope3CO2e || 0;
      totalScope1_2CO2e += r.totalScope1_2CO2e || 0;
      if (r.assetCategory === "REAL_ESTATE") realEstateCount++;
      else if (r.assetCategory === "VEHICLES_EQUIPMENT") vehiclesEquipmentCount++;
    });

    return NextResponse.json({
      success: true,
      records,
      summary: {
        totalScope3CO2e,
        totalScope1_2CO2e,
        realEstateCount,
        vehiclesEquipmentCount,
        recordCount: records.length,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to fetch leased asset records", error },
      { status: 500 },
    );
  }
}
