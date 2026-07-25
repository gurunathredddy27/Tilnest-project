/**
 * EF Audit Logging & Metadata Normalization
 *
 * Provides:
 *   1. `normalizeEfMetadata()` — standardizes efMetadata from any engine result
 *      into a consistent shape for MongoDB persistence.
 *   2. `logEfAuditEvent()` — writes to `ef_audit_logs` collection.
 *   3. `AuditAction` — enumerated actions for type safety.
 */
import type { EfMetadata } from "./ef-metadata";
import { MongoClient, type Db } from "mongodb";

// ── Audit Actions ───────────────────────────────────────────
export type AuditAction =
  | "ef_source_selected"
  | "ef_override_created"
  | "ef_override_updated"
  | "no_data_available_flagged"
  | "draft_submitted"
  | "draft_to_final"
  | "dataset_version_used"
  | "record_created"
  | "record_updated"
  | "record_deleted";

export type AuditTarget = "ef_override" | "emission_record" | "ef_lookup";

// ── Normalized EF metadata shape for MongoDB documents ───────
export interface PersistedEfMetadata {
  efSource: string;
  efDatasetVersion: string;
  efYear: number;
  efCitation: string;
  efValue: number;
  efUnit: string;
  efCategory: string;
  isCustomOverride: boolean;
  noDataAvailable: boolean;
  highUncertainty: boolean;
  lookupTimestamp: string;
}

/**
 * Normalizes an engine's efMetadata (or array) into a flat, consistent
 * shape suitable for MongoDB document persistence.
 */
export function normalizeEfMetadata(
  meta: EfMetadata | EfMetadata[] | null | undefined
): PersistedEfMetadata | PersistedEfMetadata[] | null {
  if (!meta) return null;

  const toFlat = (m: EfMetadata): PersistedEfMetadata => ({
    efSource: m.efSource ?? "CUSTOM",
    efDatasetVersion: m.efDatasetVersion ?? "",
    efYear: m.efYear ?? new Date().getFullYear(),
    efCitation: m.efCitation ?? "",
    efValue: m.efValue ?? 0,
    efUnit: m.efUnit ?? "",
    efCategory: m.efCategory ?? "INTENSITY",
    isCustomOverride: m.isCustomOverride ?? false,
    noDataAvailable: m.noDataAvailable ?? false,
    highUncertainty: m.highUncertainty ?? false,
    lookupTimestamp: new Date().toISOString(),
  });

  if (Array.isArray(meta)) {
    return meta.map(toFlat);
  }
  return toFlat(meta);
}

/**
 * Extracts efMetadata from a calculation result.
 * Handles the common patterns:
 *   - result.efMetadata (EfMetadata | EfMetadata[])
 *   - result.metadata.efMetadata (nested)
 *   - body.efMetadata (from gateway form)
 */
export function extractEfMetadata(
  result: any,
  body?: any
): EfMetadata | EfMetadata[] | null {
  // Prefer engine result efMetadata
  if (result?.efMetadata) return result.efMetadata;
  // Some engines nest it in metadata
  if (result?.metadata?.efMetadata) return result.metadata.efMetadata;
  // Gateway form passthrough
  if (body?.efMetadata) return body.efMetadata;
  return null;
}

// ── Audit Logger ─────────────────────────────────────────────
export interface AuditLogEntry {
  timestamp: string;
  action: AuditAction;
  target: AuditTarget;
  companyId: string;
  userId: string;
  module: string;
  recordId?: string;
  oldValue?: any;
  newValue?: any;
  metadata?: Record<string, any>;
}

let auditDb: Db | null = null;

async function getAuditDb(): Promise<Db> {
  if (auditDb) return auditDb;
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI not set");
  const client = new MongoClient(uri);
  await client.connect();
  auditDb = client.db("tilnest");
  return auditDb;
}

/**
 * Logs an audit event to the `ef_audit_logs` collection.
 */
export async function logEfAuditEvent(entry: Omit<AuditLogEntry, "timestamp">): Promise<void> {
  try {
    const db = await getAuditDb();
    await db.collection("ef_audit_logs").insertOne({
      ...entry,
      timestamp: new Date().toISOString(),
    });
  } catch {
    // Audit logging should never break the main flow
    console.error("[ef-audit] Failed to log audit event:", entry.action);
  }
}

/**
 * Ensures the ef_audit_logs collection has indexes for efficient querying.
 * Call once on startup or from a seed script.
 */
export async function ensureAuditIndexes(): Promise<void> {
  try {
    const db = await getAuditDb();
    const coll = db.collection("ef_audit_logs");
    await coll.createIndex({ companyId: 1, timestamp: -1 });
    await coll.createIndex({ module: 1, action: 1 });
    await coll.createIndex({ recordId: 1 });
  } catch {
    // Silently fail — indexes are optional
  }
}
