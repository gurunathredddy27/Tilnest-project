import clientPromise from "@/lib/mongodb";

export async function saveMobileCombustionResults(data: {
  scope3_3: number;
  memoCO2: number;
  assetId: string;
  fuelType: string;
  activityDate?: string;
  company: string;
  userEmail?: string;
  financialYear?: string;
}) {
  const client = await clientPromise;
  const db = client.db("tilnest");

  const ops: Promise<any>[] = [];

  if (data.scope3_3 > 0) {
    ops.push(
      db.collection("ghg_scope3_cat3").insertOne({
        linkedAssetId: data.assetId,
        linkedSource: data.fuelType,
        userEmail: data.userEmail || "",
        company: data.company,
        financialYear: data.financialYear || "",
        category: "fuel_energy_related_activities",
        scope3WTT: data.scope3_3,
        totalScope3Emissions: data.scope3_3,
        status: "AUTO_GENERATED",
        createdAt: new Date(),
      })
    );
  }

  if (data.memoCO2 > 0) {
    ops.push(
      db.collection("ghg_outside_of_scopes").insertOne({
        assetId: data.assetId,
        fuelType: data.fuelType,
        biogenicCO2: data.memoCO2,
        activityDate: data.activityDate ? new Date(data.activityDate) : null,
        company: data.company,
        createdAt: new Date(),
      })
    );
  }

  await Promise.all(ops);
}