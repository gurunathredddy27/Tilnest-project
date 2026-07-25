import { NextResponse } from "next/server";
import { z } from "zod";
import client from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { computeVulnerabilityModifier } from "@/lib/ghg/scenario-analysis/constants";

const assetPostSchema = z.object({
  company: z.string().min(1),
  financialYear: z.string().min(1),
  csvAssets: z.array(z.any()).optional(),
  asset: z.any().optional(),
});

const assetGetSchema = z.object({
  company: z.string().min(1),
  financialYear: z.string().optional().default("FY2026"),
});

const assetPatchSchema = z.object({
  id: z.string().min(1),
  updates: z.any(),
});

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const params = assetGetSchema.parse(Object.fromEntries(searchParams));
    const { company, financialYear } = params;

    await client.connect();
    const db = client.db("tilnest");

    const assets = await db
      .collection("scenario_assets")
      .find({ company, financialYear })
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json({ success: true, assets });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: "Validation error", errors: error.issues },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to fetch assets" },
      { status: 500 }
    );
  }
}

function buildAssetDoc(a: any, company: string, financialYear: string) {
  const resilience = {
    floodDefenses: a.floodDefenses || "NONE",
    coolingCapacity: a.coolingCapacity || "NONE",
    structuralRating: a.structuralRating || "NONE",
    emergencyProtocol: a.emergencyProtocol || "NONE",
  };
  return {
    company,
    financialYear,
    name: a.name || "Unnamed Asset",
    latitude: Number(a.latitude) || 0,
    longitude: Number(a.longitude) || 0,
    category: a.category || "DIRECT_OPERATIONS",
    description: a.description || "",
    resilience,
    vulnerabilityModifier: computeVulnerabilityModifier(resilience),
    replacementValue: a.replacementValue != null ? Number(a.replacementValue) : undefined,
    dailyRevenueAtRisk: a.dailyRevenueAtRisk != null ? Number(a.dailyRevenueAtRisk) : undefined,
    businessInterruptionValue: a.businessInterruptionValue != null ? Number(a.businessInterruptionValue) : undefined,
    constructionYear: a.constructionYear != null ? Number(a.constructionYear) : undefined,
    buildingStandard: a.buildingStandard || undefined,
    equipmentElevation: a.equipmentElevation || undefined,
    existingMitigations: Array.isArray(a.existingMitigations) ? a.existingMitigations : undefined,
    energySourceDependency: a.energySourceDependency || undefined,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

export async function POST(req: Request) {
  try {
    const body = assetPostSchema.parse(await req.json());
    const { company, financialYear, csvAssets, asset } = body;

    await client.connect();
    const db = client.db("tilnest");

    if (Array.isArray(csvAssets)) {
      const docs = csvAssets.map((a: any) => buildAssetDoc(a, company, financialYear));
      const result = await db.collection("scenario_assets").insertMany(docs);
      return NextResponse.json({
        success: true,
        insertedCount: result.insertedCount,
      });
    }

    if (asset) {
      const doc = buildAssetDoc(asset, company, financialYear);
      const result = await db.collection("scenario_assets").insertOne(doc);
      return NextResponse.json({
        success: true,
        insertedId: result.insertedId,
      });
    }

    return NextResponse.json(
      { success: false, message: "Missing asset or assets array" },
      { status: 400 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: "Validation error", errors: error.issues },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to create asset" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const body = assetPatchSchema.parse(await req.json());
    const { id, updates } = body;

    await client.connect();
    const db = client.db("tilnest");

    const setFields: Record<string, any> = { updatedAt: new Date() };

    if (updates.name !== undefined) setFields.name = updates.name;
    if (updates.latitude !== undefined) setFields.latitude = Number(updates.latitude);
    if (updates.longitude !== undefined) setFields.longitude = Number(updates.longitude);
    if (updates.category !== undefined) setFields.category = updates.category;
    if (updates.description !== undefined) setFields.description = updates.description;
    if (updates.replacementValue !== undefined) setFields.replacementValue = Number(updates.replacementValue);
    if (updates.dailyRevenueAtRisk !== undefined) setFields.dailyRevenueAtRisk = Number(updates.dailyRevenueAtRisk);
    if (updates.businessInterruptionValue !== undefined) setFields.businessInterruptionValue = Number(updates.businessInterruptionValue);
    if (updates.constructionYear !== undefined) setFields.constructionYear = Number(updates.constructionYear);
    if (updates.buildingStandard !== undefined) setFields.buildingStandard = updates.buildingStandard;
    if (updates.equipmentElevation !== undefined) setFields.equipmentElevation = updates.equipmentElevation;
    if (updates.existingMitigations !== undefined) setFields.existingMitigations = updates.existingMitigations;
    if (updates.energySourceDependency !== undefined) setFields.energySourceDependency = updates.energySourceDependency;

    if (updates.resilience) {
      setFields["resilience.floodDefenses"] = updates.resilience.floodDefenses || "NONE";
      setFields["resilience.coolingCapacity"] = updates.resilience.coolingCapacity || "NONE";
      setFields["resilience.structuralRating"] = updates.resilience.structuralRating || "NONE";
      setFields["resilience.emergencyProtocol"] = updates.resilience.emergencyProtocol || "NONE";

      const mergedResilience = {
        floodDefenses: setFields["resilience.floodDefenses"],
        coolingCapacity: setFields["resilience.coolingCapacity"],
        structuralRating: setFields["resilience.structuralRating"],
        emergencyProtocol: setFields["resilience.emergencyProtocol"],
      };
      setFields.vulnerabilityModifier = computeVulnerabilityModifier(mergedResilience);
    }

    const result = await db.collection("scenario_assets").updateOne(
      { _id: new ObjectId(id) },
      { $set: setFields }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json(
        { success: false, message: "Asset not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: "Validation error", errors: error.issues },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to update asset" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { success: false, message: "Missing id" },
        { status: 400 }
      );
    }

    await client.connect();
    const db = client.db("tilnest");

    const result = await db.collection("scenario_assets").deleteOne({
      _id: new ObjectId(id),
    });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { success: false, message: "Asset not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to delete asset" },
      { status: 500 }
    );
  }
}