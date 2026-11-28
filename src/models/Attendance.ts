import mongoose, { Schema } from "mongoose";

export interface IAttendance {
  user: mongoose.Types.ObjectId;
  day: string;
  loginAt: Date;
  logoutAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const AttendanceSchema = new Schema<IAttendance>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    day: { type: String, required: true },
    loginAt: { type: Date, required: true },
    logoutAt: { type: Date, default: null },
  },
  { timestamps: true },
);

AttendanceSchema.index({ user: 1, day: 1 }, { unique: true });

export const Attendance =
  mongoose.models.Attendance || mongoose.model<IAttendance>("Attendance", AttendanceSchema);
