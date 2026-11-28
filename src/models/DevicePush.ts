import mongoose, { Schema } from "mongoose";

export interface IDevicePush {
  user: mongoose.Types.ObjectId;
  endpoint: string;
  p256dh: string;
  auth: string;
  createdAt: Date;
  updatedAt: Date;
}

const DevicePushSchema = new Schema<IDevicePush>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    endpoint: { type: String, required: true, unique: true },
    p256dh: { type: String, required: true },
    auth: { type: String, required: true },
  },
  { timestamps: true },
);

export const DevicePush =
  mongoose.models.DevicePush || mongoose.model<IDevicePush>("DevicePush", DevicePushSchema);
