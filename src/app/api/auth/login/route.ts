import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { fail } from "@/lib/http";
import { sessionCookie, signSession, SESSION_COOKIE } from "@/lib/jwt";
import { User } from "@/models/User";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!email || !password) return fail("Enter your email and password.");

  try {
    await dbConnect();
  } catch {
    return fail("Could not reach the database. Allow this computer's IP in MongoDB Atlas, then try again.", 503);
  }

  const user = await User.findOne({ email });
  if (!user || !user.active) return fail("Email or password is incorrect.", 401);
  const match = await bcrypt.compare(password, user.passwordHash);
  if (!match) return fail("Email or password is incorrect.", 401);

  const token = await signSession({
    id: String(user._id),
    role: user.role,
    name: user.name,
    email: user.email,
  });
  const response = NextResponse.json({ ok: true, role: user.role });
  response.cookies.set(SESSION_COOKIE, token, sessionCookie);
  return response;
}
