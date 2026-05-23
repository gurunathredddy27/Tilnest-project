

import { NextResponse } from "next/server";
import { users } from "@/lib/users";
import { signToken } from "@/lib/auth";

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

  return NextResponse.json({
    token,
    role: user.role,
  });
}