import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { calculateEnergy } from "@/lib/ghg/energy/orchestrator";
import { SCOPE_MAP } from "@/lib/ghg/energy/constants";
import { buildRecord, handleDraftToFinal } from "@/lib/ghg/ef-route-helpers";
import { logEfAuditEvent, extractEfMetadata, normalizeEfMetadata } from "@/lib/ghg/ef-audit";

const COLLECTION = "ghg_energy_entries";
const MODULE = "energy";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const client = await clientPromise;
    await client.connect();
    const db = client.db("tilnest");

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
            company,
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
      return NextResponse.json({ success: true, updatedId: draftUpdate.id!.toHexString() });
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
        ...result,
      },
    });

    const energyInsert = await db.collection(COLLECTION).insertOne(doc);

    // Auto-create Scope 3 Category 3 record
    await db.collection("ghg_scope3_cat3").insertOne({
      linkedEnergyId: energyInsert.insertedId,
      company,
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
      recordId: energyInsert.insertedId.toHexString(),
      newValue: { efMetadata: doc.efMetadata, isDraft: doc.isDraft },
    }).catch(() => {});

    return NextResponse.json({
      success: true,
      energy: doc,
      scope3: {
        scope3WTT: result.scope3WTT,
        scope3TnD: result.scope3TnD,
        totalScope3: result.totalScope3,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        message: error?.message || "Energy submit failed",
      },
      { status: 500 }
    );
  }
}
