import type { DirectoryPerson, Role, TreeNode } from "@/lib/types";

export function collectSubtree(
  rootId: string,
  people: { id: string; managerId: string | null }[],
) {
  const children = new Map<string, string[]>();
  for (const person of people) {
    if (!person.managerId) continue;
    const list = children.get(person.managerId) ?? [];
    list.push(person.id);
    children.set(person.managerId, list);
  }

  const out: string[] = [];
  const stack = [rootId];
  const seen = new Set<string>();
  while (stack.length) {
    const id = stack.pop();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
    for (const child of children.get(id) ?? []) stack.push(child);
  }
  return out;
}

export function managerCreatesCycle(
  userId: string,
  managerId: string,
  people: { id: string; managerId: string | null }[],
) {
  const parent = new Map(people.map((person) => [person.id, person.managerId]));
  let current: string | null = managerId;
  const seen = new Set<string>();
  while (current) {
    if (current === userId) return true;
    if (seen.has(current)) return true;
    seen.add(current);
    current = parent.get(current) ?? null;
  }
  return false;
}

export function validateUserPlacement(input: {
  userId: string | null;
  role: Role;
  managerId: string | null;
  people: DirectoryPerson[];
}) {
  const { userId, role, managerId, people } = input;
  if (role === "admin") {
    if (managerId) return "An admin does not report to anyone.";
    return null;
  }
  if (!managerId) return "Choose who this person reports to.";
  const manager = people.find((person) => person.id === managerId);
  if (!manager || !manager.active) return "Choose an active manager.";
  if (userId && managerId === userId) return "A person cannot report to themselves.";
  if (userId && managerCreatesCycle(userId, managerId, people)) {
    return "That manager is already below this person in the team.";
  }
  if (role === "executive" && manager.role !== "team_leader") {
    return "An executive reports to a team leader.";
  }
  if (role === "team_leader" && manager.role === "executive") {
    return "A team leader reports to an admin or another team leader.";
  }
  if (userId && role === "executive") {
    const reports = people.some((person) => person.managerId === userId && person.active);
    if (reports) return "Move this person's team before changing them to an executive.";
  }
  return null;
}

function roleRank(role: Role) {
  if (role === "admin") return 0;
  if (role === "team_leader") return 1;
  return 2;
}

export function adminRoots(people: DirectoryPerson[]) {
  const ids = new Set(people.map((person) => person.id));
  return people
    .filter((person) => !person.managerId || !ids.has(person.managerId))
    .map((person) => person.id);
}

export function buildTree(
  people: DirectoryPerson[],
  leadCounts: Map<string, number>,
  rootIds: string[],
): TreeNode[] {
  const byId = new Map(people.map((person) => [person.id, person]));
  const children = new Map<string, DirectoryPerson[]>();
  for (const person of people) {
    if (!person.managerId || !byId.has(person.managerId)) continue;
    const list = children.get(person.managerId) ?? [];
    list.push(person);
    children.set(person.managerId, list);
  }

  function toNode(person: DirectoryPerson): TreeNode {
    const kids = (children.get(person.id) ?? [])
      .slice()
      .sort(
        (a, b) => roleRank(a.role) - roleRank(b.role) || a.name.localeCompare(b.name),
      );
    return {
      id: person.id,
      name: person.name,
      email: person.email,
      phone: person.phone,
      role: person.role,
      active: person.active,
      leadCount: leadCounts.get(person.id) ?? 0,
      children: kids.map(toNode),
    };
  }

  return rootIds
    .map((id) => byId.get(id))
    .filter((person): person is DirectoryPerson => Boolean(person))
    .map(toNode)
    .sort((a, b) => roleRank(a.role) - roleRank(b.role) || a.name.localeCompare(b.name));
}
