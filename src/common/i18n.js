/**
 * Small helper layer over `chrome.i18n`.
 *
 * HTML elements are translated through data attributes, so the markup holds
 * no fixed strings (the text inside an element is the English fallback):
 *
 *   <h1 data-i18n="warningHeading">…</h1>
 *   <button data-i18n="allowlistRemove"
 *           data-i18n-attr="title:allowlistRemove">…</button>
 *
 * `data-i18n` replaces `textContent`; `data-i18n-attr` holds comma-separated
 * `attribute:key` pairs.
 */

/**
 * Returns a translated string.
 *
 * @param {string} key key from `_locales/<lang>/messages.json`
 * @param {string|string[]} [substitutions] values for $PLACEHOLDER$ fields
 * @returns {string} empty string when the key does not exist
 */
export function t(key, substitutions) {
  return chrome.i18n.getMessage(key, substitutions);
}

/**
 * Translates a document: sets `lang` and `dir` on `<html>` and fills every
 * element that has a `data-i18n` or `data-i18n-attr` attribute.
 *
 * @param {ParentNode} [root] limit the work to part of the page
 */
export function localizeDocument(root = document) {
  const html = document.documentElement;
  html.lang = chrome.i18n.getUILanguage();

  // `@@bidi_dir` is 'ltr' or 'rtl' depending on the UI language.
  const direction = t('@@bidi_dir');
  if (direction) html.dir = direction;

  for (const element of /** @type {NodeListOf<HTMLElement>} */ (root.querySelectorAll('[data-i18n]'))) {
    const message = t(element.dataset.i18n);
    if (message) element.textContent = message;
  }

  for (const element of /** @type {NodeListOf<HTMLElement>} */ (root.querySelectorAll('[data-i18n-attr]'))) {
    for (const pair of element.dataset.i18nAttr.split(',')) {
      const [attribute, key] = pair.split(':').map((part) => part.trim());
      if (!attribute || !key) continue;
      const message = t(key);
      if (message) element.setAttribute(attribute, message);
    }
  }
}

/**
 * Number formatting in the browser UI language (grouping, separators and
 * digits differ per language).
 *
 * @returns {Intl.NumberFormat}
 */
export function createNumberFormat() {
  return new Intl.NumberFormat(chrome.i18n.getUILanguage());
}
