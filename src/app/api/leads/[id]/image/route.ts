import { fail, requireUser } from "@/lib/http";
import { findVisibleLead } from "@/lib/records";
import { Lead } from "@/models/Lead";

const prefix = "data:image/jpeg;base64,";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;
  const { id } = await context.params;
  const found = await findVisibleLead(id, auth.user);
  if (!found.ok) return fail(found.error, found.status);

  const stored = await Lead.findById(id).select("+image").lean<{ image?: string }>();
  const image = stored?.image ?? "";
  if (!image.startsWith(prefix)) return fail("No photo on this lead.", 404);

  const bytes = Buffer.from(image.slice(prefix.length), "base64");
  return new Response(bytes, {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "private, max-age=86400",
    },
  });
}
