import bcrypt from "bcryptjs";
import { sign, verify } from "hono/jwt";
import type { User } from "../db/schema";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-key-12345";

// Password hashing
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// JWT tokens
export interface JWTPayload {
  sub: number; // user id
  email: string;
  exp: number;
  [key: string]: any; // Index signature for Hono JWT compatibility
}

export async function createToken(user: User): Promise<string> {
  const payload: JWTPayload = {
    sub: user.id,
    email: user.email,
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7, // 7 days
  };
  return sign(payload, JWT_SECRET);
}

export async function verifyToken(token: string): Promise<JWTPayload | null> {
  try {
    const payload = await verify(token, JWT_SECRET);
    return payload as JWTPayload;
  } catch {
    return null;
  }
}

// Email validation
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Password validation
export function isValidPassword(password: string): boolean {
  return password.length >= 8;
}
