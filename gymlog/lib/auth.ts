import { createHmac, timingSafeEqual } from "node:crypto";

export const AUTH_COOKIE = "gymlog_session";
export const AUTH_MAX_AGE = 60 * 60 * 24 * 180; // 180 days

/** The cookie value is an HMAC of the password, so changing APP_PASSWORD or AUTH_SECRET logs everyone out. */
export function expectedToken(): string | null {
  const password = process.env.APP_PASSWORD;
  const secret = process.env.AUTH_SECRET;
  if (!password || !secret) return null;
  return createHmac("sha256", secret).update(`gymlog:${password}`).digest("hex");
}

export function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function isValidToken(token: string | undefined | null) {
  const expected = expectedToken();
  return !!expected && !!token && safeEqual(token, expected);
}

export function checkPassword(password: string) {
  const real = process.env.APP_PASSWORD;
  return !!real && safeEqual(password, real);
}
