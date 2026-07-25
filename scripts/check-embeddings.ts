import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { MongoClient } from "mongodb";

async function main() {
  console.log("Mongo URI:", !!process.env.MONGODB_URI);

  const client = new MongoClient(process.env.MONGODB_URI!);

  await client.connect();

  const db = client.db("test");

  const nace = await db.collection("nacecodes").countDocuments({
    embedding: { $exists: true },
  });

  const gics = await db.collection("gicscodes").countDocuments({
    embedding: { $exists: true },
  });

  console.log("NACE:", nace);
  console.log("GICS:", gics);

  await client.close();
}

main();