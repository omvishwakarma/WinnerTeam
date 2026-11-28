const DAY_KEY = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const CLOCK = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  hour: "numeric",
  minute: "2-digit",
});

export function kolkataDay(date = new Date()) {
  return DAY_KEY.format(date);
}

export function isDayKey(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
}

export function formatClock(iso: string | null) {
  if (!iso) return "—";
  return CLOCK.format(new Date(iso));
}

const DAY_LABEL = new Intl.DateTimeFormat("en-IN", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function formatDay(day: string) {
  const [year, month, date] = day.split("-").map(Number);
  return DAY_LABEL.format(new Date(Date.UTC(year, month - 1, date)));
}
