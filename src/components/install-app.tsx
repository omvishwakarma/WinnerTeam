"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    ("standalone" in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone))
  );
}

function isIos() {
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
}

function subscribe() {
  return () => undefined;
}

export function InstallApp({ tone = "light" }: { tone?: "light" | "dark" }) {
  const standalone = useSyncExternalStore(subscribe, isStandalone, () => true);
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [hint, setHint] = useState("");

  useEffect(() => {
    function onPrompt(event: Event) {
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
    }

    function onInstalled() {
      setInstalled(true);
    }

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (standalone || installed) return null;

  async function install() {
    if (!promptEvent) {
      setHint(
        isIos()
          ? "On iPhone, tap Share, then Add to Home Screen."
          : "Open the browser menu and choose Install Winner's Team, or use the install icon in the address bar.",
      );
      return;
    }

    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    setPromptEvent(null);
    if (choice.outcome === "accepted") setInstalled(true);
  }

  const buttonClass =
    tone === "dark"
      ? "mt-4 w-full rounded-full bg-white px-3 py-2 text-sm font-medium text-forest"
      : "mt-3 w-full rounded-full border border-line bg-card px-4 py-2.5 text-sm font-medium text-forest";

  return (
    <div>
      <button type="button" onClick={install} className={buttonClass}>
        Install app
      </button>
      {hint ? <p className={`mt-2 text-xs leading-5 ${tone === "dark" ? "text-white/75" : "text-ink/65"}`}>{hint}</p> : null}
    </div>
  );
}
