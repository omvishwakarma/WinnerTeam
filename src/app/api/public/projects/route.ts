import { dbConnect } from "@/lib/db";
import { ok } from "@/lib/http";
import { Project } from "@/models/Project";

export async function GET() {
  await dbConnect();
  const projects = await Project.find({ status: { $in: ["active", "upcoming"] } })
    .select("name city")
    .sort({ name: 1 })
    .lean();

  return ok({
    projects: projects.map((project) => ({
      id: String(project._id),
      name: project.name,
      city: project.city,
    })),
  });
}
