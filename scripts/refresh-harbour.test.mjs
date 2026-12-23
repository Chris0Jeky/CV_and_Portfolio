import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build, facts, finder, leaks, refresh, repositories, rewrite } from './refresh-harbour.mjs';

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
  assert.deepEqual(f.figures, { merged: 2, closed: 1, repos: 2, week: 2, busiest: { day: '2026-05-02', merged: 2 }, middleWait: 735, waits: [0, 1, 0, 0, 1, 0] });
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

test('a private name is found however it is written', () => {
  const hides = finder(['secret-dock', 'QuietBay', 'olive']);
  for (const text of ['secret-dock', 'fix SecretDock', 'a Secret dock note', 'secret_dock#12', 'quiet-bay', 'QUIETBAY', 'feat(olive): x', 'wire SecretDockClient', 'sync secretdocks', 'two olives', 'an OliveClient']) assert.ok(hides(text), text);
  for (const text of ['secret', 'dock', 'Oliver', 'quiet days', '']) assert.ok(!hides(text), text);
  assert.equal(finder(['', '--'])('anything'), false);
});

test('the last search counts everything private that would show', () => {
  const { fleet: f, titles: t } = run(), shown = { fleet: f, titles: t, html: '<a href="https://github.com/Chris0Jeky/tug">Tug</a>' }, see = { open: ['Quay', 'Tug'], hidden: ['secret-dock'] };
  const count = (over, look) => leaks({ ...shown, ...over }, { ...see, ...look });
  assert.equal(count(), 0);
  assert.equal(count({ titles: t.with(2, [7, 'Follow SecretDock', 'Quay']) }), 1);
  assert.equal(count({}, { open: ['Tug'] }), 1, 'a repository in the data');
  for (const html of ['github.com/Chris0Jeky/Gone', 'https://chris0jeky.github.io/Gone/', '<li data-port="Gone">', 'the secret dock']) assert.equal(count({ html }), 1, html);
  assert.equal(count({}, { hidden: ['the-tug'] }), 1, 'the name on a harbour');
  assert.equal(count({ html: 'Dory' }, { open: ['Quay', 'Tug', 'Dory-Releases'], hidden: ['Dory'] }), 0, 'a public repository already carries the name');
});

/** GitHub as the command would find it: `seen` holds each repository's [visibility, id] at the first look and at the second. */
function github(seen, { title = 'Paint the hull', login = 'Chris0Jeky' } = {}) {
  let looks = 0;
  const list = look => Object.entries(seen).map(([name, at]) => ({ name, id: (at[look] ?? at[0])[1], visibility: (at[look] ?? at[0])[0], isFork: false, owner: { login: 'Chris0Jeky' } }));
  return (query, { name } = {}) => {
    const pageInfo = { hasNextPage: false };
    if (query.includes('viewer')) return { viewer: { login, repositories: { nodes: list(looks++), pageInfo } } };
    const nodes = [{ number: 1, title, createdAt: '2026-05-02T00:00:00Z', closedAt: '2026-05-02T01:00:00Z', mergedAt: '2026-05-02T01:00:00Z', additions: 1, deletions: 1, author: { login } }];
    return { repository: { id: seen[name][0][1], visibility: 'PUBLIC', pullRequests: { nodes, pageInfo } } };
  };
}
const files = {
  'fleet/fleet.json': JSON.stringify({ start: '2026-05-01', ports: [{ id: 'Tug', name: 'The tug' }, { id: 'other', name: 'Other ports' }], port: [] }), 'fleet/titles.json': '[]',
  'index.html': html.replace(/<a [^>]*>|<li id="port-[^>]*>/g, '').replace(/chris0jeky\.github\.io/g, 'example.org'),
};
const go = (run, over = {}) => refresh({ read: name => files[name], run, scopes: () => 'gist, repo', now: () => new Date('2026-05-03T00:00:00Z'), host: 'mypc', ...over });
const calm = { Tug: [['PUBLIC', 'a']], Quay: [['PUBLIC', 'b']], SecretDock: [['PRIVATE', 'c']] };

test('a whole reading writes three files that agree', () => {
  const { files: out } = go(github(calm));
  assert.deepEqual(JSON.parse(out['fleet/titles.json']), [[1, 'Paint the hull', 'Quay'], [1, 'Paint the hull']]);
  assert.match(out['index.html'], /Read from GitHub on <span data-fact="taken">3 May 2026/);
  assert.equal(rewrite(out['index.html'], JSON.parse(out['fleet/fleet.json'])), out['index.html']);
});

test('the command refuses, and names nothing, when something private would show', () => {
  const refuses = (run, why, over) => assert.throws(() => go(run, over), error => {
    assert.match(error.message, why);
    assert.doesNotMatch(error.message, /tug|quay|dock/i);
    return true;
  });
  refuses(github({ ...calm, Quay: [['PUBLIC', 'b'], ['PRIVATE', 'b']] }), /stopped being public/);
  refuses(github({ ...calm, Quay: [['PUBLIC', 'b'], ['PUBLIC', 'z']] }), /stopped being public/);
  refuses(github({ ...calm, Tug: [['PRIVATE', 'a']] }), /Harbour 1 .*no public/);
  for (const extra of ['the secret dock', '<a href="https://github.com/Chris0Jeky/Dock9">', '<b data-port="Quay2">']) {
    refuses(github(calm), /not public, or contain|Project 1 .*no public/, { read: name => files[name] + (name === 'index.html' ? extra : '') });
  }
  refuses(github(calm), /may not see every private/, { scopes: () => 'public_repo, gist' });
});

test('a title is checked against private names from both looks, and against this computer', () => {
  const told = (seen, title) => JSON.parse(go(github(seen, { title })).files['fleet/titles.json'])[0][1];
  assert.equal(told(calm, 'Follow SecretDock'), '');
  assert.equal(told(calm, 'Run it on mypc'), '');
  let looks = 0;
  const base = github(calm, { title: 'Follow SecretDock' });
  const gone = (query, v) => { const said = base(query, v); if (query.includes('viewer') && looks++) said.viewer.repositories.nodes.find(r => r.name === 'SecretDock').name = 'QuietBay'; return said; };
  assert.equal(JSON.parse(go(gone).files['fleet/titles.json'])[0][1], '', 'renamed during the reading');
});

test('what the page says in words about the figures is still so', () => {
  const { waits, merged } = fleet.figures;
  assert.match(html, /More than half merged within the hour/);
  assert.ok(waits[0] + waits[1] > merged / 2);
});

test('the command stops when it cannot see private names, or is signed in as someone else', () => {
  const answer = (login, nodes) => () => ({ viewer: { login, repositories: { nodes, pageInfo: { hasNextPage: false } } } });
  const mine = { login: 'Chris0Jeky' }, open = { id: 'a', name: 'Tug', visibility: 'PUBLIC', isFork: false, owner: mine };
  assert.throws(() => repositories(answer('someone', [open])), /not signed in/);
  assert.throws(() => repositories(answer('Chris0Jeky', [open])), /no private repository/);
  const found = repositories(answer('Chris0Jeky', [open, { ...open, name: 'Copy', isFork: true }, { ...open, name: 'Theirs', owner: { login: 'them' } }, { ...open, name: 'Hold', visibility: 'PRIVATE' }, { ...open, name: 'Inside', visibility: 'INTERNAL' }]));
  assert.deepEqual(found, { open: ['Tug'], hidden: ['Hold', 'Inside'], ids: { Tug: 'a' } });
});

test('a fact the page does not show, or does not know, stops the command', () => {
  assert.throws(() => rewrite(html.replace(' data-fact="week"', ''), fleet), /no place for: week/);
  assert.throws(() => rewrite(html.replace('data-fact="week"', 'data-fact="tide"'), fleet), /unknown fact: tide/);
});
