import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BLOCKLIST, BLOCKED_DOMAINS, isBuiltIn, serviceNameFor } from '../src/common/blocklist.js';
import { normalizeDomain } from '../src/common/domains.js';

test('every built-in domain is already in normalised punycode form', () => {
  for (const domain of BLOCKED_DOMAINS) {
    assert.equal(normalizeDomain(domain), domain, `${domain} is not normalised`);
  }
});

test('the built-in list has no duplicates', () => {
  const seen = new Set();
  for (const domain of BLOCKED_DOMAINS) {
    assert.ok(!seen.has(domain), `duplicate: ${domain}`);
    seen.add(domain);
  }
});

test('the built-in list does not block common legitimate sites', () => {
  const legit = ['google.com', 'youtube.com', 'youtu.be', 'discord.com', 'imgur.com', 'ipify.org', 'ipinfo.io'];
  for (const domain of legit) {
    assert.ok(!BLOCKED_DOMAINS.includes(domain), `${domain} must not be blocked`);
  }
});

test('service lookup', () => {
  assert.equal(serviceNameFor('grabify.link'), 'Grabify');
  assert.equal(serviceNameFor('example.com'), '');
  assert.ok(isBuiltIn('iplogger.org'));
  assert.ok(!isBuiltIn('example.com'));
  assert.ok(BLOCKLIST.every((entry) => typeof entry.service === 'string'));
});
