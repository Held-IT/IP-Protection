/**
 * Thin layer over `chrome.storage`.
 *
 * Settings live in `chrome.storage.local` (stays on this device, never
 * synced). Temporary per-tab exceptions live in `chrome.storage.session` and
 * disappear when the browser closes.
 *
 * Deliberately not stored: visited URLs, hostnames or timestamps. Only a
 * counter, an on/off flag and the two domain lists the user manages.
 *
 * All read-modify-write operations go through one queue, so two quick changes
 * (for example a blocked navigation and a blocked image at the same moment)
 * can never overwrite each other.
 */

import { normalizeDomain } from './domains.js';

export const KEYS = {
  ENABLED: 'enabled',
  ALLOWLIST: 'allowlist',
  CUSTOM_BLOCKLIST: 'customBlocklist',
  BLOCKED_COUNT: 'blockedCount'
};

const DEFAULTS = {
  [KEYS.ENABLED]: true,
  [KEYS.ALLOWLIST]: [],
  [KEYS.CUSTOM_BLOCKLIST]: [],
  [KEYS.BLOCKED_COUNT]: 0
};

const BYPASS_KEY = 'tabBypasses';

/** Upper bound for user lists; keeps us far below Chrome's dynamic rule limit. */
export const MAX_LIST_SIZE = 1000;

/** @type {Promise<unknown>} */
let queue = Promise.resolve();

/**
 * Runs `task` after every previously queued task has finished.
 *
 * @template T
 * @param {() => Promise<T>} task
 * @returns {Promise<T>}
 */
function serialized(task) {
  const run = queue.then(task, task);
  queue = run.catch(() => {});
  return run;
}

/**
 * @param {unknown} value
 * @returns {string[]}
 */
function asDomainList(value) {
  return Array.isArray(value) ? value.filter((item) => typeof item === 'string') : [];
}

/**
 * @returns {Promise<{enabled: boolean, allowlist: string[], customBlocklist: string[], blockedCount: number}>}
 */
export async function getState() {
  const stored = await chrome.storage.local.get(DEFAULTS);
  return {
    enabled: stored[KEYS.ENABLED] !== false,
    allowlist: asDomainList(stored[KEYS.ALLOWLIST]),
    customBlocklist: asDomainList(stored[KEYS.CUSTOM_BLOCKLIST]),
    blockedCount: Number(stored[KEYS.BLOCKED_COUNT]) || 0
  };
}

/** @param {boolean} enabled */
export async function setEnabled(enabled) {
  await chrome.storage.local.set({ [KEYS.ENABLED]: Boolean(enabled) });
}

/**
 * @param {string} key one of KEYS.ALLOWLIST / KEYS.CUSTOM_BLOCKLIST
 * @param {string} domain
 * @returns {Promise<string[]>} the updated list
 */
function addToList(key, domain) {
  return serialized(async () => {
    const normalized = normalizeDomain(domain);
    if (!normalized) throw new Error(`Invalid domain: ${domain}`);
    const stored = await chrome.storage.local.get({ [key]: [] });
    const list = asDomainList(stored[key]);
    if (list.includes(normalized)) return list;
    if (list.length >= MAX_LIST_SIZE) throw new Error('List is full');
    const next = [...list, normalized].sort();
    await chrome.storage.local.set({ [key]: next });
    return next;
  });
}

/**
 * @param {string} key
 * @param {string} domain
 * @returns {Promise<string[]>} the updated list
 */
function removeFromList(key, domain) {
  return serialized(async () => {
    const stored = await chrome.storage.local.get({ [key]: [] });
    const next = asDomainList(stored[key]).filter((entry) => entry !== domain);
    await chrome.storage.local.set({ [key]: next });
    return next;
  });
}

export const addAllowedDomain = (domain) => addToList(KEYS.ALLOWLIST, domain);
export const removeAllowedDomain = (domain) => removeFromList(KEYS.ALLOWLIST, domain);
export const addCustomDomain = (domain) => addToList(KEYS.CUSTOM_BLOCKLIST, domain);
export const removeCustomDomain = (domain) => removeFromList(KEYS.CUSTOM_BLOCKLIST, domain);

/**
 * @param {number} [amount]
 * @returns {Promise<number>} the new total
 */
export function incrementBlockedCount(amount = 1) {
  return serialized(async () => {
    const stored = await chrome.storage.local.get({ [KEYS.BLOCKED_COUNT]: 0 });
    const next = (Number(stored[KEYS.BLOCKED_COUNT]) || 0) + amount;
    await chrome.storage.local.set({ [KEYS.BLOCKED_COUNT]: next });
    return next;
  });
}

export function resetBlockedCount() {
  return serialized(() => chrome.storage.local.set({ [KEYS.BLOCKED_COUNT]: 0 }));
}

/* ---------------------------------------------------------------------------
 * Temporary exceptions ("Open anyway"): per tab, per browser session.
 * ------------------------------------------------------------------------ */

/** @returns {Promise<Record<string, string[]>>} */
async function readBypasses() {
  const stored = await chrome.storage.session.get({ [BYPASS_KEY]: {} });
  return /** @type {Record<string, string[]>} */ (stored[BYPASS_KEY] || {});
}

/**
 * @param {number} tabId
 * @param {string} domain
 */
export function addTabBypass(tabId, domain) {
  return serialized(async () => {
    const bypasses = await readBypasses();
    const key = String(tabId);
    bypasses[key] = [...new Set([...(bypasses[key] || []), domain])];
    await chrome.storage.session.set({ [BYPASS_KEY]: bypasses });
  });
}

/**
 * @param {number} tabId
 * @param {string} domain
 * @returns {Promise<boolean>}
 */
export async function hasTabBypass(tabId, domain) {
  const bypasses = await readBypasses();
  return (bypasses[String(tabId)] || []).includes(domain);
}

/**
 * @param {number} tabId
 * @returns {Promise<string[]>} the domains that were released for this tab
 */
export function clearTabBypasses(tabId) {
  return serialized(async () => {
    const bypasses = await readBypasses();
    const key = String(tabId);
    const domains = bypasses[key] || [];
    if (!domains.length) return [];
    delete bypasses[key];
    await chrome.storage.session.set({ [BYPASS_KEY]: bypasses });
    return domains;
  });
}

export function clearAllTabBypasses() {
  return serialized(() => chrome.storage.session.set({ [BYPASS_KEY]: {} }));
}
