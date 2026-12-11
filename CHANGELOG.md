# Changelog

## 1.1.0

**New**

- Your own blocklist: add any domain from the popup and it is blocked like the built-in list.
- New logo and a calmer design for the popup and warning page, following the system's light or dark mode.
- 15 more Grabify alias domains on the built-in list.
- Links to the source code and to report a new grabber domain, right from the popup.

**Fixed**

- The `yoütu.be` alias was listed under the wrong punycode (`xn--yutu-2qa.be`, which is `yutõu.be`) and was never blocked. It is now `xn--yotu-1ra.be`.
- Quick successive changes (for example two blocked requests at once) could overwrite each other's counter or settings. All writes now go through a queue.
- Rule updates could run concurrently and fail; they are now serialised.

**Privacy**

- Dropped the `declarativeNetRequestFeedback` permission. It only worked for unpacked installs and is not needed.

**Under the hood**

- All blocked domains now share one rule instead of one rule per domain.
- Unit tests, type checking, an end-to-end test in a real browser, and CI on GitHub.

## 1.0.0

First release.
