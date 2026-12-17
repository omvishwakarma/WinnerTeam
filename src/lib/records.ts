import mongoose from "mongoose";
import { loadPeople, toObjectIds, visibleIds } from "@/lib/directory";
import type { LeadSource, LeadStatus, SessionUser } from "@/lib/types";
import type { DirectoryPerson, LeadRow, RemarkEntry } from "@/lib/types";
import { Lead, type ILead } from "@/models/Lead";
import { Project } from "@/models/Project";

const statuses = new Set<LeadStatus>(["new", "interested", "not_interested", "visited"]);

export function isStatus(value: unknown): value is LeadStatus {
  return typeof value === "string" && statuses.has(value as LeadStatus);
}

export async function leadContext(user: SessionUser) {
  const people = await loadPeople();
  const scope = visibleIds(user, people);
  const names = new Map(people.map((person) => [person.id, person.name]));
  return { people, scope, names };
}

export function scopeMatch(scope: string[] | null) {
  if (!scope) return {};
  return { assignedTo: { $in: toObjectIds(scope) } };
}

export function canSeeLead(assignedTo: string | null, scope: string[] | null, isAdmin: boolean) {
  if (isAdmin) return true;
  if (!assignedTo || !scope) return false;
  return scope.includes(assignedTo);
}

export function assignmentError(
  user: SessionUser,
  assigneeId: string | null,
  people: DirectoryPerson[],
  scope: string[] | null,
) {
  if (!assigneeId) {
    return user.role === "admin" ? null : "Choose an executive for this lead.";
  }
  if (!mongoose.isValidObjectId(assigneeId)) return "Choose an executive for this lead.";
  const person = people.find((item) => item.id === assigneeId);
  if (!person || !person.active || person.role !== "executive") {
    return "Assign the lead to an active executive.";
  }
  if (user.role !== "admin" && scope && !scope.includes(person.id)) {
    return "That executive is outside your team.";
  }
  return null;
}

export async function resolveProject(projectId: unknown) {
  if (projectId === null || projectId === undefined || projectId === "") {
    return { ok: true as const, id: null as mongoose.Types.ObjectId | null, label: "" };
  }
  if (typeof projectId !== "string" || !mongoose.isValidObjectId(projectId)) {
    return { ok: false as const, error: "Choose a valid project." };
  }
  const project = await Project.findById(projectId).select("name").lean();
  if (!project) return { ok: false as const, error: "That project was not found." };
  return { ok: true as const, id: project._id, label: project.name };
}

type LeadLike = Pick<
  ILead,
  | "name"
  | "phone"
  | "status"
  | "remark"
  | "projectLabel"
  | "budget"
  | "email"
  | "location"
  | "callCount"
  | "source"
  | "updatedAt"
> & {
  hasImage?: boolean;
  _id: mongoose.Types.ObjectId;
  interestedProject?: mongoose.Types.ObjectId | null;
  assignedTo?: mongoose.Types.ObjectId | null;
  lastCallAt?: Date | null;
  remarks?: ILead["remarks"];
};

export function serializeLead(lead: LeadLike, names: Map<string, string>): LeadRow {
  const assignedToId = lead.assignedTo ? String(lead.assignedTo) : null;
  return {
    id: String(lead._id),
    name: lead.name,
    phone: lead.phone,
    status: lead.status,
    remark: lead.remark || "",
    projectId: lead.interestedProject ? String(lead.interestedProject) : null,
    projectLabel: lead.projectLabel || "",
    budget: lead.budget || "",
    email: lead.email || "",
    location: lead.location || "",
    assignedToId,
    assignedToName: assignedToId ? names.get(assignedToId) || "Former user" : "Unassigned",
    callCount: lead.callCount || 0,
    lastCallAt: lead.lastCallAt ? new Date(lead.lastCallAt).toISOString() : null,
    source: lead.source as LeadSource,
    hasImage: Boolean(lead.hasImage),
    updatedAt: new Date(lead.updatedAt).toISOString(),
  };
}

export function serializeRemarks(lead: { remarks?: ILead["remarks"] }, names: Map<string, string>): RemarkEntry[] {
  return (lead.remarks ?? [])
    .map((entry) => ({
      text: entry.text || "",
      status: entry.status,
      at: new Date(entry.at).toISOString(),
      byName: names.get(String(entry.by)) || "Someone",
    }))
    .reverse();
}

export async function findVisibleLead(id: string, user: SessionUser) {
  if (!mongoose.isValidObjectId(id)) {
    return { ok: false as const, error: "Lead not found.", status: 404 as const };
  }
  const lead = await Lead.findById(id);
  if (!lead) return { ok: false as const, error: "Lead not found.", status: 404 as const };
  const context = await leadContext(user);
  const assignedTo = lead.assignedTo ? String(lead.assignedTo) : null;
  if (!canSeeLead(assignedTo, context.scope, user.role === "admin")) {
    return { ok: false as const, error: "Lead not found.", status: 404 as const };
  }
  return { ok: true as const, lead, context };
}
