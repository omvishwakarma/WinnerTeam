import { redirect } from "next/navigation";
import { LeadBoard } from "@/components/lead-board";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Calling list" };

export default async function LeadsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/");
  return <LeadBoard role={user.role} />;
}
