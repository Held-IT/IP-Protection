/** Popup: show status, toggle protection, manage the custom blocklist and the allowlist. */

import { createNumberFormat, localizeDocument, t } from '../common/i18n.js';
import { byId } from '../common/dom.js';
import { normalizeDomain } from '../common/domains.js';

localizeDocument();

const el = {
  status: byId('status'),
  statusTitle: byId('status-title'),
  statusHint: byId('status-hint'),
  toggle: byId('toggle', HTMLInputElement),
  blockedCount: byId('blocked-count'),
  blocklistSize: byId('blocklist-size'),
  customForm: byId('custom-form', HTMLFormElement),
  customInput: byId('custom-input', HTMLInputElement),
  customError: byId('custom-error'),
  customList: byId('custom-list', HTMLUListElement),
  customEmpty: byId('custom-empty'),
  allowlist: byId('allowlist', HTMLUListElement),
  allowlistEmpty: byId('allowlist-empty'),
  reset: byId('reset', HTMLButtonElement),
  report: byId('report', HTMLAnchorElement),
  source: byId('source', HTMLAnchorElement)
};

const numberFormat = createNumberFormat();
const homepage = chrome.runtime.getManifest().homepage_url || '';

if (homepage) {
  el.source.href = homepage;
  el.report.href = `${homepage}/issues/new?template=new-domain.yml`;
} else {
  el.source.hidden = true;
  el.report.hidden = true;
}

/**
 * @param {any} message
 * @returns {Promise<any>}
 */
function send(message) {
  return chrome.runtime.sendMessage(message);
}

/**
 * @param {{enabled: boolean, allowlist: string[], customBlocklist: string[], blockedCount: number, blocklistSize: number}} state
 */
function render(state) {
  el.toggle.checked = state.enabled;
  el.status.classList.toggle('is-on', state.enabled);
  el.statusTitle.textContent = t(state.enabled ? 'statusTitleActive' : 'statusTitleOff');
  el.statusHint.textContent = t(state.enabled ? 'statusHintActive' : 'statusHintOff');
  el.blockedCount.textContent = numberFormat.format(state.blockedCount);
  el.blocklistSize.textContent = numberFormat.format(state.blocklistSize);

  renderList(el.customList, el.customEmpty, state.customBlocklist, 'removeCustomDomain');
  renderList(el.allowlist, el.allowlistEmpty, state.allowlist, 'removeAllowedDomain');
}

/**
 * @param {HTMLUListElement} listEl
 * @param {HTMLElement} emptyEl
 * @param {string[]} domains
 * @param {'removeCustomDomain'|'removeAllowedDomain'} removeType
 */
function renderList(listEl, emptyEl, domains, removeType) {
  listEl.replaceChildren();
  emptyEl.hidden = domains.length > 0;

  for (const domain of domains) {
    const item = document.createElement('li');

    const label = document.createElement('span');
    label.className = 'list__domain mono';
    label.dir = 'ltr'; // domain names stay left-to-right, also in RTL languages
    label.textContent = domain;
    label.title = domain;

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'link';
    remove.textContent = t('allowlistRemove');
    remove.setAttribute('aria-label', t('removeAria', [domain]));
    remove.addEventListener('click', async () => {
      remove.disabled = true;
      const result = await send({ type: removeType, domain });
      if (result?.ok) await refresh();
      else remove.disabled = false;
    });

    item.append(label, remove);
    listEl.append(item);
  }
}

function showCustomError(message) {
  el.customError.textContent = message;
  el.customError.hidden = !message;
  el.customInput.setAttribute('aria-invalid', String(Boolean(message)));
}

el.customInput.addEventListener('input', () => showCustomError(''));

el.customForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const domain = normalizeDomain(el.customInput.value);
  if (!domain) {
    showCustomError(t('customInvalid'));
    return;
  }
  const result = await send({ type: 'addCustomDomain', domain });
  if (!result?.ok) {
    showCustomError(t('customInvalid'));
    return;
  }
  el.customInput.value = '';
  showCustomError('');
  await refresh();
});

el.toggle.addEventListener('change', async () => {
  el.toggle.disabled = true;
  await send({ type: 'setEnabled', enabled: el.toggle.checked });
  el.toggle.disabled = false;
  await refresh();
});

el.reset.addEventListener('click', async () => {
  await send({ type: 'resetCount' });
  await refresh();
});

async function refresh() {
  const state = await send({ type: 'getStatus' });
  if (state) render(state);
}

refresh().catch((error) => {
  el.statusTitle.textContent = t('statusError');
  el.statusHint.textContent = t('statusErrorHint', [String(error?.message || error)]);
});
