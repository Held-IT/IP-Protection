/**
 * Warning page logic.
 *
 * The service worker passes the blocked URL in the query string. Every
 * parameter is validated again here: the page only ever navigates to an
 * http(s) address.
 */

import { byId } from '../common/dom.js';
import { localizeDocument, t } from '../common/i18n.js';

localizeDocument();

const params = new URLSearchParams(location.search);

const rawUrl = params.get('url') || '';
const rawDomain = params.get('domain') || '';
const rawService = params.get('service') || '';
const isCustom = params.get('custom') === '1';

/** @type {string} veilige, gevalideerde doel-URL (lege string = geen doel) */
const targetUrl = sanitizeUrl(rawUrl);
/** @type {string} */
const domain = /^[a-z0-9.-]+$/i.test(rawDomain) ? rawDomain.toLowerCase() : '';

const el = {
  service: byId('service'),
  domain: byId('domain'),
  url: byId('url'),
  back: byId('back', HTMLButtonElement),
  proceed: byId('proceed', HTMLButtonElement),
  allow: byId('allow', HTMLButtonElement),
  confirmProceed: byId('confirm'),
  confirmProceedYes: byId('proceed-confirm', HTMLButtonElement),
  confirmProceedNo: byId('proceed-cancel', HTMLButtonElement),
  confirmAllow: byId('confirm-allow'),
  confirmAllowText: byId('confirm-allow-text'),
  confirmAllowYes: byId('allow-confirm', HTMLButtonElement),
  confirmAllowNo: byId('allow-cancel', HTMLButtonElement)
};

/**
 * Only lets http(s) addresses through.
 *
 * @param {string} value
 * @returns {string}
 */
function sanitizeUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.href : '';
  } catch {
    return '';
  }
}

/**
 * @param {any} message
 * @returns {Promise<any>}
 */
function send(message) {
  return chrome.runtime.sendMessage(message);
}

/* --- Pagina vullen -------------------------------------------------------- */

// Service names are brand names (Grabify, IPLogger) and are not translated;
// only the fallbacks come from the locale files.
el.service.textContent = rawService || t(isCustom ? 'serviceCustom' : 'serviceUnknown');
if (isCustom) byId('lead').textContent = t('warningLeadCustom');
el.domain.textContent = domain || t('valueUnknown');
el.url.textContent = targetUrl || t('valueUnknown');
el.url.title = targetUrl;

if (!targetUrl || !domain) {
  // Without a valid target the proceed buttons have nothing to do.
  el.proceed.disabled = true;
  el.allow.disabled = true;
}

el.confirmAllowText.textContent = domain
  ? t('confirmAllow', [domain])
  : t('confirmAllowGeneric');

/* --- Knoppen -------------------------------------------------------------- */

el.back.addEventListener('click', async () => {
  if (history.length > 1) {
    history.back();
    return;
  }
  // This tab was opened just for the blocked link: close it.
  await send({ type: 'closeTab' });
});

el.proceed.addEventListener('click', () => {
  el.confirmAllow.hidden = true;
  el.confirmProceed.hidden = false;
  el.confirmProceedYes.focus();
});

el.confirmProceedNo.addEventListener('click', () => {
  el.confirmProceed.hidden = true;
  el.proceed.focus();
});

el.confirmProceedYes.addEventListener('click', async () => {
  el.confirmProceedYes.disabled = true;
  const result = await send({ type: 'proceedOnce', domain });
  if (!result?.ok) {
    el.confirmProceedYes.disabled = false;
    showError(el.confirmProceed, result?.error);
    return;
  }
  await send({ type: 'openUrl', url: targetUrl });
});

el.allow.addEventListener('click', () => {
  el.confirmProceed.hidden = true;
  el.confirmAllow.hidden = false;
  el.confirmAllowYes.focus();
});

el.confirmAllowNo.addEventListener('click', () => {
  el.confirmAllow.hidden = true;
  el.allow.focus();
});

el.confirmAllowYes.addEventListener('click', async () => {
  el.confirmAllowYes.disabled = true;
  const result = await send({ type: 'allowDomain', domain });
  if (!result?.ok) {
    el.confirmAllowYes.disabled = false;
    showError(el.confirmAllow, result?.error);
    return;
  }
  await send({ type: 'openUrl', url: targetUrl });
});

/**
 * @param {HTMLElement} container
 * @param {string} [message]
 */
function showError(container, message) {
  container.querySelector('.error')?.remove();
  const notice = document.createElement('p');
  notice.className = 'error';
  notice.textContent = t('actionFailed', [message || t('errUnknown')]);
  container.append(notice);
}
