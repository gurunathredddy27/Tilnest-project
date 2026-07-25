import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { calculateEnergy } from "@/lib/ghg/energy/orchestrator";
import { SCOPE_MAP } from "@/lib/ghg/energy/constants";
import { buildRecord, handleDraftToFinal } from "@/lib/ghg/ef-route-helpers";
import { logEfAuditEvent, extractEfMetadata, normalizeEfMetadata } from "@/lib/ghg/ef-audit";

const COLLECTION = "ghg_energy_entries";
const MODULE = "energy";

export async function GET(req: Request) {
  try {
    const client = await clientPromise;
    const db = client.db("tilnest");

    const { searchParams } = new URL(req.url);
    const company = searchParams.get("company");
    const financialYear = searchParams.get("financialYear") || "FY2026";
    const isDraftParam = searchParams.get("isDraft");

    const query: any = {};
    if (company) query.company = company;
    if (financialYear) query.financialYear = financialYear;
    if (isDraftParam !== null) {
      query.isDraft = isDraftParam === "true";
    } else {
      query.isDraft = false; // Default: show active records only
    }

    const records = await db
      .collection(COLLECTION)
      .find(query)
      .sort({ createdAt: -1 })
      .toArray();

    const totalEmissions = records.reduce(
      (sum, record) => sum + (record.emissionsKgCO2e || 0),
      0
    );

    return NextResponse.json({
      success: true,
      records,
      summary: {
        totalEmissions,
        recordCount: records.length,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to fetch energy entries", error },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const client = await clientPromise;
    await client.connect();
    const db = client.db("tilnest");

    // Handle delete
    if (body._action === "delete") {
      if (!body.id) {
        return NextResponse.json({ success: false, message: "Missing id" }, { status: 400 });
      }
      const oid = new ObjectId(body.id);
      const existing = await db.collection(COLLECTION).findOne({ _id: oid });
      await db.collection("ghg_scope3_cat3").deleteMany({ linkedEnergyId: oid });
      const result = await db.collection(COLLECTION).deleteOne({ _id: oid });
      if (result.deletedCount === 0) {
        return NextResponse.json({ success: false, message: "Record not found" }, { status: 404 });
      }
      logEfAuditEvent({
        action: "record_deleted",
        target: "emission_record",
        companyId: existing?.company || "",
        userId: body.userEmail || existing?.userEmail || "",
        module: MODULE,
        recordId: body.id,
        oldValue: existing,
      }).catch(() => {});
      return NextResponse.json({ success: true });
    }

    // Handle update of existing record
    if (body.id && body._action !== "delete") {
      const oid = new ObjectId(body.id);

      // Recalculate
      const calcResult = await calculateEnergy({
        energyType: body.energyType,
        tier: body.tier,
        billingStartDate: body.billingStartDate,
        billingEndDate: body.billingEndDate,
        financialYear: body.financialYear || "FY2026",
        quantity: Number(body.quantity || 0),
        unit: body.unit || "kWh",
        supplierEmissionFactor: Number(body.supplierEmissionFactor || 0),
        gridAverageFactor: Number(body.gridAverageFactor || 0),
        emissionFactor: Number(body.emissionFactor || 0),
        facilityPostcode: body.facilityPostcode,
        buildingType: body.buildingType,
        floorArea: Number(body.floorArea || 0),
        gasFloorArea: Number(body.gasFloorArea || 0),
        financialSpend: Number(body.financialSpend || 0),
        regionalAveragePricePerUnit: Number(body.regionalAveragePricePerUnit || 0),
        efOverrides: body.efOverrides,
      });

      const rawEf = extractEfMetadata(calcResult, body);
      const persistedEf = normalizeEfMetadata(rawEf);

      await db.collection(COLLECTION).updateOne(
        { _id: oid },
        {
          $set: {
            ...body,
            _id: oid,
            isDraft: body.isDraft === true,
            scope: SCOPE_MAP[body.energyType] ?? 2,
            category: "energy",
            emissionsKgCO2e: calcResult.emissionsKgCO2e,
            marketBasedEmissions: calcResult.marketBasedEmissions,
            locationBasedEmissions: calcResult.locationBasedEmissions,
            estimatedQuantity: calcResult.estimatedQuantity,
            quantity: calcResult.quantity,
            prorationFactor: calcResult.proration.factor,
            totalBillingDays: calcResult.proration.totalDays,
            proratedDays: calcResult.proration.proratedDays,
            climateZone: calcResult.cbps?.climateZone ?? null,
            intensityFactor: calcResult.cbps?.electricityIntensity ?? null,
            uncertaintyLevel: calcResult.uncertaintyLevel,
            scope3WTT: calcResult.scope3WTT,
            scope3TnD: calcResult.scope3TnD,
            totalScope3: calcResult.totalScope3,
            efMetadata: persistedEf,
            updatedAt: new Date(),
          },
        }
      );

      logEfAuditEvent({
        action: "record_updated",
        target: "emission_record",
        companyId: body.company || "",
        userId: body.userEmail || "",
        module: MODULE,
        recordId: body.id,
      }).catch(() => {});

      return NextResponse.json({ success: true, updatedId: body.id, energy: calcResult });
    }

    const result = await calculateEnergy({
      energyType: body.energyType,
      tier: body.tier,
      billingStartDate: body.billingStartDate,
      billingEndDate: body.billingEndDate,
      financialYear: body.financialYear || "FY2026",
      quantity: Number(body.quantity || 0),
      unit: body.unit || "kWh",
      supplierEmissionFactor: Number(body.supplierEmissionFactor || 0),
      gridAverageFactor: Number(body.gridAverageFactor || 0),
      emissionFactor: Number(body.emissionFactor || 0),
      facilityPostcode: body.facilityPostcode,
      buildingType: body.buildingType,
      floorArea: Number(body.floorArea || 0),
      gasFloorArea: Number(body.gasFloorArea || 0),
      financialSpend: Number(body.financialSpend || 0),
      regionalAveragePricePerUnit: Number(body.regionalAveragePricePerUnit || 0),
      efOverrides: body.efOverrides,
    });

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
            ...body,
            isDraft: false,
            scope: SCOPE_MAP[body.energyType] ?? 2,
            category: "energy",
            emissionsKgCO2e: result.emissionsKgCO2e,
            marketBasedEmissions: result.marketBasedEmissions,
            locationBasedEmissions: result.locationBasedEmissions,
            estimatedQuantity: result.estimatedQuantity,
            quantity: result.quantity,
            prorationFactor: result.proration.factor,
            totalBillingDays: result.proration.totalDays,
            proratedDays: result.proration.proratedDays,
            climateZone: result.cbps?.climateZone ?? null,
            intensityFactor: result.cbps?.electricityIntensity ?? null,
            uncertaintyLevel: result.uncertaintyLevel,
            scope3WTT: result.scope3WTT,
            scope3TnD: result.scope3TnD,
            totalScope3: result.totalScope3,
            efMetadata: persistedEf,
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
        energyType: body.energyType,
        tier: body.tier,
        unit: body.unit || "kWh",
        billingStartDate: body.billingStartDate,
        billingEndDate: body.billingEndDate,
        location: body.location,
        scope: SCOPE_MAP[body.energyType] ?? 2,
        category: "energy",
        emissionsKgCO2e: result.emissionsKgCO2e,
        marketBasedEmissions: result.marketBasedEmissions,
        locationBasedEmissions: result.locationBasedEmissions,
        estimatedQuantity: result.estimatedQuantity,
        quantity: result.quantity,
        prorationFactor: result.proration.factor,
        totalBillingDays: result.proration.totalDays,
        proratedDays: result.proration.proratedDays,
        climateZone: result.cbps?.climateZone ?? null,
        intensityFactor: result.cbps?.electricityIntensity ?? null,
        uncertaintyLevel: result.uncertaintyLevel,
        scope3WTT: result.scope3WTT,
        scope3TnD: result.scope3TnD,
        totalScope3: result.totalScope3,
        updatedAt: new Date(),
      },
    });

    const insertResult = await db.collection(COLLECTION).insertOne(doc);

    // Auto-create Scope 3 Category 3 record
    await db.collection("ghg_scope3_cat3").insertOne({
      linkedEnergyId: insertResult.insertedId,
      userEmail: body.userEmail,
      company: body.company,
      financialYear: body.financialYear || "FY2026",
      category: "fuel_energy_related_activities",
      scope3WTT: result.scope3WTT,
      scope3TnD: result.scope3TnD,
      totalScope3Emissions: result.totalScope3,
      energyType: body.energyType,
      tier: body.tier,
      status: "AUTO_GENERATED",
      createdAt: new Date(),
    });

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
      energy: doc,
      scope3: {
        scope3WTT: result.scope3WTT,
        scope3TnD: result.scope3TnD,
        totalScope3: result.totalScope3,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error },
      { status: 500 }
    );
  }
}
