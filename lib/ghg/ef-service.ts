/**
 * Runtime Emission Factor service.
 *
 * Lookup chain:
 *   1. In-memory cache (per-request or per-module lifecycle)
 *   2. MongoDB ef_libraries collection
 *   3. Hardcoded fallback constants
 *
 * Usage:
 *   import { efService } from "@/lib/ghg/ef-service";
 *   const ef = await efService.getFactor({ category: "GRID_EF", subcategory: "AU_NSW" });
 *
 * Engine integration (synchronous engines):
 *   Engines accept an optional `overrides` map. When provided, the engine uses
 *   the override; otherwise it falls back to hardcoded constants.
 *
 * NOTE: MongoDB is dynamically imported so that client bundles never try to
 * resolve Node-only modules like `child_process`.  On the client the lookup
 * gracefully falls through to hardcoded fallback constants.
 */
import type {
  EFCategory,
  EFQueryParams,
  EFQueryResponse,
  EmissionFactor,
  EFSource,
} from "../../scripts/ef-parsers/types";
import { getFallbackFactors } from "../../scripts/ef-parsers/constants";

// ── Cache ────────────────────────────────────────────────────
type CacheEntry = { factors: EmissionFactor[]; cachedAt: number };
const cache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

function cacheKey(params: EFQueryParams): string {
  return [params.category, params.subcategory ?? "", params.region ?? "", params.source ?? "", params.version ?? "", params.gas ?? ""].join("|");
}

// ── MongoDB connection (lazy, dynamic import) ─────────────────
let dbPromise: Promise<any> | null = null;

async function getDb(): Promise<any> {
  if (dbPromise) return dbPromise;

  const uri = process.env.MONGODB_URI;
  if (!uri || typeof window !== "undefined") {
    // Server-only: reject on client or when URI missing
    dbPromise = Promise.reject(new Error("MONGODB_URI is not set or running on client — falling back to hardcoded constants"));
    return dbPromise;
  }

  const { MongoClient } = await import("mongodb");
  const client = new MongoClient(uri);
  await client.connect();
  dbPromise = Promise.resolve(client.db("tilnest"));
  return dbPromise;
}

async function getCollection(): Promise<any> {
  const db = await getDb();
  return db.collection("ef_libraries");
}

// ── Public API ───────────────────────────────────────────────
async function queryFactors(params: EFQueryParams): Promise<EmissionFactor[]> {
  const key = cacheKey(params);
  const cached = cache.get(key);
  if (cached && Date.now() - cached.cachedAt < CACHE_TTL_MS) {
    return cached.factors;
  }

  try {
    const coll = await getCollection();
    const filter: Record<string, unknown> = { isActive: true };
    if (params.category) filter.category = params.category;
    if (params.subcategory) filter.subcategory = params.subcategory;
    if (params.region) filter.region = params.region;
    if (params.source) filter.source = params.source;
    if (params.version) filter.version = params.version;
    if (params.gas) filter.gas = params.gas;

    const factors = await coll.find(filter).sort({ source: 1, version: -1 }).toArray();

    if (factors.length > 0) {
      cache.set(key, { factors, cachedAt: Date.now() });
      return factors;
    }
  } catch {
    // MongoDB unavailable — fall through to hardcoded
  }

  // Fallback to hardcoded constants (with region matching)
  let fallback = getFallbackFactors(params.category, params.subcategory);

  // Filter by region if requested — exact match first, then GLOBAL fallback
  if (params.region && fallback.length > 0) {
    const regionExact = fallback.filter((f) => f.region === params.region);
    if (regionExact.length > 0) {
      fallback = regionExact;
    } else {
      const globalMatch = fallback.filter((f) => f.region === "GLOBAL");
      if (globalMatch.length > 0) fallback = globalMatch;
    }
  }

  // Filter by gas if requested
  if (params.gas && fallback.length > 0) {
    const gasMatch = fallback.filter((f) => f.gas === params.gas || f.gas === "ALL");
    if (gasMatch.length > 0) fallback = gasMatch;
  }

  return fallback;
}

async function getFactor(params: EFQueryParams): Promise<EmissionFactor | undefined> {
  const factors = await queryFactors(params);
  return factors[0];
}

async function getFactorsByCategory(category: EFCategory, region?: string): Promise<EmissionFactor[]> {
  return queryFactors({ category, region });
}

async function getAllFactors(): Promise<EFQueryResponse> {
  try {
    const coll = await getCollection();
    const factors = await coll.find({ isActive: true }).sort({ category: 1, subcategory: 1 }).toArray();
    return { factors, total: factors.length, source: "ef_libraries" };
  } catch {
    // Return all hardcoded fallbacks
    const categories: EFCategory[] = [
      "GRID_EF", "FUEL_COMBUSTION", "FUEL_WTT", "VEHICLE_DISTANCE",
      "CABIN_CLASS", "TREATMENT", "WASTE_MATERIAL", "WASTEWATER",
      "GWP", "INTENSITY", "EEIO", "REFRIGERANT_GWP", "EQUIPMENT_LEAK_RATE",
      "HOTEL_STAY", "MATERIAL", "TRANSPORT_MODE", "BUILDING_INTENSITY",
      "POSTCODE_GRID", "NATIONAL_AVERAGE", "TD_LOSSES", "INDUSTRIAL_PROCESS",
    ];
    const all: EmissionFactor[] = [];
    for (const cat of categories) {
      all.push(...getFallbackFactors(cat));
    }
    return { factors: all, total: all.length, source: "hardcoded_fallbacks" };
  }
}

function invalidateCache(category?: EFCategory): void {
  if (!category) {
    cache.clear();
    return;
  }
  for (const key of cache.keys()) {
    if (key.startsWith(category)) cache.delete(key);
  }
}

// ── Exported service object ──────────────────────────────────
export const efService = {
  getFactor,
  getFactorsByCategory,
  getAllFactors,
  queryFactors,
  invalidateCache,
};
