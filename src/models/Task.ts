import mongoose, { Schema } from "mongoose";
import type { TaskStatus } from "@/lib/types";

export interface ITask {
  title: string;
  note: string;
  assignee: mongoose.Types.ObjectId;
  deadline: string;
  status: TaskStatus;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const TaskSchema = new Schema<ITask>(
  {
    title: { type: String, required: true, trim: true },
    note: { type: String, default: "" },
    assignee: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    deadline: { type: String, required: true },
    status: {
      type: String,
      enum: ["open", "in_progress", "done"],
      default: "open",
    },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

export const Task = mongoose.models.Task || mongoose.model<ITask>("Task", TaskSchema);
