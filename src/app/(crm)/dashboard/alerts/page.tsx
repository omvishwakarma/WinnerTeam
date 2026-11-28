import { redirect } from "next/navigation";
import { AlertsDesk } from "@/components/alerts-desk";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Alerts" };

export default async function AlertsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/");
  if (user.role !== "admin") redirect("/dashboard");
  return <AlertsDesk />;
}
