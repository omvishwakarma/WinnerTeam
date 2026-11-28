import { redirect } from "next/navigation";
import { TeamTree } from "@/components/team-tree";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Team" };

export default async function TeamPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/");
  if (user.role === "executive") redirect("/dashboard");
  return <TeamTree />;
}
