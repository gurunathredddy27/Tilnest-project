import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

console.log("Mongo URI:", !!process.env.MONGODB_URI);
console.log("Gemini Key:", !!process.env.GEMINI_API_KEY);

import { GoogleGenAI } from "@google/genai";
import { MongoClient } from "mongodb";

const client = new MongoClient(process.env.MONGODB_URI!);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY!,
});

const DATABASE = "test";

async function embed(text: string) {
  const result = await ai.models.embedContent({
    model: "gemini-embedding-001",
    contents: text,
  });

  return result.embeddings?.[0]?.values ?? [];
}

async function processCollection(collectionName: string) {
  const db = client.db(DATABASE);
  const collection = db.collection(collectionName);

  const docs = await collection.find({}).toArray();

  console.log(`\nProcessing ${collectionName}`);
  console.log(`Documents: ${docs.length}\n`);

  let count = 0;

  for (const doc of docs) {
    try {
      if (doc.embedding) {
        count++;
        continue;
      }

      const text =
        doc.searchText ||
        doc.description ||
        doc.title ||
        doc.subIndustryName ||
        "";

      if (!text) continue;

      const vector = await embed(text);

      await collection.updateOne(
        { _id: doc._id },
        {
          $set: {
            embedding: vector,
          },
        }
      );

      count++;

      console.log(`${count}/${docs.length}`);
    } catch (err) {
      console.log("Failed:", doc._id);
      console.log(err);
    }

    await new Promise((r) => setTimeout(r, 300));
  }
}

async function main() {
  await client.connect();

  await processCollection("nacecodes");
  await processCollection("gicscodes");

  await client.close();

  console.log("\nDone.");
}

main();