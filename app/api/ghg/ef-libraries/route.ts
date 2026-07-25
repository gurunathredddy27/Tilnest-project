/**
 * API route for querying emission factors from ef_libraries.
 *
 * GET  /api/ghg/ef-libraries?category=GRID_EF&region=AU&source=NGA_2025
 * POST /api/ghg/ef-libraries  (custom override — upsert a user-provided factor)
 */
import { NextRequest, NextResponse } from "next/server";
import { MongoClient } from "mongodb";
import type { EFCategory, EFSource, EmissionFactor } from "@/scripts/ef-parsers/types";
import { efService } from "@/lib/ghg/ef-service";

const uri = process.env.MONGODB_URI;

async function getColl() {
  if (!uri) return null;
  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db("tilnest");
  return db.collection<EmissionFactor>("ef_libraries");
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category") as EFCategory | null;
  const subcategory = searchParams.get("subcategory") ?? undefined;
  const region = searchParams.get("region") ?? undefined;
  const source = searchParams.get("source") as EFSource | null;
  const version = searchParams.get("version") ?? undefined;
  const gas = searchParams.get("gas") ?? undefined;
  const all = searchParams.get("all") === "true";

  if (all) {
    const result = await efService.getAllFactors();
    return NextResponse.json(result);
  }

  if (!category) {
    return NextResponse.json(
      { error: "category query parameter is required (or use ?all=true)" },
      { status: 400 }
    );
  }

  const factors = await efService.queryFactors({
    category,
    subcategory,
    region,
    source: source ?? undefined,
    version,
    gas,
  });

  return NextResponse.json({
    factors,
    total: factors.length,
    source: factors[0]?.source ?? "none",
  });
}

export async function POST(req: NextRequest) {
  const coll = await getColl();
  if (!coll) {
    return NextResponse.json({ error: "MONGODB_URI not configured" }, { status: 500 });
  }

  try {
    const body = await req.json();
    const factor: EmissionFactor = {
      source: body.source ?? "CUSTOM",
      version: body.version ?? "custom",
      category: body.category,
      subcategory: body.subcategory,
      region: body.region ?? "GLOBAL",
      gas: body.gas ?? "CO2e",
      value: body.value,
      unit: body.unit ?? "kgCO2e/unit",
      description: body.description ?? "",
      isDefault: body.isDefault ?? false,
      isActive: body.isActive ?? true,
      scope: body.scope,
      activityType: body.activityType,
      metadata: {
        ...body.metadata,
        citation: body.metadata?.citation ?? "User-provided custom factor",
      },
    };

    if (!factor.category || !factor.subcategory || factor.value === undefined) {
      return NextResponse.json(
        { error: "category, subcategory, and value are required" },
        { status: 400 }
      );
    }

    const result = await coll.updateOne(
      {
        source: factor.source,
        version: factor.version,
        category: factor.category,
        subcategory: factor.subcategory,
        region: factor.region,
      },
      { $set: factor },
      { upsert: true }
    );

    efService.invalidateCache(factor.category);

    return NextResponse.json({
      success: true,
      upsertedId: result.upsertedId,
      matched: result.matchedCount,
      modified: result.modifiedCount,
    });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 }
    );
  }
}
