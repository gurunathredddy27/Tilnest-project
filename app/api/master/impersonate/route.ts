import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.NEXTAUTH_SECRET || "impersonation-secret";

export async function POST(req: Request) {
  try {
    const { tenantId, organization, email } = await req.json();

    if (!tenantId || !organization) {
      return NextResponse.json(
        { success: false, error: "tenantId and organization are required" },
        { status: 400 }
      );
    }

    const token = jwt.sign(
      {
        type: "impersonation",
        tenantId,
        organization,
        email: email || "",
        iat: Math.floor(Date.now() / 1000),
      },
      JWT_SECRET,
      { expiresIn: "1h" }
    );

    return NextResponse.json({
      success: true,
      token,
    });
  } catch (error) {
    console.error("Impersonation token error:", error);

    return NextResponse.json(
      { success: false, error: "Failed to generate impersonation token" },
      { status: 500 }
    );
  }
}
