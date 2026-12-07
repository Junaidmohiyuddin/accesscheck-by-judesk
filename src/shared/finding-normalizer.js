// Converts raw axe-core results into the extension's stable internal finding schema.
// Internal schema version is tracked so history records remain interpretable across releases.
const FINDING_SCHEMA_VERSION = 1;

const IMPACT_ORDER = { critical: 0, serious: 1, moderate: 2, minor: 3 };

function normalizeAxeResults(axeResults) {
  const findings = [];

  for (const node of axeResults.violations || []) {
    for (const target of node.nodes || []) {
      findings.push(buildFinding(node, target, "violation"));
    }
  }
  for (const node of axeResults.incomplete || []) {
    for (const target of node.nodes || []) {
      findings.push(buildFinding(node, target, "incomplete"));
    }
  }

  findings.sort((a, b) => {
    const ai = IMPACT_ORDER[a.impact] ?? 9;
    const bi = IMPACT_ORDER[b.impact] ?? 9;
    return ai - bi;
  });

  return {
    schemaVersion: FINDING_SCHEMA_VERSION,
    engine: "axe-core",
    engineVersion: (axeResults.testEngine && axeResults.testEngine.version) || "unknown",
    scanTime: new Date().toISOString(),
    url: axeResults.url || "",
    passesCount: (axeResults.passes || []).length,
    inapplicableCount: (axeResults.inapplicable || []).length,
    findings,
  };
}

function buildFinding(rule, target, status) {
  const selector = Array.isArray(target.target) ? target.target.join(" ") : String(target.target || "");
  return {
    ruleId: rule.id,
    title: rule.help || rule.description || rule.id,
    impact: status === "incomplete" ? (rule.impact || "moderate") : (rule.impact || null),
    description: rule.description || "",
    helpUrl: rule.helpUrl || "",
    selector,
    htmlSnippet: (target.html || "").slice(0, 300),
    suggestedFix: buildSuggestedFix(rule, target),
    confidence: status === "incomplete" ? "needs-manual-review" : "automated",
    status,
    tags: rule.tags || [],
  };
}

function buildSuggestedFix(rule, target) {
  // General remediation guidance derived from the rule's own failure summary.
  // This is advisory text only — never an automatic site edit.
  if (target.failureSummary) {
    return target.failureSummary.replace(/^Fix (any|all) of the following:\s*/i, "");
  }
  return "Review the element against the linked rule guidance and apply the appropriate fix manually.";
}

export { normalizeAxeResults, FINDING_SCHEMA_VERSION };
