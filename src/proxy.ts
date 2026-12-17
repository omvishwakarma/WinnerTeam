import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { readToken, SESSION_COOKIE } from "@/lib/jwt";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const isLogin = pathname === "/api/auth/login";
  const isPublicForm =
    (pathname === "/api/public/leads" && request.method === "POST") ||
    (pathname === "/api/public/projects" && request.method === "GET");

  let valid = false;
  if (token) {
    try {
      valid = Boolean(await readToken(token));
    } catch {
      valid = false;
    }
  }

  if (pathname.startsWith("/api") && !isLogin && !isPublicForm && !valid) {
    const response = NextResponse.json({ error: "Please sign in again." }, { status: 401 });
    if (token) response.cookies.delete(SESSION_COOKIE);
    return response;
  }

  if ((pathname === "/dashboard" || pathname.startsWith("/dashboard/")) && !valid) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    const response = NextResponse.redirect(url);
    if (token) response.cookies.delete(SESSION_COOKIE);
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/dashboard", "/dashboard/:path*", "/api/:path*"],
};
