import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { loadPeople } from "@/lib/directory";
import { fail, ok, requireUser } from "@/lib/http";
import { normalizePhone } from "@/lib/format";
import { collectSubtree, validateUserPlacement } from "@/lib/tree";
import type { DirectoryPerson, Role } from "@/lib/types";
import { Lead } from "@/models/Lead";
import { User } from "@/models/User";

const roles = new Set<Role>(["admin", "team_leader", "executive"]);

function present(person: DirectoryPerson, people: DirectoryPerson[], leadCounts: Map<string, number>) {
  const manager = people.find((item) => item.id === person.managerId);
  return {
    ...person,
    managerName: manager?.name ?? null,
    reportCount: people.filter((item) => item.managerId === person.id).length,
    leadCount: leadCounts.get(person.id) ?? 0,
  };
}

async function leadCounts() {
  const rows = await Lead.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
    { $match: { assignedTo: { $ne: null } } },
    { $group: { _id: "$assignedTo", count: { $sum: 1 } } },
  ]);
  return new Map(rows.map((row) => [String(row._id), row.count]));
}

function cleanPhone(value: unknown) {
  if (typeof value !== "string" || !value.trim()) return { ok: true as const, phone: "" };
  const phone = normalizePhone(value);
  if (phone.length < 10 || phone.length > 15) {
    return { ok: false as const, error: "Enter a valid phone number." };
  }
  return { ok: true as const, phone };
}

export async function GET() {
  const auth = await requireUser();
  if (!auth.user) return auth.response;
  if (auth.user.role === "executive") return fail("You cannot manage the team list.", 403);

  const people = await loadPeople();
  const counts = await leadCounts();
  const allowed =
    auth.user.role === "admin" ? null : new Set(collectSubtree(auth.user.id, people));
  const rank: Record<Role, number> = { admin: 0, team_leader: 1, executive: 2 };
  const users = people
    .filter((person) => !allowed || allowed.has(person.id))
    .sort((a, b) => rank[a.role] - rank[b.role] || a.name.localeCompare(b.name))
    .map((person) => present(person, people, counts));

  return ok({ users });
}

export async function POST(request: Request) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;
  if (auth.user.role !== "admin") return fail("Only an admin can add people.", 403);

  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const role = body?.role as Role;
  const managerId = typeof body?.managerId === "string" && body.managerId ? body.managerId : null;

  if (name.length < 2 || name.length > 80) return fail("Enter the person's name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Enter a valid email.");
  if (password.length < 8) return fail("Use a password of at least 8 characters.");
  if (!roles.has(role)) return fail("Choose a role.");

  const phoneResult = cleanPhone(body?.phone);
  if (!phoneResult.ok) return fail(phoneResult.error);

  const people = await loadPeople();
  const placement = validateUserPlacement({
    userId: null,
    role,
    managerId: role === "admin" ? null : managerId,
    people,
  });
  if (placement) return fail(placement);
  if (await User.findOne({ email }).lean()) return fail("That email is already in use.");

  const created = await User.create({
    name,
    email,
    passwordHash: await bcrypt.hash(password, 10),
    phone: phoneResult.phone,
    role,
    manager: role === "admin" ? null : managerId,
    active: true,
  });

  const refreshed = await loadPeople();
  const counts = await leadCounts();
  const person = refreshed.find((item) => item.id === String(created._id));
  return ok({ user: person ? present(person, refreshed, counts) : null }, 201);
}
