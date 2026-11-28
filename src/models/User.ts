import mongoose, { Schema } from "mongoose";
import type { Role } from "@/lib/types";

export interface IUser {
  name: string;
  email: string;
  passwordHash: string;
  phone: string;
  role: Role;
  manager: mongoose.Types.ObjectId | null;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    phone: { type: String, default: "" },
    role: {
      type: String,
      enum: ["admin", "team_leader", "executive"],
      required: true,
    },
    manager: { type: Schema.Types.ObjectId, ref: "User", default: null },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const User = mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
