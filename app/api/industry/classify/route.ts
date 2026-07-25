import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import client from "@/lib/mongodb";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY!,
});

async function embed(text: string) {
  const response = await ai.models.embedContent({
    model: "gemini-embedding-001",
    contents: text,
  });

  const embedding = response.embeddings?.[0]?.values;

  if (!embedding) {
    throw new Error("No embedding returned from Gemini");
  }

  console.log("Embedding length:", embedding.length);

  return embedding;
}

export async function POST(req: NextRequest) {
  try {
    const { text } = await req.json();

    if (!text) {
      return NextResponse.json(
        { error: "Missing description" },
        { status: 400 }
      );
    }

    await client.connect();

    const db = client.db("test");

    const vector = await embed(text);

    const nace = await db
      .collection("nacecodes")
      .aggregate([
        {
          $vectorSearch: {
            index: "autoembed_index",
            path: "embedding",
            queryVector: vector,
            numCandidates: 20,
            limit: 1,
          },
        },
        {
          $project: {
            _id: 0,
            code: 1,
            title: 1,
            score: { $meta: "vectorSearchScore" },
          },
        },
      ])
      .toArray();

    const gics = await db
      .collection("gicscodes")
      .aggregate([
        {
          $vectorSearch: {
            index: "autoembed_index",
            path: "embedding",
            queryVector: vector,
            numCandidates: 20,
            limit: 1,
          },
        },
        {
          $project: {
            _id: 0,
            subIndustryCode: 1,
            subIndustryName: 1,
            score: { $meta: "vectorSearchScore" },
          },
        },
      ])
      .toArray();

    return NextResponse.json({
      nace: nace.length
        ? {
            value: nace[0].code,
            label: `${nace[0].code} - ${nace[0].title}`,
            score: nace[0].score,
          }
        : null,

      gics: gics.length
        ? {
            value: gics[0].subIndustryCode,
            label: `${gics[0].subIndustryCode} - ${gics[0].subIndustryName}`,
            score: gics[0].score,
          }
        : null,
    });
  } catch (err) {
    console.error(err);

    return NextResponse.json(
      { error: "Classification failed" },
      { status: 500 }
    );
  }
}