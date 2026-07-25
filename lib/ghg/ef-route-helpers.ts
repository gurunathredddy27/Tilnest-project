/**
 * Shared helpers for GHG API routes.
 *
 * Provides:
 *   1. `buildRecord()` — constructs a standardized MongoDB document with
 *      efMetadata, isDraft, and timestamps.
 *   2. `handleDraftToFinal()` — updates an existing draft to final.
 *   3. `handleDelete()` — deletes a record and logs the event.
 */
import { ObjectId, type Db } from "mongodb";
import { normalizeEfMetadata, extractEfMetadata, logEfAuditEvent, type AuditAction } from "./ef-audit";
import type { EfMetadata } from "./ef-metadata";

export interface BuildRecordOpts {
  db: Db;
  collection: string;
  body: any;
  engineResult: any;
  company: string;
  module: string;
  /** Extra fields to merge into the document */
  extra?: Record<string, any>;
}

/**
 * Builds a standardized MongoDB document for any GHG module.
 *
 * Always includes:
 *   - company, userEmail, financialYear
 *   - isDraft (from body.isDraft)
 *   - efMetadata (normalized from engine result or body)
 *   - lookupTimestamp
 *   - createdAt, updatedAt
 */
export function buildRecord({
  db,
  collection,
  body,
  engineResult,
  company,
  module,
  extra,
}: BuildRecordOpts): Record<string, any> {
  const rawEf = extractEfMetadata(engineResult, body);
  const persistedEf = normalizeEfMetadata(rawEf);
  const isDraft = body.isDraft === true;

  return {
    company,
    userEmail: body.userEmail || "",
    financialYear: body.financialYear || "FY2026",
    label: body.label || "",
    isDraft,
    efMetadata: persistedEf,
    inputSnapshot: body,
    module,
    ...extra,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

/**
 * Handles draft→final transition: if body.draftId is provided and isDraft
 * is false, updates the existing draft record instead of inserting a new one.
 *
 * Returns `{ isUpdate: true, id }` if updated, or `{ isUpdate: false }` if
 * the caller should proceed with insertOne.
 */
export async function handleDraftToFinal({
  db,
  collection,
  body,
}: {
  db: Db;
  collection: string;
  body: any;
}): Promise<{ isUpdate: boolean; id?: ObjectId }> {
  const draftId = body.draftId || body._id;
  const isDraft = body.isDraft === true;

  // Only do upsert if there's a draftId AND we're submitting as final
  if (draftId && !isDraft) {
    try {
      const oid = new ObjectId(draftId);
      const existing = await db.collection(collection).findOne({ _id: oid });
      if (existing && existing.isDraft) {
        return { isUpdate: true, id: oid };
      }
    } catch {
      // Invalid ObjectId — proceed with insert
    }
  }
  return { isUpdate: false };
}

/**
 * Handles a soft delete with audit logging.
 */
export async function handleDelete({
  db,
  collection,
  body,
  module,
}: {
  db: Db;
  collection: string;
  body: any;
  module: string;
}): Promise<Response> {
  if (!body.id) {
    return new Response(JSON.stringify({ success: false, message: "Missing id" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const oid = new ObjectId(body.id);
  const existing = await db.collection(collection).findOne({ _id: oid });

  const result = await db.collection(collection).deleteOne({ _id: oid });
  if (result.deletedCount === 0) {
    return new Response(JSON.stringify({ success: false, message: "Record not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  // Audit log
  logEfAuditEvent({
    action: "record_deleted",
    target: "emission_record",
    companyId: existing?.company || "",
    userId: body.userEmail || existing?.userEmail || "",
    module,
    recordId: body.id,
    oldValue: existing,
  }).catch(() => {});

  return new Response(JSON.stringify({ success: true }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

/**
 * Persists efMetadata into an existing draft record and marks it as final.
 */
export async function promoteDraftToFinal({
  db,
  collection,
  id,
  updates,
  body,
  module,
}: {
  db: Db;
  collection: string;
  id: ObjectId;
  updates: Record<string, any>;
  body: any;
  module: string;
}): Promise<Response> {
  // Build normalized efMetadata
  const rawEf = body.efMetadata || null;
  const persistedEf = normalizeEfMetadata(rawEf);

  const setFields = {
    ...updates,
    isDraft: false,
    efMetadata: persistedEf,
    updatedAt: new Date(),
  };

  await db.collection(collection).updateOne(
    { _id: id },
    { $set: setFields }
  );

  // Audit log
  logEfAuditEvent({
    action: "draft_to_final",
    target: "emission_record",
    companyId: body.company || "",
    userId: body.userEmail || "",
    module,
    recordId: id.toHexString(),
    newValue: { isDraft: false, efMetadata: persistedEf },
  }).catch(() => {});

  return new Response(JSON.stringify({ success: true, updatedId: id.toHexString() }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}
