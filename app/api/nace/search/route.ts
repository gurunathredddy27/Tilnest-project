import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI as string;

const naceSchema = new mongoose.Schema(
  {
    code: String,
    title: String,
    section: String,
    searchText: String,
  },
  { timestamps: true }
);

const NaceCode =
  mongoose.models.NaceCode || mongoose.model("NaceCode", naceSchema);

async function connectDB() {
  if (mongoose.connection.readyState >= 1) return;

  if (!MONGODB_URI) {
    throw new Error("MONGODB_URI is missing");
  }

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

const results = await NaceCode.find({
  $or: words.map((word) => ({
    searchText: {
      $regex: word,
      $options: "i",
    },
  })),
})
      .limit(20)
      .select("code title section searchText")
      .lean();

    return NextResponse.json({
      success: true,
      count: results.length,
      data: results,
    });
  } catch (error) {
    console.error("NACE search error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to search NACE codes",
      },
      { status: 500 }
    );
  }
}