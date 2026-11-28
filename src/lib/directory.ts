import mongoose from "mongoose";
import { dbConnect } from "@/lib/db";
import { collectSubtree } from "@/lib/tree";
import type { DirectoryPerson, SessionUser } from "@/lib/types";
import { User } from "@/models/User";

export async function loadPeople(): Promise<DirectoryPerson[]> {
  await dbConnect();
  const users = await User.find()
    .select("name email phone role manager active")
    .sort({ name: 1 })
    .lean();

  return users.map((user) => ({
    id: String(user._id),
    name: user.name,
    email: user.email,
    phone: user.phone || "",
    role: user.role,
    managerId: user.manager ? String(user.manager) : null,
    active: user.active,
  }));
}

export function visibleIds(user: SessionUser, people: DirectoryPerson[]) {
  if (user.role === "admin") return null;
  return collectSubtree(user.id, people);
}

export function inScope(id: string | null, scope: string[] | null) {
  if (!id) return false;
  if (!scope) return true;
  return scope.includes(id);
}

export function toObjectIds(ids: string[]) {
  return ids.map((id) => new mongoose.Types.ObjectId(id));
}
