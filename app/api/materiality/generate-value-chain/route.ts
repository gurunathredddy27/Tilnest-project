import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import client from "@/lib/mongodb";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY!,
});

const SYSTEM_PROMPT = `You are a sustainability expert helping companies map their value chain for double materiality assessments.

Given an industry code, industry description, and industry title, generate a list of typical value chain activities organised into three segments:
- UPSTREAM: supplier-side inputs, procurement, logistics, raw materials
- OPERATIONS: core business processes, manufacturing, service delivery, administration
- DOWNSTREAM: distribution, sales, use-phase, end-of-life

Rules:
- Generate 8-15 activities total, balanced across segments
- Use concise labels (2-6 words each)
- Focus on activities with material sustainability impact (emissions, waste, water, social)
- Use generic labels applicable across companies in the same industry
- Tailor activities specifically to the given industry — do NOT use generic boilerplate
- Do NOT include company-specific activities`;

const MODELS = ["gemini-2.0-flash", "gemini-1.5-flash", "gemini-1.5-pro"];

async function lookupIndustryTitle(industryCode: string): Promise<string> {
  try {
    await client.connect();
    const db = client.db("test");

    const gicsDoc = await db
      .collection("gicscodes")
      .findOne({ subIndustryCode: industryCode }, { projection: { subIndustryName: 1 } });
    if (gicsDoc?.subIndustryName) {
      return gicsDoc.subIndustryName;
    }

    const naceDoc = await db
      .collection("nacecodes")
      .findOne({ code: industryCode }, { projection: { title: 1 } });
    if (naceDoc?.title) {
      return naceDoc.title;
    }
  } catch (dbErr) {
    console.warn("DB lookup failed for industry title:", dbErr);
  }
  return "";
}

async function tryGenerate(userPrompt: string): Promise<{ label: string; segment: string }[]> {
  for (const model of MODELS) {
    try {
      console.log(`Trying model: ${model}`);
      const response = await ai.models.generateContent({
        model,
        contents: [
          { role: "user", parts: [{ text: SYSTEM_PROMPT + "\n\n" + userPrompt }] },
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: "object",
            properties: {
              activities: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    label: { type: "string" },
                    segment: { type: "string", enum: ["UPSTREAM", "OPERATIONS", "DOWNSTREAM"] },
                  },
                  required: ["label", "segment"],
                },
              },
            },
            required: ["activities"],
          },
          temperature: 0.4,
          maxOutputTokens: 1024,
        },
      });

      const text = response.text;
      if (!text) {
        console.warn(`Model ${model} returned empty text, trying next...`);
        continue;
      }

      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed.activities) || parsed.activities.length === 0) {
        console.warn(`Model ${model} returned no activities, trying next...`);
        continue;
      }

      const validSegments = ["UPSTREAM", "OPERATIONS", "DOWNSTREAM"];
      return parsed.activities
        .filter(
          (a: { label: string; segment: string }) =>
            a.label &&
            typeof a.label === "string" &&
            validSegments.includes(a.segment)
        )
        .map((a: { label: string; segment: string }) => ({
          label: a.label.trim(),
          segment: a.segment,
        }));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`Model ${model} failed:`, msg.substring(0, 150));
      continue;
    }
  }
  throw new Error("All Gemini models failed or returned empty responses");
}

export async function POST(req: NextRequest) {
  try {
    const { industryCode, industryDescription, standard } = await req.json();

    if (!industryCode && !industryDescription) {
      return NextResponse.json(
        { error: "Missing industry code or description" },
        { status: 400 }
      );
    }

    const industryTitle = await lookupIndustryTitle(industryCode);

    const userPrompt = [
      `Industry code: ${industryCode || "Not specified"}`,
      industryTitle ? `Industry title: ${industryTitle}` : "",
      `Industry description: ${industryDescription || "Not specified"}`,
      `Reporting standard: ${standard || "ESRS"}`,
      "",
      "Generate the value chain activities as a JSON array.",
    ]
      .filter(Boolean)
      .join("\n");

    try {
      const activities = await tryGenerate(userPrompt);
      return NextResponse.json({ success: true, activities });
    } catch (aiErr) {
      console.error("All AI models failed:", aiErr);
      return NextResponse.json(
        { error: "AI generation failed", details: String(aiErr) },
        { status: 500 }
      );
    }
  } catch (err) {
    console.error("Value chain generation failed:", err);
    return NextResponse.json(
      { error: "Value chain generation failed" },
      { status: 500 }
    );
  }
}
