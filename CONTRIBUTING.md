# Contributing

Thanks for helping. Most useful contributions are new grabber domains and translations.

## Adding a domain

1. Add an entry to `src/common/blocklist.js`:

   ```js
   { domain: 'example-logger.com', service: 'Name of the service' },
   ```

   - Use the bare domain; it covers all subdomains.
   - Internationalised domains go in punycode: `node -p "require('url').domainToASCII('yoütu.be')"`.
   - Leave `service` empty if you don't know who runs it.

2. Mention in the pull request how you know the domain is used for IP logging (a public source or a screenshot of the service offering it).
3. Run `npm test`.

Please don't add legitimate services that merely show you your own IP address (ipinfo.io, ipify.org and similar). Websites use them for normal purposes and blocking them would break those sites.

## Adding or fixing a translation

1. Copy `_locales/en/messages.json` to `_locales/<code>/messages.json`, using Chrome's locale codes (`sv`, `tr`, `pt_PT`, `zh_TW`…).
2. Translate only the `message` values. Keep the keys and every `$PLACEHOLDER$` with its `placeholders` block. The `description` fields are notes for translators and can be dropped.
3. Keep `badgeOff` at four characters or fewer, and `extDescription` at 132 or fewer.
4. Run `npm test`; it checks that every locale has all keys and placeholders.

To see the result, start Chrome in that language (`chrome --lang=sv`) or use the preview server: `npm run preview`, then open `http://localhost:5178/src/popup/popup.html?lang=sv`.

## Code changes

- No build step and no runtime dependencies. Keep it that way.
- Run `npm test`, `npm run typecheck` and, if you have Edge or Chromium installed, `node scripts/e2e.mjs`.
- Any new permission needs a very good reason; it shows up as a warning to every user.
