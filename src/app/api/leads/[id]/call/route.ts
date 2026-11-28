import mongoose from "mongoose";
import { fail, ok, requireUser } from "@/lib/http";
import { findVisibleLead } from "@/lib/records";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;
  const { id } = await context.params;
  const found = await findVisibleLead(id, auth.user);
  if (!found.ok) return fail(found.error, found.status);

  const lead = found.lead;
  const at = new Date();
  lead.calls.push({ by: new mongoose.Types.ObjectId(auth.user.id), at });
  lead.callCount += 1;
  lead.lastCallAt = at;
  if (lead.calls.length > 100) lead.calls.splice(0, lead.calls.length - 100);
  await lead.save();

  return ok({
    callCount: lead.callCount,
    lastCallAt: at.toISOString(),
  });
}
