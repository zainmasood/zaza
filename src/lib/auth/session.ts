import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { getCookie, setCookie, deleteCookie } from "@tanstack/react-start/server";
import { JWT_SECRET, JWT_EXPIRES_IN, SESSION_COOKIE } from "./config";

export interface SessionPayload extends JWTPayload {
  userId: string;
  email: string;
}

const secret = new TextEncoder().encode(JWT_SECRET);

export async function createSessionToken(userId: string, email: string): Promise<string> {
  return new SignJWT({ userId, email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(JWT_EXPIRES_IN)
    .sign(secret);
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secret);
    if (!payload.userId || !payload.email) return null;
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export function getSessionTokenFromCookie(): string | undefined {
  return getCookie(SESSION_COOKIE);
}

export function setSessionCookie(token: string) {
  setCookie(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function clearSessionCookie() {
  deleteCookie(SESSION_COOKIE, { path: "/" });
}
