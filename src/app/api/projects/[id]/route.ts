import mongoose from "mongoose";
import { fail, ok, requireUser } from "@/lib/http";
import { Lead } from "@/models/Lead";
import { Project } from "@/models/Project";
import { serializeProject } from "@/lib/projects";
import type { ProjectStatus, ProjectType } from "@/lib/types";

const types = new Set<ProjectType>(["apartment", "villa", "plot", "commercial"]);
const statuses = new Set<ProjectStatus>(["active", "upcoming", "sold_out"]);

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;
  if (auth.user.role !== "admin") return fail("Only an admin can edit projects.", 403);

  const { id } = await context.params;
  if (!mongoose.isValidObjectId(id)) return fail("Project not found.", 404);
  const project = await Project.findById(id);
  if (!project) return fail("Project not found.", 404);

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return fail("Nothing to update.");
  const record = body as Record<string, unknown>;

  if (typeof record.name === "string") {
    const name = record.name.trim();
    if (name.length < 2 || name.length > 80) return fail("Enter the project name.");
    project.name = name;
  }
  if (typeof record.location === "string") {
    const location = record.location.trim();
    if (location.length < 2 || location.length > 120) return fail("Enter the location.");
    project.location = location;
  }
  if (typeof record.city === "string") {
    const city = record.city.trim();
    if (city.length < 2 || city.length > 60) return fail("Enter the city.");
    project.city = city;
  }
  if (record.type !== undefined) {
    if (!types.has(record.type as ProjectType)) return fail("Choose a project type.");
    project.type = record.type as ProjectType;
  }
  if (record.status !== undefined) {
    if (!statuses.has(record.status as ProjectStatus)) return fail("Choose a project status.");
    project.status = record.status as ProjectStatus;
  }
  if (typeof record.description === "string") {
    project.description = record.description.trim().slice(0, 400);
  }
  if (record.priceFrom !== undefined) {
    const priceFrom = Number(record.priceFrom);
    if (!Number.isFinite(priceFrom) || priceFrom < 0) return fail("Enter a starting price.");
    project.priceFrom = priceFrom;
  }

  await project.save();
  if (typeof record.name === "string") {
    await Lead.updateMany({ interestedProject: project._id }, { projectLabel: project.name });
  }
  return ok({ project: serializeProject(project) });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;
  if (auth.user.role !== "admin") return fail("Only an admin can remove projects.", 403);

  const { id } = await context.params;
  if (!mongoose.isValidObjectId(id)) return fail("Project not found.", 404);
  const used = await Lead.countDocuments({ interestedProject: id });
  if (used > 0) {
    return fail("This project is already on leads. Mark it sold out instead of deleting it.");
  }
  const result = await Project.deleteOne({ _id: id });
  if (!result.deletedCount) return fail("Project not found.", 404);
  return ok({ ok: true });
}
