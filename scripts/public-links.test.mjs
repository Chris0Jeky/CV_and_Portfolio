// Taskdeck's source repository is not public, so a link to it is a 404 for every visitor.
// The public download page (Taskdeck-Releases) is the address to use instead.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';

const dir = new URL('../Portfolio/portfolio/', import.meta.url);

test('no portfolio component links to the Taskdeck source repository', () => {
  const sources = readdirSync(dir).filter(name => name.endsWith('.jsx'));
  assert.ok(sources.length > 0);
  for (const name of sources) {
    const code = readFileSync(new URL(name, dir), 'utf8');
    assert.doesNotMatch(code, /github\.com\/Chris0Jeky\/Taskdeck(?![\w-])/, name);
  }
});

test('each contact row links to the address it shows', () => {
  const code = readFileSync(new URL('contact.jsx', dir), 'utf8');
  const rows = [...code.matchAll(/<ContactRow label="([^"]+)" value="([^"]+)" href="([^"]+)"/g)];
  assert.equal(rows.length, code.match(/<ContactRow /g).length);
  assert.ok(rows.some(([, label]) => label === 'LinkedIn'));
  for (const [, label, value, href] of rows) assert.ok(`${href}/`.startsWith(`https://${value}/`), `${label}: ${href}`);
  assert.match(code, /<a href=\{href\} target="_blank" rel="noopener noreferrer"/);
});
