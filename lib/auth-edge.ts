import { jwtVerify } from "jose";

const SECRET = process.env.JWT_SECRET;

export async function verifyTokenEdge(token: string) {
  if (!SECRET) throw new Error("JWT_SECRET environment variable is required");
  const { payload } = await jwtVerify(token, new TextEncoder().encode(SECRET));
  return payload as { email: string; role: string };
}
