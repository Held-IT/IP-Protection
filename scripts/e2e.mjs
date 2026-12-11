#!/usr/bin/env node
/**
 * End-to-end check: loads the unpacked extension in a headless Chromium
 * browser and drives it over the DevTools protocol.
 *
 *   node scripts/e2e.mjs
 *
 * Needs a browser that still accepts --load-extension: Microsoft Edge,
 * Chromium or Chrome for Testing (branded Google Chrome 137+ ignores the
 * flag). Set CHROME_PATH to pick one.
 */

import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const browserPath = [
  process.env.CHROME_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/microsoft-edge'
].find((path) => path && existsSync(path));
if (!browserPath) throw new Error('No suitable browser found. Set CHROME_PATH.');

const port = 9300 + Math.floor(Math.random() * 500);
const profile = mkdtempSync(join(tmpdir(), 'ipp-e2e-'));
const browser = spawn(browserPath, [
  '--headless=new',
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${profile}`,
  `--disable-extensions-except=${root}`,
  `--load-extension=${root}`,
  '--no-first-run',
  '--no-default-browser-check',
  // CI runners (Ubuntu 24.04) block the user namespaces the sandbox needs.
  ...(process.env.CI ? ['--no-sandbox'] : []),
  'about:blank'
]);
let browserLog = '';
browser.stderr.on('data', (chunk) => (browserLog += chunk));
browser.on('error', (error) => (browserLog += `\nspawn error: ${error.message}`));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Returns the browser's DevTools WebSocket address: from the "DevTools
 * listening on" line on stderr (Linux) or from the HTTP endpoint (Windows,
 * where the browser prints nothing). The first start on a CI runner is slow.
 */
async function devtoolsUrl(timeoutMs = 45000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const match = browserLog.match(/DevTools listening on (ws:\/\/\S+)/);
    if (match) return match[1];
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/version`);
      return (await response.json()).webSocketDebuggerUrl;
    } catch {
      // not up yet
    }
    await sleep(250);
  }
  throw new Error(`DevTools endpoint not reachable. Browser output:\n${browserLog.slice(-2000)}`);
}

/** Minimal CDP session over the browser-level WebSocket. */
async function connect() {
  const ws = new WebSocket(await devtoolsUrl());
  await new Promise((r, j) => ((ws.onopen = r), (ws.onerror = j)));
  let id = 0;
  const pending = new Map();
  const listeners = new Set();
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve: ok, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(msg.error.message)) : ok(msg.result);
    } else {
      for (const listener of listeners) listener(msg);
    }
  };
  const send = (method, params = {}, sessionId) =>
    new Promise((ok, reject) => {
      const msgId = ++id;
      pending.set(msgId, { resolve: ok, reject });
      ws.send(JSON.stringify({ id: msgId, method, params, sessionId }));
    });
  return { send, listeners, close: () => ws.close() };
}

const results = [];
async function check(name, fn) {
  try {
    await fn();
    results.push(['ok', name]);
    console.log(`  ok    ${name}`);
  } catch (error) {
    results.push(['FAIL', name]);
    console.log(`  FAIL  ${name}\n        ${error.message}`);
  }
}

try {
  const cdp = await connect();

  // Find the extension's service worker to learn its id.
  let extensionId;
  for (let i = 0; i < 50 && !extensionId; i++) {
    const { targetInfos } = await cdp.send('Target.getTargets');
    const worker = targetInfos.find((t) => t.type === 'service_worker' && t.url.includes('service-worker.js'));
    extensionId = worker?.url.split('/')[2];
    if (!extensionId) await sleep(200);
  }
  assert.ok(extensionId, 'extension did not load');
  console.log(`extension ${extensionId}`);
  const extUrl = (path) => `chrome-extension://${extensionId}/${path}`;

  async function openTab(url) {
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    await cdp.send('Page.enable', {}, sessionId);
    const tab = {
      targetId,
      sessionId,
      evaluate: async (expression) => {
        const { result, exceptionDetails } = await cdp.send(
          'Runtime.evaluate',
          { expression, awaitPromise: true, returnByValue: true },
          sessionId
        );
        if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
        return result.value;
      },
      url: async () => (await cdp.send('Target.getTargetInfo', { targetId })).targetInfo.url,
      navigate: (target) => cdp.send('Page.navigate', { url: target }, sessionId),
      waitForUrl: async (predicate, timeout = 8000) => {
        const start = Date.now();
        let current = '';
        while (Date.now() - start < timeout) {
          current = await tab.url();
          if (predicate(current)) return current;
          await sleep(150);
        }
        throw new Error(`timed out, url is ${current}`);
      }
    };
    if (url) await tab.navigate(url);
    return tab;
  }

  // A popup page gives us a context that may talk to the service worker.
  /** Polls `expression` in a tab until it returns something truthy. */
  async function waitForValue(tab, expression, timeout = 15000) {
    const start = Date.now();
    let last;
    while (Date.now() - start < timeout) {
      try {
        last = await tab.evaluate(expression);
        if (last) return last;
      } catch {
        // page still loading
      }
      await sleep(150);
    }
    throw new Error(`timed out waiting for ${expression} (last value: ${JSON.stringify(last)})`);
  }

  const control = await openTab(extUrl('src/popup/popup.html'));
  // The first start on a CI runner is slow: wait until the popup has asked the
  // service worker for its status and rendered it.
  await waitForValue(control, `document.body.innerText.includes('Protection active') && document.body.innerText`);
  const send = (message) => control.evaluate(`chrome.runtime.sendMessage(${JSON.stringify(message)})`);

  await check('popup renders the status', async () => {
    const text = await control.evaluate('document.body.innerText');
    assert.match(text, /Protection active/);
    assert.match(text, /Domains watched/);
  });

  await check('rules are installed', async () => {
    const status = await send({ type: 'getStatus' });
    assert.equal(status.enabled, true);
    assert.ok(status.blocklistSize > 50);
  });

  await check('navigating to a grabber shows the warning page', async () => {
    const tab = await openTab('https://grabify.link/E2ETEST');
    const url = await tab.waitForUrl((u) => u.includes('warning.html'));
    const params = new URL(url).searchParams;
    assert.equal(params.get('domain'), 'grabify.link');
    assert.equal(params.get('service'), 'Grabify');
    await waitForValue(tab, `document.body.innerText.includes('This link has been blocked')`);
    await cdp.send('Target.closeTarget', { targetId: tab.targetId });
  });

  await check('subdomains and IDN aliases are covered', async () => {
    const tab = await openTab('https://www.iplogger.org/x');
    await tab.waitForUrl((u) => u.includes('domain=iplogger.org'));
    await tab.navigate('https://xn--yotu-1ra.be/abc');
    await tab.waitForUrl((u) => u.includes('domain=xn--yotu-1ra.be'));
    await cdp.send('Target.closeTarget', { targetId: tab.targetId });
  });

  await check('subresource requests to a grabber are blocked', async () => {
    const result = await control.evaluate(
      `fetch('https://iplogger.org/pixel.png').then(() => 'loaded', (e) => 'blocked: ' + e.message)`
    );
    assert.match(result, /^blocked/);
  });

  await check('custom blocklist: add, block, remove', async () => {
    const added = await send({ type: 'addCustomDomain', domain: 'https://www.Example.org/path' });
    assert.ok(added.ok);
    assert.deepEqual(added.customBlocklist, ['example.org']);
    const tab = await openTab('https://sub.example.org/');
    const url = await tab.waitForUrl((u) => u.includes('warning.html'));
    assert.equal(new URL(url).searchParams.get('custom'), '1');
    await waitForValue(tab, `document.getElementById('service')?.textContent.includes('own blocklist')`);
    await cdp.send('Target.closeTarget', { targetId: tab.targetId });
    const removed = await send({ type: 'removeCustomDomain', domain: 'example.org' });
    assert.deepEqual(removed.customBlocklist, []);
  });

  await check('"Open anyway" lets that tab through, once', async () => {
    const tab = await openTab('https://grabify.link/ONCE');
    await tab.waitForUrl((u) => u.includes('warning.html'));
    await waitForValue(tab, `document.getElementById('proceed') && !document.getElementById('proceed').disabled`);
    await tab.evaluate(`document.getElementById('proceed').click()`);
    await tab.evaluate(`document.getElementById('proceed-confirm').click()`);
    // The real site may or may not be reachable from CI; what matters is that
    // we are no longer sent back to the warning page.
    await tab.waitForUrl((u) => u.startsWith('https://grabify.link/ONCE'));
    await sleep(1500);
    assert.ok(!(await tab.url()).includes('warning.html'));
    await cdp.send('Target.closeTarget', { targetId: tab.targetId });
    const other = await openTab('https://grabify.link/OTHER-TAB');
    await other.waitForUrl((u) => u.includes('warning.html'));
    await cdp.send('Target.closeTarget', { targetId: other.targetId });
  });

  await check('allowlist overrides the blocklist', async () => {
    await send({ type: 'allowDomain', domain: 'iplogger.org' });
    const result = await control.evaluate(
      `fetch('https://iplogger.org/', { mode: 'no-cors' }).then(() => 'loaded', (e) => 'blocked: ' + e.message)`
    );
    assert.doesNotMatch(result, /ERR_BLOCKED_BY_CLIENT/);
    const status = await send({ type: 'removeAllowedDomain', domain: 'iplogger.org' });
    assert.deepEqual(status.allowlist, []);
  });

  await check('switching protection off stops blocking', async () => {
    await send({ type: 'setEnabled', enabled: false });
    const tab = await openTab('https://grabify.link/OFF');
    await sleep(2000);
    assert.ok(!(await tab.url()).includes('warning.html'));
    await cdp.send('Target.closeTarget', { targetId: tab.targetId });
    await send({ type: 'setEnabled', enabled: true });
  });

  await check('counter counted the blocked navigations', async () => {
    const status = await send({ type: 'getStatus' });
    assert.ok(status.blockedCount >= 4, `count is ${status.blockedCount}`);
  });

  cdp.close();
} finally {
  const exited = new Promise((r) => browser.once('exit', r));
  browser.kill();
  await Promise.race([exited, sleep(5000)]);
  try {
    rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  } catch {
    // Windows sometimes keeps a lock a little longer; a stale temp dir is harmless.
  }
}

const failed = results.filter(([status]) => status === 'FAIL').length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
