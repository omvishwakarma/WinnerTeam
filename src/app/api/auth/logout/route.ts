import { NextResponse } from "next/server";
import { sessionCookie, SESSION_COOKIE } from "@/lib/jwt";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, "", { ...sessionCookie, maxAge: 0 });
  return response;
}
