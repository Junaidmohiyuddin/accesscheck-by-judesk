# AccessCheck by Judesk: Help & Documentation

*Publish this at a URL such as `https://judesktech.com/support/accesscheck/`. Use that exact live URL in the Chrome Web Store "Support URL" field once published.*

## What is AccessCheck by Judesk?

AccessCheck by Judesk is a free Chrome extension that checks the accessibility of the webpage you're currently viewing. It runs entirely in your browser. There's no account, no server, and nothing about the pages you scan is sent to Judesk Tech.

It helps you find and understand accessibility issues: missing alt text, poor color contrast, unlabeled form fields, heading structure problems, and more, each with a plain-language explanation and a suggested fix.

## Installing

1. Open the AccessCheck by Judesk listing on the Chrome Web Store.
2. Click Add to Chrome, then confirm the permissions prompt.
3. Optional: click the puzzle-piece icon in your toolbar and pin AccessCheck by Judesk for one-click access.

## Running a scan

1. Open the webpage you want to check.
2. Click the AccessCheck by Judesk icon in your toolbar.
3. Click Scan this page.
4. Wait a moment. The scan runs locally in your browser.
5. Review the summary (counts by severity) and the list of findings.
6. Click Locate element on any finding to highlight exactly where it is on the page.

## Understanding your results

Each finding includes:
- Impact: Critical, Serious, Moderate, Minor, or "Needs review" (meaning the scanner couldn't determine this automatically and a human should check it)
- Rule: the specific accessibility rule that was checked
- Description: what was detected and why it matters
- Selector: where the element is in the page
- Suggested fix: practical guidance, not an automatic change to your site

Automated results are not a certification of WCAG or legal compliance. Automated tools reliably catch many issues, but they can't fully judge things like whether alt text is meaningful, whether reading order makes sense, or whether every keyboard interaction works as intended. Some of that still needs a human.

## The Contrast tool

The Contrast tab shows an automated scan of text and background color pairs against WCAG thresholds, plus a manual tester where you can pick two colors yourself and check the ratio. Some elements are marked "manual review required." That happens when the tool can't reliably determine the real rendered background, for example behind a gradient, an image, or overlapping elements. It's the tool being honest about its limits, not a false result.

One known quirk: if a page uses scroll-triggered animations (text that fades or changes color as you scroll), a scan taken before you've scrolled to that section can occasionally report colors mid-animation. If a contrast result looks surprising, scroll to that section first and re-scan.

## The Structure tab

Shows the page's headings, landmarks, links, buttons, images, and forms, and flags things like missing alt attributes, empty links or buttons, or unlabeled form fields.

## The Keyboard tab

Opens a guided review panel on the page itself, not just in the popup. You test the page yourself with Tab, Shift+Tab, Enter, Space, and arrow keys, marking each checkpoint as Pass, Issue found, or Not tested. The extension never simulates keystrokes or clicks for you. This is always a manual, human-driven check.

## Exporting reports and using history

- Export HTML report and Export PDF report (Findings tab) save a report of your current scan to your device.
- The History tab saves past scans locally on your device, if enabled in Settings, so you can revisit or delete them later.
- Nothing is ever uploaded. Exports and history stay on your computer.

## Privacy

See our full Privacy Policy for details. In short: no servers, no accounts, no analytics, and nothing about scanned pages is ever transmitted.

## Known limitations

- This is a single-page scanner, not a site-wide crawler.
- It does not guarantee full accessibility or legal compliance.
- Some checks (contrast behind complex CSS, keyboard usability, meaningful alt text) require human judgment that automation can't fully replace.
- Scroll-triggered animations can occasionally affect contrast scan accuracy if a section hasn't rendered its final state yet.

## Troubleshooting

- Scan button does nothing, or errors: check whether you're on a restricted page. `chrome://` pages, the Chrome Web Store, and PDF viewers can't be scanned.
- Page still loading: wait for it to finish, then scan again.
- Dynamic content changed after scanning: re-run the scan after the page content settles.
- History missing: check that Settings has "Save scan history on this device" enabled, and that your browser profile wasn't reset.

## Contact

Email: info@judesktech.com
Phone: +1 202-490-8260
Website: https://judesktech.com/

You can also use the Report a bug button inside the extension (Settings gear icon), which opens a pre-filled email to us.
