import { redirect } from "next/navigation";
import { UsersManager } from "@/components/users-manager";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "People" };

export default async function UsersPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/");
  if (user.role !== "admin") redirect("/dashboard");
  return <UsersManager />;
}
