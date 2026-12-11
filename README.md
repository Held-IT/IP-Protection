<p align="center">
  <img src="assets/icon-512.png" width="96" height="96" alt="" />
</p>

<h1 align="center">IP Protection</h1>

<p align="center">
  A Chrome extension that stops IP grabber links (Grabify, IPLogger and their look-alike domains) before they load.
  <br />
  <a href="https://chromewebstore.google.com/detail/eaeamojhmmjknpdnoiinjbaildbifehc"><strong>Install from the Chrome Web Store</strong></a>
</p>

<p align="center">
  <img src="store/screenshot-1-warning.png" width="760" alt="The warning page IP Protection shows instead of a Grabify link" />
</p>

## What it does

IP grabbers are link services that log the IP address, approximate location, browser and device of whoever opens the link, then forward them to an innocent-looking page. The links are often disguised as YouTube, Discord or image links.

IP Protection blocks these domains before a single request leaves your browser:

- **Blocks navigations and hidden requests.** Opening a grabber link shows a warning page instead. Grabber URLs hidden in a page as an invisible image, script or `fetch` call are blocked too.
- **You stay in control.** Go back, open the link once in that tab, or allow the domain permanently. Both options ask for confirmation first.
- **Your own blocklist.** Add any domain you don't trust from the popup.
- **Private by design.** No account, no analytics, no server. Nothing you visit is stored or sent anywhere.
- **Available in 10 languages**, with light and dark mode.

## Install

**Chrome Web Store:** [IP Protection](https://chromewebstore.google.com/detail/eaeamojhmmjknpdnoiinjbaildbifehc). Works in Chrome, Edge, Brave, Vivaldi and other Chromium browsers (version 116 or newer).

**From source:**

1. Download or clone this repository.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the folder that contains `manifest.json`.

## Privacy

The extension has no `host_permissions` and no content scripts, so it never reads page content. Blocking is done by Chrome itself through `declarativeNetRequest` rules.

Stored locally (`chrome.storage.local`, never synced): the on/off switch, the counter, and the two domain lists you manage yourself. Exceptions made with "Open anyway" live in `chrome.storage.session` and are gone when the browser closes. No URLs, hostnames or timestamps are stored.

| Permission | Why |
| --- | --- |
| `declarativeNetRequest` | Block requests to the listed domains. Chrome evaluates the rules; the extension never sees the requests. |
| `webNavigation` | Notice that a tab is about to open a blocked domain, so the warning page can be shown instead. |
| `storage` | Keep your settings, lists and counter on this device. |

Full policy: [PRIVACY.md](PRIVACY.md).

## How it works

- `src/background/service-worker.js` turns the built-in list ([`src/common/blocklist.js`](src/common/blocklist.js)) plus your own list into one `declarativeNetRequest` block rule, and your allowlist into an allow rule with a higher priority.
- `webNavigation.onBeforeNavigate` sends the tab to the warning page before the request goes out. `onErrorOccurred` catches server-side redirects to a grabber, which the block rule has already stopped.
- "Open anyway" adds a session rule scoped to that one tab (`tabIds`), removed when the tab closes.

## Development

Requires Node.js 20 or newer. The extension itself has no build step and no runtime dependencies.

```sh
npm install           # TypeScript + Chrome types, used for type checking only
npm test              # unit tests (node:test)
npm run typecheck     # tsc --checkJs over the JSDoc types
npm run build         # dist/ip-protection-<version>.zip for the Web Store
npm run preview       # serve the popup and warning page at http://localhost:5178 with fake chrome.* APIs
node scripts/e2e.mjs  # load the extension in headless Edge/Chromium and test it end to end
npm run assets        # re-render icons and store images from assets/ and store/
```

```
manifest.json
_locales/<lang>/messages.json   translations (en is the source)
icons/                          rendered from assets/icon.svg
src/
  background/service-worker.js  rules, navigation handling, messages
  common/blocklist.js           the built-in list
  common/domains.js             domain normalisation and matching (pure, tested)
  common/rules.js               declarativeNetRequest rule builders (pure, tested)
  common/storage.js             chrome.storage wrapper
  popup/                        toolbar popup
  warning/                      page shown instead of a blocked link
  styles/theme.css              shared styles
store/                          Chrome Web Store images and listing text
scripts/                        build, preview, render and e2e tooling
tests/                          unit tests
```

## Contributing

Know a grabber domain that isn't blocked yet? [Report it](https://github.com/Held-IT/IP-Protection/issues/new?template=new-domain.yml), or add it to `src/common/blocklist.js` and open a pull request. See [CONTRIBUTING.md](CONTRIBUTING.md) for details, including how to add a translation.

## Limitations

- Protection is list-based: a grabber on a brand-new or self-hosted domain is not blocked until it is added.
- A link that first goes through a shortener (bit.ly and similar) is blocked when it reaches the grabber, not at the shortener.

## License

[MIT](LICENSE)

---

<p align="center">Developed by <a href="https://heldit.nl">Held IT</a></p>
