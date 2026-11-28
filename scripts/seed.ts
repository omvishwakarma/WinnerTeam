import bcrypt from "bcryptjs";
import { dbConnect } from "../src/lib/db";
import { Lead } from "../src/models/Lead";
import { Project } from "../src/models/Project";
import { User } from "../src/models/User";
import type { LeadStatus, ProjectStatus, ProjectType, Role } from "../src/lib/types";

type UserSeed = {
  name: string;
  email: string;
  password: string;
  phone: string;
  role: Role;
  managerEmail?: string;
};

const users: UserSeed[] = [
  {
    name: "Aditi Rao",
    email: "admin@leadon.app",
    password: "Admin@123",
    phone: "9810000001",
    role: "admin",
  },
  {
    name: "Priya Shah",
    email: "priya@leadon.app",
    password: "Leader@123",
    phone: "9810000002",
    role: "team_leader",
    managerEmail: "admin@leadon.app",
  },
  {
    name: "Rahul Desai",
    email: "rahul@leadon.app",
    password: "Leader@123",
    phone: "9810000003",
    role: "team_leader",
    managerEmail: "priya@leadon.app",
  },
  {
    name: "Ankit Verma",
    email: "ankit@leadon.app",
    password: "Exec@123",
    phone: "9810000004",
    role: "executive",
    managerEmail: "priya@leadon.app",
  },
  {
    name: "Neha Kapoor",
    email: "neha@leadon.app",
    password: "Exec@123",
    phone: "9810000005",
    role: "executive",
    managerEmail: "rahul@leadon.app",
  },
  {
    name: "Vikram Shah",
    email: "vikram@leadon.app",
    password: "Exec@123",
    phone: "9810000006",
    role: "executive",
    managerEmail: "rahul@leadon.app",
  },
];

const projects: {
  name: string;
  location: string;
  city: string;
  type: ProjectType;
  priceFrom: number;
  status: ProjectStatus;
  description: string;
}[] = [
  {
    name: "Green Valley Residences",
    location: "Sector 150",
    city: "Noida",
    type: "apartment",
    priceFrom: 8500000,
    status: "active",
    description: "Park-facing 2 and 3 BHK apartments.",
  },
  {
    name: "Skyline Heights",
    location: "Baner",
    city: "Pune",
    type: "apartment",
    priceFrom: 12000000,
    status: "active",
    description: "High-rise homes above the Baner main road.",
  },
  {
    name: "Palm Court Villas",
    location: "Shela",
    city: "Ahmedabad",
    type: "villa",
    priceFrom: 18500000,
    status: "upcoming",
    description: "Gated villas with a private court.",
  },
];

const leads: {
  name: string;
  phone: string;
  status: LeadStatus;
  project: string;
  assignee: string | null;
  remark: string;
}[] = [
  { name: "Rohan Malhotra", phone: "9810001001", status: "new", project: "Green Valley Residences", assignee: "ankit@leadon.app", remark: "Asked for a 3BHK facing the park." },
  { name: "Sana Iqbal", phone: "9810001002", status: "interested", project: "Green Valley Residences", assignee: "ankit@leadon.app", remark: "Wants to visit on Saturday." },
  { name: "Dev Patel", phone: "9810001003", status: "not_interested", project: "Skyline Heights", assignee: "ankit@leadon.app", remark: "Budget is lower than the price list." },
  { name: "Meera Nair", phone: "9810001004", status: "visited", project: "Palm Court Villas", assignee: "ankit@leadon.app", remark: "Liked the corner villa." },
  { name: "Arjun Khanna", phone: "9810001005", status: "new", project: "Skyline Heights", assignee: "neha@leadon.app", remark: "" },
  { name: "Pooja Reddy", phone: "9810001006", status: "interested", project: "Skyline Heights", assignee: "neha@leadon.app", remark: "Asked for the payment plan." },
  { name: "Imran Sheikh", phone: "9810001007", status: "new", project: "Green Valley Residences", assignee: "neha@leadon.app", remark: "" },
  { name: "Lakshmi Iyer", phone: "9810001008", status: "visited", project: "Green Valley Residences", assignee: "vikram@leadon.app", remark: "Came with family on Sunday." },
  { name: "Harsh Gupta", phone: "9810001009", status: "new", project: "Palm Court Villas", assignee: "vikram@leadon.app", remark: "" },
  { name: "Nidhi Bansal", phone: "9810001010", status: "not_interested", project: "Palm Court Villas", assignee: "vikram@leadon.app", remark: "Looking in another city." },
  { name: "Kabir Sethi", phone: "9810001011", status: "new", project: "Skyline Heights", assignee: null, remark: "" },
  { name: "Tara Dsouza", phone: "9810001012", status: "new", project: "Green Valley Residences", assignee: null, remark: "Website enquiry." },
];

async function ensureUser(seed: UserSeed, managerId: string | null) {
  const existing = await User.findOne({ email: seed.email });
  if (existing) return existing;
  return User.create({
    name: seed.name,
    email: seed.email,
    passwordHash: await bcrypt.hash(seed.password, 10),
    phone: seed.phone,
    role: seed.role,
    manager: managerId,
    active: true,
  });
}

async function main() {
  await dbConnect();
  const createdUsers = new Map<string, Awaited<ReturnType<typeof ensureUser>>>();

  for (const seed of users) {
    const manager = seed.managerEmail ? createdUsers.get(seed.managerEmail) : null;
    const user = await ensureUser(seed, manager ? String(manager._id) : null);
    createdUsers.set(seed.email, user);
  }

  const admin = createdUsers.get("admin@leadon.app");
  if (!admin) throw new Error("Admin user was not created.");

  for (const seed of projects) {
    const existing = await Project.findOne({ name: seed.name });
    if (!existing) {
      await Project.create({ ...seed, createdBy: admin._id });
    }
  }

  const projectDocs = await Project.find({ name: { $in: projects.map((item) => item.name) } });
  const projectByName = new Map(projectDocs.map((project) => [project.name, project]));
  let inserted = 0;

  for (const seed of leads) {
    const existing = await Lead.findOne({ name: seed.name, phone: seed.phone });
    if (existing) continue;
    const project = projectByName.get(seed.project);
    const assignee = seed.assignee ? createdUsers.get(seed.assignee) : null;
    await Lead.create({
      name: seed.name,
      phone: seed.phone,
      status: seed.status,
      interestedProject: project?._id ?? null,
      projectLabel: project?.name || seed.project,
      assignedTo: assignee?._id ?? null,
      remark: seed.remark,
      remarks: seed.remark
        ? [{ text: seed.remark, status: seed.status, by: admin._id, at: new Date() }]
        : [],
      calls: [],
      callCount: 0,
      source: "bulk",
      createdBy: admin._id,
    });
    inserted += 1;
  }

  console.log(`Ready. Users ${createdUsers.size}, new leads ${inserted}.`);
  console.log("Admin      admin@leadon.app   Admin@123");
  console.log("Team lead  priya@leadon.app   Leader@123");
  console.log("Team lead  rahul@leadon.app   Leader@123");
  console.log("Executive  ankit@leadon.app   Exec@123");
  console.log("Executive  neha@leadon.app    Exec@123");
  console.log("Executive  vikram@leadon.app  Exec@123");
  await import("mongoose").then((mongoose) => mongoose.default.disconnect());
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
