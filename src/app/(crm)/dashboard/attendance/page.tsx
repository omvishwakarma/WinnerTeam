import { redirect } from "next/navigation";
import { AttendanceBoard } from "@/components/attendance-board";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Attendance" };

export default async function AttendancePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/");
  if (user.role !== "admin") redirect("/dashboard");
  return <AttendanceBoard />;
}
