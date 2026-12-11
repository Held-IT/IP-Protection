import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const read = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const en = read('_locales/en/messages.json');
const locales = readdirSync(new URL('../_locales/', import.meta.url));
const manifest = read('manifest.json');
const pkg = read('package.json');

test('manifest and package.json versions match', () => {
  assert.equal(manifest.version, pkg.version);
});

for (const locale of locales) {
  test(`locale ${locale} is complete and valid`, () => {
    const messages = read(`_locales/${locale}/messages.json`);
    assert.deepEqual(Object.keys(messages).sort(), Object.keys(en).sort(), 'keys differ from en');
    for (const [key, entry] of Object.entries(messages)) {
      for (const name of Object.keys(en[key].placeholders || {})) {
        const token = `$${name}$`.toLowerCase();
        assert.ok(entry.message.toLowerCase().includes(token), `${key} lost ${token}`);
      }
    }
    assert.ok([...messages.extDescription.message].length <= 132, 'extDescription longer than 132');
    assert.ok([...messages.badgeOff.message].length <= 4, 'badgeOff longer than 4');
  });
}

test('every data-i18n key used in HTML exists', () => {
  for (const page of ['src/popup/popup.html', 'src/warning/warning.html']) {
    const html = readFileSync(new URL(`../${page}`, import.meta.url), 'utf8');
    for (const [, key] of html.matchAll(/data-i18n="([^"]+)"/g)) {
      assert.ok(en[key], `${page}: unknown key ${key}`);
    }
  }
});
