// Reads the public pull requests behind the chart in fleet/ from GitHub again, and writes fleet/fleet.json,
// fleet/titles.json and the figures in fleet/index.html.
//
//   node scripts/refresh-harbour.mjs
//
// It needs `gh`, signed in as the owner of the repositories. That sign-in can also see the private ones, and it has to:
// their names are what it looks for. Every repository's visibility is asked of GitHub at the start and again after the
// reading, so one made private since the last reading leaves the chart. A title is left blank if it mentions a private
// repository or this computer, matches HELD below, or was left blank before. Then the titles, repositories, links and
// words about to be written are searched once more, and if a private name is still there nothing is written. No name
// is ever printed, because the repository in question may just have been made private.
import { execFileSync } from 'node:child_process';
import { readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { hostname } from 'node:os';
import { fileURLToPath } from 'node:url';

const OWNER = 'Chris0Jeky', MINUTE = 6e4, DAY = 1440;
const root = new URL('../', import.meta.url);

// ---- Reading GitHub ------------------------------------------------------------------------------

/** Asks GitHub once, or up to four times if it runs out of time, each time for a page half as long. */
export function ask(query, variables = {}, exec = execFileSync) {
  for (let tries = 1, first = 100; ; tries++, first = Math.ceil(first / 2)) {
    const args = ['api', 'graphql', '-f', `query=${query}`, '-F', `first=${first}`, ...Object.entries(variables).filter(([, v]) => v).flatMap(([k, v]) => ['-f', `${k}=${v}`])];
    try {
      return JSON.parse(exec('gh', args, { encoding: 'utf8', maxBuffer: 1 << 26, timeout: 120_000, stdio: ['ignore', 'pipe', 'pipe'] })).data;
    } catch (error) {
      const [said] = String(error.stderr).match(/rate limit|HTTP \d{3}|Could not resolve/i) ?? ['no answer'];   // the rest may hold a name
      if (/rate|HTTP 4|resolve/i.test(said) || tries === 4) throw new Error(`GitHub did not give the reading (${said})`);
    }
  }
}

/** What the sign-in may do. Only `repo` shows every private repository; other kinds of token do not say what they miss. */
function signedInScopes() {
  const said = execFileSync('gh', ['api', '-i', 'user'], { encoding: 'utf8', timeout: 60_000, stdio: ['ignore', 'pipe', 'ignore'] });
  return said.match(/^x-oauth-scopes:(.*)$/im)?.[1] ?? '';
}

/** Every repository this sign-in can see: those of the owner, and the names of all private ones, whoever owns them. */
export function repositories(run = ask) {
  const own = [], hidden = [], ids = {};
  let after = null;
  do {
    const { viewer } = run(`query($first: Int!, $after: String) { viewer { login repositories(first: $first, after: $after, affiliations: [OWNER, COLLABORATOR, ORGANIZATION_MEMBER],
      ownerAffiliations: [OWNER, COLLABORATOR, ORGANIZATION_MEMBER]) { nodes { id name visibility isFork owner { login } } pageInfo { hasNextPage endCursor } } } }`, { after });
    if (viewer.login !== OWNER) throw new Error(`gh is not signed in as ${OWNER}`);
    for (const r of viewer.repositories.nodes) {
      if (r.visibility !== 'PUBLIC') hidden.push(r.name);
      else if (r.owner.login === OWNER && !r.isFork) { own.push(r.name); ids[r.name] = r.id; }
    }
    after = viewer.repositories.pageInfo.hasNextPage ? viewer.repositories.pageInfo.endCursor : null;
  } while (after);
  if (!hidden.length) throw new Error('This sign-in shows no private repository, so their names cannot be checked for');
  return { open: own.sort(), hidden, ids };
}

export function pullRequests(repo, id, start, run = ask) {
  const found = [];
  let after = null;
  do {
    const { repository } = run(`query($first: Int!, $name: String!, $after: String) { repository(owner: "${OWNER}", name: $name) { id visibility
      pullRequests(first: $first, after: $after, states: [MERGED, CLOSED], orderBy: {field: CREATED_AT, direction: ASC}) {
        nodes { number title createdAt closedAt mergedAt additions deletions author { login } } pageInfo { hasNextPage endCursor } } } }`, { name: repo, after });
    if (repository?.visibility !== 'PUBLIC' || repository.id !== id) throw new Error('A repository stopped being public during the reading');
    for (const p of repository.pullRequests.nodes) {
      if (p.author?.login !== OWNER || Date.parse(p.closedAt) < start) continue;
      found.push({ repo, number: p.number, title: p.title, opened: p.createdAt, closed: p.closedAt, merged: !!p.mergedAt, size: p.additions + p.deletions });
    }
    after = repository.pullRequests.pageInfo.hasNextPage ? repository.pullRequests.pageInfo.endCursor : null;
  } while (after);
  return found;
}

// ---- Private names ---------------------------------------------------------------------------------

const split = text => text.replace(/([a-z\d])([A-Z])/g, '$1 $2').replace(/([A-Z])([A-Z][a-z])/g, '$1 $2');
const words = name => split(name).split(/[^A-Za-z\d]+/).filter(Boolean);

/** Finds any of the names, whatever the case, and whether its parts are joined, dashed or spaced. A name of one word
 *  has to stand alone, be a plural, or be a part of a CamelCase word. A longer one is found inside other words too. */
export function finder(names) {
  const any = names.map(words).filter(parts => parts.length)
    .map(parts => (parts.length > 1 ? parts.join('[^A-Za-z\\d]*') : `(?<![A-Za-z\\d])${parts[0]}s?(?![A-Za-z\\d])`));
  if (!any.length) return () => false;
  const found = new RegExp(any.join('|'), 'i');
  return text => found.test(text) || found.test(split(text));
}

/** How many titles, repositories, links and harbour names would show something private. */
export function leaks({ fleet, titles, html }, { open, hidden }) {
  const known = new Set(open.map(name => name.toLowerCase())), named = fleet.ports.slice(0, -1);
  const links = [...html.matchAll(/(?:github\.com\/Chris0Jeky|chris0jeky\.github\.io)\/([\w-]+(?:\.[\w-]+)*)/gi), ...html.matchAll(/data-port="([^"]+)"/g)].map(m => m[1]);
  const repos = new Set([...named.map(p => p.id), ...Object.keys(fleet.towns), ...titles.flatMap(t => t.slice(2)), ...links]);
  // A project may share its name with a private repository once a public one starts with that name: Thing, Thing-Releases.
  const starts = (long, short) => short.every((word, i) => word.toLowerCase() === long[i]?.toLowerCase());
  const secret = finder(hidden.filter(name => !open.some(o => starts(words(o), words(name))))), hides = finder(hidden);
  return titles.filter(t => hides(t[1])).length + [...repos].filter(repo => !known.has(repo.toLowerCase())).length + [html, ...named.map(p => p.name)].filter(secret).length;
}

/** Titles that were always held back: about how I run things, not for a front page, naming someone, or not a title. */
const HELD = /owner|estate|adult|nsfw|@|\n/i;

// ---- What the page shows -----------------------------------------------------------------------------

export function build({ pulls, taken, before, hides }) {
  const start = Date.parse(before.fleet.start), minute = p => Math.floor((Date.parse(p.closed) - start) / MINUTE);
  const named = before.fleet.ports.slice(0, -1), other = named.length, place = new Map(named.map((p, i) => [p.id, i]));
  const line = [...pulls].sort((a, b) => Date.parse(a.closed) - Date.parse(b.closed) || a.repo.localeCompare(b.repo) || a.number - b.number);
  const key = (port, t) => `${port < other ? named[port].id : t[2]}#${t[0]}`;
  const blank = new Set(before.titles.flatMap((t, i) => (t[1] === '' ? [key(before.fleet.port[i], t)] : [])));

  const landed = line.filter(p => p.merged), per = new Map(), days = new Map();
  for (const p of landed) {
    per.set(p.repo, (per.get(p.repo) ?? 0) + 1);
    const d = Math.floor(minute(p) / DAY); days.set(d, (days.get(d) ?? 0) + 1);
  }
  named.forEach((p, i) => { if (!per.has(p.id)) throw new Error(`Harbour ${i + 1} on the chart has no public merged pull request any more. Take it off the page first`); });
  const [busy, most] = [...days].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
  const wait = landed.map(p => (Date.parse(p.closed) - Date.parse(p.opened)) / MINUTE).sort((a, b) => a - b);
  const steps = [15, 60, 4 * 60, DAY, 7 * DAY, Infinity];
  const ends = line.map(minute);
  const fleet = {
    taken, start: before.fleet.start,
    ports: [...named.map(p => ({ ...p, merged: per.get(p.id) })), { ...before.fleet.ports[other], merged: landed.filter(p => !place.has(p.repo)).length }],
    towns: Object.fromEntries([...per].filter(([repo]) => !place.has(repo)).sort((a, b) => a[0].localeCompare(b[0]))),
    figures: {
      merged: landed.length, closed: line.length - landed.length, repos: per.size,
      week: landed.filter(p => Date.parse(taken) - Date.parse(p.closed) < 7 * DAY * MINUTE).length,
      busiest: { day: new Date(start + busy * DAY * MINUTE).toISOString().slice(0, 10), merged: most },
      middleWait: Math.round((wait[wait.length >> 1] + wait[(wait.length - 1) >> 1]) / 2),
      waits: steps.map((to, i) => wait.filter(w => w < to && w >= (steps[i - 1] ?? 0)).length),
    },
    port: line.map(p => place.get(p.repo) ?? other), end: ends.map((m, i) => m - (ends[i - 1] ?? 0)), size: line.map(p => p.size), ok: line.map(p => +p.merged).join(''),
  };
  const titles = line.map(p => [p.number, HELD.test(p.title) || hides(p.title) || blank.has(`${p.repo}#${p.number}`) ? '' : p.title.slice(0, 110).trim(), ...(place.has(p.repo) ? [] : [p.repo])]);
  return { fleet, titles };
}

const n = v => v.toLocaleString('en-GB');
const day = iso => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso));

/** What each data-fact on the page should say. */
export function facts({ taken, figures: f }) {
  return {
    merged: n(f.merged), closed: n(f.closed), repos: n(f.repos), week: n(f.week), taken: day(taken), time: taken.slice(11, 16), tally: `${n(f.merged)} in harbour`,
    wait: n(f.middleWait), busiest: n(f.busiest.merged), 'busiest-day': day(f.busiest.day),
    ...Object.fromEntries(f.waits.map((v, i) => [`wait-${i}`, n(v)])),
  };
}

export function rewrite(html, fleet) {
  const told = facts(fleet), seen = new Set();
  const text = html.replace(/(<(\w+)\b[^>]*\bdata-fact="([\w-]+)"[^>]*>)[^<]*(?=<)/g, (_, open, tag, name) => {
    if (!(name in told)) throw new Error('fleet/index.html has a data-fact this command does not know');
    seen.add(name);
    return open + told[name];
  }).replace(/--n:\d+(?="[^>]*data-wait="(\d)")/g, (_, i) => `--n:${fleet.figures.waits[i]}`)
    .replace(/--most:\d+/, `--most:${Math.max(...fleet.figures.waits)}`);
  [...html.matchAll(/data-port="([^"]+)"/g)].forEach(([, id], i) => {
    if (!fleet.towns[id] && !fleet.ports.some(p => p.id === id)) throw new Error(`Project ${i + 1} on the page has no public merged pull request any more. Take it off the page first`);
  });
  const [quick, soon] = fleet.figures.waits;
  if (/More than half merged within the hour/.test(html) && quick + soon <= fleet.figures.merged / 2) throw new Error('fleet/index.html says more than half merged within the hour, and that is no longer so. Change that sentence first');
  const missing = Object.keys(told).filter(name => !seen.has(name));
  if (missing.length) throw new Error(`fleet/index.html has no place for: ${missing.join(', ')}`);
  return text;
}

// ---- The command ------------------------------------------------------------------------------------------

/** One whole reading. It returns the three files to write, and throws, without a name, if they must not be written. */
export function refresh({ read, run = ask, scopes = signedInScopes, now = () => new Date(), host = hostname(), tell = () => {} }) {
  if (!scopes().split(',').some(scope => scope.trim() === 'repo')) throw new Error('This sign-in may not see every private repository, so their names cannot be checked for');
  const before = { fleet: JSON.parse(read('fleet/fleet.json')), titles: JSON.parse(read('fleet/titles.json')) };
  const first = repositories(run), taken = now().toISOString().slice(0, 19) + 'Z';
  const pulls = first.open.flatMap((repo, i) => {
    tell(i + 1, first.open.length);
    return pullRequests(repo, first.ids[repo], Date.parse(before.fleet.start), run);
  }).filter(p => p.closed <= taken);

  const again = repositories(run);   // visibility, a second time
  const list = look => look.open.map(repo => `${repo} ${look.ids[repo]}`).join();
  if (list(first) !== list(again)) throw new Error('The list of public repositories changed during the reading. Run it again');
  const see = { open: again.open, hidden: [...new Set([...first.hidden, ...again.hidden, host])] };
  const { fleet, titles } = build({ pulls, taken, before, hides: finder(see.hidden) });
  const html = rewrite(read('fleet/index.html'), fleet), slips = leaks({ fleet, titles, html }, see);
  if (slips) throw new Error(`${slips} of the names, links or titles to be shown are not public, or contain the name of a private repository`);
  return { fleet, files: { 'fleet/fleet.json': JSON.stringify(fleet) + '\n', 'fleet/titles.json': JSON.stringify(titles) + '\n', 'fleet/index.html': html }, blank: titles.filter(t => !t[1]).length };
}

/** Puts all the files in place, or none: if one cannot be replaced, the old ones go back. */
export function replace(files, { read, write, rename, remove }) {
  const names = Object.keys(files), old = names.map(read), done = [];
  try {
    for (const name of names) write(`${name}.new`, files[name]);
    for (const name of names) { rename(`${name}.new`, name); done.push(name); }
  } catch (error) {
    const stuck = done.filter(name => { try { write(name, old[names.indexOf(name)]); } catch { return true; } });
    throw new Error(`The files could not be replaced (${error.code}). ${stuck.length ? `These hold the new reading and must be put back with git: ${stuck.join(', ')}` : 'The old ones are back'}`);
  } finally {
    for (const name of names) remove(`${name}.new`);
  }
}

function main() {
  const file = name => new URL(name, root), read = name => readFileSync(file(name), 'utf8');
  const { fleet, files, blank } = refresh({ read, tell: (i, of) => process.stderr.write(`\rReading ${i} of ${of} public repositories `) });
  process.stderr.write('\n');
  replace(files, { read, write: (name, text) => writeFileSync(file(name), text), rename: (from, to) => renameSync(file(from), file(to)), remove: name => rmSync(file(name), { force: true }) });
  const f = fleet.figures;
  console.log(`Read ${fleet.taken}. ${n(f.merged)} merged and ${n(f.closed)} closed in ${f.repos} public repositories, ${n(f.week)} of them merged in the last seven days.`);
  console.log(`${blank} titles are left blank. No private repository's name is in what was written.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { main(); } catch (error) { console.error(`\nThe page was not refreshed. ${error.message}`); process.exitCode = 1; }
}
