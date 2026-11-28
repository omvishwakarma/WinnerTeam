import { redirect } from "next/navigation";
import { UploadPanel } from "@/components/upload-panel";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Bulk upload" };

export default async function UploadPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/");
  if (user.role !== "admin") redirect("/dashboard");
  return <UploadPanel />;
}
