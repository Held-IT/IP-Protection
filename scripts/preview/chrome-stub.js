/**
 * Fake `chrome.*` APIs for previewing extension pages in a normal browser tab.
 * Injected by scripts/preview-server.mjs. Never shipped in the extension.
 *
 * Query parameters:
 *   lang      UI language (default "en")
 *   scenario  "default" | "fresh" | "off"
 */
(() => {
  const params = new URLSearchParams(location.search);
  const lang = params.get('lang') || 'en';
  const scenario = params.get('scenario') || 'default';

  function loadMessages(code) {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', `/_locales/${code}/messages.json`, false);
    xhr.send();
    return xhr.status === 200 ? JSON.parse(xhr.responseText) : {};
  }

  // Same fallback as Chrome: missing keys come from default_locale.
  const messages = { ...loadMessages('en'), ...loadMessages(lang) };

  function getMessage(key, substitutions) {
    if (key === '@@bidi_dir') return 'ltr';
    const entry = messages[key];
    if (!entry) return '';
    const subs = substitutions == null ? [] : [].concat(substitutions);
    const fill = (text) => text.replace(/\$(\d)/g, (_, n) => subs[n - 1] ?? '');
    let text = entry.message;
    for (const [name, placeholder] of Object.entries(entry.placeholders || {})) {
      text = text.replace(new RegExp(`\\$${name}\\$`, 'gi'), fill(placeholder.content));
    }
    return fill(text);
  }

  const scenarios = {
    default: {
      enabled: true,
      blockedCount: 27,
      allowlist: ['iplogger.org'],
      customBlocklist: ['sketchy-links.example', 'tracker.example.net']
    },
    fresh: { enabled: true, blockedCount: 0, allowlist: [], customBlocklist: [] },
    off: { enabled: false, blockedCount: 27, allowlist: [], customBlocklist: [] }
  };
  const state = structuredClone(scenarios[scenario] || scenarios.default);
  const BUILTIN = 62;

  const handlers = {
    getStatus: () => ({ ...state, blocklistSize: BUILTIN + state.customBlocklist.length }),
    setEnabled: (m) => ((state.enabled = Boolean(m.enabled)), { ok: true }),
    resetCount: () => ((state.blockedCount = 0), { ok: true }),
    removeAllowedDomain: (m) => {
      state.allowlist = state.allowlist.filter((d) => d !== m.domain);
      return { ok: true, allowlist: state.allowlist };
    },
    addCustomDomain: (m) => {
      const domain = String(m.domain || '').trim().toLowerCase();
      if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain)) return { ok: false, error: 'invalid' };
      if (!state.customBlocklist.includes(domain)) state.customBlocklist.push(domain);
      state.customBlocklist.sort();
      return { ok: true, customBlocklist: state.customBlocklist };
    },
    removeCustomDomain: (m) => {
      state.customBlocklist = state.customBlocklist.filter((d) => d !== m.domain);
      return { ok: true, customBlocklist: state.customBlocklist };
    }
  };

  window.chrome = {
    i18n: { getMessage, getUILanguage: () => lang },
    runtime: {
      getURL: (path) => `/${path}`,
      getManifest: () => ({ version: 'preview', homepage_url: 'https://github.com/Held-IT/IP-Protection' }),
      sendMessage: async (message) => {
        const handler = handlers[message?.type];
        return handler ? handler(message) : { ok: true };
      }
    },
    tabs: { create: ({ url }) => window.open(url, '_blank') }
  };
})();
