import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const html = read('index.html'), page = read('fleet/page.js'), { ports } = JSON.parse(read('fleet/fleet.json'));
const entries = new Map([...html.matchAll(/<li id="([^"]+)" data-port="([^"]+)">.*?<h3><a href="([^"]+)".*?<p class="go"><a href="([^"]+)"[^>]*>([^<]+)</g)].map(([, id, port, href, go, text]) => [port, { id, href, go, text }]));

/** The links the shipped card builds for one harbour, as [text, address] pairs. */
function links(port) {
  const places = page.match(/const PLACES = \{[\s\S]*?\n\};/)[0], ways = page.match(/ {2}function ways\(p\) \{[\s\S]*?\n {2}\}/)[0];
  const make = (tag, text) => ({ tag, text, kids: [], append(...k) { this.kids.push(...k); } });
  const document = {
    querySelector(selector) {
      const e = entries.get(selector.match(/data-port="([^"]+)"/)[1]);
      return e ? { id: e.id, querySelector: s => s === '.go a' ? { textContent: e.text, getAttribute: () => e.go } : { href: e.href } } : null;
    },
  };
  const list = runInNewContext(`${places}\n${ways}\nways(port)`, { document, make, URL, port });
  return list.kids.map(li => { const a = li.kids[0]; if (a.href.startsWith('https:')) assert.equal(a.rel, 'noopener noreferrer'); return [a.text, a.href]; });
}
const port = id => ports.find(p => p.id === id);

test('every harbour leads to its live page or its source within its first two links', () => {
  for (const p of ports.filter(p => p.id !== 'other')) {
    const found = links(p).map(l => l[1]);
    assert.ok(found.slice(0, 2).includes(`https://github.com/Chris0Jeky/${p.id}`), `${p.id} has no source link`);
    const entry = entries.get(p.id);
    if (!entry) continue;
    assert.ok(found.slice(0, 2).includes(entry.href), `${p.id} does not lead to the address in its entry`);
    assert.equal(found.at(-1), `#${entry.id}`);
  }
});

test('the live page comes first, and a project without one starts with what it offers here, or its source', () => {
  assert.deepEqual(links(port('MDviewer')), [
    ['Open MDviewer', 'https://mdviewer-c9r.pages.dev/'],
    ['Source on GitHub', 'https://github.com/Chris0Jeky/MDviewer'],
    ['More about it below', '#port-MDviewer'],
  ]);
  assert.deepEqual(links(port('Loomward')), [
    ['Pull a folder out and see what is lost', 'loomward/'],
    ['Source on GitHub', 'https://github.com/Chris0Jeky/Loomward'],
    ['More about it below', '#port-Loomward'],
  ]);
  assert.deepEqual(links(port('agent-harness')).map(l => l[0]), ['Source on GitHub']);
  assert.deepEqual(links(port('other')), [['See what the fleet built', '#harbours']]);
});

test('pressing a harbour puts its links on the card, before the close button', () => {
  const port = page.match(/ {2}function port\(id, button, keyed\) \{[\s\S]*?\n {2}\}/)[0];
  const made = [], nothing = () => {};
  const card = {
    replaceChildren: (...kids) => { made.length = 0; made.push(...kids); }, append: (...kids) => made.push(...kids),
    classList: { add: nothing }, hidden: true, querySelector: () => ({ focus: nothing }),
  };
  const scope = {
    card, id: 0, button: { getAttribute: () => 'false', setAttribute: nothing }, fleet: { ports }, counts: ports.map(() => 1), at: 0, PLACES: {},
    art: { pick: nothing, ports: ports.map(() => ({})), last: 0 }, shut: nothing, redraw: nothing, speak: nothing, place: nothing, number: String, date: String,
    make: (tag, text) => ({ tag, text }), ways: p => ({ linksOf: p.id }), closer: () => 'close', pinned: null, opener: null,
  };
  ports.forEach((p, id) => {
    runInNewContext(`${port}\nport(id, button, true)`, { ...scope, id });
    assert.deepEqual(made.slice(-2), [{ linksOf: p.id }, 'close'], p.id);
  });
  assert.equal(card.hidden, false);
});

test('the addresses inside the page exist, once each', () => {
  for (const id of [...[...entries.values()].map(e => e.id), 'harbours']) assert.equal(html.split(` id="${id}"`).length, 2, id);
  assert.equal(entries.size, html.match(/data-port="/g).length);
});

test('every project card has something to open in one press, and what it opens on this site exists', () => {
  const cards = [...html.match(/<ul class="ports"[\s\S]*?<\/ul>/)[0].matchAll(/<li [\s\S]*?<\/li>/g)].map(m => m[0]);
  assert.equal(cards.length, 11);
  for (const card of cards) {
    const name = card.match(/<h3><a[^>]*>([^<]+)/)[1], go = card.match(/<p class="go">(.*?)<\/p>/)?.[1];
    assert.ok(go, `${name} has nothing to try`);
    const found = [...go.matchAll(/<a href="([^"]+)"([^>]*)>[^<]+<\/a>/g)];
    assert.ok(found.length > 0, `${name} has no link to press`);
    for (const [, href, rest] of found) {
      if (href.startsWith('https://')) assert.match(rest, /target="_blank" rel="noopener noreferrer"/, name);
      else assert.ok(existsSync(new URL(`../${href}index.html`, import.meta.url)), `${name}: ${href}`);
    }
  }
});

test('a town outside the nine harbours has its own count', () => {
  const more = page.match(/const more = \{([^}]*)\}/)[1];
  for (const id of entries.keys()) if (!port(id)) assert.match(more, new RegExp(`${id}: \\d+`), id);
});
