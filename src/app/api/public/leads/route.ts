import mongoose from "mongoose";
import { normalizePhone } from "@/lib/format";
import { fail, ok } from "@/lib/http";
import { dbConnect } from "@/lib/db";
import { Lead } from "@/models/Lead";
import { Project } from "@/models/Project";

const hits = new Map<string, number[]>();

function clientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded ? forwarded.split(",")[0].trim() : "local";
  return ip.slice(0, 64);
}

function blocked(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((time) => now - time < 10 * 60 * 1000);
  if (recent.length >= 8) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  return false;
}

export async function POST(request: Request) {
  if (blocked(clientIp(request))) {
    return fail("Please wait a few minutes before sending another enquiry.", 429);
  }

  const body = await request.json().catch(() => null);
  if (typeof body?.company === "string" && body.company.trim()) return ok({ ok: true });

  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const phone = normalizePhone(typeof body?.phone === "string" ? body.phone : "");
  const email = typeof body?.email === "string" ? body.email.trim().slice(0, 120) : "";
  const location = typeof body?.location === "string" ? body.location.trim().slice(0, 80) : "";
  const budget = typeof body?.budget === "string" ? body.budget.trim().slice(0, 40) : "";
  const projectId = typeof body?.projectId === "string" ? body.projectId : "";

  if (name.length < 2 || name.length > 80) return fail("Enter your name.");
  if (phone.length < 10 || phone.length > 15) return fail("Enter a valid phone number.");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Enter a valid email.");
  if (location && !/^[\p{L}\p{N} .,\-/]+$/u.test(location)) return fail("Enter the location in a short line.");
  if (budget && !/^[\p{L}\p{N} .,\-/₹]+$/u.test(budget)) return fail("Enter the budget in a short line.");

  await dbConnect();

  let interestedProject: mongoose.Types.ObjectId | null = null;
  let projectLabel = "";
  if (projectId) {
    if (!mongoose.isValidObjectId(projectId)) return fail("Choose a project from the list.");
    const project = await Project.findOne({ _id: projectId, status: { $in: ["active", "upcoming"] } })
      .select("name")
      .lean();
    if (!project) return fail("Choose a project from the list.");
    interestedProject = project._id;
    projectLabel = project.name;
  }

  await Lead.create({
    name,
    phone,
    status: "new",
    interestedProject,
    projectLabel,
    budget,
    email,
    location,
    assignedTo: null,
    remark: "",
    remarks: [],
    calls: [],
    callCount: 0,
    source: "form",
    createdBy: null,
  });

  return ok({ ok: true }, 201);
}
