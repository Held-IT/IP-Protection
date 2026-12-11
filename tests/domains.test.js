import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchDomain, normalizeDomain } from '../src/common/domains.js';

test('normalizeDomain accepts domains and URLs', () => {
  assert.equal(normalizeDomain('example.com'), 'example.com');
  assert.equal(normalizeDomain('  Example.COM. '), 'example.com');
  assert.equal(normalizeDomain('https://www.example.com/path?q=1'), 'example.com');
  assert.equal(normalizeDomain('sub.example.co.uk:8080'), 'sub.example.co.uk');
});

test('normalizeDomain converts internationalised names to punycode', () => {
  assert.equal(normalizeDomain('yoütu.be'), 'xn--yotu-1ra.be');
  assert.equal(normalizeDomain('één.nl'), 'xn--n-9faa.nl');
});

test('normalizeDomain rejects junk', () => {
  for (const input of ['', '   ', 'localhost', 'not a domain', '192.168.1.1', 'http://', 42, null, undefined]) {
    assert.equal(normalizeDomain(input), '', `expected "" for ${JSON.stringify(input)}`);
  }
});

test('matchDomain matches the domain and its subdomains only', () => {
  const list = ['grabify.link', 'iplogger.org'];
  assert.equal(matchDomain('grabify.link', list), 'grabify.link');
  assert.equal(matchDomain('WWW.Grabify.Link.', list), 'grabify.link');
  assert.equal(matchDomain('a.b.iplogger.org', list), 'iplogger.org');
  assert.equal(matchDomain('notgrabify.link', list), null);
  assert.equal(matchDomain('grabify.link.evil.com', list), null);
  assert.equal(matchDomain('', list), null);
});
