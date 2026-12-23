// Reads the public pull requests behind the front page's chart from GitHub again, and writes fleet/fleet.json,
// fleet/titles.json and the figures in index.html.
//
//   node scripts/refresh-harbour.mjs
//
// It needs `gh`, signed in as the owner of the repositories. That sign-in can also see the private ones, and it has to:
// their names are what it looks for. Every repository's visibility is asked of GitHub at the start and again after the
// reading, so one made private since the last reading leaves the chart. A title is left blank if it mentions a private
// repository or this computer, matches HELD below, or was left blank before. Then everything about to be written is
// searched once more, and if a private name is still in it nothing is written. No private name is ever printed.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { hostname } from 'node:os';
import { fileURLToPath } from 'node:url';

const OWNER = 'Chris0Jeky', MINUTE = 6e4, DAY = 1440;
const root = new URL('../', import.meta.url);

// ---- Reading GitHub ------------------------------------------------------------------------------

/** Asks GitHub once, or up to four times if it runs out of time, each time for a page half as long. */
function ask(query, variables = {}) {
  for (let tries = 1, first = 100; ; tries++, first = Math.ceil(first / 2)) {
    const args = ['api', 'graphql', '-f', `query=${query}`, '-F', `first=${first}`, ...Object.entries(variables).filter(([, v]) => v).flatMap(([k, v]) => ['-f', `${k}=${v}`])];
    try {
      return JSON.parse(execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'pipe'] })).data;
    } catch (error) {
      const said = String(error.stderr || error.message);
      if (/rate limit|HTTP 4\d\d/i.test(said) || tries === 4) throw new Error(`GitHub did not answer: ${said.split('\n')[0]}`);
    }
  }
}

/** Every repository this sign-in can see: those of the owner, and the names of all private ones, whoever owns them. */
export function repositories(run = ask) {
  const own = [], hidden = [];
  let after = null;
  do {
    const { viewer } = run(`query($first: Int!, $after: String) { viewer { login repositories(first: $first, after: $after, affiliations: [OWNER, COLLABORATOR, ORGANIZATION_MEMBER],
      ownerAffiliations: [OWNER, COLLABORATOR, ORGANIZATION_MEMBER]) { nodes { name visibility isFork owner { login } } pageInfo { hasNextPage endCursor } } } }`, { after });
    if (viewer.login !== OWNER) throw new Error(`gh is not signed in as ${OWNER}`);
    for (const r of viewer.repositories.nodes) {
      if (r.visibility !== 'PUBLIC') hidden.push(r.name);
      else if (r.owner.login === OWNER && !r.isFork) own.push(r.name);
    }
    after = viewer.repositories.pageInfo.hasNextPage ? viewer.repositories.pageInfo.endCursor : null;
  } while (after);
  if (!hidden.length) throw new Error('This sign-in shows no private repository, so their names cannot be checked for');
  return { open: own.sort(), hidden };
}

export function pullRequests(repo, start) {
  const found = [];
  let after = null;
  do {
    const { repository } = ask(`query($first: Int!, $name: String!, $after: String) { repository(owner: "${OWNER}", name: $name) { visibility
      pullRequests(first: $first, after: $after, states: [MERGED, CLOSED], orderBy: {field: CREATED_AT, direction: ASC}) {
        nodes { number title createdAt closedAt mergedAt additions deletions author { login } } pageInfo { hasNextPage endCursor } } } }`, { name: repo, after });
    if (repository?.visibility !== 'PUBLIC') throw new Error('A repository stopped being public during the reading');
    for (const p of repository.pullRequests.nodes) {
      if (p.author?.login !== OWNER || Date.parse(p.closedAt) < start) continue;
      found.push({ repo, number: p.number, title: p.title, opened: p.createdAt, closed: p.closedAt, merged: !!p.mergedAt, size: p.additions + p.deletions });
    }
    after = repository.pullRequests.pageInfo.hasNextPage ? repository.pullRequests.pageInfo.endCursor : null;
  } while (after);
  return found;
}

// ---- Private names ---------------------------------------------------------------------------------

/** Finds any of the names as whole words, whatever the case, and whether its parts are joined, dashed or spaced. */
export function finder(names) {
  const parts = names.map(n => n.replace(/([a-z\d])([A-Z])/g, '$1 $2').split(/[^A-Za-z\d]+/).filter(Boolean).join('[^A-Za-z\\d]*')).filter(Boolean);
  const any = new RegExp(`(?<![A-Za-z\\d])(?:${parts.join('|')})(?![A-Za-z\\d])`, 'i');
  return text => any.test(text);
}

/** How many titles contain a private name, and how many repositories shown are not public now or share a private one's name. */
export function leaks(fleet, titles, { open, hidden }) {
  const hides = finder(hidden), taken = new Set(hidden.map(n => n.toLowerCase()));
  const repos = [...fleet.ports.slice(0, -1).map(p => p.id), ...Object.keys(fleet.towns), ...titles.flatMap(t => t.slice(2))];
  return titles.filter(t => hides(t[1])).length + new Set(repos.filter(r => !open.includes(r) || taken.has(r.toLowerCase()))).size;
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
  for (const p of named) if (!per.has(p.id)) throw new Error(`${p.id} has a harbour but no merged pull request to show`);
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
      middleWait: Math.round(wait[wait.length >> 1]),
      waits: steps.map((to, i) => wait.filter(w => w < to && w >= (steps[i - 1] ?? 0)).length),
    },
    port: line.map(p => place.get(p.repo) ?? other), end: ends.map((m, i) => m - (ends[i - 1] ?? 0)), size: line.map(p => p.size), ok: line.map(p => +p.merged).join(''),
  };
  const titles = line.map(p => [p.number, HELD.test(p.title) || hides(p.title) || blank.has(`${p.repo}#${p.number}`) ? '' : p.title.slice(0, 110).trim(), ...(place.has(p.repo) ? [] : [p.repo])]);
  return { fleet, titles };
}

const n = v => v.toLocaleString('en-GB');
const day = (iso, year = true) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', ...(year && { year: 'numeric' }), timeZone: 'UTC' }).format(new Date(iso));

/** What each data-fact on the page should say. */
export function facts({ taken, figures: f }) {
  return {
    merged: n(f.merged), closed: n(f.closed), repos: n(f.repos), week: n(f.week), taken: day(taken), time: taken.slice(11, 16), tally: `${n(f.merged)} in harbour`,
    wait: n(f.middleWait), busiest: n(f.busiest.merged), 'busiest-day': day(f.busiest.day, false),
    ...Object.fromEntries(f.waits.map((v, i) => [`wait-${i}`, n(v)])),
  };
}

export function rewrite(html, fleet) {
  const told = facts(fleet), seen = new Set();
  const text = html.replace(/(<(\w+)\b[^>]*\bdata-fact="([\w-]+)"[^>]*>)[^<]*(?=<)/g, (_, open, tag, name) => {
    if (!(name in told)) throw new Error(`index.html asks for an unknown fact: ${name}`);
    seen.add(name);
    return open + told[name];
  }).replace(/--n:\d+(?="[^>]*data-wait="(\d)")/g, (_, i) => `--n:${fleet.figures.waits[i]}`);
  const missing = Object.keys(told).filter(name => !seen.has(name));
  if (missing.length) throw new Error(`index.html has no place for: ${missing.join(', ')}`);
  return text;
}

// ---- The command ------------------------------------------------------------------------------------------

function main() {
  const file = name => new URL(name, root), read = name => readFileSync(file(name), 'utf8');
  const before = { fleet: JSON.parse(read('fleet/fleet.json')), titles: JSON.parse(read('fleet/titles.json')) };
  const { open } = repositories(), taken = new Date().toISOString().slice(0, 19) + 'Z';
  const pulls = open.flatMap((repo, i) => {
    process.stderr.write(`\rReading ${i + 1} of ${open.length} public repositories `);
    return pullRequests(repo, Date.parse(before.fleet.start));
  }).filter(p => p.closed <= taken);
  process.stderr.write('\n');

  const again = repositories(), used = new Set(pulls.map(p => p.repo));   // visibility, a second time
  if ([...used].some(repo => !again.open.includes(repo))) throw new Error('A repository stopped being public during the reading. Nothing was written');
  const hides = finder([...again.hidden, hostname()]);
  const { fleet, titles } = build({ pulls, taken, before, hides });
  const html = rewrite(read('index.html'), fleet);

  const slips = leaks(fleet, titles, again);
  if (slips) throw new Error(`${slips} of the names or titles to be shown are, or contain, the name of a private repository. Nothing was written`);

  writeFileSync(file('fleet/fleet.json'), JSON.stringify(fleet) + '\n');
  writeFileSync(file('fleet/titles.json'), JSON.stringify(titles) + '\n');
  writeFileSync(file('index.html'), html);
  const f = fleet.figures;
  console.log(`Read ${taken}. ${n(f.merged)} merged and ${n(f.closed)} closed in ${f.repos} public repositories, ${n(f.week)} of them merged in the last seven days.`);
  console.log(`${titles.filter(t => !t[1]).length} titles are left blank. ${again.open.length} repositories are public, and no private name is in what was written.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { main(); } catch (error) { console.error(`Refused: ${error.message}`); process.exitCode = 1; }
}
