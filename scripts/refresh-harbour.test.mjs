import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build, facts, finder, leaks, repositories, rewrite } from './refresh-harbour.mjs';

const read = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const fleet = JSON.parse(read('fleet/fleet.json')), titles = JSON.parse(read('fleet/titles.json')), html = read('index.html');

test('the figures and dates on the front page are those of the reading', () => {
  assert.equal(rewrite(html, fleet), html);
  assert.ok(html.includes(`Read from GitHub on <span data-fact="taken">${facts(fleet).taken}</span>`));
});

test('the reading agrees with itself', () => {
  const { port, end, size, ok, ports, towns, figures } = fleet;
  for (const list of [end, size, ok, titles]) assert.equal(list.length, port.length);
  const merged = ports.map(() => 0), other = ports.length - 1, by = {};
  port.forEach((p, i) => { if (ok[i] === '1') { merged[p]++; if (p === other) by[titles[i][2]] = (by[titles[i][2]] ?? 0) + 1; } });
  assert.deepEqual(merged, ports.map(p => p.merged));
  assert.deepEqual(by, towns);
  assert.equal(figures.merged, merged.reduce((a, b) => a + b));
  assert.equal(figures.closed, port.length - figures.merged);
  assert.equal(figures.repos, other + Object.keys(towns).length);
  assert.equal(figures.waits.reduce((a, b) => a + b), figures.merged);
  const last = Date.parse(fleet.start) + end.reduce((a, b) => a + b) * 6e4;
  assert.ok(last <= Date.parse(fleet.taken) && end.every(m => m >= 0));
});

const sample = [
  { repo: 'Tug', number: 1, title: 'Paint the hull', opened: '2026-05-01T00:00:00Z', closed: '2026-05-02T00:10:00Z', merged: true, size: 9 },
  { repo: 'Quay', number: 7, title: 'Follow the change in SecretDock', opened: '2026-05-02T00:00:00Z', closed: '2026-05-02T00:20:00Z', merged: true, size: 5 },
  { repo: 'Tug', number: 2, title: 'Drop the anchor', opened: '2026-05-02T00:00:00Z', closed: '2026-05-01T09:00:00Z', merged: false, size: 1 },
];
const before = { fleet: { start: '2026-05-01', ports: [{ id: 'Tug', name: 'The tug' }, { id: 'other', name: 'Other ports' }], port: [0] }, titles: [[1, '']] };
const run = (over = {}) => build({ pulls: sample, taken: '2026-05-03T00:00:00Z', before, hides: finder(['secret-dock']), ...over });

test('a reading is sorted, counted and measured from the first day', () => {
  const { fleet: f, titles: t } = run();
  assert.deepEqual([f.port, f.end, f.size, f.ok], [[0, 0, 1], [540, 910, 10], [1, 9, 5], '011']);
  assert.deepEqual(f.ports.map(p => p.merged), [1, 1]);
  assert.deepEqual(f.towns, { Quay: 1 });
  assert.deepEqual(f.figures, { merged: 2, closed: 1, repos: 2, week: 2, busiest: { day: '2026-05-02', merged: 2 }, middleWait: 1450, waits: [0, 1, 0, 0, 1, 0] });
  assert.deepEqual(t[0], [2, 'Drop the anchor']);
});

test('a title that names a private repository is blank, and one left blank before stays blank', () => {
  const { titles: t } = run();
  assert.deepEqual(t[1], [1, ''], 'blank in the reading before');
  assert.deepEqual(t[2], [7, '', 'Quay'], 'names SecretDock');
  const told = title => run({ pulls: [...sample, { ...sample[0], number: 3, title }] }).titles.find(p => p[0] === 3)[1];
  for (const title of ['Record what the owner chose', 'Thank @someone', 'Fix it\n\nand more']) assert.equal(told(title), '', title);
  assert.equal(told('a'.repeat(200)).length, 110);
});

test('a private name is found however it is written, but not inside another word', () => {
  const hides = finder(['secret-dock', 'QuietBay', 'olive']);
  for (const text of ['secret-dock', 'fix SecretDock', 'a Secret dock note', 'secret_dock#12', 'quiet-bay', 'QUIETBAY', 'feat(olive): x']) assert.ok(hides(text), text);
  for (const text of ['secret', 'dock', 'Olives', 'quiet days']) assert.ok(!hides(text), text);
});

test('the last search counts every private name that would show, and every repository no longer public', () => {
  const { fleet: f, titles: t } = run(), see = { open: ['Quay', 'Tug'], hidden: ['secret-dock'] };
  assert.equal(leaks(f, t, see), 0);
  assert.equal(leaks(f, t.with(2, [7, 'Follow SecretDock', 'Quay']), see), 1);
  assert.equal(leaks(f, t, { ...see, open: ['Tug'] }), 1);
  assert.equal(leaks(f, t, { ...see, hidden: ['quay'] }), 1);
});

test('the command stops when it cannot see private names, or is signed in as someone else', () => {
  const answer = (login, nodes) => () => ({ viewer: { login, repositories: { nodes, pageInfo: { hasNextPage: false } } } });
  const mine = { login: 'Chris0Jeky' }, open = { name: 'Tug', visibility: 'PUBLIC', isFork: false, owner: mine };
  assert.throws(() => repositories(answer('someone', [open])), /not signed in/);
  assert.throws(() => repositories(answer('Chris0Jeky', [open])), /no private repository/);
  const found = repositories(answer('Chris0Jeky', [open, { ...open, name: 'Copy', isFork: true }, { ...open, name: 'Theirs', owner: { login: 'them' } }, { ...open, name: 'Hold', visibility: 'PRIVATE' }, { ...open, name: 'Inside', visibility: 'INTERNAL' }]));
  assert.deepEqual(found, { open: ['Tug'], hidden: ['Hold', 'Inside'] });
});

test('a fact the page does not show, or does not know, stops the command', () => {
  assert.throws(() => rewrite(html.replace(' data-fact="week"', ''), fleet), /no place for: week/);
  assert.throws(() => rewrite(html.replace('data-fact="week"', 'data-fact="tide"'), fleet), /unknown fact: tide/);
});
