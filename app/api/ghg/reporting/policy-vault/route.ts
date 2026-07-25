import { NextResponse } from "next/server";
import client from "@/lib/mongodb";

function chunkText(text: string, maxChunkSize = 500): string[] {
  if (!text || text.trim().length === 0) return [];

  const paragraphs = text.split(/\n\s*\n/);
  const chunks: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (trimmed.length === 0) continue;

    if (trimmed.length <= maxChunkSize) {
      chunks.push(trimmed);
      continue;
    }

    const sentences = trimmed.split(/(?<=[.!?])\s+/);
    let current = "";

    for (const sentence of sentences) {
      if (current.length + sentence.length + 1 > maxChunkSize && current.length > 0) {
        chunks.push(current.trim());
        current = "";
      }
      current += (current.length > 0 ? " " : "") + sentence;
    }

    if (current.trim().length > 0) {
      chunks.push(current.trim());
    }
  }

  return chunks;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { company, fileName, fileType, fileSize, textContent } = body;

    if (!company || !fileName) {
      return NextResponse.json(
        { success: false, message: "Missing company or fileName" },
        { status: 400 },
      );
    }

    await client.connect();
    const db = client.db("tilnest");

    const chunks = chunkText(textContent || "");

    const doc: any = {
      company,
      fileName,
      fileType: fileType || "unknown",
      fileSize: fileSize || 0,
      chunks,
      chunkCount: chunks.length,
      createdAt: new Date(),
    };

    const insertResult = await db.collection("reporting_policy_vault").insertOne(doc);

    return NextResponse.json({
      success: true,
      insertedId: insertResult.insertedId,
      chunkCount: chunks.length,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to upload policy document" },
      { status: 500 },
    );
  }
}

export async function GET(req: Request) {
  try {
    await client.connect();
    const db = client.db("tilnest");

    const { searchParams } = new URL(req.url);
    const company = searchParams.get("company") || "";

    const query: any = {};
    if (company) query.company = company;

    const records = await db
      .collection("reporting_policy_vault")
      .find(query)
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json({ success: true, records });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to fetch policy vault records" },
      { status: 500 },
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ success: false, message: "Missing id" }, { status: 400 });
    }

    await client.connect();
    const db = client.db("tilnest");
    const { ObjectId } = await import("mongodb");
    await db.collection("reporting_policy_vault").deleteOne({ _id: new ObjectId(id) });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to delete policy vault record" },
      { status: 500 },
    );
  }
}
