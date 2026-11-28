import { fail, ok, requireUser } from "@/lib/http";
import { pushPublicKey } from "@/lib/push";
import { DevicePush } from "@/models/DevicePush";

function readSubscription(body: unknown):
  | { ok: false; error: string }
  | { ok: true; endpoint: string; p256dh: string; auth: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "Missing subscription." };
  const record = body as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  const endpoint = typeof record.endpoint === "string" ? record.endpoint.trim() : "";
  const p256dh = typeof record.keys?.p256dh === "string" ? record.keys.p256dh : "";
  const authKey = typeof record.keys?.auth === "string" ? record.keys.auth : "";
  if (!endpoint.startsWith("https://") || endpoint.length > 1000) {
    return { ok: false, error: "That push endpoint is not valid." };
  }
  if (!p256dh || p256dh.length > 200 || !authKey || authKey.length > 200) {
    return { ok: false, error: "That push subscription is not valid." };
  }
  return { ok: true, endpoint, p256dh, auth: authKey };
}

export async function POST(request: Request) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;
  if (!pushPublicKey()) return fail("Push notifications are not configured yet.", 503);

  const parsed = readSubscription(await request.json().catch(() => null));
  if (!parsed.ok) return fail(parsed.error);

  await DevicePush.findOneAndUpdate(
    { endpoint: parsed.endpoint },
    { user: auth.user.id, endpoint: parsed.endpoint, p256dh: parsed.p256dh, auth: parsed.auth },
    { upsert: true, setDefaultsOnInsert: true },
  );
  return ok({ subscribed: true });
}

export async function DELETE(request: Request) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;
  const body = await request.json().catch(() => null);
  const endpoint = typeof body?.endpoint === "string" ? body.endpoint : "";
  if (endpoint) {
    await DevicePush.deleteOne({ endpoint, user: auth.user.id });
  } else {
    await DevicePush.deleteMany({ user: auth.user.id });
  }
  return ok({ subscribed: false });
}
