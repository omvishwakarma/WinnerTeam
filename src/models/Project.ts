import mongoose, { Schema } from "mongoose";
import type { ProjectStatus, ProjectType } from "@/lib/types";

export interface IProject {
  name: string;
  location: string;
  city: string;
  type: ProjectType;
  priceFrom: number;
  status: ProjectStatus;
  description: string;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ProjectSchema = new Schema<IProject>(
  {
    name: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ["apartment", "villa", "plot", "commercial"],
      required: true,
    },
    priceFrom: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ["active", "upcoming", "sold_out"],
      default: "active",
    },
    description: { type: String, default: "" },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

export const Project =
  mongoose.models.Project || mongoose.model<IProject>("Project", ProjectSchema);
