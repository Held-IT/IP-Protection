# Privacy policy

_Last updated: 11 December 2026_

IP Protection is a browser extension published by Held IT. It is built to protect your privacy, and it does not collect any personal data.

## What the extension stores

Only on your own device, in the browser's extension storage:

- whether protection is switched on or off;
- the number of requests it has blocked (a single number);
- the domains you add to your own blocklist or allowlist;
- for "Open anyway": which domain you allowed in which tab, until the browser closes.

It does not store the addresses you visit, page contents, timestamps or any identifiers.

## What the extension sends

Nothing. The extension has no server, no analytics and no third-party code. It makes no network requests of its own.

## Permissions

- `declarativeNetRequest`: lets Chrome block requests to known IP grabber domains. Chrome evaluates the rules; the extension does not see the requests.
- `webNavigation`: lets the extension notice that a tab is about to open a blocked domain, so it can show its warning page instead. The address is checked against the blocklist and then discarded.
- `storage`: keeps the settings listed above on your device.

## Contact

Questions? Open an issue at https://github.com/Held-IT/IP-Protection/issues.
