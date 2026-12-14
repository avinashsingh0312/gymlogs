import { NextResponse } from "next/server";
import { AUTH_COOKIE, AUTH_MAX_AGE, checkPassword, expectedToken } from "@/lib/auth";
import { body } from "@/lib/api";

export async function POST(req: Request) {
  const token = expectedToken();
  if (!token) return NextResponse.json({ error: "APP_PASSWORD and AUTH_SECRET must be set in your environment variables." }, { status: 500 });
  const { password } = await body(req);
  if (typeof password !== "string" || !checkPassword(password)) {
    await new Promise((r) => setTimeout(r, 600)); // slow down guessing
    return NextResponse.json({ error: "Wrong password" }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(AUTH_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: AUTH_MAX_AGE,
  });
  return res;
}
