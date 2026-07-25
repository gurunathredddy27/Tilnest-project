

import { NextResponse } from "next/server";
import { users } from "@/lib/users";
import { signToken } from "@/lib/auth";
import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI as string;

export async function POST(req: Request) {
  const { email, password } = await req.json();

  const user = users.find((u) => u.email === email);

  // user not found
  if (!user) {
    return NextResponse.json(
      { message: "User not found" },
      { status: 401 }
    );
  }

  // ❌ wrong password
  if (user.password !== password) {
    user.loginAttempts += 1;

    if (user.loginAttempts >= 5) {
      return NextResponse.json(
        { message: "Account locked due to too many attempts" },
        { status: 403 }
      );
    }

    return NextResponse.json(
      { message: "Invalid password" },
      { status: 401 }
    );
  }

  // ✅ reset attempts on success
  user.loginAttempts = 0;

  const token = signToken({
    email: user.email,
    role: user.role,
  });

  let onboardingCompleted = false;
  let orgMappingCompleted = false;

  try {
    if (uri) {
      const client = new MongoClient(uri);
      await client.connect();

      const db = client.db("tilnest");
      const doc = await db.collection("users").findOne({ email });

      if (doc) {
        onboardingCompleted = doc.onboardingCompleted === true;
        orgMappingCompleted = doc.orgMappingCompleted === true;
      }

      await client.close();
    }
  } catch (error) {
    console.error("Failed to fetch onboarding status:", error);
  }

  const response = NextResponse.json({
    role: user.role,
    onboardingCompleted,
    orgMappingCompleted,
  });

  // Set secure httpOnly cookies
  const cookieOptions = [
    `token=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24}`,
    `role=${user.role}; Path=/; SameSite=Lax; Max-Age=${60 * 60 * 24}`,
    `company=default-company; Path=/; SameSite=Lax; Max-Age=${60 * 60 * 24}`,
    `onboardingCompleted=${!!onboardingCompleted}; Path=/; SameSite=Lax; Max-Age=${60 * 60 * 24}`,
    `orgMappingCompleted=${!!orgMappingCompleted}; Path=/; SameSite=Lax; Max-Age=${60 * 60 * 24}`,
  ];

  for (const cookie of cookieOptions) {
    response.headers.append("Set-Cookie", cookie);
  }

  return response;
}
