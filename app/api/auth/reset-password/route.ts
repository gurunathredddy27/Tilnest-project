import { NextResponse } from "next/server";
import { users } from "@/lib/users";

export async function POST(req: Request) {
  const { token, newPassword } = await req.json();

  if (!token || !newPassword) {
    return NextResponse.json(
      { message: "Token and new password are required" },
      { status: 400 }
    );
  }

  const user = users.find(
    (u) => u.resetToken === token && u.tokenExpiry !== null && u.tokenExpiry > Date.now()
  );

  if (!user) {
    return NextResponse.json(
      { message: "Invalid or expired reset token" },
      { status: 400 }
    );
  }

  // Update password and clear reset fields
  user.password = newPassword;
  user.resetToken = null;
  user.tokenExpiry = null;
  user.loginAttempts = 0;

  return NextResponse.json({ message: "Password reset successful" });
}
