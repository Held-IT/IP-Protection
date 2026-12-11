/**
 * IP Protection service worker.
 *
 *  - keeps the declarativeNetRequest rules in sync with the settings;
 *  - sends a tab to the warning page when it navigates to a blocked domain;
 *  - keeps the blocked-request counter;
 *  - answers messages from the popup and the warning page.
 *
 * Nothing leaves the device and no visited URLs are stored.
 */

import { BLOCKED_DOMAINS, isBuiltIn, serviceNameFor } from '../common/blocklist.js';
import { matchDomain } from '../common/domains.js';
import {
  addAllowedDomain,
  addCustomDomain,
  addTabBypass,
  clearAllTabBypasses,
  clearTabBypasses,
  getState,
  hasTabBypass,
  incrementBlockedCount,
  removeAllowedDomain,
  removeCustomDomain,
  resetBlockedCount,
  setEnabled,
  KEYS
} from '../common/storage.js';
import { buildBypassRule, buildDynamicRules, nextSessionRuleId } from '../common/rules.js';
import { t } from '../common/i18n.js';

const WARNING_PAGE = chrome.runtime.getURL('src/warning/warning.html');
const BLOCKED_BY_CLIENT = 'BLOCKED_BY_CLIENT';
const BADGE_ON = '#d9440a';
const BADGE_OFF = '#85878c';

/**
 * `onBeforeNavigate` and `onErrorOccurred` can both fire for the same
 * navigation. Keeping this in memory is fine: if the worker restarts, the
 * navigation has long been handled.
 * @type {Map<string, number>}
 */
const recentlyHandled = new Map();
const HANDLED_TTL_MS = 5000;

/**
 * @param {{customBlocklist: string[]}} state
 * @returns {string[]}
 */
function blockedDomainsFor(state) {
  return [...BLOCKED_DOMAINS, ...state.customBlocklist];
}

/* ---------------------------------------------------------------------------
 * Rule sync
 * ------------------------------------------------------------------------ */

let syncQueue = Promise.resolve();

/**
 * Rebuilds the dynamic rules from the current settings and updates the badge.
 * Calls are queued so concurrent changes can never interleave two
 * `updateDynamicRules` calls.
 *
 * @returns {Promise<void>}
 */
function syncRules() {
  const run = syncQueue.then(doSync, doSync);
  syncQueue = run.catch((error) => console.error('IP Protection: rule sync failed', error));
  return run;
}

async function doSync() {
  const state = await getState();
  const existing = await chrome.declarativeNetRequest.getDynamicRules();
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: existing.map((rule) => rule.id),
    addRules: state.enabled ? buildDynamicRules(blockedDomainsFor(state), state.allowlist) : []
  });
  await updateBadge(state.enabled, state.blockedCount);
}

/**
 * @param {boolean} enabled
 * @param {number} blockedCount
 */
async function updateBadge(enabled, blockedCount) {
  if (!enabled) {
    await chrome.action.setBadgeBackgroundColor({ color: BADGE_OFF });
    await chrome.action.setBadgeText({ text: t('badgeOff') });
    return;
  }
  await chrome.action.setBadgeBackgroundColor({ color: BADGE_ON });
  await chrome.action.setBadgeTextColor?.({ color: '#ffffff' });
  // The badge fits about four characters; the exact number is in the popup.
  await chrome.action.setBadgeText({ text: blockedCount ? (blockedCount < 1000 ? String(blockedCount) : '999+') : '' });
}

/* ---------------------------------------------------------------------------
 * Intercepting navigations
 * ------------------------------------------------------------------------ */

/**
 * @param {string} url
 * @param {number} tabId
 * @returns {Promise<string|null>} the blocked domain, or null
 */
async function shouldIntercept(url, tabId) {
  if (!url || !/^https?:/i.test(url)) return null;

  const state = await getState();
  if (!state.enabled) return null;

  let hostname;
  try {
    hostname = new URL(url).hostname;
  } catch {
    return null;
  }

  const blockedDomain = matchDomain(hostname, blockedDomainsFor(state));
  if (!blockedDomain) return null;
  if (matchDomain(hostname, state.allowlist)) return null;
  if (await hasTabBypass(tabId, blockedDomain)) return null;
  return blockedDomain;
}

/**
 * @param {number} tabId
 * @param {string} url
 * @returns {boolean} true if this navigation was not handled yet
 */
function claimNavigation(tabId, url) {
  const key = `${tabId}|${url}`;
  const now = Date.now();
  for (const [entry, timestamp] of recentlyHandled) {
    if (now - timestamp > HANDLED_TTL_MS) recentlyHandled.delete(entry);
  }
  if (recentlyHandled.has(key)) return false;
  recentlyHandled.set(key, now);
  return true;
}

/**
 * @param {number} tabId
 * @param {string} url
 * @param {string} blockedDomain
 */
async function showWarning(tabId, url, blockedDomain) {
  const params = new URLSearchParams({ url, domain: blockedDomain, service: serviceNameFor(blockedDomain) });
  if (!isBuiltIn(blockedDomain)) params.set('custom', '1');

  try {
    await chrome.tabs.update(tabId, { url: `${WARNING_PAGE}?${params}` });
  } catch (error) {
    // The tab may have been closed in the meantime.
    console.debug('IP Protection: could not show warning page', error);
  }

  const total = await incrementBlockedCount();
  const { enabled } = await getState();
  await updateBadge(enabled, total);
}

/** @param {{ frameId: number, tabId: number, url: string }} details */
async function onNavigation(details) {
  if (details.frameId !== 0 || details.tabId < 0) return;
  const blockedDomain = await shouldIntercept(details.url, details.tabId);
  if (!blockedDomain) return;
  if (!claimNavigation(details.tabId, details.url)) return;
  await showWarning(details.tabId, details.url, blockedDomain);
}

// Regular navigation: intercept before the request leaves the browser.
chrome.webNavigation.onBeforeNavigate.addListener(onNavigation);

// Safety net: a server-side redirect to a grabber never passes
// onBeforeNavigate, but declarativeNetRequest still blocks it.
chrome.webNavigation.onErrorOccurred.addListener((details) => {
  if (!String(details.error || '').includes(BLOCKED_BY_CLIENT)) return;
  return onNavigation(details);
});

/* ---------------------------------------------------------------------------
 * Temporary exceptions ("Open anyway")
 * ------------------------------------------------------------------------ */

/**
 * @param {number} tabId
 * @param {string} domain
 */
async function addBypass(tabId, domain) {
  const sessionRules = await chrome.declarativeNetRequest.getSessionRules();
  const alreadyPresent = sessionRules.some(
    (rule) => rule.condition?.tabIds?.includes(tabId) && rule.condition?.requestDomains?.includes(domain)
  );
  if (!alreadyPresent) {
    await chrome.declarativeNetRequest.updateSessionRules({
      addRules: [buildBypassRule(nextSessionRuleId(sessionRules), tabId, domain)]
    });
  }
  await addTabBypass(tabId, domain);
}

chrome.tabs.onRemoved.addListener(async (tabId) => {
  const domains = await clearTabBypasses(tabId);
  if (!domains.length) return;
  const sessionRules = await chrome.declarativeNetRequest.getSessionRules();
  const removeRuleIds = sessionRules.filter((rule) => rule.condition?.tabIds?.includes(tabId)).map((rule) => rule.id);
  if (removeRuleIds.length) await chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds });
});

/* ---------------------------------------------------------------------------
 * Messages from the popup and the warning page
 * ------------------------------------------------------------------------ */

/**
 * @param {string} value
 * @returns {boolean}
 */
function isWebUrl(value) {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

/**
 * @param {any} message
 * @param {chrome.runtime.MessageSender} sender
 * @returns {Promise<any>}
 */
async function handleMessage(message, sender) {
  const tabId = sender.tab?.id;

  switch (message?.type) {
    case 'getStatus': {
      const state = await getState();
      return { ...state, blocklistSize: new Set(blockedDomainsFor(state)).size };
    }

    case 'setEnabled':
      await setEnabled(message.enabled);
      await syncRules();
      return { ok: true };

    case 'allowDomain': {
      const allowlist = await addAllowedDomain(message.domain);
      await syncRules();
      return { ok: true, allowlist };
    }

    case 'removeAllowedDomain': {
      const allowlist = await removeAllowedDomain(message.domain);
      await syncRules();
      return { ok: true, allowlist };
    }

    case 'addCustomDomain': {
      const customBlocklist = await addCustomDomain(message.domain);
      await syncRules();
      return { ok: true, customBlocklist };
    }

    case 'removeCustomDomain': {
      const customBlocklist = await removeCustomDomain(message.domain);
      await syncRules();
      return { ok: true, customBlocklist };
    }

    case 'proceedOnce':
      if (typeof tabId !== 'number') return { ok: false, error: t('errNoTab') };
      await addBypass(tabId, message.domain);
      return { ok: true };

    case 'openUrl':
      if (typeof tabId !== 'number') return { ok: false, error: t('errNoTab') };
      if (!isWebUrl(message.url)) return { ok: false, error: 'Invalid URL' };
      await chrome.tabs.update(tabId, { url: message.url });
      return { ok: true };

    case 'closeTab':
      if (typeof tabId !== 'number') return { ok: false, error: t('errNoTab') };
      await chrome.tabs.remove(tabId);
      return { ok: true };

    case 'resetCount': {
      await resetBlockedCount();
      const { enabled } = await getState();
      await updateBadge(enabled, 0);
      return { ok: true };
    }

    default:
      return { ok: false, error: `Unknown message type: ${message?.type}` };
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // Only our own pages may talk to the worker.
  if (sender.id !== chrome.runtime.id) return false;
  handleMessage(message, sender)
    .then(sendResponse)
    .catch((error) => sendResponse({ ok: false, error: String(error?.message || error) }));
  return true; // respond asynchronously
});

/* ---------------------------------------------------------------------------
 * Lifecycle
 * ------------------------------------------------------------------------ */

chrome.runtime.onInstalled.addListener(() => syncRules());

chrome.runtime.onStartup.addListener(() => {
  clearAllTabBypasses().catch(() => {});
  syncRules();
});

// Keep rules and badge in step with settings changed through any path.
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if (changes[KEYS.ENABLED] || changes[KEYS.ALLOWLIST] || changes[KEYS.CUSTOM_BLOCKLIST]) syncRules();
});

// Also run whenever the service worker starts.
syncRules();
