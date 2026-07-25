import { NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { calculateSoldProduct } from "@/lib/ghg/soldProductsEngine";
import { logEfAuditEvent, extractEfMetadata, normalizeEfMetadata } from "@/lib/ghg/ef-audit";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const defaultCompany = (formData.get("company") as string) || "";
    if (!file) {
      return NextResponse.json({ success: false, message: "No file uploaded" }, { status: 400 });
    }

    const text = await file.text();
    const lines = text
      .split(/[\r\n]+/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    if (lines.length < 2) {
      return NextResponse.json({ success: false, message: "CSV must have a header row and at least one data row" }, { status: 400 });
    }

    const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
    const rows = lines.slice(1);

    await client.connect();
    const db = client.db("tilnest");

    const requiredColumns = ["productname", "isintermediate", "energytype", "indirectenergy", "isphysicalproduct"];

    for (const col of requiredColumns) {
      if (!headers.includes(col)) {
        return NextResponse.json({ success: false, message: `Missing required column: ${col}` }, { status: 400 });
      }
    }

    let successCount = 0;
    let errorCount = 0;
    const errors: string[] = [];

    for (let i = 0; i < rows.length; i++) {
      try {
        const vals = rows[i].split(",").map((v) => v.trim());
        const getVal = (colName: string): string => {
          const idx = headers.indexOf(colName);
          return idx >= 0 ? vals[idx] || "" : "";
        };
        const getNum = (colName: string): number | undefined => {
          const v = getVal(colName);
          return v ? parseFloat(v) : undefined;
        };
        const getBool = (colName: string): boolean => {
          const v = getVal(colName).toLowerCase();
          return v === "true" || v === "yes" || v === "1";
        };

        const classification = {
          isIntermediate: getBool("isintermediate"),
          energyType: (getVal("energytype") as any) || "NONE",
          indirectEnergy: getBool("indirectenergy"),
          isPhysicalProduct: getBool("isphysicalproduct"),
        };

        const cat10Input: any = {};
        const cat10Tier = getVal("cat10tier");
        if (cat10Tier) {
          cat10Input.tier = cat10Tier;
          cat10Input.tier1EnergyConsumed = getNum("cat10tier1energy");
          cat10Input.tier1GridFactor = getNum("cat10tier1gridfactor");
          cat10Input.tier1AllocationPct = getNum("cat10tier1allocationpct");
          cat10Input.tier2MassSold = getNum("cat10tier2mass");
          cat10Input.tier2IndustryFactor = getNum("cat10tier2industryfactor");
          cat10Input.tier3Revenue = getNum("cat10tier3revenue");
          cat10Input.tier3EeioFactor = getNum("cat10tier3eeiofactor");
        }

        const cat11Input: any = {};
        const cat11Pathway = getVal("cat11pathway");
        if (cat11Pathway) {
          cat11Input.pathway = cat11Pathway;
          cat11Input.unitsSold = getNum("cat11unitssold") || 0;
          cat11Input.activeHoursPerDay = getNum("cat11activehours");
          cat11Input.activeKW = getNum("cat11activekw");
          cat11Input.standbyHoursPerDay = getNum("cat11standbyhours");
          cat11Input.standbyKW = getNum("cat11standbykw");
          cat11Input.operatingDaysPerYear = getNum("cat11operatingdays");
          cat11Input.lifespanYears = getNum("cat11lifespan");
          cat11Input.gridFactor = getNum("cat11gridfactor");
          cat11Input.gasCapacityKg = getNum("cat11gascapacity");
          cat11Input.annualLeakRate = getNum("cat11annualleakrate");
          cat11Input.gwpFactor = getNum("cat11gwp");
          cat11Input.volumeSold = getNum("cat11volumesold");
          cat11Input.combustionFactor = getNum("cat11combustionfactor");
          cat11Input.avgEnergyPerAction = getNum("cat11energyperaction");
          cat11Input.actionsOverLifespan = getNum("cat11actionsoverlifespan");
        }

        const cat12Input: any = {};
        const cat12Tier = getVal("cat12tier");
        if (cat12Tier) {
          cat12Input.tier = cat12Tier;
          cat12Input.productMassKg = getNum("cat12productmass") || 0;
          cat12Input.packagingMassKg = getNum("cat12packagingmass") || 0;
          cat12Input.avgTransportKm = getNum("cat12transportkm") || 0;
          cat12Input.freightTruckFactor = getNum("cat12freightfactor");
          cat12Input.unitsRecovered = getNum("cat12unitsrecovered");
          cat12Input.recyclingFacilityFactor = getNum("cat12recyclingfactor");
          cat12Input.unitsSold = getNum("cat12unitssold") || 0;
        }

        const result = await calculateSoldProduct({
          classification,
          cat10: cat10Input.tier ? cat10Input : undefined,
          cat11: cat11Input.pathway ? cat11Input : undefined,
          cat12: cat12Input.tier ? cat12Input : undefined,
        });

        const rawEf = extractEfMetadata(result, {});
        const persistedEf = normalizeEfMetadata(rawEf);
        const rawCompany = getVal("company") || getVal("companyid") || defaultCompany;

        const doc: any = {
          company: rawCompany,
          companyId: rawCompany,
          userEmail: getVal("useremail") || "",
          financialYear: getVal("financialyear") || "FY2026",
          productName: getVal("productname"),
          productId: getVal("productid") || getVal("product_id") || "",
          classification,
          cat10Enabled: result.cat10Enabled,
          cat10Input: cat10Input.tier ? cat10Input : null,
          cat10Result: result.cat10 || null,
          cat11Enabled: result.cat11Enabled,
          cat11Pathway: result.cat11Pathway || null,
          cat11Input: cat11Input.pathway ? cat11Input : null,
          cat11Result: result.cat11 || null,
          cat12Enabled: result.cat12Enabled,
          cat12Input: cat12Input.tier ? cat12Input : null,
          cat12Result: result.cat12 || null,
          totalScope3CO2e: result.totalScope3CO2e,
          efMetadata: persistedEf,
          isDraft: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        const insertResult = await db.collection("ghg_sold_products").insertOne(doc);

        logEfAuditEvent({
          action: "record_created",
          target: "emission_record",
          companyId: rawCompany,
          userId: getVal("useremail") || "",
          module: "sold-products",
          recordId: insertResult.insertedId.toHexString(),
          newValue: { efMetadata: persistedEf, isDraft: false },
        }).catch(() => {});

        successCount++;
      } catch (rowErr) {
        errorCount++;
        errors.push(`Row ${i + 2}: ${String(rowErr)}`);
      }
    }

    return NextResponse.json({ success: true, imported: successCount, errors: errorCount, errorDetails: errors });
  } catch (error) {
    return NextResponse.json({ success: false, message: "Import failed", error }, { status: 500 });
  }
}
