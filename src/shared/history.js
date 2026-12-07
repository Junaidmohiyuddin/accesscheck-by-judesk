// Local scan-history persistence. Uses chrome.storage.local only — no account sync,
// no server. Stores compact findings and metadata; never full page HTML, form values,
// passwords or cookies.
const HISTORY_KEY = "accesscheck_history_v1";
const SETTINGS_KEY = "accesscheck_settings_v1";
const DEFAULT_RETENTION_LIMIT = 50;

async function getHistory() {
  const data = await chrome.storage.local.get(HISTORY_KEY);
  return data[HISTORY_KEY] || [];
}

async function getSettings() {
  const data = await chrome.storage.local.get(SETTINGS_KEY);
  return Object.assign({ retentionLimit: DEFAULT_RETENTION_LIMIT, historyEnabled: true }, data[SETTINGS_KEY] || {});
}

async function saveSettings(settings) {
  await chrome.storage.local.set({ [SETTINGS_KEY]: settings });
}

function stripQueryAndHash(url) {
  try {
    const u = new URL(url);
    return u.origin + u.pathname;
  } catch (e) {
    return url;
  }
}

async function addHistoryRecord(record) {
  const settings = await getSettings();
  if (!settings.historyEnabled) return null;

  const history = await getHistory();
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    recordedAt: record.recordedAt || new Date().toISOString(),
    type: record.type, // "scan" | "keyboard-review"
    pageOrigin: stripQueryAndHash(record.pageUrl || ""),
    pageTitle: record.pageTitle || "",
    extensionVersion: chrome.runtime.getManifest().version,
    engineVersion: record.engineVersion || null,
    counts: record.counts || null,
    findings: record.findings || null,
    checkpoints: record.checkpoints || null,
  };

  history.unshift(entry);
  const limit = settings.retentionLimit || DEFAULT_RETENTION_LIMIT;
  const trimmed = history.slice(0, limit);
  await chrome.storage.local.set({ [HISTORY_KEY]: trimmed });
  return entry;
}

async function deleteHistoryRecord(id) {
  const history = await getHistory();
  const filtered = history.filter((h) => h.id !== id);
  await chrome.storage.local.set({ [HISTORY_KEY]: filtered });
}

async function clearHistory() {
  await chrome.storage.local.set({ [HISTORY_KEY]: [] });
}

export { getHistory, getSettings, saveSettings, addHistoryRecord, deleteHistoryRecord, clearHistory };
