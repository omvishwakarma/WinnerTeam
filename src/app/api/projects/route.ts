import { fail, ok, requireUser } from "@/lib/http";
import { serializeProject } from "@/lib/projects";
import type { ProjectStatus, ProjectType } from "@/lib/types";
import { Project } from "@/models/Project";

const types = new Set<ProjectType>(["apartment", "villa", "plot", "commercial"]);
const statuses = new Set<ProjectStatus>(["active", "upcoming", "sold_out"]);

function readProject(body: Record<string, unknown>) {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const location = typeof body.location === "string" ? body.location.trim() : "";
  const city = typeof body.city === "string" ? body.city.trim() : "";
  const type = body.type as ProjectType;
  const status = (body.status as ProjectStatus) || "active";
  const description = typeof body.description === "string" ? body.description.trim().slice(0, 400) : "";
  const priceFrom = Number(body.priceFrom);

  if (name.length < 2 || name.length > 80) return { ok: false as const, error: "Enter the project name." };
  if (location.length < 2 || location.length > 120) return { ok: false as const, error: "Enter the location." };
  if (city.length < 2 || city.length > 60) return { ok: false as const, error: "Enter the city." };
  if (!types.has(type)) return { ok: false as const, error: "Choose a project type." };
  if (!statuses.has(status)) return { ok: false as const, error: "Choose a project status." };
  if (!Number.isFinite(priceFrom) || priceFrom < 0) return { ok: false as const, error: "Enter a starting price." };

  return { ok: true as const, name, location, city, type, status, description, priceFrom };
}

export async function GET() {
  const auth = await requireUser();
  if (!auth.user) return auth.response;
  const projects = await Project.find().sort({ name: 1 }).lean();
  return ok({ projects: projects.map(serializeProject) });
}

export async function POST(request: Request) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;
  if (auth.user.role !== "admin") return fail("Only an admin can add projects.", 403);

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return fail("Enter the project details.");
  const parsed = readProject(body as Record<string, unknown>);
  if (!parsed.ok) return fail(parsed.error);

  const created = await Project.create({
    name: parsed.name,
    location: parsed.location,
    city: parsed.city,
    type: parsed.type,
    priceFrom: parsed.priceFrom,
    status: parsed.status,
    description: parsed.description,
    createdBy: auth.user.id,
  });
  return ok({ project: serializeProject(created) }, 201);
}
