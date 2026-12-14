import { NextResponse } from "next/server";

export const ok = (data: unknown, status = 200) => NextResponse.json(data, { status });
export const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function body(req: Request) {
  try {
    return await req.json();
  } catch {
    return {};
  }
}

export function handle(fn: () => Promise<Response>) {
  return fn().catch((e: unknown) => {
    console.error(e);
    return fail(e instanceof Error ? e.message : "Server error", 500);
  });
}
