import { redirect } from "next/navigation";
import { ProjectsManager } from "@/components/projects-manager";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Projects" };

export default async function ProjectsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/");
  return <ProjectsManager role={user.role} />;
}
