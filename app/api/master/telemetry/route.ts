import { NextResponse } from "next/server";

export async function GET() {
  try {
    return NextResponse.json({
      success: true,
      telemetry: {
        serverLoad: Math.floor(Math.random() * 30) + 20,
        apiCallsPerHour: Math.floor(Math.random() * 2000) + 500,
        aiTokenUsage: (Math.random() * 5 + 1).toFixed(1) + "M",
        baseModelStatus: "Active",
      },
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { success: false, error: "Failed to load telemetry" },
      { status: 500 }
    );
  }
}