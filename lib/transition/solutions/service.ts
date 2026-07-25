import type { ClimateSolution, SolutionQueryParams, SolutionQueryResponse } from "@/scripts/solution-parsers/types";
import { getFallbackSolutions } from "@/scripts/solution-parsers/constants";

type CacheEntry = { solutions: ClimateSolution[]; cachedAt: number };
const cache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 5 * 60 * 1000;

function cacheKey(params: SolutionQueryParams): string {
  return [params.source ?? "", params.sector ?? "", params.cluster ?? "", params.classification ?? "", params.mode ?? "", params.search ?? ""].join("|");
}

let dbPromise: Promise<any> | null = null;

async function getDb(): Promise<any> {
  if (dbPromise) return dbPromise;

  const uri = process.env.MONGODB_URI;
  if (!uri || typeof window !== "undefined") {
    dbPromise = Promise.reject(new Error("MONGODB_URI missing or client-side — using fallback"));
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
  return db.collection("solutions_library");
}

export async function querySolutions(params: SolutionQueryParams): Promise<SolutionQueryResponse> {
  const key = cacheKey(params);
  const cached = cache.get(key);
  if (cached && Date.now() - cached.cachedAt < CACHE_TTL_MS) {
    return { solutions: cached.solutions, total: cached.solutions.length, source: "cache" };
  }

  const query: any = {};
  if (params.source) query.source = params.source;
  if (params.sector) query.sector = params.sector;
  if (params.cluster) query.cluster = params.cluster;
  if (params.classification) query.classification = params.classification;
  if (params.mode) query.mode = params.mode;
  if (params.search) {
    query.$or = [
      { solutionName: { $regex: params.search, $options: "i" } },
      { sector: { $regex: params.search, $options: "i" } },
    ];
  }

  try {
    const coll = await getCollection();
    const total = await coll.countDocuments(query);
    let cursor = coll.find(query).sort({ solutionName: 1 });
    if (params.limit) cursor = cursor.limit(params.limit);
    if (params.offset) cursor = cursor.skip(params.offset);
    const solutions: ClimateSolution[] = await cursor.toArray();

    if (solutions.length > 0) {
      cache.set(key, { solutions, cachedAt: Date.now() });
      return { solutions, total, source: "mongodb" };
    }
  } catch {
    // MongoDB unavailable — fall through
  }

  const fallback = getFallbackSolutions();
  const filtered = fallback.filter((s) => {
    if (params.source && s.source !== params.source) return false;
    if (params.sector && s.sector !== params.sector) return false;
    if (params.search && !s.solutionName.toLowerCase().includes(params.search.toLowerCase())) return false;
    return true;
  });

  return { solutions: filtered, total: filtered.length, source: "fallback" };
}

export async function getSolutionByName(source: string, solutionName: string, region?: string): Promise<ClimateSolution | null> {
  try {
    const coll = await getCollection();
    const query: any = { source, solutionName };
    if (region) query.region = region;
    const sol = await coll.findOne(query);
    if (sol) return sol;
  } catch {
    // fall through
  }

  const fallback = getFallbackSolutions();
  return fallback.find((s) => s.solutionName === solutionName && s.source === source && (!region || s.region === region)) || null;
}
