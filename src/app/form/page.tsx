import type { Metadata } from "next";
import { Logo } from "@/components/logo";
import { PublicLeadForm } from "@/components/public-lead-form";

export const metadata: Metadata = {
  title: "Enquiry",
  description: "Share your name and number. The Winner's Team will call you.",
};

export default function PublicFormPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-5 py-10">
      <div className="w-56">
        <Logo priority />
      </div>
      <PublicLeadForm />
    </main>
  );
}
