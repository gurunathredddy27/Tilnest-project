import { NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { calculateBusinessTravel } from "@/lib/ghg/businessTravelEngine";
import { logEfAuditEvent, extractEfMetadata, normalizeEfMetadata } from "@/lib/ghg/ef-audit";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json({ success: false, message: "No file uploaded" }, { status: 400 });
    }

    const text = await file.text();
    const lines = text.split(/[\r\n]+/).map((l) => l.trim()).filter((l) => l.length > 0);

    if (lines.length < 2) {
      return NextResponse.json({ success: false, message: "CSV must have a header row and at least one data row" }, { status: 400 });
    }

    const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
    const rows = lines.slice(1);

    await client.connect();
    const db = client.db("tilnest");

    let successCount = 0;
    let errorCount = 0;
    const errors: string[] = [];

    for (let i = 0; i < rows.length; i++) {
      try {
        const vals = rows[i].split(",").map((v) => v.trim());
        const g = (col: string) => { const idx = headers.indexOf(col); return idx >= 0 ? vals[idx] || "" : ""; };
        const gn = (col: string) => { const v = g(col); return v ? parseFloat(v) : undefined; };
        const gb = (col: string) => { const v = g(col).toLowerCase(); return v === "true" || v === "yes" || v === "1"; };

        const bucket = g("bucket") || "AIR_TRAVEL";
        const tier = g("tier") || "TIER_1";

        const spendFields: any = {};
        const ticketCost = gn("ticketcost");
        if (ticketCost !== undefined) {
          spendFields.ticketCost = ticketCost;
          spendFields.currency = g("currency");
          spendFields.taxIncluded = gb("taxincluded");
          spendFields.spendYear = gn("spendyear");
        }

        const bizTravelInput: any = {
          bucket,
          label: g("label") || `Import ${bucket} Row ${i + 2}`,
          financialYear: g("financialyear") || "FY2026",
        };

        if (bucket === "AIR_TRAVEL") {
          bizTravelInput.airTravel = { tier, fuelVolume: gn("fuelvolume"), fuelType: g("fueltype"), cabinClass: g("cabinclass"), legs: [], ...(Object.keys(spendFields).length > 0 ? { spend: spendFields } : {}) };
        }
        if (bucket === "ROAD_RAIL") {
          bizTravelInput.roadRail = { tier, vehicleType: g("vehicletype"), fuelVolume: gn("fuelvolume"), kWh: gn("kwh"), roadFuelType: g("roadfueltype"), distance: gn("distance"), engineType: g("enginetype"), transportType: g("transporttype"), ...(Object.keys(spendFields).length > 0 ? { spend: spendFields } : {}) };
        }
        if (bucket === "ACCOMMODATION") {
          bizTravelInput.accommodation = { tier, hotelSegment: g("hotelsegment"), nights: gn("nights"), roomsOccupied: gn("roomsoccupied"), country: g("country"), city: g("city"), starRating: gn("starrating"), nightsStayed: gn("nightsstayed"), propertySpecificEF: gn("propertyspecificef"), hotelName: g("hotelname"), ...(Object.keys(spendFields).length > 0 ? { spend: spendFields } : {}) };
        }
        if (bucket === "EVENT_SPACE") {
          bizTravelInput.eventSpace = { tier, floorArea: gn("floorarea"), durationHours: gn("durationhours"), country: g("country"), city: g("city"), starRating: gn("starrating"), reportedCarbon: gn("reportedcarbon"), eventName: g("eventname"), venueName: g("venuename"), ...(Object.keys(spendFields).length > 0 ? { spend: spendFields } : {}) };
        }

        const result = await calculateBusinessTravel(bizTravelInput);

        const rawEf = extractEfMetadata(result, bizTravelInput);
        const persistedEf = normalizeEfMetadata(rawEf);
        const company = g("company") || "";

        await db.collection("ghg_business_travel").insertOne({
          company,
          userEmail: g("useremail") || "",
          financialYear: bizTravelInput.financialYear,
          label: bizTravelInput.label,
          bucket,
          tier: result.tier,
          totalScope3CO2e: result.totalScope3CO2e,
          airTravelInput: bizTravelInput.airTravel || null,
          airTravelResult: result.airTravelResult || null,
          roadRailInput: bizTravelInput.roadRail || null,
          roadRailResult: result.roadRailResult || null,
          accommodationInput: bizTravelInput.accommodation || null,
          accommodationResult: result.accommodationResult || null,
          eventSpaceInput: bizTravelInput.eventSpace || null,
          eventSpaceResult: result.eventSpaceResult || null,
          efMetadata: persistedEf,
          isDraft: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        logEfAuditEvent({
          action: "record_created",
          target: "emission_record",
          companyId: company,
          userId: g("useremail") || "",
          module: "business-travel",
          recordId: "",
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
