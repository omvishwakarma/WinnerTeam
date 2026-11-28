import { redirect } from "next/navigation";
import { TaskBoard } from "@/components/task-board";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "To-do list" };

export default async function TasksPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/");
  return <TaskBoard role={user.role} />;
}
