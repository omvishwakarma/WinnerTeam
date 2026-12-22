import ExcelJS from "exceljs";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { statusLabel } from "@/lib/constants";
import { fail, requireUser } from "@/lib/http";
import { leadListFilter } from "@/lib/lead-query";
import { serializeLead } from "@/lib/records";
import type { LeadRow, Role } from "@/lib/types";
import { Lead } from "@/models/Lead";

const EXPORT_LIMIT = 5000;

function columns(role: Role) {
  const headers = ["Name", "Number", "Project", "Budget", "Status"];
  if (role !== "executive") headers.push("Executive");
  headers.push("Remark", "Source");
  return headers;
}

function row(lead: LeadRow, role: Role) {
  const values = [
    lead.name,
    lead.phone,
    lead.projectLabel || "",
    lead.budget || "",
    statusLabel(lead.status),
  ];
  if (role !== "executive") values.push(lead.assignedToName);
  values.push(lead.remark || "", lead.source === "form" ? "Website form" : lead.source === "bulk" ? "Bulk upload" : "Added");
  return values;
}

function fileResponse(body: Buffer, type: string, filename: string) {
  return new Response(new Uint8Array(body), {
    headers: {
      "Content-Type": type,
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

export async function GET(request: Request) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const url = new URL(request.url);
  const format = url.searchParams.get("format");
  if (format !== "xlsx" && format !== "pdf") return fail("Choose Excel or PDF.");

  const listed = await leadListFilter(url, auth.user);
  if (!listed.ok) return fail(listed.error, listed.status);

  const leads = listed.empty
    ? []
    : (
        await Lead.find(listed.filter).select("-remarks -calls").sort({ updatedAt: -1 }).limit(EXPORT_LIMIT).lean()
      ).map((lead) => serializeLead(lead, listed.names));

  const headers = columns(auth.user.role);
  const rows = leads.map((lead) => row(lead, auth.user.role));

  if (format === "xlsx") {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Leads");
    sheet.addRow(headers);
    sheet.getRow(1).font = { bold: true };
    for (const values of rows) sheet.addRow(values);
    sheet.columns.forEach((column) => {
      column.width = 22;
    });
    const buffer = Buffer.from(await workbook.xlsx.writeBuffer());
    return fileResponse(
      buffer,
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "leads.xlsx",
    );
  }

  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  doc.setFontSize(14);
  doc.text("Lead list", 40, 36);
  doc.setFontSize(10);
  doc.text(`${rows.length} ${rows.length === 1 ? "lead" : "leads"}`, 40, 52);
  autoTable(doc, {
    startY: 64,
    head: [headers],
    body: rows,
    styles: { fontSize: 8, cellPadding: 4 },
    headStyles: { fillColor: [27, 61, 48] },
  });
  return fileResponse(Buffer.from(doc.output("arraybuffer")), "application/pdf", "leads.pdf");
}
