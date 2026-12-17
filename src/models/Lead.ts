import mongoose, { Schema } from "mongoose";
import type { LeadSource, LeadStatus } from "@/lib/types";

export interface IRemark {
  text: string;
  status: LeadStatus;
  by: mongoose.Types.ObjectId;
  at: Date;
}

export interface ICall {
  by: mongoose.Types.ObjectId;
  at: Date;
}

export interface ILead {
  name: string;
  phone: string;
  status: LeadStatus;
  interestedProject: mongoose.Types.ObjectId | null;
  projectLabel: string;
  budget: string;
  email: string;
  location: string;
  assignedTo: mongoose.Types.ObjectId | null;
  remark: string;
  remarks: IRemark[];
  calls: ICall[];
  callCount: number;
  lastCallAt: Date | null;
  source: LeadSource;
  image: string;
  hasImage: boolean;
  createdBy: mongoose.Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const RemarkSchema = new Schema<IRemark>(
  {
    text: { type: String, default: "" },
    status: {
      type: String,
      enum: ["new", "interested", "not_interested", "visited"],
      required: true,
    },
    by: { type: Schema.Types.ObjectId, ref: "User", required: true },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);

const CallSchema = new Schema<ICall>(
  {
    by: { type: Schema.Types.ObjectId, ref: "User", required: true },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);

const LeadSchema = new Schema<ILead>(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["new", "interested", "not_interested", "visited"],
      default: "new",
    },
    interestedProject: { type: Schema.Types.ObjectId, ref: "Project", default: null },
    projectLabel: { type: String, default: "" },
    budget: { type: String, default: "" },
    email: { type: String, default: "" },
    location: { type: String, default: "" },
    assignedTo: { type: Schema.Types.ObjectId, ref: "User", default: null },
    remark: { type: String, default: "" },
    remarks: { type: [RemarkSchema], default: [] },
    calls: { type: [CallSchema], default: [] },
    callCount: { type: Number, default: 0 },
    lastCallAt: { type: Date, default: null },
    source: { type: String, enum: ["capture", "bulk", "form"], default: "capture" },
    image: { type: String, default: "", select: false },
    hasImage: { type: Boolean, default: false },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true },
);

LeadSchema.index({ assignedTo: 1, status: 1 });
LeadSchema.index({ phone: 1 });

if (process.env.NODE_ENV !== "production" && mongoose.models.Lead) {
  mongoose.deleteModel("Lead");
}

export const Lead = mongoose.model<ILead>("Lead", LeadSchema);
