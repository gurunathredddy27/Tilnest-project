import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { calculatePurchasedGoods } from "@/lib/ghg/purchased-goods";
import { buildRecord, handleDraftToFinal } from "@/lib/ghg/ef-route-helpers";
import { logEfAuditEvent, extractEfMetadata, normalizeEfMetadata } from "@/lib/ghg/ef-audit";

const COLLECTION = "ghg_cat_1_2_entries";
const MODULE = "cat-1-2";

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

    // Handle update (edit existing record by id)
    if (body.id && body._action !== "delete") {
      const calcResult = await calculatePurchasedGoods({
        itemType: body.itemType,
        tier: body.tier,
        quantityPurchased: Number(body.quantityPurchased || 0),
        quantityUnit: body.quantityUnit,
        supplierEmissionFactor: Number(body.supplierEmissionFactor || 0),
        useProxyBom: body.useProxyBom,
        proxyBom: body.proxyBom,
        bomItems: body.bomItems || [],
        allocationDriver: body.allocationDriver,
        tier3Method: body.tier3Method,
        industryEmissionFactor: Number(body.industryEmissionFactor || 0),
        genericProcessingFactor: Number(body.genericProcessingFactor || 0),
        totalSpendAmount: Number(body.totalSpendAmount || 0),
        inflationAdjustmentRate: Number(body.inflationAdjustmentRate || 1),
        eeioEmissionFactor: Number(body.eeioEmissionFactor || 0),
        orderSpecificMetric: Number(body.orderSpecificMetric || 0),
        factoryTotalMetric: Number(body.factoryTotalMetric || 0),
        supplierTotalEnergyEmissions: Number(body.supplierTotalEnergyEmissions || 0),
        orderMachineHours: Number(body.orderMachineHours || 0),
        machineKwRating: Number(body.machineKwRating || 0),
        localGridEmissionFactor: Number(body.localGridEmissionFactor || 0),
        itemCategory: body.itemCategory || "",
        efOverrides: body.efOverrides,
      });
      const rawEf = extractEfMetadata(calcResult, body);
      const persistedEf = normalizeEfMetadata(rawEf);
      await db.collection(COLLECTION).updateOne(
        { _id: new ObjectId(body.id) },
        {
          $set: {
            ...body,
            scope: 3,
            category: "cat_1_2_purchased_goods_capital_goods",
            isDraft: body.isDraft === true,
            normalizedQuantityKg: calcResult.normalized.normalizedQuantityKg,
            normalizedVolumeM3: calcResult.normalized.normalizedVolumeM3,
            normalizedDistanceKm: calcResult.normalized.normalizedDistanceKm,
            normalizedEnergyKwh: calcResult.normalized.normalizedEnergyKwh,
            transportEmissionsKgCO2e: body.itemType === "SERVICE_DIGITAL" ? 0 : null,
            transportEmissionLoggedAsZero: body.itemType === "SERVICE_DIGITAL",
            transportRequired: body.itemType === "PHYSICAL_GOOD" && (body.incoterm === "EXW" || body.incoterm === "FOB"),
            emissionsKgCO2e: calcResult.emissionsKgCO2e,
            bomItems: calcResult.finalBomItems,
            tierBreakdown: calcResult.tierBreakdown,
            efSummary: calcResult.efSummary,
            efMetadata: persistedEf,
            inputSnapshot: body,
            updatedAt: new Date(),
          },
        }
      );
      logEfAuditEvent({
        action: body.isDraft ? "record_updated" : "record_updated",
        target: "emission_record",
        companyId: body.company || "",
        userId: body.userEmail || "",
        module: MODULE,
        recordId: body.id,
        newValue: { efMetadata: persistedEf, isDraft: body.isDraft === true },
      }).catch(() => {});
      return NextResponse.json({
        success: true,
        updatedId: body.id,
        calculation: { emissionsKgCO2e: calcResult.emissionsKgCO2e, tierBreakdown: calcResult.tierBreakdown },
      });
    }

    const isDraft = body.isDraft === true;

    const calcResult = await calculatePurchasedGoods({
      itemType: body.itemType,
      tier: body.tier,
      quantityPurchased: Number(body.quantityPurchased || 0),
      quantityUnit: body.quantityUnit,
      supplierEmissionFactor: Number(body.supplierEmissionFactor || 0),
      useProxyBom: body.useProxyBom,
      proxyBom: body.proxyBom,
      bomItems: body.bomItems || [],
      allocationDriver: body.allocationDriver,
      tier3Method: body.tier3Method,
      industryEmissionFactor: Number(body.industryEmissionFactor || 0),
      genericProcessingFactor: Number(body.genericProcessingFactor || 0),
      totalSpendAmount: Number(body.totalSpendAmount || 0),
      inflationAdjustmentRate: Number(body.inflationAdjustmentRate || 1),
      eeioEmissionFactor: Number(body.eeioEmissionFactor || 0),
      orderSpecificMetric: Number(body.orderSpecificMetric || 0),
      factoryTotalMetric: Number(body.factoryTotalMetric || 0),
      supplierTotalEnergyEmissions: Number(body.supplierTotalEnergyEmissions || 0),
      orderMachineHours: Number(body.orderMachineHours || 0),
      machineKwRating: Number(body.machineKwRating || 0),
      localGridEmissionFactor: Number(body.localGridEmissionFactor || 0),
      itemCategory: body.itemCategory || "",
      efOverrides: body.efOverrides,
    });

    if (!isDraft && calcResult.hardBlock) {
      return NextResponse.json(
        { success: false, hardBlock: calcResult.hardBlock, message: calcResult.hardBlock },
        { status: 400 }
      );
    }

    const company = body.company || "";

    let category4TaskRequired = false;
    let category4TaskType: string | null = null;

    if (body.incoterm === "EXW") {
      category4TaskRequired = true;
      category4TaskType = "ENTIRE_JOURNEY";
    }

    if (body.incoterm === "FOB") {
      category4TaskRequired = true;
      category4TaskType = "PORT_TO_DESTINATION";
    }

    // Check draft→final update
    const draftUpdate = await handleDraftToFinal({ db, collection: COLLECTION, body });
    if (draftUpdate.isUpdate) {
      const rawEf = extractEfMetadata(calcResult, body);
      const persistedEf = normalizeEfMetadata(rawEf);
      await db.collection(COLLECTION).updateOne(
        { _id: draftUpdate.id },
        {
          $set: {
            ...body,
            scope: 3,
            category: "cat_1_2_purchased_goods_capital_goods",
            isDraft: false,
            normalizedQuantityKg: calcResult.normalized.normalizedQuantityKg,
            normalizedVolumeM3: calcResult.normalized.normalizedVolumeM3,
            normalizedDistanceKm: calcResult.normalized.normalizedDistanceKm,
            normalizedEnergyKwh: calcResult.normalized.normalizedEnergyKwh,
            transportEmissionsKgCO2e: body.itemType === "SERVICE_DIGITAL" ? 0 : null,
            transportEmissionLoggedAsZero: body.itemType === "SERVICE_DIGITAL",
            transportRequired: body.itemType === "PHYSICAL_GOOD" && (body.incoterm === "EXW" || body.incoterm === "FOB"),
            emissionsKgCO2e: calcResult.emissionsKgCO2e,
            category4TaskRequired,
            category4TaskType,
            bomItems: calcResult.finalBomItems,
            tierBreakdown: calcResult.tierBreakdown,
            efSummary: calcResult.efSummary,
            efMetadata: persistedEf,
            inputSnapshot: body,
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
      engineResult: calcResult,
      company,
      module: MODULE,
      extra: {
        normalizedQuantityKg: calcResult.normalized.normalizedQuantityKg,
        normalizedVolumeM3: calcResult.normalized.normalizedVolumeM3,
        normalizedDistanceKm: calcResult.normalized.normalizedDistanceKm,
        normalizedEnergyKwh: calcResult.normalized.normalizedEnergyKwh,
        scope: 3,
        category: "cat_1_2_purchased_goods_capital_goods",
        transportEmissionsKgCO2e: body.itemType === "SERVICE_DIGITAL" ? 0 : null,
        transportEmissionLoggedAsZero: body.itemType === "SERVICE_DIGITAL",
        transportRequired: body.itemType === "PHYSICAL_GOOD" && (body.incoterm === "EXW" || body.incoterm === "FOB"),
        emissionsKgCO2e: calcResult.emissionsKgCO2e,
        category4TaskRequired,
        category4TaskType,
        bomItems: calcResult.finalBomItems,
        tierBreakdown: calcResult.tierBreakdown,
        efSummary: calcResult.efSummary,
      },
    });

    const result = await db.collection(COLLECTION).insertOne(doc);

    if (category4TaskRequired) {
      await db.collection("ghg_category_4_tasks").insertOne({
        userEmail: body.userEmail,
        company: body.company,
        financialYear: body.financialYear,
        sourceCategory: "cat_1_2_purchased_goods_capital_goods",
        sourceEntryId: result.insertedId,
        taskType: category4TaskType,
        status: "PENDING",
        originAddress: body.originAddress || "",
        destinationAddress: body.destinationAddress || "",
        shipmentWeight: Number(body.shipmentWeight || 0),
        transportMode: body.transportMode || "",
        transportDistanceKm: Number(body.transportDistanceKm || 0),
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }

    logEfAuditEvent({
      action: "record_created",
      target: "emission_record",
      companyId: company,
      userId: body.userEmail || "",
      module: MODULE,
      recordId: result.insertedId.toHexString(),
      newValue: { efMetadata: doc.efMetadata, isDraft: doc.isDraft },
    }).catch(() => {});

    return NextResponse.json({
      success: true,
      insertedId: result.insertedId,
      calculation: {
        emissionsKgCO2e: calcResult.emissionsKgCO2e,
        tierBreakdown: calcResult.tierBreakdown,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);

    const company = searchParams.get("company");
    const financialYear = searchParams.get("financialYear");
    const isDraftParam = searchParams.get("isDraft");

    const client = await clientPromise;
    const db = client.db("tilnest");

    const query: any = {};
    if (company) query.company = company;
    if (financialYear) query.financialYear = financialYear;
    query.isDraft = isDraftParam !== null ? isDraftParam === "true" : false;

    const entries = await db
      .collection(COLLECTION)
      .find(query)
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json({
      success: true,
      entries,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error },
      { status: 500 }
    );
  }
}
