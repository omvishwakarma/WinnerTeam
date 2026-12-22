import { normalizePhone } from "@/lib/format";
import { fail, ok, requireUser } from "@/lib/http";
import { leadListFilter } from "@/lib/lead-query";
import {
  assignmentError,
  isStatus,
  leadContext,
  resolveProject,
  serializeLead,
} from "@/lib/records";
import { readLeadImage } from "@/lib/lead-image";
import type { LeadStatus } from "@/lib/types";
import { Lead } from "@/models/Lead";

export async function GET(request: Request) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const url = new URL(request.url);
  const page = Math.max(1, Number(url.searchParams.get("page") || "1") || 1);
  const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get("pageSize") || "25") || 25));
  const listed = await leadListFilter(url, auth.user);
  if (!listed.ok) return fail(listed.error, listed.status);
  if (listed.empty) return ok({ leads: [], total: 0, page, pageSize });

  const total = await Lead.countDocuments(listed.filter);
  const leads = await Lead.find(listed.filter)
    .select("-remarks -calls")
    .sort({ updatedAt: -1 })
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .lean();

  return ok({
    leads: leads.map((lead) => serializeLead(lead, listed.names)),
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
