import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ask, build, facts, finder, leaks, refresh, replace, repositories, rewrite } from './refresh-harbour.mjs';

const read = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const fleet = JSON.parse(read('fleet/fleet.json')), titles = JSON.parse(read('fleet/titles.json')), html = read('fleet/index.html');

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
  for (const text of ['secret-dock', 'fix SecretDock', 'a Secret dock note', 'secret_dock#12', 'quiet-bay', 'QUIETBAY', 'feat(olive): x', 'wire SecretDockClient', 'sync secretdocks', 'two olives', 'an OliveClient', 'Fix HTTPOliveClient', 'URLSecretDock']) assert.ok(hides(text), text);
  for (const text of ['secret', 'dock', 'Oliver', 'quiet days', '']) assert.ok(!hides(text), text);
  assert.ok(finder(['HQTools'])('update hq-tools'));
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
  assert.equal(count({ html: 'the secret-dock' }, { open: ['Quay', 'Tug', 'SecretDocker'] }), 1, 'a public name that only looks alike');
});

/** GitHub as the command would find it: `seen` holds each repository's [visibility, id] at the first look and at the second. */
function github(seen, { title = 'Paint the hull', login = 'Chris0Jeky', during = {} } = {}) {
  let looks = 0;
  const list = look => Object.entries(seen).map(([name, at]) => ({ name, id: (at[look] ?? at[0])[1], visibility: (at[look] ?? at[0])[0], isFork: false, owner: { login: 'Chris0Jeky' } }));
  return (query, { name } = {}) => {
    const pageInfo = { hasNextPage: false };
    if (query.includes('viewer')) return { viewer: { login, repositories: { nodes: list(looks++), pageInfo } } };
    const nodes = [{ number: 1, title, createdAt: '2026-05-02T00:00:00Z', closedAt: '2026-05-02T00:30:00Z', mergedAt: '2026-05-02T00:30:00Z', additions: 1, deletions: 1, author: { login } }];
    return { repository: { id: seen[name][0][1], visibility: 'PUBLIC', ...(name === 'Quay' && during), pullRequests: { nodes, pageInfo } } };
  };
}
const files = {
  'fleet/fleet.json': JSON.stringify({ start: '2026-05-01', ports: [{ id: 'Tug', name: 'The tug' }, { id: 'other', name: 'Other ports' }], port: [] }), 'fleet/titles.json': '[]',
  'fleet/index.html': html.replace(/<a [^>]*>|<li id="port-[^>]*>/g, '').replace(/chris0jeky\.github\.io/g, 'example.org'),
};
const go = (run, over = {}) => refresh({ read: name => files[name], run, scopes: () => 'gist, repo', now: () => new Date('2026-05-03T00:00:00Z'), host: 'mypc', ...over });
const calm = { Tug: [['PUBLIC', 'a']], Quay: [['PUBLIC', 'b']], SecretDock: [['PRIVATE', 'c']] };

test('a whole reading writes three files that agree', () => {
  const { files: out } = go(github(calm));
  assert.deepEqual(JSON.parse(out['fleet/titles.json']), [[1, 'Paint the hull', 'Quay'], [1, 'Paint the hull']]);
  assert.match(out['fleet/index.html'], /Read from GitHub on <span data-fact="taken">3 May 2026/);
  assert.equal(rewrite(out['fleet/index.html'], JSON.parse(out['fleet/fleet.json'])), out['fleet/index.html']);
});

test('the command refuses, and names nothing, when something private would show', () => {
  const refuses = (run, why, over) => assert.throws(() => go(run, over), error => {
    assert.match(error.message, why);
    assert.doesNotMatch(error.message, /tug|quay|dock/i);
    return true;
  });
  for (const [at, why] of [[['PRIVATE', 'b'], 'made private'], [['PUBLIC', 'z'], 'replaced by another']]) refuses(github({ ...calm, Quay: [['PUBLIC', 'b'], at] }), /public repositories changed/, {}, why);
  refuses(github({ ...calm, Hold: [['PRIVATE', 'd']], SecretDock: [['PRIVATE', 'c'], ['PUBLIC', 'c']] }), /public repositories changed/);
  refuses(github(calm, { during: { visibility: 'PRIVATE' } }), /stopped being public/);
  refuses(github(calm, { during: { id: 'z' } }), /stopped being public/);
  refuses(github(calm), /does not know/, { read: name => files[name] + (name === 'fleet/index.html' ? '<b data-fact="SecretDock">0</b>' : '') });
  refuses(github({ ...calm, Tug: [['PRIVATE', 'a']] }), /Harbour 1 .*no public/);
  for (const extra of ['the secret dock', '<a href="https://github.com/Chris0Jeky/Dock9">', '<b data-port="Quay2">']) {
    refuses(github(calm), /not public, or contain|Project 1 .*no public/, { read: name => files[name] + (name === 'fleet/index.html' ? extra : '') });
  }
  refuses(github(calm), /may not see every private/, { scopes: () => 'public_repo, repo:status' });
});

test('a title is checked against private names from both looks, and against this computer', () => {
  const told = (seen, title) => JSON.parse(go(github(seen, { title })).files['fleet/titles.json'])[0][1];
  assert.equal(told(calm, 'Follow SecretDock'), '');
  assert.equal(told(calm, 'Run it on mypc'), '');
  let looks = 0;
  const base = github(calm, { title: 'Follow SecretDock' });
  const gone = (query, v) => { const said = base(query, v); if (query.includes('viewer') && looks++) said.viewer.repositories.nodes.find(r => r.name === 'SecretDock').name = 'QuietBay'; return said; };
  assert.equal(JSON.parse(go(gone).files['fleet/titles.json'])[0][1], '', 'renamed during the reading');
  const back = github(calm, { title: 'Follow QuietBay' });
  looks = 0;
  const later = (query, v) => { const said = back(query, v); if (query.includes('viewer') && looks++) said.viewer.repositories.nodes.find(r => r.name === 'SecretDock').name = 'QuietBay'; return said; };
  assert.equal(JSON.parse(go(later).files['fleet/titles.json'])[0][1], '', 'the new name too');
});

test('what the page says in words about the figures is still so', () => {
  assert.match(html, /More than half merged within the hour/);
  const slow = { ...fleet, figures: { ...fleet.figures, waits: [1, 1, 9, 0, 0, 0], merged: 11 } };
  assert.throws(() => rewrite(html, slow), /no longer so/);
});

test('what GitHub says when it fails is not repeated, and a page that is too long is asked for again, shorter', () => {
  const asked = [], fail = stderr => (_, args) => { asked.push(args.find(a => a.startsWith('first='))); throw Object.assign(new Error('gh SecretDock'), { stderr }); };
  assert.throws(() => ask('q', { name: 'SecretDock' }, fail("Could not resolve to a Repository with the name 'Chris0Jeky/SecretDock'")), error => !/dock/i.test(error.message));
  assert.equal(asked.splice(0).length, 1);
  assert.throws(() => ask('q', {}, fail('SecretDock: HTTP 502')), error => /HTTP 502/.test(error.message) && !/dock/i.test(error.message));
  assert.deepEqual(asked, ['first=100', 'first=50', 'first=25', 'first=13']);
});

test('the files are replaced together or not at all', () => {
  const start = { a: '1', b: '2', c: '3' }, next = { a: '4', b: '5', c: '6' };
  const run = locked => {
    const disk = { ...start };
    const go = () => replace(next, { read: name => disk[name], write: (name, text) => { disk[name] = text; }, remove: name => { delete disk[name]; },
      rename: (from, to) => { if (to === locked) throw Object.assign(new Error(), { code: 'EPERM' }); disk[to] = disk[from]; delete disk[from]; } });
    return [go, disk];
  };
  const [good, after] = run(); good();
  assert.deepEqual(after, next);
  for (const locked of ['a', 'b', 'c']) { const [go, disk] = run(locked); assert.throws(go, /EPERM/); assert.deepEqual(disk, start, locked); }
  const lost = replace.bind(null, next, { read: name => start[name], remove() {}, write: (name, text) => { if (text === '1') throw new Error(); }, rename: (_, to) => { if (to === 'c') throw new Error(); } });
  assert.throws(lost, /put back with git: a$/, 'and it says so when an old file cannot go back');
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
  assert.throws(() => rewrite(html.replace('data-fact="week"', 'data-fact="tide"'), fleet), /does not know/);
});
