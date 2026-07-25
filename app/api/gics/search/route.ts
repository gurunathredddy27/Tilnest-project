import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI as string;

const gicsSchema = new mongoose.Schema(
  {
    sectorCode: String,
    sectorName: String,
    industryGroupCode: String,
    industryGroupName: String,
    industryCode: String,
    industryName: String,
    subIndustryCode: String,
    subIndustryName: String,
    description: String,
    searchText: String,
  },
  { timestamps: true }
);

const GicsCode =
  mongoose.models.GicsCode || mongoose.model("GicsCode", gicsSchema);

async function connectDB() {
  if (mongoose.connection.readyState >= 1) return;

  await mongoose.connect(MONGODB_URI);
}

export async function GET(req: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = new URL(req.url);
    const query = searchParams.get("q") || "";

    if (!query.trim()) {
      return NextResponse.json({
        success: true,
        data: [],
      });
    }

    const words = query
  .toLowerCase()
  .split(/\s+/)
  .filter((word) => word.length > 2);

    const results = await GicsCode.find({
    $or: words.map((word) => ({
        searchText: {
        $regex: word,
        $options: "i",
        },
    })),
    })
      .limit(20)
      .select(
        "sectorCode sectorName industryCode industryName subIndustryCode subIndustryName"
      )
      .lean();

    return NextResponse.json({
      success: true,
      count: results.length,
      data: results,
    });
  } catch (error) {
    console.error("GICS search error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to search GICS codes",
      },
      { status: 500 }
    );
  }
}