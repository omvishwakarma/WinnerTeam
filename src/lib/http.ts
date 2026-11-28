import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import type { SessionUser } from "@/lib/types";

export function ok(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function requireUser(): Promise<
  { user: SessionUser; response: null } | { user: null; response: NextResponse }
> {
  const user = await getCurrentUser();
  if (!user) return { user: null, response: fail("Please sign in again.", 401) };
  return { user, response: null };
}
