import { NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { ObjectId } from "mongodb";

// This route is for handling file uploads from the SmartflowPanel component. In a real app, you would also want to handle file storage (e.g. saving to S3) and not just metadata in the database.

export async function POST(req: Request) {
  try {
    await client.connect();
    const db = client.db("tilnest");

    const body = await req.json();

    const upload = {
      userEmail: body.userEmail,
      company: body.company,
      filename: body.filename,
      fileType: body.fileType,
      status: "Processing",
      uploadedAt: new Date(),
    };

    await db.collection("smartflow_uploads").insertOne(upload);

    return NextResponse.json({
      success: true,
      upload,
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Failed to save upload" },
      { status: 500 }
    );
  }
}

// This route is for fetching uploads for the current user and company
export async function GET(req: Request) {
  try {
    await client.connect();
    const db = client.db("tilnest");

    const { searchParams } = new URL(req.url);
    const userEmail = searchParams.get("userEmail");
    const company = searchParams.get("company");

    const uploads = await db
      .collection("smartflow_uploads")
      .find({ userEmail, company })
      .sort({ uploadedAt: -1 })
      .toArray();

    return NextResponse.json({
      success: true,
      uploads,
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Failed to load uploads" },
      { status: 500 }
    );
  }
}

// This route is for deleting an upload - in a real app you would also want to delete the actual file from storage
export async function DELETE(req: Request) {
  try {
    await client.connect();
    const db = client.db("tilnest");

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { success: false, message: "Upload id is required" },
        { status: 400 }
      );
    }

    await db.collection("smartflow_uploads").deleteOne({
      _id: new ObjectId(id),
    });

    return NextResponse.json({
      success: true,
      message: "Upload deleted",
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Failed to delete upload" },
      { status: 500 }
    );
  }
}