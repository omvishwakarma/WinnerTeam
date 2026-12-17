export type Role = "admin" | "team_leader" | "executive";
export type LeadStatus = "new" | "interested" | "not_interested" | "visited";
export type ProjectStatus = "active" | "upcoming" | "sold_out";
export type ProjectType = "apartment" | "villa" | "plot" | "commercial";
export type LeadSource = "capture" | "bulk" | "form";
export type TaskStatus = "open" | "in_progress" | "done";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  managerId: string | null;
};

export type DirectoryPerson = SessionUser & {
  active: boolean;
};

export type LeadRow = {
  id: string;
  name: string;
  phone: string;
  status: LeadStatus;
  remark: string;
  projectId: string | null;
  projectLabel: string;
  budget: string;
  email: string;
  location: string;
  assignedToId: string | null;
  assignedToName: string;
  callCount: number;
  lastCallAt: string | null;
  source: LeadSource;
  hasImage: boolean;
  updatedAt: string;
};

export type RemarkEntry = {
  text: string;
  status: LeadStatus;
  at: string;
  byName: string;
};

export type ProjectRow = {
  id: string;
  name: string;
  location: string;
  city: string;
  type: ProjectType;
  priceFrom: number;
  status: ProjectStatus;
  description: string;
};

export type TreeNode = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  active: boolean;
  leadCount: number;
  children: TreeNode[];
};
