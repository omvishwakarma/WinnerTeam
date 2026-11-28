import { sendNotification, setVapidDetails, WebPushError } from "web-push";

let configured = false;

export function pushPublicKey() {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) return null;
  if (!configured) {
    setVapidDetails(process.env.VAPID_SUBJECT || "mailto:admin@leadon.app", publicKey, privateKey);
    configured = true;
  }
  return publicKey;
}

export async function deliverPush(
  subscription: { endpoint: string; keys: { p256dh: string; auth: string } },
  payload: { title: string; body: string; url: string },
) {
  if (!pushPublicKey()) throw new Error("Push is not configured.");
  await sendNotification(subscription, JSON.stringify(payload), { TTL: 60 * 60 });
}

export function isGonePush(error: unknown) {
  return error instanceof WebPushError && (error.statusCode === 404 || error.statusCode === 410);
}
