const PREFIX = "data:image/jpeg;base64,";
const MAX_LENGTH = 400_000;

export function readLeadImage(value: unknown) {
  if (value === undefined || value === null || value === "") {
    return { ok: true as const, image: "" };
  }
  if (typeof value !== "string" || !value.startsWith(PREFIX)) {
    return { ok: false as const, error: "That photo could not be read." };
  }
  if (value.length > MAX_LENGTH) {
    return { ok: false as const, error: "That photo is too large. Try a smaller one." };
  }
  const body = value.slice(PREFIX.length);
  if (body.length < 32 || !/^[A-Za-z0-9+/]+={0,2}$/.test(body)) {
    return { ok: false as const, error: "That photo could not be read." };
  }
  return { ok: true as const, image: value };
}
