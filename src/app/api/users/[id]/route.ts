import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { loadPeople } from "@/lib/directory";
import { fail, ok, requireUser } from "@/lib/http";
import { normalizePhone } from "@/lib/format";
import { validateUserPlacement } from "@/lib/tree";
import type { Role } from "@/lib/types";
import { User } from "@/models/User";

const roles = new Set<Role>(["admin", "team_leader", "executive"]);

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;
  if (auth.user.role !== "admin") return fail("Only an admin can edit people.", 403);

  const { id } = await context.params;
  if (!mongoose.isValidObjectId(id)) return fail("Person not found.", 404);
  const existing = await User.findById(id);
  if (!existing) return fail("Person not found.", 404);

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return fail("Nothing to update.");

  if (typeof body.name === "string") {
    const name = body.name.trim();
    if (name.length < 2 || name.length > 80) return fail("Enter the person's name.");
    existing.name = name;
  }

  if (typeof body.email === "string") {
    const email = body.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Enter a valid email.");
    const clash = await User.findOne({ email, _id: { $ne: existing._id } }).lean();
    if (clash) return fail("That email is already in use.");
    existing.email = email;
  }

  if (typeof body.phone === "string") {
    if (!body.phone.trim()) {
      existing.phone = "";
    } else {
      const phone = normalizePhone(body.phone);
      if (phone.length < 10 || phone.length > 15) return fail("Enter a valid phone number.");
      existing.phone = phone;
    }
  }

  if (typeof body.password === "string" && body.password.length > 0) {
    if (body.password.length < 8) return fail("Use a password of at least 8 characters.");
    existing.passwordHash = await bcrypt.hash(body.password, 10);
  }

  const nextRole: Role = roles.has(body.role) ? body.role : existing.role;
  const requestedManager =
    body.managerId === undefined
      ? existing.manager
        ? String(existing.manager)
        : null
      : typeof body.managerId === "string" && body.managerId
        ? body.managerId
        : null;
  const nextManager = nextRole === "admin" ? null : requestedManager;
  const nextActive = typeof body.active === "boolean" ? body.active : existing.active;

  if (String(existing._id) === auth.user.id && nextActive === false) {
    return fail("You can't deactivate your own account.");
  }

  if (existing.role === "admin" && existing.active && (nextRole !== "admin" || !nextActive)) {
    const others = await User.countDocuments({
      role: "admin",
      active: true,
      _id: { $ne: existing._id },
    });
    if (others === 0) return fail("Keep at least one active admin.");
  }

  const people = await loadPeople();
  const placement = validateUserPlacement({
    userId: String(existing._id),
    role: nextRole,
    managerId: nextManager,
    people,
  });
  if (placement) return fail(placement);

  existing.role = nextRole;
  existing.manager = nextManager ? new mongoose.Types.ObjectId(nextManager) : null;
  existing.active = nextActive;
  await existing.save();

  return ok({ ok: true });
}
