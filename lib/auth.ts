import jwt from "jsonwebtoken";

const SECRET = process.env.JWT_SECRET;

export function signToken(payload: { email: string; role: string }) {
  if (!SECRET) throw new Error("JWT_SECRET environment variable is required");
  return jwt.sign(payload, SECRET, { expiresIn: "1d" });
}

export function verifyToken(token: string) {
  if (!SECRET) throw new Error("JWT_SECRET environment variable is required");
  return jwt.verify(token, SECRET);
}
