import { redirect } from "next/navigation";
import { DashboardHome } from "@/components/dashboard-home";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Overview" };

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/");
  return <DashboardHome id={user.id} name={user.name} role={user.role} />;
}
