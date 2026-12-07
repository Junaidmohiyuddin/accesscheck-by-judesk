import { normalizeAxeResults } from "../shared/finding-normalizer.js";
import { escapeHtml, truncate } from "../shared/escape.js";
import {
  getHistory,
  getSettings,
  saveSettings,
  addHistoryRecord,
  deleteHistoryRecord,
  clearHistory,
} from "../shared/history.js";
import { buildHtmlReport } from "../shared/report-html.js";
import { buildPdfReport } from "../shared/report-pdf.js";

const state = {
  tabId: null,
  pageUrl: "",
  pageTitle: "",
  normalized: null, // last normalized scan result
  contrastIssues: [],
};

const el = (id) => document.getElementById(id);

function setScanStatus(text) {
  el("scanStatus").textContent = text;
}

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

function isRestrictedUrl(url) {
  if (!url) return true;
  return (
    url.startsWith("chrome://") ||
    url.startsWith("chrome-extension://") ||
    url.startsWith("edge://") ||
    url.startsWith("about:") ||
    url.startsWith("https://chrome.google.com/webstore") ||
    url.endsWith(".pdf")
  );
}

async function ensureInjectedFunctions(tabId) {
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ["src/content/injected-functions.js"],
  });
}

async function ensureAxeLoaded(tabId) {
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ["lib/axe.min.js"],
  });
}

// ---------- Scan ----------

async function runScan() {
  const tab = await getActiveTab();
  if (!tab || isRestrictedUrl(tab.url)) {
    setScanStatus("This page can't be scanned (restricted or non-web page). Open a regular webpage and try again.");
    return;
  }
  state.tabId = tab.id;

  setScanStatus("Scanning current page…");
  el("scanBtn").disabled = true;

  try {
    await ensureAxeLoaded(tab.id);
    await ensureInjectedFunctions(tab.id);

    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => window.ACInjected.runAxeScan(),
    });

    const normalized = normalizeAxeResults(result.axeResults);
    normalized.url = result.pageUrl;
    state.normalized = normalized;
    state.contrastIssues = result.contrastIssues || [];
    state.pageUrl = result.pageUrl;
    state.pageTitle = result.pageTitle;

    renderSummary(normalized);
    renderFindings(normalized);
    renderContrast(state.contrastIssues);
    await persistScanToHistory(normalized);

    setScanStatus(`Scan complete: ${normalized.findings.length} finding(s).`);
    el("exportHtmlBtn").disabled = false;
    el("exportPdfBtn").disabled = false;
  } catch (err) {
    console.error(err);
    setScanStatus("Scan failed on this page. See console for details.");
  } finally {
    el("scanBtn").disabled = false;
  }
}

async function persistScanToHistory(normalized) {
  const counts = countByImpact(normalized.findings);
  await addHistoryRecord({
    type: "scan",
    pageUrl: state.pageUrl,
    pageTitle: state.pageTitle,
    engineVersion: normalized.engineVersion,
    counts,
    findings: normalized.findings.map((f) => ({
      ruleId: f.ruleId,
      title: f.title,
      impact: f.impact,
      selector: f.selector,
      status: f.status,
    })),
  });
  await renderHistory();
}

function countByImpact(findings) {
  const counts = { critical: 0, serious: 0, moderate: 0, minor: 0, "needs-review": 0 };
  for (const f of findings) {
    if (f.status === "incomplete") counts["needs-review"]++;
    else if (f.impact && counts[f.impact] !== undefined) counts[f.impact]++;
  }
  return counts;
}

function renderSummary(normalized) {
  const counts = countByImpact(normalized.findings);
  el("summarySection").hidden = false;
  el("summaryCounts").innerHTML = [
    ["critical", "Critical"],
    ["serious", "Serious"],
    ["moderate", "Moderate"],
    ["minor", "Minor"],
    ["needs-review", "Needs review"],
  ]
    .map(
      ([key, label]) =>
        `<span class="count-chip ${key === "needs-review" ? "minor" : key}">${label}: ${counts[key]}</span>`
    )
    .join("");
}

function renderFindings(normalized) {
  const list = el("findingsList");
  const empty = el("findingsEmpty");
  list.innerHTML = "";

  if (!normalized.findings.length) {
    empty.hidden = false;
    return;
  }
  empty.hidden = true;

  for (const f of normalized.findings) {
    const li = document.createElement("li");
    li.className = "finding-item";
    const impactClass = f.status === "incomplete" ? "needs-manual-review" : f.impact || "minor";
    const impactLabel = f.status === "incomplete" ? "Needs review" : f.impact || "unknown";

    li.innerHTML = `
      <div class="finding-head">
        <span class="finding-title">${escapeHtml(f.title)}</span>
        <span class="impact-badge ${impactClass}">${escapeHtml(impactLabel)}</span>
      </div>
      <div class="finding-desc">${escapeHtml(f.description)}</div>
      <div class="finding-meta">Rule: ${escapeHtml(f.ruleId)}</div>
      <div class="finding-meta">Selector: ${escapeHtml(truncate(f.selector, 120))}</div>
      ${f.htmlSnippet ? `<div class="finding-meta">HTML: <code>${escapeHtml(truncate(f.htmlSnippet, 150))}</code></div>` : ""}
      <div class="finding-fix">${escapeHtml(f.suggestedFix)}</div>
      <div class="finding-actions">
        <button class="secondary-btn locate-btn" data-selector="${escapeHtml(f.selector)}"><svg class="icon" width="13" height="13" aria-hidden="true"><use href="#icon-target"></use></svg>Locate element</button>
        ${f.helpUrl ? `<a class="secondary-btn" style="text-decoration:none" href="${escapeHtml(f.helpUrl)}" target="_blank" rel="noopener">Rule guidance</a>` : ""}
      </div>
    `;
    list.appendChild(li);
  }

  list.querySelectorAll(".locate-btn").forEach((btn) => {
    btn.addEventListener("click", () => locateElement(btn.dataset.selector));
  });
}

async function locateElement(selector) {
  if (!state.tabId) return;
  try {
    await ensureInjectedFunctions(state.tabId);
    await chrome.scripting.executeScript({
      target: { tabId: state.tabId },
      func: (sel) => window.ACInjected.highlightSelector(sel),
      args: [selector],
    });
  } catch (err) {
    console.error(err);
  }
}

// ---------- Contrast ----------

function renderContrast(issues) {
  const list = el("contrastList");
  const empty = el("contrastEmpty");
  list.innerHTML = "";

  if (!issues.length) {
    empty.hidden = false;
    return;
  }
  empty.hidden = true;

  for (const issue of issues) {
    const li = document.createElement("li");
    const statusClass = issue.manualReviewRequired ? "" : issue.passes ? "pass" : "fail";
    li.className = `contrast-item ${statusClass}`;
    li.innerHTML = `
      <div class="contrast-swatches">
        <span class="swatch" style="background:${issue.foreground}"></span>
        <span class="swatch" style="background:${issue.background}"></span>
        <strong>${issue.ratio}:1</strong>
        <span>${issue.manualReviewRequired ? "Manual review required" : issue.passes ? "✓ Pass" : "✕ Fail"}</span>
      </div>
      <div class="finding-meta">${escapeHtml(truncate(issue.text, 60))}</div>
      <div class="finding-meta">Required: ${issue.requiredRatio}:1 (${issue.isLargeText ? "large text" : "normal text"})</div>
      <button class="secondary-btn locate-btn" data-selector="${escapeHtml(issue.selector)}"><svg class="icon" width="13" height="13" aria-hidden="true"><use href="#icon-target"></use></svg>Locate element</button>
    `;
    list.appendChild(li);
  }

  list.querySelectorAll(".locate-btn").forEach((btn) => {
    btn.addEventListener("click", () => locateElement(btn.dataset.selector));
  });
}

async function checkManualContrast(e) {
  e.preventDefault();
  const { contrastRatio, parseColor, passesWCAG, suggestAlternatives } = await import("../shared/contrast-lib.js");
  const fg = parseColor(el("fgColor").value);
  const bg = parseColor(el("bgColor").value);
  const isLarge = el("textSize").value === "large";
  const ratio = contrastRatio(fg, bg);
  const passesAA = passesWCAG(ratio, isLarge, "AA");
  const passesAAA = passesWCAG(ratio, isLarge, "AAA");

  let html = `<p><strong>${ratio.toFixed(2)}:1</strong> — AA: ${passesAA ? "Pass" : "Fail"}, AAA: ${passesAAA ? "Pass" : "Fail"}</p>`;

  if (!passesAA) {
    const requiredRatioValue = isLarge ? 3 : 4.5;
    const alts = suggestAlternatives(fg, bg, requiredRatioValue);
    if (alts.length) {
      html += "<p>Suggested alternatives (foreground):</p><ul>";
      for (const alt of alts) {
        html += `<li><span class="swatch" style="background:${alt.hex}"></span> ${alt.label}: ${alt.hex} (${alt.ratio.toFixed(2)}:1)</li>`;
      }
      html += "</ul>";
    } else {
      html += "<p>No simple lighten/darken adjustment reaches the target ratio — try a more different color pair.</p>";
    }
  }
  el("manualContrastResult").innerHTML = html;
}

// ---------- Structure ----------

async function analyzeStructure() {
  const tab = await getActiveTab();
  if (!tab || isRestrictedUrl(tab.url)) return;
  state.tabId = tab.id;
  await ensureInjectedFunctions(tab.id);
  const [{ result }] = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => window.ACInjected.extractStructure(),
  });
  renderStructure(result);
}

function renderStructure(structure) {
  const container = el("structureContent");
  const emptyHeadings = structure.headings.filter((h) => h.empty).length;
  const emptyLinks = structure.links.filter((l) => l.empty).length;
  const emptyButtons = structure.buttons.filter((b) => b.empty).length;
  const missingAlt = structure.images.filter((i) => !i.hasAlt).length;

  container.innerHTML = `
    <div class="structure-section">
      <h3>Document</h3>
      <ul>
        <li>Title: ${escapeHtml(structure.documentTitle) || '<span class="flag-warning">Missing</span>'}</li>
        <li>Language: ${escapeHtml(structure.documentLanguage) || '<span class="flag-warning">Not declared</span>'}</li>
      </ul>
    </div>
    <div class="structure-section">
      <h3>Headings (${structure.headings.length}${emptyHeadings ? `, ${emptyHeadings} empty` : ""})</h3>
      <ul>${structure.headings
        .map((h) => `<li><span class="heading-level">H${h.level}</span>${h.empty ? '<span class="flag-warning">(empty)</span>' : escapeHtml(h.text)}</li>`)
        .join("") || "<li>No headings found.</li>"}</ul>
    </div>
    <div class="structure-section">
      <h3>Landmarks (${structure.landmarks.length})</h3>
      <ul>${structure.landmarks.map((l) => `<li>${escapeHtml(l.role)}${l.name ? ` — ${escapeHtml(l.name)}` : ""}</li>`).join("") || "<li>No landmarks found.</li>"}</ul>
    </div>
    <div class="structure-section">
      <h3>Links (${structure.links.length}${emptyLinks ? `, ${emptyLinks} empty` : ""})</h3>
      <ul>${structure.links
        .slice(0, 30)
        .map((l) => `<li>${l.empty ? '<span class="flag-warning">Empty link</span>' : escapeHtml(truncate(l.text, 60))}</li>`)
        .join("") || "<li>No links found.</li>"}</ul>
    </div>
    <div class="structure-section">
      <h3>Buttons (${structure.buttons.length}${emptyButtons ? `, ${emptyButtons} empty` : ""})</h3>
      <ul>${structure.buttons
        .slice(0, 30)
        .map((b) => `<li>${b.empty ? '<span class="flag-warning">No accessible name</span>' : escapeHtml(truncate(b.name, 60))}</li>`)
        .join("") || "<li>No buttons found.</li>"}</ul>
    </div>
    <div class="structure-section">
      <h3>Images (${structure.images.length}${missingAlt ? `, ${missingAlt} missing alt` : ""})</h3>
      <ul>${structure.images
        .slice(0, 30)
        .map((i) => `<li>${!i.hasAlt ? '<span class="flag-warning">No alt attribute</span>' : i.altEmpty ? "Decorative (empty alt)" : escapeHtml(truncate(i.altText, 60))}</li>`)
        .join("") || "<li>No images found.</li>"}</ul>
    </div>
    <div class="structure-section">
      <h3>Forms (${structure.forms.length})</h3>
      <ul>${structure.forms
        .map((f, idx) => {
          const unlabeled = f.fields.filter((fld) => !fld.hasLabel && !fld.hasAriaLabel).length;
          return `<li>Form ${idx + 1}: ${f.fieldCount} field(s)${unlabeled ? `, <span class="flag-warning">${unlabeled} unlabeled</span>` : ""}</li>`;
        })
        .join("") || "<li>No forms found.</li>"}</ul>
    </div>
  `;
}

// ---------- Keyboard review ----------

async function startKeyboardReview() {
  const tab = await getActiveTab();
  if (!tab || isRestrictedUrl(tab.url)) return;
  state.tabId = tab.id;
  await ensureInjectedFunctions(tab.id);
  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: (url, title) => window.ACInjected.showKeyboardOverlay(url, title),
    args: [tab.url, tab.title || ""],
  });
}

// ---------- History ----------

async function renderHistory() {
  const history = await getHistory();
  const list = el("historyList");
  const empty = el("historyEmpty");
  list.innerHTML = "";

  if (!history.length) {
    empty.hidden = false;
    return;
  }
  empty.hidden = true;

  for (const entry of history) {
    const li = document.createElement("li");
    li.className = "history-item";
    const date = new Date(entry.recordedAt).toLocaleString();
    const summary =
      entry.type === "scan"
        ? Object.entries(entry.counts || {})
            .filter(([, v]) => v > 0)
            .map(([k, v]) => `${k}: ${v}`)
            .join(", ") || "No findings"
        : `Guided keyboard review — ${entry.checkpoints?.length || 0} checkpoint(s)`;

    li.innerHTML = `
      <div class="history-item-head">
        <strong>${escapeHtml(truncate(entry.pageTitle || entry.pageOrigin, 40))}</strong>
        <span>${date}</span>
      </div>
      <div class="finding-meta">${escapeHtml(entry.pageOrigin)}</div>
      <div class="finding-meta">${escapeHtml(summary)}</div>
      <div class="history-item-actions">
        <button class="secondary-btn delete-history-btn" data-id="${entry.id}"><svg class="icon" width="13" height="13" aria-hidden="true"><use href="#icon-trash"></use></svg>Delete</button>
      </div>
    `;
    list.appendChild(li);
  }

  list.querySelectorAll(".delete-history-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await deleteHistoryRecord(btn.dataset.id);
      await renderHistory();
    });
  });
}

// ---------- Reports ----------

async function exportHtml() {
  if (!state.normalized) return;
  const html = buildHtmlReport({
    pageTitle: state.pageTitle,
    pageUrl: state.pageUrl,
    normalized: state.normalized,
    contrastIssues: state.contrastIssues,
  });
  const blob = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "accesscheck-report.html";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

async function exportPdf() {
  if (!state.normalized) return;
  buildPdfReport({
    pageTitle: state.pageTitle,
    pageUrl: state.pageUrl,
    normalized: state.normalized,
    contrastIssues: state.contrastIssues,
  });
}

// ---------- Tabs ----------

function setupTabs() {
  const tabButtons = Array.from(document.querySelectorAll(".tab"));
  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      tabButtons.forEach((b) => b.setAttribute("aria-selected", "false"));
      btn.setAttribute("aria-selected", "true");
      document.querySelectorAll(".panel").forEach((p) => (p.hidden = true));
      const panelId = "panel-" + btn.id.replace("tab-", "");
      el(panelId).hidden = false;
      if (panelId === "panel-structure") analyzeStructure();
    });
  });
}

// ---------- Settings ----------

async function openSettings() {
  const settings = await getSettings();
  el("historyEnabledToggle").checked = settings.historyEnabled;
  el("retentionLimitInput").value = settings.retentionLimit;
  el("settingsPanel").hidden = false;
}

async function closeSettings() {
  const settings = {
    historyEnabled: el("historyEnabledToggle").checked,
    retentionLimit: Math.max(1, parseInt(el("retentionLimitInput").value, 10) || 50),
  };
  await saveSettings(settings);
  el("settingsPanel").hidden = true;
}

// ---------- Bug report ----------

async function reportBug() {
  const manifest = chrome.runtime.getManifest();
  let pageUrl = state.pageUrl;
  if (!pageUrl) {
    const tab = await getActiveTab();
    pageUrl = tab?.url || "(not available)";
  }

  const subject = `AccessCheck by Judesk — bug report (v${manifest.version})`;
  const body = [
    "Describe what happened and what you expected instead:",
    "",
    "",
    "",
    "---",
    "Diagnostic info (feel free to trim anything you'd rather not share):",
    `Extension version: ${manifest.version}`,
    `Page URL at time of report: ${pageUrl}`,
    `Browser: ${navigator.userAgent}`,
  ].join("\n");

  const mailtoUrl = `mailto:info@judesktech.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  chrome.tabs.create({ url: mailtoUrl });
}

// ---------- Init ----------

function init() {
  setupTabs();
  el("scanBtn").addEventListener("click", runScan);
  el("manualContrastForm").addEventListener("submit", checkManualContrast);
  el("startKeyboardBtn").addEventListener("click", startKeyboardReview);
  el("exportHtmlBtn").addEventListener("click", exportHtml);
  el("exportPdfBtn").addEventListener("click", exportPdf);
  el("clearHistoryBtn").addEventListener("click", async () => {
    await clearHistory();
    await renderHistory();
  });
  el("settingsBtn").addEventListener("click", openSettings);
  el("reportBugBtn").addEventListener("click", reportBug);
  el("closeSettingsBtn").addEventListener("click", closeSettings);
  el("helpLink").addEventListener("click", (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: "https://judesktech.com/" });
  });
  el("privacyLink").addEventListener("click", (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: "https://judesktech.com/" });
  });

  renderHistory();
}

init();
