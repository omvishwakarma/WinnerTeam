export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(url, { ...init, headers });
  const data = (await response.json().catch(() => ({}))) as { error?: string };
  if (response.status === 401 && typeof window !== "undefined" && window.location.pathname !== "/") {
    // Full navigation clears in-memory state once the session cookie is gone.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/");
    throw new Error("Please sign in again.");
  }
  if (!response.ok) throw new Error(data.error || "Something went wrong.");
  return data as T;
}
