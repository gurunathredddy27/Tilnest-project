import { NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { calculateRefrigerant } from "@/lib/ghg/refrigerantEngine";
import { getEquipmentCategory } from "@/lib/ghg/refrigerantGwp";
import { logEfAuditEvent, extractEfMetadata, normalizeEfMetadata } from "@/lib/ghg/ef-audit";

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (const ch of line) {
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const company = (formData.get("company") as string) || "default";
    const userEmail = (formData.get("userEmail") as string) || "";
    const financialYear = (formData.get("financialYear") as string) || "FY2026";

    if (!file) {
      return NextResponse.json(
        { success: 0, errors: ["No file provided"] },
        { status: 400 }
      );
    }

    const text = await file.text();
    const lines = text.split("\n").filter((l) => l.trim());

    if (lines.length < 2) {
      return NextResponse.json(
        { success: 0, errors: ["CSV must have a header row and at least one data row"] },
        { status: 400 }
      );
    }

    const header = parseCsvLine(lines[0]);
    const colMap: Record<string, number> = {};
    header.forEach((h, i) => {
      colMap[h.trim().toLowerCase()] = i;
    });

    const requiredCols = ["path", "activitydate", "refrigeranttype"];
    for (const col of requiredCols) {
      if (colMap[col] === undefined) {
        return NextResponse.json(
          { success: 0, errors: [`Missing required column: ${col}`] },
          { status: 400 }
        );
      }
    }

    await client.connect();
    const db = client.db("tilnest");

    let successCount = 0;
    const errors: string[] = [];

    for (let i = 1; i < lines.length; i++) {
      try {
        const row = parseCsvLine(lines[i]);
        const get = (col: string) => row[colMap[col]] || "";

        const path = get("path").toUpperCase();
        if (!["A", "B", "C"].includes(path)) {
          errors.push(`Row ${i + 1}: Invalid path "${path}". Must be A, B, or C.`);
          continue;
        }

        const refrigerantType = get("refrigeranttype");
        if (!refrigerantType) {
          errors.push(`Row ${i + 1}: Missing refrigerantType.`);
          continue;
        }

        const unit = get("unit") || "kg";
        if (!["kg", "lbs"].includes(unit)) {
          errors.push(`Row ${i + 1}: Invalid unit "${unit}". Must be kg or lbs.`);
          continue;
        }

        const calcInput: any = {
          path,
          refrigerantType,
          unit,
          amountAdded: parseFloat(get("amountadded")) || 0,
          equipmentTotalCapacity: parseFloat(get("equipmenttotalcapacity")) || 0,
          amountRecovered: parseFloat(get("amountrecovered")) || 0,
          equipmentCategory: get("equipmentcategory") || "",
          monthsActive: parseInt(get("monthsactive")) || 12,
        };

        const result = await calculateRefrigerant(calcInput);
        if (result.error) {
          errors.push(`Row ${i + 1}: ${result.error}`);
          continue;
        }

        const rawEf = extractEfMetadata(result, calcInput);
        const persistedEf = normalizeEfMetadata(rawEf);

        const doc: any = {
          company,
          companyId: company,
          userEmail,
          financialYear,
          path,
          activityDate: get("activitydate") ? new Date(get("activitydate")) : null,
          facilityLocationId: get("facilitylocationid") || "",
          equipmentId: get("equipmentid") || "",
          refrigerantType,
          unit,
          baseUnitNormalizedAmount: result.baseUnitNormalizedAmount,
          amountAdded: calcInput.amountAdded,
          equipmentTotalCapacity: calcInput.equipmentTotalCapacity,
          amountRecovered: calcInput.amountRecovered,
          equipmentCategory: calcInput.equipmentCategory || "",
          monthsActive: calcInput.monthsActive,
          gwpFactor: result.gwpFactor,
          defaultAnnualLeakRate: calcInput.equipmentCategory
            ? getEquipmentCategory(calcInput.equipmentCategory)?.defaultLeakRate ?? null
            : null,
          leakedAmount: result.leakedAmount,
          scope1CO2e: result.scope1CO2e,
          highUncertainty: result.highUncertainty,
          evidenceUrl: get("evidenceurl") || "",
          notes: "",
          efMetadata: persistedEf,
          isDraft: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        const insertResult = await db.collection("ghg_refrigerants").insertOne(doc);

        logEfAuditEvent({
          action: "record_created",
          target: "emission_record",
          companyId: company,
          userId: userEmail,
          module: "refrigerants",
          recordId: insertResult.insertedId.toHexString(),
          newValue: { efMetadata: persistedEf, isDraft: false },
        }).catch(() => {});

        successCount++;
      } catch (err: any) {
        errors.push(`Row ${i + 1}: ${err.message || "Parse error"}`);
      }
    }

    return NextResponse.json({ success: successCount, errors });
  } catch (error) {
    return NextResponse.json(
      { success: 0, errors: ["Server error during import"] },
      { status: 500 }
    );
  }
}
