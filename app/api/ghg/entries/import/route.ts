import { NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { logEfAuditEvent } from "@/lib/ghg/ef-audit";

export async function POST(req: Request) {
  try {
    await client.connect();
    const db = client.db("tilnest");

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const company = (formData.get("company") as string) || "";

    if (!file) {
      return NextResponse.json({ imported: 0, errors: 1, errorDetails: ["No file provided"] });
    }

    const text = await file.text();
    const lines = text.split(/[\r\n]+/).map((l) => l.trim()).filter((l) => l.length > 0);

    if (lines.length < 2) {
      return NextResponse.json({ imported: 0, errors: 1, errorDetails: ["CSV must have a header row and at least one data row"] });
    }

    const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
    const rows = lines.slice(1);

    const g = (col: string, vals: string[]) => {
      const idx = headers.indexOf(col);
      return idx >= 0 ? vals[idx] || "" : "";
    };
    const gn = (col: string, vals: string[]) => {
      const v = g(col, vals);
      return v ? parseFloat(v) : undefined;
    };

    let imported = 0;
    const errorDetails: string[] = [];

    for (let i = 0; i < rows.length; i++) {
      const vals = rows[i].split(",").map((v) => v.trim());
      try {
        const scope = g("scope", vals);
        const category = g("category", vals);
        const activity = g("activity", vals);
        const quantity = gn("quantity", vals);
        const unit = g("unit", vals);
        const emissionFactor = gn("emissionfactor", vals);
        const financialYear = g("financialyear", vals) || "FY2026";

        const validationErrors: string[] = [];
        if (!scope) validationErrors.push("scope is required");
        if (!category) validationErrors.push("category is required");
        if (!activity) validationErrors.push("activity is required");
        if (quantity === undefined || isNaN(quantity)) validationErrors.push("quantity must be a number");
        if (!unit) validationErrors.push("unit is required");
        if (emissionFactor === undefined || isNaN(emissionFactor)) validationErrors.push("emissionFactor must be a number");

        if (validationErrors.length > 0) {
          errorDetails.push(`Row ${i + 2}: ${validationErrors.join("; ")}`);
          continue;
        }

        const emissions = (quantity as number) * (emissionFactor as number);

        const insertResult = await db.collection("ghg_entries").insertOne({
          userEmail: "",
          company,
          scope,
          category,
          activity,
          quantity: quantity as number,
          unit,
          emissionFactor: emissionFactor as number,
          emissions,
          financialYear,
          efMetadata: null,
          isDraft: false,
          createdAt: new Date(),
        });

        logEfAuditEvent({
          action: "record_created",
          target: "emission_record",
          companyId: company,
          userId: "",
          module: "entries",
          recordId: insertResult.insertedId.toHexString(),
          newValue: { efMetadata: null, isDraft: false },
        }).catch(() => {});

        imported++;
      } catch (err) {
        errorDetails.push(`Row ${i + 2}: ${String(err)}`);
      }
    }

    return NextResponse.json({ imported, errors: errorDetails.length, errorDetails });
  } catch (err) {
    return NextResponse.json({ imported: 0, errors: 1, errorDetails: [String(err)] });
  }
}
