// Builds a printable PDF report using the bundled jsPDF library (lib/jspdf.umd.min.js,
// loaded as a global via <script> in popup.html). No remote script loading.
function buildPdfReport({ pageTitle, pageUrl, normalized, contrastIssues }) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const marginX = 40;
  let y = 50;

  doc.setFontSize(16);
  doc.text("AccessCheck by Judesk — Accessibility Report", marginX, y);
  y += 22;

  doc.setFontSize(10);
  doc.text(`Page: ${truncateLine(pageTitle, 90)}`, marginX, y); y += 14;
  doc.text(`URL: ${truncateLine(pageUrl, 90)}`, marginX, y); y += 14;
  doc.text(`Scanned: ${normalized.scanTime}`, marginX, y); y += 14;
  doc.text(`Engine: axe-core ${normalized.engineVersion}`, marginX, y); y += 20;

  doc.setFontSize(9);
  const disclaimer =
    "Automated findings only. Not a certification of WCAG or legal compliance. Some issues require human judgment.";
  doc.text(doc.splitTextToSize(disclaimer, 515), marginX, y);
  y += 28;

  doc.setFontSize(12);
  doc.text(`Findings (${normalized.findings.length})`, marginX, y);
  y += 18;

  doc.setFontSize(9);
  for (const f of normalized.findings) {
    if (y > 760) {
      doc.addPage();
      y = 50;
    }
    const impactLabel = f.status === "incomplete" ? "Needs review" : f.impact || "unknown";
    doc.setFont(undefined, "bold");
    doc.text(`[${impactLabel.toUpperCase()}] ${truncateLine(f.title, 80)}`, marginX, y);
    y += 12;
    doc.setFont(undefined, "normal");
    const descLines = doc.splitTextToSize(`Rule: ${f.ruleId} — ${f.description}`, 515);
    doc.text(descLines, marginX, y);
    y += descLines.length * 11;
    const selectorLines = doc.splitTextToSize(`Selector: ${f.selector}`, 515);
    doc.text(selectorLines, marginX, y);
    y += selectorLines.length * 11;
    const fixLines = doc.splitTextToSize(`Fix: ${f.suggestedFix}`, 515);
    doc.text(fixLines, marginX, y);
    y += fixLines.length * 11 + 8;
  }

  if ((contrastIssues || []).length) {
    if (y > 700) {
      doc.addPage();
      y = 50;
    }
    doc.setFontSize(12);
    doc.text("Automated contrast scan", marginX, y);
    y += 16;
    doc.setFontSize(9);
    for (const c of contrastIssues.slice(0, 60)) {
      if (y > 780) {
        doc.addPage();
        y = 50;
      }
      const status = c.manualReviewRequired ? "Manual review" : c.passes ? "Pass" : "Fail";
      doc.text(`${status} — ${c.ratio}:1 — ${c.foreground} on ${c.background} — ${truncateLine(c.text, 60)}`, marginX, y);
      y += 12;
    }
  }

  doc.save("accesscheck-report.pdf");
}

function truncateLine(str, max) {
  if (!str) return "";
  return str.length > max ? str.slice(0, max) + "…" : str;
}

export { buildPdfReport };
