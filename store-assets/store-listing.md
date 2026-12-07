# Chrome Web Store listing: AccessCheck by Judesk

Copy these fields directly into the Developer Dashboard. Re-check the live dashboard field limits before pasting (they change occasionally); the lengths below are written to fit comfortably under typical limits.

## Listing title
```
AccessCheck by Judesk
```

## Short summary (132 characters max)
```
Check webpage accessibility and understand detected issues. Local scan, no server, no account.
```
(96 characters, leaving room if Google trims differently.)

## Category
Pick the closest available option in the dashboard. In order of preference:
1. Accessibility (if offered)
2. Developer Tools
3. Productivity

## Full description
```
AccessCheck by Judesk helps you review the accessibility of the webpage you're currently viewing, right in your browser, with nothing sent to a server.

HOW IT WORKS
Click the extension icon, press "Scan this page," and get a categorized list of accessibility findings: what was detected, why it matters, exactly where it is on the page, and a practical suggestion for fixing it.

WHAT'S INCLUDED
Accessibility scan: automated checks powered by the axe-core engine, covering images, forms, links, buttons, headings, landmarks, and more.
Element highlighting: see exactly where each issue is on the page.
Color contrast checker: automated scanning plus a manual two-color tester with WCAG ratio math and suggested alternatives.
Page structure analyzer: a clear outline of headings, landmarks, links, buttons, images, and forms.
Guided keyboard review: a step-by-step manual test for keyboard-only navigation. Automated tools can't fully certify this, so we don't pretend to.
Reports: export your findings as an HTML or PDF report.
Local scan history: save, revisit, and delete past scans on your own device.

PRIVACY FIRST
Scans are processed entirely in your browser. No page content is transmitted to Judesk Tech or any third party. There's no account, no server, and no telemetry. Scan history, if you enable it, is stored only in your browser's local storage and can be deleted at any time.

HONEST ABOUT ITS LIMITS
Automated tools catch many real issues, but not everything. AccessCheck by Judesk doesn't claim to certify WCAG or legal compliance, and it clearly labels findings that need a human's judgment instead of guessing.

WHO IT'S FOR
Independent developers, WordPress implementers, small agencies, designers, and site owners who want a fast, plain-language first-pass accessibility review without paying for or logging into a separate tool.

Developed and published by Judesk Tech.
```

## Screenshot shot list

Chrome Web Store screenshots need to be 1280x800 or 640x400 px, PNG or JPEG, no alpha transparency. Take these against a real page with real findings (not a blank or empty state) once the extension is live:

1. Scan this page: popup freshly opened, before scanning, showing the primary action and the "nothing is sent to a server" line.
2. Results overview: after a scan, showing the severity chips and a few finding cards in the Findings tab.
3. Finding detail: a single finding card fully visible, with title, badge, description, rule, selector, suggested fix, and the Locate element button.
4. Contrast tool: the Contrast tab showing automated results plus the manual color tester with a ratio displayed.
5. Page structure: the Structure tab showing headings, landmarks, and links output.
6. Reports and history: either the export buttons in the Findings tab, or the History tab with a saved scan.

Take them at the real popup width (400px) using a page with genuine, varied findings, not a synthetic or empty one, since the dashboard rejects screenshots that don't reflect real functionality.

## Fields to fill once the other pages are published

| Dashboard field | Value |
|---|---|
| Homepage URL | `https://judesktech.com/` |
| Support URL | the published support page (see support-page.md) |
| Privacy policy URL | the published privacy policy (see privacy-policy.md) |

## Permission justifications (paste into the dashboard's permission justification fields)

**activeTab**
```
Used to read the content of the tab the user is currently viewing, only after the user clicks the extension icon and presses "Scan this page." Never accesses any other tab.
```

**scripting**
```
Used to inject the extension's own bundled, locally packaged scanning scripts into the active tab after the user explicitly clicks "Scan this page." No remote or dynamically fetched code is ever executed.
```

**storage**
```
Used to save the user's settings and optional local scan history using chrome.storage.local. No data is synced to any account or external service.
```
