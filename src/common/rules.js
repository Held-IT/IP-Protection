/**
 * Builds the `declarativeNetRequest` rules.
 *
 *  1. Dynamic rules: one block rule covering every blocked domain (built-in
 *     plus the user's own list), and one allow rule with a higher priority
 *     covering the allowlist. Rebuilt on every settings change.
 *  2. Session rules: temporary allow rules for a single tab, added when the
 *     user clicks "Open anyway". They vanish when the browser closes.
 */

/**
 * Every resource type. `main_frame` must be listed explicitly, otherwise
 * Chrome skips navigations.
 */
// @types/chrome models these as an enum; at runtime they are plain strings.
export const RESOURCE_TYPES = /** @type {chrome.declarativeNetRequest.ResourceType[]} */ (
  /** @type {unknown} */ ([
    'main_frame',
    'sub_frame',
    'stylesheet',
    'script',
    'image',
    'font',
    'object',
    'xmlhttprequest',
    'ping',
    'csp_report',
    'media',
    'websocket',
    'other'
  ])
);

export const BLOCK_RULE_ID = 1;
export const ALLOW_RULE_ID = 2;
const BLOCK_PRIORITY = 1;
/** Allow rules must always win over block rules. */
const ALLOW_PRIORITY = 100;
/** Session rule ids start well above the dynamic ones. */
const SESSION_ID_BASE = 100000;

/**
 * @param {string[]} blockedDomains
 * @param {string[]} allowlist
 * @returns {chrome.declarativeNetRequest.Rule[]}
 */
export function buildDynamicRules(blockedDomains, allowlist) {
  /** @type {chrome.declarativeNetRequest.Rule[]} */
  const rules = [];
  const blocked = [...new Set(blockedDomains)];
  const allowed = [...new Set(allowlist)];

  if (blocked.length) {
    rules.push({
      id: BLOCK_RULE_ID,
      priority: BLOCK_PRIORITY,
      action: { type: 'block' },
      condition: { requestDomains: blocked, resourceTypes: RESOURCE_TYPES }
    });
  }

  if (allowed.length) {
    rules.push({
      id: ALLOW_RULE_ID,
      priority: ALLOW_PRIORITY,
      action: { type: 'allow' },
      condition: { requestDomains: allowed, resourceTypes: RESOURCE_TYPES }
    });
  }

  return rules;
}

/**
 * Temporary allow rule for one domain in one tab.
 *
 * @param {number} id
 * @param {number} tabId
 * @param {string} domain
 * @returns {chrome.declarativeNetRequest.Rule}
 */
export function buildBypassRule(id, tabId, domain) {
  /** @type {chrome.declarativeNetRequest.Rule} */
  const rule = {
    id,
    priority: ALLOW_PRIORITY,
    action: { type: 'allow' },
    condition: { requestDomains: [domain], tabIds: [tabId], resourceTypes: RESOURCE_TYPES }
  };
  return rule;
}

/**
 * @param {chrome.declarativeNetRequest.Rule[]} existingSessionRules
 * @returns {number} a free id for a new session rule
 */
export function nextSessionRuleId(existingSessionRules) {
  return existingSessionRules.reduce((max, rule) => Math.max(max, rule.id), SESSION_ID_BASE) + 1;
}
