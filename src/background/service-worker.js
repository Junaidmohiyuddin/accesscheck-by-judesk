// Manifest V3 service worker. Coordinates storage/export actions and receives the
// guided keyboard review result posted from the in-page overlay (the popup may be
// closed by the time the user finishes the review).
import { addHistoryRecord } from "../shared/history.js";

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message && message.type === "SAVE_KEYBOARD_REVIEW") {
    const { pageUrl, pageTitle, checkpoints, recordedAt } = message.payload;
    addHistoryRecord({
      type: "keyboard-review",
      pageUrl,
      pageTitle,
      recordedAt,
      checkpoints,
    }).then((entry) => sendResponse({ ok: true, entry }));
    return true; // keep the message channel open for the async response
  }
  return false;
});
