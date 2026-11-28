import { fail, ok, requireUser } from "@/lib/http";
import { deliverPush, isGonePush, pushPublicKey } from "@/lib/push";
import type { Role } from "@/lib/types";
import { DevicePush } from "@/models/DevicePush";
import { User } from "@/models/User";

const audiences = new Set(["all", "admin", "team_leader", "executive", "person"]);

export async function GET() {
  const auth = await requireUser();
  if (!auth.user) return auth.response;
  if (auth.user.role !== "admin") return fail("Only an admin can send notifications.", 403);

  const devices = await DevicePush.find().select("user").lean();
  const users = await User.find({
    _id: { $in: devices.map((device) => device.user) },
    active: true,
  })
    .select("role")
    .lean();
  const byRole: Record<Role, number> = { admin: 0, team_leader: 0, executive: 0 };
  for (const user of users) {
    const role = user.role as Role;
    byRole[role] += 1;
  }
  return ok({ devices: devices.length, people: users.length, byRole });
}

export async function POST(request: Request) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;
  if (auth.user.role !== "admin") return fail("Only an admin can send notifications.", 403);
  if (!pushPublicKey()) return fail("Push notifications are not configured yet.", 503);

  const body = await request.json().catch(() => null);
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  const audience = typeof body?.audience === "string" ? body.audience : "";
  const userId = typeof body?.userId === "string" ? body.userId : "";

  if (title.length < 2 || title.length > 80) return fail("Enter a title up to 80 characters.");
  if (message.length < 2 || message.length > 240) return fail("Enter a message up to 240 characters.");
  if (!audiences.has(audience)) return fail("Choose who should receive this.");
  if (audience === "person" && !userId) return fail("Choose a person.");

  const devices = await DevicePush.find().lean();
  const users = await User.find({
    _id: { $in: devices.map((device) => device.user) },
    active: true,
  })
    .select("role")
    .lean();
  const allowed = new Set(
    users
      .filter((user) => {
        if (audience === "all") return true;
        if (audience === "person") return String(user._id) === userId;
        return user.role === audience;
      })
      .map((user) => String(user._id)),
  );

  const targets = devices.filter((device) => allowed.has(String(device.user)));
  let sent = 0;
  let failed = 0;
  const stale: string[] = [];

  await Promise.all(
    targets.map(async (device) => {
      try {
        await deliverPush(
          { endpoint: device.endpoint, keys: { p256dh: device.p256dh, auth: device.auth } },
          { title, body: message, url: "/dashboard" },
        );
        sent += 1;
      } catch (error) {
        if (isGonePush(error)) stale.push(String(device._id));
        else failed += 1;
      }
    }),
  );

  if (stale.length) await DevicePush.deleteMany({ _id: { $in: stale } });
  return ok({ sent, failed, removed: stale.length, targeted: targets.length });
}
