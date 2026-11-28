import { fail, ok, requireUser } from "@/lib/http";
import { pushPublicKey } from "@/lib/push";
import { DevicePush } from "@/models/DevicePush";

export async function GET() {
  const auth = await requireUser();
  if (!auth.user) return auth.response;
  const publicKey = pushPublicKey();
  if (!publicKey) return fail("Push notifications are not configured yet.", 503);
  const subscribed = Boolean(await DevicePush.exists({ user: auth.user.id }));
  return ok({ publicKey, subscribed });
}
