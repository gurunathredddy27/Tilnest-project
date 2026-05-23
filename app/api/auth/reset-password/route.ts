import { NextResponse } from "next/server";
import { users } from "@/lib/users";
import { generateResetToken } from "@/lib/tokens";
import { sendResetEmail } from "@/lib/email";

export async function POST(req: Request) {
  const { email } = await req.json();

  const user = users.find((u) => u.email === email);

  if (!user) {
    return NextResponse.json({ message: "User not found" }, { status: 404 });
  }

  const token = generateResetToken();

  user.resetToken = token;
  user.tokenExpiry = Date.now() + 1000 * 60 * 15; // 15 min

  const resetLink = `http://localhost:3000/reset-password?token=${token}`;

  await sendResetEmail(email, resetLink);

  return NextResponse.json({ message: "Reset email sent" });
}