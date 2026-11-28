import mongoose from "mongoose";
import Papa from "papaparse";
import { normalizePhone } from "@/lib/format";
import { fail, ok, requireUser } from "@/lib/http";
import { isStatus } from "@/lib/records";
import type { LeadStatus } from "@/lib/types";
import { Lead } from "@/models/Lead";
import { Project } from "@/models/Project";
import { User } from "@/models/User";

function pick(row: Record<string, string>, keys: string[]) {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

function parseStatus(value: string): LeadStatus | null {
  const key = value.trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (!key) return "new";
  if (key === "notinterested") return "not_interested";
  return isStatus(key) ? key : null;
}

export async function POST(request: Request) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;
  if (auth.user.role !== "admin") return fail("Only an admin can upload leads.", 403);

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return fail("Choose a CSV file.");
  if (file.size > 2_000_000) return fail("That file is larger than 2 MB. Split it and upload again.");

  const text = await file.text();
  const parsed = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (header) => header.trim().toLowerCase().replace(/\s+/g, "_"),
  });

  const rows = parsed.data.filter((row) => Object.values(row).some((value) => String(value || "").trim()));
  if (!rows.length) return fail("The CSV has no data rows. Use the template headers.");
  if (rows.length > 5000) return fail("Upload 5,000 rows at a time.");

  const projects = await Project.find().select("name").lean();
  const projectByName = new Map(projects.map((project) => [project.name.trim().toLowerCase(), project]));
  const executives = await User.find({ role: "executive" }).select("email active").lean();
  const executiveByEmail = new Map(executives.map((person) => [person.email, person]));

  const failed: { row: number; message: string }[] = [];
  const docs: Record<string, unknown>[] = [];

  rows.forEach((row, index) => {
    const rowNumber = index + 2;
    const name = pick(row, ["name"]);
    const phone = normalizePhone(pick(row, ["number", "phone", "mobile"]));
    const statusText = pick(row, ["status"]);
    const projectName = pick(row, ["interested_project", "project", "interestedproject"]);
    const email = pick(row, ["assigned_email", "executive_email", "assignee_email"]).toLowerCase();
    const remark = pick(row, ["remark", "remarks"]).slice(0, 500);
    const status = parseStatus(statusText);

    if (name.length < 2) {
      failed.push({ row: rowNumber, message: "Name is missing." });
      return;
    }
    if (phone.length < 10 || phone.length > 15) {
      failed.push({ row: rowNumber, message: "Phone number is invalid." });
      return;
    }
    if (!status) {
      failed.push({ row: rowNumber, message: "Status must be new, interested, not interested, or visited." });
      return;
    }

    let assignedTo: mongoose.Types.ObjectId | null = null;
    if (email) {
      const executive = executiveByEmail.get(email);
      if (!executive || !executive.active) {
        failed.push({ row: rowNumber, message: `No active executive with email ${email}.` });
        return;
      }
      assignedTo = executive._id;
    }

    const project = projectName ? projectByName.get(projectName.toLowerCase()) : undefined;
    docs.push({
      name: name.slice(0, 80),
      phone,
      status,
      interestedProject: project?._id ?? null,
      projectLabel: project?.name || projectName,
      assignedTo,
      remark,
      remarks: remark ? [{ text: remark, status, by: auth.user.id, at: new Date() }] : [],
      calls: [],
      callCount: 0,
      source: "bulk",
      createdBy: auth.user.id,
    });
  });

  if (docs.length) await Lead.insertMany(docs);

  return ok({
    created: docs.length,
    failedCount: failed.length,
    failed: failed.slice(0, 40),
  });
}
