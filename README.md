# AccessCheck by Judesk

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-brightgreen.svg)](manifest.json)
[![Release](https://img.shields.io/github/v/release/Junaidmohiyuddin/accesscheck-by-judesk)](https://github.com/Junaidmohiyuddin/accesscheck-by-judesk/releases)
[![Chrome Web Store](https://img.shields.io/badge/Chrome%20Web%20Store-Install-4285F4?logo=googlechrome&logoColor=white)](https://chromewebstore.google.com/detail/accesscheck-by-judesk/paehocaconojmbhccamoljonflmghoba)

A free, local-first Chrome extension that audits the accessibility of the webpage you're currently viewing. No server, no account, nothing about the pages you scan is ever transmitted anywhere.

**[Install it from the Chrome Web Store](https://chromewebstore.google.com/detail/accesscheck-by-judesk/paehocaconojmbhccamoljonflmghoba)**

Developed and published by [Judesk Tech](https://judesktech.com/).

## Screenshots

| Findings | Contrast | Structure |
|---|---|---|
| ![Findings tab showing accessibility scan results](docs/screenshots/findings.jpg) | ![Contrast tab showing automated contrast scan results](docs/screenshots/contrast.jpg) | ![Structure tab showing page headings and landmarks](docs/screenshots/structure.jpg) |

## What it does

- **Accessibility scan**, powered by the [axe-core](https://github.com/dequelabs/axe-core) engine, with each finding explained in plain language alongside the rule ID, selector, and a suggested fix.
- **Element highlighting**, so you can see exactly where an issue is on the page.
- **Color contrast checker**, both an automated pass over the page and a manual two-color tester with WCAG ratio math and suggested alternatives.
- **Page structure analyzer**, showing headings, landmarks, links, buttons, images, and forms, with problems flagged.
- **Guided keyboard review**, a step-by-step manual test for keyboard-only navigation. The extension never simulates keystrokes or clicks; the user drives it.
- **Reports**, exported as HTML or PDF.
- **Local scan history**, stored only in `chrome.storage.local`, never synced anywhere.

## Why it's built this way

Everything runs inside the browser. There's no backend, no telemetry, and no account system, by design, not as a missing feature. See `store-assets/privacy-policy.md` for the full data-handling disclosure.

## Project layout

```
manifest.json              Manifest V3 configuration
icons/                     Generated toolbar/store icons (not committed, see Setup)
lib/
  axe.min.js               Vendored axe-core (not committed, see Setup)
  jspdf.umd.min.js         Vendored jsPDF (not committed, see Setup)
  fonts/                   Self-hosted IBM Plex Sans / JetBrains Mono (woff2 not committed)
src/
  background/              Manifest V3 service worker
  content/                 Functions injected into the active tab via chrome.scripting
  popup/                   The extension's popup UI (HTML/CSS/JS)
  shared/                  Pure modules used by both the popup and the service worker
scripts/                   Build helpers (icon generator, dev static server, vendor setup)
store-assets/              Drafts for the Chrome Web Store listing, privacy policy, and support/product pages
docs/screenshots/          Screenshots used in this README
```

## Setup

The repository ships only the code we wrote. Two third-party libraries and the generated icon/font binaries are left out of version control on purpose (standard practice for vendored build artifacts) and are restored with one command:

```bash
npm install
npm run setup   # vendors axe-core and jsPDF into lib/
npm run icons   # generates icons/icon16.png, icon48.png, icon128.png
```

You'll also need the two self-hosted font files in `lib/fonts/` (`ibm-plex-sans.woff2`, `jetbrains-mono.woff2`), fetched once from Google Fonts and served locally so the popup never makes a runtime network request. Download them from the [Google Fonts API](https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&display=swap) (the "latin" subset `woff2` URLs) and place them at those paths, or substitute any system sans/mono font in `lib/fonts/fonts.css` if you'd rather skip that step for local development.

## Loading the extension

1. Open `chrome://extensions`.
2. Enable Developer mode.
3. Click **Load unpacked** and select this project's root folder (the one containing `manifest.json`).

## Permissions

Only `activeTab`, `scripting`, and `storage`, no host permissions, no `tabs`, no analytics. Each one is justified in `store-assets/store-listing.md`.

## License

MIT, see `LICENSE`.
