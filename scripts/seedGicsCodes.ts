require("dotenv").config({ path: ".env.local" });

const mongoose = require("mongoose");
const XLSX = require("xlsx");

const MONGODB_URI = process.env.MONGODB_URI;

const gicsSchema = new mongoose.Schema(
  {
    sectorCode: String,
    sectorName: String,
    industryGroupCode: String,
    industryGroupName: String,
    industryCode: String,
    industryName: String,
    subIndustryCode: { type: String, unique: true, index: true },
    subIndustryName: String,
    description: String,
    searchText: String,
  },
  { timestamps: true }
);

const GicsCode =
  mongoose.models.GicsCode || mongoose.model("GicsCode", gicsSchema);

async function seedGicsCodes() {
  try {
    if (!MONGODB_URI) throw new Error("MONGODB_URI missing");

    await mongoose.connect(MONGODB_URI);
    console.log("MongoDB connected");

    const workbook = XLSX.readFile("data/2025-gics-structure-english.xlsx");
    const sheet = workbook.Sheets["Effective close of Mar 17 2023"];
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });

    let currentSectorCode = "";
    let currentSectorName = "";
    let currentIndustryGroupCode = "";
    let currentIndustryGroupName = "";
    let currentIndustryCode = "";
    let currentIndustryName = "";

    const gicsRows: any[] = [];

    for (let i = 4; i < rows.length; i++) {
      const row: any = rows[i];

      if (row[0]) currentSectorCode = String(row[0]);
      if (row[1]) currentSectorName = String(row[1]);
      if (row[2]) currentIndustryGroupCode = String(row[2]);
      if (row[3]) currentIndustryGroupName = String(row[3]);
      if (row[4]) currentIndustryCode = String(row[4]);
      if (row[5]) currentIndustryName = String(row[5]);

      const subIndustryCode = row[6] ? String(row[6]) : "";
      const subIndustryName = row[7] ? String(row[7]) : "";

      if (subIndustryCode && subIndustryName) {
        const nextRow: any = rows[i + 1] || [];
        const description = !nextRow[6] && nextRow[7] ? String(nextRow[7]) : "";

        gicsRows.push({
          sectorCode: currentSectorCode,
          sectorName: currentSectorName,
          industryGroupCode: currentIndustryGroupCode,
          industryGroupName: currentIndustryGroupName,
          industryCode: currentIndustryCode,
          industryName: currentIndustryName,
          subIndustryCode,
          subIndustryName,
          description,
          searchText: `${subIndustryCode} ${subIndustryName} ${description} ${currentSectorName} ${currentIndustryGroupName} ${currentIndustryName}`.toLowerCase(),
        });
      }
    }

    console.log(`Found ${gicsRows.length} GICS codes`);

    await GicsCode.deleteMany({});
    await GicsCode.insertMany(gicsRows);

    console.log("GICS codes inserted successfully");

    await mongoose.disconnect();
  } catch (error) {
    console.error("Seed failed:", error);
    process.exit(1);
  }
}

seedGicsCodes();

export {};