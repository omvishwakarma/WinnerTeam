import { statusLabel } from "@/lib/constants";
import type { LeadStatus } from "@/lib/types";

const styles: Record<LeadStatus, string> = {
  new: "bg-[#efe8da] text-[#6d5630]",
  interested: "bg-moss text-leaf",
  not_interested: "bg-rose text-clay",
  visited: "bg-[#f4e7d6] text-copper",
};

export function StatusBadge({ status }: { status: LeadStatus }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${styles[status]}`}>
      {statusLabel(status)}
    </span>
  );
}
