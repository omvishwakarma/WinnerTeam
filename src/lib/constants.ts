import type { LeadStatus, ProjectStatus, ProjectType, Role, TaskStatus } from "@/lib/types";

export const ROLES: { id: Role; label: string }[] = [
  { id: "admin", label: "Admin" },
  { id: "team_leader", label: "Team leader" },
  { id: "executive", label: "Executive" },
];

export const STATUSES: { id: LeadStatus; label: string }[] = [
  { id: "new", label: "New" },
  { id: "interested", label: "Interested" },
  { id: "not_interested", label: "Not interested" },
  { id: "visited", label: "Visited" },
];

export const CALL_OUTCOMES: { id: Exclude<LeadStatus, "new">; label: string }[] = [
  { id: "interested", label: "Interested" },
  { id: "not_interested", label: "Not interested" },
  { id: "visited", label: "Visited" },
];

export const PROJECT_STATUSES: { id: ProjectStatus; label: string }[] = [
  { id: "active", label: "Active" },
  { id: "upcoming", label: "Upcoming" },
  { id: "sold_out", label: "Sold out" },
];

export const PROJECT_TYPES: { id: ProjectType; label: string }[] = [
  { id: "apartment", label: "Apartment" },
  { id: "villa", label: "Villa" },
  { id: "plot", label: "Plot" },
  { id: "commercial", label: "Commercial" },
];

export const TASK_STATUSES: { id: TaskStatus; label: string }[] = [
  { id: "open", label: "To do" },
  { id: "in_progress", label: "In progress" },
  { id: "done", label: "Done" },
];

export function roleLabel(role: Role) {
  return ROLES.find((item) => item.id === role)?.label ?? role;
}

export function statusLabel(status: string) {
  return STATUSES.find((item) => item.id === status)?.label ?? status;
}

export function projectStatusLabel(status: string) {
  return PROJECT_STATUSES.find((item) => item.id === status)?.label ?? status;
}

export function projectTypeLabel(type: string) {
  return PROJECT_TYPES.find((item) => item.id === type)?.label ?? type;
}

export function taskStatusLabel(status: string) {
  return TASK_STATUSES.find((item) => item.id === status)?.label ?? status;
}
