import mongoose from "mongoose";
import { escapeRegex, normalizePhone } from "@/lib/format";
import { fail, ok, requireUser } from "@/lib/http";
import {
  assignmentError,
  isStatus,
  leadContext,
  resolveProject,
  scopeMatch,
  serializeLead,
} from "@/lib/records";
import { readLeadImage } from "@/lib/lead-image";
import type { LeadStatus } from "@/lib/types";
import { Lead } from "@/models/Lead";

export async function GET(request: Request) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim() ?? "";
  const status = url.searchParams.get("status") ?? "all";
  const projectId = url.searchParams.get("projectId") ?? "all";
  const assignee = url.searchParams.get("assignee") ?? "all";
  const page = Math.max(1, Number(url.searchParams.get("page") || "1") || 1);
  const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get("pageSize") || "25") || 25));

  const { names, scope } = await leadContext(auth.user);
  const filter: Record<string, unknown> = { ...scopeMatch(scope) };

  if (status !== "all") {
    if (!isStatus(status)) return fail("Choose a valid status.");
    filter.status = status;
  }
  if (projectId !== "all") {
    if (!mongoose.isValidObjectId(projectId)) return ok({ leads: [], total: 0, page, pageSize });
    filter.interestedProject = new mongoose.Types.ObjectId(projectId);
  }
  if (assignee === "unassigned") {
    if (auth.user.role !== "admin") return fail("Only an admin can view unassigned leads.", 403);
    filter.assignedTo = null;
  } else if (assignee !== "all") {
    if (!mongoose.isValidObjectId(assignee)) return ok({ leads: [], total: 0, page, pageSize });
    if (scope && !scope.includes(assignee)) return ok({ leads: [], total: 0, page, pageSize });
    filter.assignedTo = new mongoose.Types.ObjectId(assignee);
  }
  if (q) {
    const pattern = new RegExp(escapeRegex(q), "i");
    filter.$or = [
      { name: pattern },
      { phone: pattern },
      { projectLabel: pattern },
      { remark: pattern },
      { budget: pattern },
      { email: pattern },
      { location: pattern },
    ];
  }

  const total = await Lead.countDocuments(filter);
  const leads = await Lead.find(filter)
    .select("-remarks -calls")
    .sort({ updatedAt: -1 })
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .lean();

  return ok({
    leads: leads.map((lead) => serializeLead(lead, names)),
    total,
    page,
    pageSize,
  });
}

export async function POST(request: Request) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const phone = normalizePhone(typeof body?.phone === "string" ? body.phone : "");
  const remark = typeof body?.remark === "string" ? body.remark.trim().slice(0, 500) : "";

  if (name.length < 2 || name.length > 80) return fail("Enter the lead's name.");
  if (phone.length < 10 || phone.length > 15) return fail("Enter a valid phone number.");

  let status: LeadStatus = "new";
  if (body?.status !== undefined && body.status !== "") {
    if (!isStatus(body.status)) return fail("Choose a valid status.");
    status = body.status;
  }

  const project = await resolveProject(body?.projectId);
  if (!project.ok) return fail(project.error);

  const context = await leadContext(auth.user);
  const requestedAssignee = typeof body?.assignedToId === "string" ? body.assignedToId : null;
  const assigneeId = auth.user.role === "executive" ? auth.user.id : requestedAssignee;
  const assignment = assignmentError(auth.user, assigneeId, context.people, context.scope);
  if (assignment) return fail(assignment);

  const photo = readLeadImage(body?.image);
  if (!photo.ok) return fail(photo.error);

  const created = await Lead.create({
    name,
    phone,
    status,
    interestedProject: project.id,
    projectLabel: project.label,
    assignedTo: assigneeId,
    remark,
    remarks: remark ? [{ text: remark, status, by: auth.user.id, at: new Date() }] : [],
    calls: [],
    callCount: 0,
    source: "capture",
    image: photo.image,
    hasImage: Boolean(photo.image),
    createdBy: auth.user.id,
  });

  return ok({ lead: serializeLead(created, context.names) }, 201);
}
