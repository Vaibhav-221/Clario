import { jsPDF } from "jspdf";
import type { SavedProposal } from "./types";

function pdfSafe(value: string) {
  return value
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/•/g, "-")
    .replace(/[^\x09\x0A\x0D\x20-\xFF]/g, "?");
}

export function buildApprovedProposalPdf({
  projectName,
  clientName,
  proposal,
}: {
  projectName: string;
  clientName: string;
  proposal: SavedProposal;
}) {
  if (proposal.status !== "approved") throw new Error("Only client-approved proposals can be downloaded.");

  const document = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
  const pageWidth = document.internal.pageSize.getWidth();
  const pageHeight = document.internal.pageSize.getHeight();
  const margin = 48;
  const contentWidth = pageWidth - margin * 2;
  let y = 50;

  const addContinuationHeading = () => {
    document.setFont("helvetica", "bold");
    document.setFontSize(10);
    document.setTextColor(210, 94, 18);
    document.text("CLARIO  /  APPROVED PROPOSAL (CONTINUED)", margin, 36);
    y = 56;
  };

  const ensureRoom = (height: number) => {
    if (y + height <= pageHeight - 52) return;
    document.addPage();
    addContinuationHeading();
  };

  const addSection = (heading: string, text: string) => {
    ensureRoom(34);
    document.setFont("helvetica", "bold");
    document.setFontSize(11);
    document.setTextColor(186, 82, 14);
    document.text(pdfSafe(heading), margin, y);
    y += 17;
    document.setFont("helvetica", "normal");
    document.setFontSize(10);
    document.setTextColor(48, 48, 48);
    const lines = document.splitTextToSize(pdfSafe(text || "Not specified"), contentWidth) as string[];
    for (const line of lines) {
      ensureRoom(15);
      document.text(line, margin, y);
      y += 15;
    }
    y += 12;
  };

  document.setFont("helvetica", "bold");
  document.setFontSize(22);
  const titleLines = document.splitTextToSize(pdfSafe(proposal.title), contentWidth) as string[];
  const visibleTitleLines = titleLines.slice(0, 2);
  const metadataY = 102 + visibleTitleLines.length * 25 + 12;
  const approvalY = metadataY + 19;
  const headerHeight = approvalY + 25;
  document.setFillColor(27, 27, 27);
  document.rect(0, 0, pageWidth, headerHeight, "F");
  document.setFillColor(249, 115, 22);
  document.roundedRect(margin, 34, 36, 36, 8, 8, "F");
  document.setFont("helvetica", "bold");
  document.setFontSize(12);
  document.setTextColor(22, 22, 22);
  document.text("C", margin + 13, 58);
  document.setFontSize(10);
  document.setTextColor(251, 146, 60);
  document.text("CLIENT APPROVED", margin + 49, 47);
  document.setFontSize(22);
  document.setTextColor(255, 255, 255);
  document.text(visibleTitleLines, margin, 102, { lineHeightFactor: 1.12 });
  document.setFontSize(10);
  document.setTextColor(210, 210, 210);
  document.text(pdfSafe(`${projectName}  |  Prepared for ${clientName}`), margin, metadataY, { maxWidth: contentWidth });
  document.text(pdfSafe(`Proposal version ${proposal.version}  |  Approved ${proposal.decidedAt ? new Date(proposal.decidedAt).toLocaleDateString() : "date not available"}`), margin, approvalY, { maxWidth: contentWidth });
  y = headerHeight + 30;

  addSection("Approval record", `Approved by ${clientName} through Clario. This document records the approved proposal version ${proposal.version} and its agreed project details.`);
  addSection("Summary", proposal.summary);
  addSection("Scope of work", proposal.scope);

  ensureRoom(32);
  document.setFont("helvetica", "bold");
  document.setFontSize(11);
  document.setTextColor(186, 82, 14);
  document.text("Deliverables", margin, y);
  y += 19;
  document.setFont("helvetica", "normal");
  document.setFontSize(10);
  document.setTextColor(48, 48, 48);
  for (const deliverable of proposal.deliverables) {
    const lines = document.splitTextToSize(pdfSafe(`- ${deliverable}`), contentWidth - 12) as string[];
    for (const line of lines) {
      ensureRoom(15);
      document.text(line, margin + 8, y);
      y += 15;
    }
    y += 4;
  }
  y += 8;

  addSection("Estimated timeline", proposal.timeline);
  addSection("Estimated cost", proposal.estimatedCost);
  addSection("Assumptions and notes", proposal.assumptions);
  addSection("Agreement record", `The client approved the scope, deliverables, timeline, and cost shown in this proposal on ${proposal.decidedAt ? new Date(proposal.decidedAt).toLocaleString() : "the recorded approval date"}. Any later change should be documented and approved as a new proposal revision.`);

  const pageCount = document.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    document.setPage(page);
    document.setDrawColor(225, 225, 225);
    document.line(margin, pageHeight - 40, pageWidth - margin, pageHeight - 40);
    document.setFont("helvetica", "normal");
    document.setFontSize(8);
    document.setTextColor(120, 120, 120);
    document.text("Clario - Client-approved proposal", margin, pageHeight - 25);
    document.text(`Page ${page} of ${pageCount}`, pageWidth - margin, pageHeight - 25, { align: "right" });
  }

  return document;
}

export function downloadApprovedProposalPdf(input: Parameters<typeof buildApprovedProposalPdf>[0]) {
  const document = buildApprovedProposalPdf(input);
  const safeName = pdfSafe(input.projectName).replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase() || "project";
  document.save(`clario-${safeName}-approved-proposal-v${input.proposal.version}.pdf`);
}
