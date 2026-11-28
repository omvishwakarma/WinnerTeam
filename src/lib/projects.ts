import type mongoose from "mongoose";
import type { ProjectStatus, ProjectType } from "@/lib/types";

export function serializeProject(project: {
  _id: mongoose.Types.ObjectId;
  name: string;
  location: string;
  city: string;
  type: ProjectType;
  priceFrom: number;
  status: ProjectStatus;
  description: string;
}) {
  return {
    id: String(project._id),
    name: project.name,
    location: project.location,
    city: project.city,
    type: project.type,
    priceFrom: project.priceFrom,
    status: project.status,
    description: project.description || "",
  };
}
