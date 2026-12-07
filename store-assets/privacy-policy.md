# Privacy Policy: AccessCheck by Judesk

*Last updated: [insert publish date]*

AccessCheck by Judesk is a Chrome extension developed by Judesk Tech. This policy explains what the extension does and does not do with your data. It covers the extension only. For Judesk Tech's website privacy practices, see the main site privacy policy.

## Summary

AccessCheck by Judesk runs entirely inside your browser. It has no server, no database, and it does not transmit the content of pages you scan to Judesk Tech or to any third party.

## What the extension accesses

| Data | When | Why | Where it goes |
|---|---|---|---|
| The current page's DOM (HTML structure, computed styles, text) | Only when you click "Scan this page" on that tab | To run the accessibility audit you requested | Stays in your browser's memory for that scan; never transmitted |
| Page URL and title | During a scan, and when guided keyboard review results are saved | To label the scan or history entry | Stored locally only, if you have history enabled |
| Scan findings (rule IDs, element selectors, short HTML snippets, severity) | After a scan completes | To display results and, optionally, build local history | Stored locally only, if you have history enabled |
| Guided keyboard review notes you type | Only if you use that feature | To record your manual test outcomes | Stored locally only, if you have history enabled |
| Your settings (history on or off, retention limit) | Whenever you change them | To remember your preferences | Stored locally only |

None of the data above is ever sent to Judesk Tech's servers, to an analytics service, or to an advertiser, because the extension doesn't use any such servers or services.

## What the extension never collects

- Full page HTML (only compact, de-identified findings: rule ID, short selector, a short HTML snippet under a few hundred characters)
- Passwords, cookies, or form field values
- Your browsing history across other tabs or sites
- Your identity, account information, or location
- Analytics or usage telemetry of any kind

## Local storage and deletion

Scan history (if enabled) is stored using Chrome's `storage.local` API, which keeps data only on your own device, inside your own browser profile. It never syncs to a Judesk Tech account, because there is no account system.

You can at any time:
- Delete a single history entry (History tab, Delete)
- Clear all history at once (History tab, Clear all history)
- Turn history off entirely (Settings, "Save scan history on this device")
- Remove all extension data permanently by uninstalling the extension from `chrome://extensions`

## Reports you export

PDF and HTML reports are generated entirely on your device and saved to a location you choose, using your browser's normal download or save behavior. Judesk Tech never receives a copy of any report you export.

## Permissions this extension requests, and why

- **activeTab** lets the extension read the tab you're currently viewing, only after you click the extension icon. It cannot access any other tab.
- **scripting** lets the extension inject its bundled, locally packaged scanning code into the active tab after you click "Scan this page." No code is ever downloaded from the internet and run.
- **storage** lets the extension save your settings and optional scan history locally.

The extension does not request host permissions, the `tabs` permission, cookies, browsing history, geolocation, or notifications access.

## If you contact us

If you email us (for example, using the "Report a bug" button in the extension, or at info@judesktech.com), we receive whatever you choose to include in that email, through your own email provider. The extension doesn't submit anything automatically or silently. We use what you send only to respond to you and fix the issue you reported.

## Changes to this policy

If this policy changes, we'll publish the updated version at this same page, with a new "Last updated" date.

## Contact

Judesk Tech
Email: info@judesktech.com
Phone: +1 202-490-8260
Website: https://judesktech.com/
