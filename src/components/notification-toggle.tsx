"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client-api";

type Status = "off" | "on" | "denied" | "unsupported";

function urlBase64ToUint8Array(value: string) {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let index = 0; index < raw.length; index += 1) output[index] = raw.charCodeAt(index);
  return output;
}

export function NotificationToggle({ tone = "dark" }: { tone?: "light" | "dark" }) {
  const [status, setStatus] = useState<Status | null>(null);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
      return;
    }
    let cancel = false;
    navigator.serviceWorker.ready
      .then((registration) => registration.pushManager.getSubscription())
      .then((subscription) => {
        if (cancel) return;
        if (Notification.permission === "denied") setStatus("denied");
        else setStatus(subscription ? "on" : "off");
      })
      .catch(() => {
        if (!cancel) setStatus("unsupported");
      });
    return () => {
      cancel = true;
    };
  }, []);

  if (!status || status === "unsupported") return null;

  async function enable() {
    setPending(true);
    setMessage("");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus("denied");
        setMessage("Notifications stay off until this browser allows them.");
        return;
      }
      const { publicKey } = await api<{ publicKey: string }>("/api/push");
      const registration = await navigator.serviceWorker.ready;
      const existing = await registration.pushManager.getSubscription();
      const subscription =
        existing ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        }));
      await api("/api/push/subscribe", { method: "POST", body: JSON.stringify(subscription.toJSON()) });
      setStatus("on");
      setMessage("This device will receive alerts.");
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : "Could not turn notifications on.");
    } finally {
      setPending(false);
    }
  }

  async function disable() {
    setPending(true);
    setMessage("");
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      const endpoint = subscription?.endpoint;
      await subscription?.unsubscribe();
      await api("/api/push/subscribe", {
        method: "DELETE",
        body: JSON.stringify(endpoint ? { endpoint } : {}),
      });
      setStatus("off");
      setMessage("Notifications are off on this device.");
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : "Could not turn notifications off.");
    } finally {
      setPending(false);
    }
  }

  const buttonClass =
    tone === "dark"
      ? "mt-3 w-full rounded-full border border-white/30 px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
      : "rounded-full border border-line bg-card px-4 py-2.5 text-sm font-medium text-forest disabled:opacity-60";

  return (
    <div>
      <button
        type="button"
        disabled={pending || status === "denied"}
        onClick={status === "on" ? disable : enable}
        className={buttonClass}
      >
        {status === "on" ? "Turn off notifications" : "Allow notifications"}
      </button>
      {status === "denied" ? (
        <p className={`mt-2 text-xs leading-5 ${tone === "dark" ? "text-white/75" : "text-ink/65"}`}>
          Notifications are blocked. Allow them for this site in the browser settings, then reload.
        </p>
      ) : null}
      {message ? (
        <p className={`mt-2 text-xs leading-5 ${tone === "dark" ? "text-white/75" : "text-ink/65"}`}>{message}</p>
      ) : null}
    </div>
  );
}
