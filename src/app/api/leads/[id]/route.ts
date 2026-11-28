import mongoose from "mongoose";
import { fail, ok, requireUser } from "@/lib/http";
import {
  assignmentError,
  findVisibleLead,
  isStatus,
  resolveProject,
  serializeLead,
  serializeRemarks,
} from "@/lib/records";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;
  const { id } = await context.params;
  const found = await findVisibleLead(id, auth.user);
  if (!found.ok) return fail(found.error, found.status);
  return ok({
    lead: serializeLead(found.lead, found.context.names),
    remarks: serializeRemarks(found.lead, found.context.names),
  });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;
  const { id } = await context.params;
  const found = await findVisibleLead(id, auth.user);
  if (!found.ok) return fail(found.error, found.status);

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return fail("Nothing to update.");
  const lead = found.lead;

  if (body.status !== undefined) {
    if (!isStatus(body.status)) return fail("Choose a valid status.");
    lead.status = body.status;
  }

  if (typeof body.remark === "string") {
    lead.remark = body.remark.trim().slice(0, 500);
  }

  if (body.projectId !== undefined) {
    const project = await resolveProject(body.projectId);
    if (!project.ok) return fail(project.error);
    lead.interestedProject = project.id;
    lead.projectLabel = project.label;
  }

  if (body.assignedToId !== undefined) {
    if (auth.user.role === "executive") return fail("Executives keep their own calling list.", 403);
    const assigneeId = typeof body.assignedToId === "string" && body.assignedToId ? body.assignedToId : null;
    const assignment = assignmentError(auth.user, assigneeId, found.context.people, found.context.scope);
    if (assignment) return fail(assignment);
    lead.assignedTo = assigneeId ? new mongoose.Types.ObjectId(assigneeId) : null;
  }

  const changed = lead.isModified("status") || lead.isModified("remark");
  if (changed) {
    lead.remarks.push({
      text: lead.remark,
      status: lead.status,
      by: new mongoose.Types.ObjectId(auth.user.id),
      at: new Date(),
    });
    if (lead.remarks.length > 50) {
      lead.remarks.splice(0, lead.remarks.length - 50);
    }
  }

  await lead.save();
  return ok({
    lead: serializeLead(lead, found.context.names),
    remarks: serializeRemarks(lead, found.context.names),
  });
}
