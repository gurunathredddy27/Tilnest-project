require("dotenv").config({ path: ".env.local" });

const mongoose = require("mongoose");

const NACE_URL =
  "https://ec.europa.eu/competition/mergers/cases/index/nace_all.html";

const MONGODB_URI = process.env.MONGODB_URI;

const naceSchema = new mongoose.Schema(
  {
    code: { type: String, unique: true, index: true },
    title: String,
    section: String,
    searchText: String,
  },
  { timestamps: true }
);

const NaceCode =
  mongoose.models.NaceCode || mongoose.model("NaceCode", naceSchema);

async function seedNaceCodes() {
  try {
    if (!MONGODB_URI) {
      throw new Error("MONGODB_URI is missing in .env.local");
    }

    await mongoose.connect(MONGODB_URI);
    console.log("MongoDB connected");

    const res = await fetch(NACE_URL);
    const html = await res.text();

    const text = html
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<[^>]*>/g, "\n")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&");

    const lines = text
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    const naceRows = lines
      .filter((line) => /^[A-Z][0-9.]?\d*(\.\d+)*\s+-\s+/.test(line))
      .map((line) => {
        const [code, ...titleParts] = line.split(" - ");
        const title = titleParts.join(" - ").trim();

        return {
          code: code.trim(),
          title,
          section: code.trim()[0],
          searchText: `${code} ${title}`.toLowerCase(),
        };
      });

    console.log(`Found ${naceRows.length} NACE codes`);

    await NaceCode.deleteMany({});

    await NaceCode.insertMany(naceRows);

    console.log("NACE codes inserted successfully");

    await mongoose.disconnect();
  } catch (error) {
    console.error("Seed failed:", error);
    process.exit(1);
  }
}

seedNaceCodes();

export {};