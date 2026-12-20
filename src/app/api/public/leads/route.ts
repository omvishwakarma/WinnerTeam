import { normalizePhone } from "@/lib/format";
import { fail, ok } from "@/lib/http";
import { dbConnect } from "@/lib/db";
import { Lead } from "@/models/Lead";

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
  const budget = typeof body?.budget === "string" ? body.budget.trim().slice(0, 40) : "";

  if (name.length < 2 || name.length > 80) return fail("Enter your name.");
  if (phone.length < 10 || phone.length > 15) return fail("Enter a valid phone number.");
  if (budget && !/^[\p{L}\p{N} .,\-/₹]+$/u.test(budget)) return fail("Enter the budget in a short line.");

  await dbConnect();

  await Lead.create({
    name,
    phone,
    status: "new",
    interestedProject: null,
    projectLabel: "",
    budget,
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
