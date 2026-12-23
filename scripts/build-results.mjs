// Builds results/index.html from the records in results/records, one JSON file for each result.
// Run: npm run results            write the page, once GitHub says that every repository shown as public is public
//      npm run results -- --check   fail if the page is out of date (npm test does this)
//      npm run results -- --online  the same, and open every link away from this site
// How to write a record: results/README.md
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = fileURLToPath(new URL('../results/', import.meta.url));
const SITE = join(HERE, '..');
export const ROOMS = 8;            // the newest get a room of their own, older ones a line each
const LIMITS = { picture: 350_000, film: 2_500_000 };
const STATES = { live: 'Live', sketch: 'A sketch', private: 'Private' };
const SHAPES = ['play', 'compare', 'number', 'film'];
const FIELDS = ['title', 'project', 'repo', 'date', 'state', 'what', 'proof', 'open', 'shape', 'play', 'compare', 'number', 'film', 'picture', 'ownerSaidYes'];

const html = text => String(text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const TAKEN = new Set(['sky', 'title', 'names', 'still', 'results', 'older']);   // names the page itself uses
// Only a string can match: a list with one word in it would otherwise pass for the word.
const fits = (pattern, value) => typeof value === 'string' && pattern.test(value);
const isDay = day => fits(/^\d{4}-\d\d-\d\d$/, day) && new Date(`${day}T00:00Z`).toJSON()?.startsWith(day);
const inWords = day => new Date(`${day}T00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const away = url => (/^https:/.test(url) ? ' target="_blank" rel="noopener noreferrer"' : '');

// Everything wrong with one record, in words its writer can act on. An empty list means it can be shown.
export function faults(record, { today = new Date().toJSON().slice(0, 10), files = null } = {}) {
  const wrong = [], say = (bad, words) => { if (bad) wrong.push(words); };
  const text = (value, name, most) => {
    if (typeof value !== 'string' || !value.trim()) return say(true, `${name} is missing`);
    say(value.length > most, `${name} is ${value.length} characters, at most ${most}`);
    say(/[—–]/.test(value), `${name} has a long dash; use a comma, a colon or a full stop`);
  };
  const address = (value, name) => {
    if (!fits(/^(https:\/\/[^\s]+|\.\.\/[^\s]+)$/, value)) return say(true, `${name} must start with https:// or, on this site, ../`);
    if (files && value.startsWith('../')) say(files(value.replace(/[?#].*/, '').replace(/\/$/, '/index.html')) === null, `${name}: ${value} does not exist on this site`);
  };
  const file = (name, folder, kind, ending) => {
    if (!fits(/^[\w.-]+$/, name) || !name.endsWith(ending)) return say(true, `${kind} needs a file name ending in ${ending}`);
    if (!files) return;
    const size = files(`${folder}/${name}`);
    say(size === null, `results/${folder}/${name} does not exist`);
    say(size > LIMITS[kind], `results/${folder}/${name} is ${Math.round(size / 1000)} KB, at most ${LIMITS[kind] / 1000}`);
  };
  const picture = (value, name) => { file(value?.file, 'pictures', 'picture', '.webp'); text(value?.alt, `${name}.alt`, 160); };

  for (const key of Object.keys(record)) say(!FIELDS.includes(key), `${key} is not a field this page knows`);
  for (const shape of SHAPES) say(record[shape] && shape !== record.shape, `${shape} does not belong to the shape ${record.shape}`);
  say(record.picture && !['play', 'film'].includes(record.shape), `picture does not belong to the shape ${record.shape}`);
  text(record.title, 'title', 32); text(record.project, 'project', 32); text(record.what, 'what', 140);
  say(!/[.!?]$/.test(record.what ?? '') || /[.!?]\s/.test(record.what), 'what must be one sentence, with its full stop');
  say(!fits(/^[\w.-]+\/[\w.-]+$/, record.repo), 'repo must be owner/name, so that its visibility can be checked');
  say(!isDay(record.date) || record.date > today, 'date must be a real day, not in the future, written 2026-12-23');
  text(record.proof?.fact, 'proof.fact', 180); address(record.proof?.source, 'proof.source');
  say(!isDay(record.proof?.read) || record.proof.read > today, 'proof.read must be the day you read the source');

  say(typeof record.state !== 'string' || !Object.hasOwn(STATES, record.state), `state must be one of ${Object.keys(STATES).join(', ')}`);
  if (record.state === 'live') say(!record.open, 'a live result needs open: where to open it');
  if (record.state === 'private') {
    say(record.open || record.play, 'a private result carries no link and nothing to play');
    say(!isDay(record.ownerSaidYes) || record.ownerSaidYes > today, 'a private result needs ownerSaidYes, the day the owner agreed to show it');
  }
  if (record.open) { address(record.open.url, 'open.url'); text(record.open.label, 'open.label', 40); }

  if (record.shape === 'play') {
    address(record.play?.url, 'play.url'); text(record.play?.label, 'play.label', 40); picture(record.picture, 'picture');
  } else if (record.shape === 'compare') {
    for (const side of ['before', 'after']) { picture(record.compare?.[side], `compare.${side}`); text(record.compare?.[side]?.label, `compare.${side}.label`, 40); }
  } else if (record.shape === 'number') {
    const { question, unit, known, answer } = record.number ?? {};
    text(question, 'number.question', 120); text(unit, 'number.unit', 24);
    for (const [name, part] of [['known', known], ['answer', answer]]) {
      text(part?.label, `number.${name}.label`, 12);
      const value = part?.value;
      say(!(typeof value === 'number' && value > 0 && value <= 40), `number.${name}.value must be a number above 0 and at most 40; change the unit if it is larger`);
      say(typeof value === 'number' && Math.round(value * 10) / 10 !== value, `number.${name}.value has more than one decimal, and a guess moves in tenths`);
    }
  } else if (record.shape === 'film') {
    file(record.film?.file, 'films', 'film', '.mp4'); picture(record.picture, 'picture');
    say(!(typeof record.film?.seconds === 'number' && record.film.seconds > 0 && record.film.seconds <= 5), 'film.seconds must be its length, at most 5: it starts by itself, and a longer one would need a way to stop it');
  } else say(true, 'shape must be one of ' + SHAPES.join(', '));
  return wrong;
}

const img = (picture, more = '') => `<img src="pictures/${html(picture.file)}" alt="${html(picture.alt)}" loading="lazy" decoding="async"${more}>`;

// The length of the longest beam: room past the answer, so that a guess can be too high.
export const reach = ({ known, answer }) => Math.ceil(Math.max(known.value, answer.value) * 1.4);

const PIECES = {
  play: r => `<div class="piece" data-play="${html(r.play.url)}" data-name="${html(r.title)}">
      ${img(r.picture)}
      <p class="acts"><button type="button" class="act">${html(r.play.label)}</button></p>
    </div>`,
  compare: ({ compare: { before, after } }) => `<div class="piece" data-compare>
      <figure class="before">${img(before)}<figcaption>${html(before.label)}</figcaption></figure>
      <figure class="after">${img(after)}<figcaption>${html(after.label)}</figcaption></figure>
    </div>`,
  number: ({ id, number: n }) => `<div class="piece" data-number data-known="${n.known.value}" data-answer="${n.answer.value}" data-reach="${reach(n)}" data-unit="${html(n.unit)}" style="--reach:${reach(n)}">
      <p class="question" id="${id}-question">${html(n.question)}</p>
      <div class="beam" style="--value:${n.known.value}"><b>${html(n.known.label)}</b><i></i><span><strong>${n.known.value}</strong> ${html(n.unit)}</span></div>
      <div class="beam answer" style="--value:${n.answer.value}"><b>${html(n.answer.label)}</b><i></i><span><strong>${n.answer.value}</strong> ${html(n.unit)}</span></div>
      <p class="acts"></p>
    </div>`,
  film: r => `<div class="piece" data-film data-seconds="${r.film.seconds}">
      <video src="films/${html(r.film.file)}" poster="pictures/${html(r.picture.file)}" aria-label="${html(r.picture.alt)}" muted playsinline controls preload="none"></video>
      <p class="acts"></p>
    </div>`,
};

// A visitor cannot open a private source, so a private result says only when it was read.
const source = r => (r.state === 'private' ? `Read in the project’s own records on ${inWords(r.proof.read)}.`
  : `<a href="${html(r.proof.source)}"${away(r.proof.source)}>See the source<span class="vh"> for ${html(r.title)}</span></a>, read ${inWords(r.proof.read)}.`);

function room(r) {
  const stands = `${STATES[r.state]}, ${html(r.project)}, <time datetime="${r.date}">${inWords(r.date)}</time>`;
  return `<section class="room ${r.shape}" id="${r.id}" aria-labelledby="${r.id}-title">
    ${PIECES[r.shape](r)}
    <div class="words">
      <h2 id="${r.id}-title">${html(r.title)}</h2>
      <p class="what">${html(r.what)}</p>
      <p class="proof">${html(r.proof.fact)} ${source(r)}</p>
      ${r.open ? `<p class="open"><a href="${html(r.open.url)}"${away(r.open.url)}>${html(r.open.label)}</a></p>` : ''}
      <p class="stands">${stands}</p>
    </div>
  </section>`;
}

// What the opening draws behind the hole: the picture, or the two numbers for a result that has none.
const sky = r => (r.shape === 'number'
  ? ` data-from="${r.number.known.value}" data-to="${r.number.answer.value}"`
  : ` data-picture="pictures/${html((r.compare?.after ?? r.picture).file)}"`);

export function page(records) {
  const rooms = records.slice(0, ROOMS), older = records.slice(ROOMS);
  const names = rooms.map(r => `<li><a href="#${r.id}"${sky(r)}>${html(r.title)}</a></li>`).join('\n      ');
  const rest = older.length ? `<section class="older" aria-labelledby="older">
  <h2 id="older">Earlier</h2>
  <ul>
    ${older.map(r => `<li id="${r.id}"><h3>${r.open ? `<a href="${html(r.open.url)}"${away(r.open.url)}>${html(r.title)}</a>` : html(r.title)}</h3><p>${html(r.what)}</p><p class="stands">${STATES[r.state]}, ${html(r.project)}, <time datetime="${r.date}">${inWords(r.date)}</time></p></li>`).join('\n    ')}
  </ul>
</section>
` : '';
  return readFileSync(join(HERE, 'page.html'), 'utf8').replaceAll('\r\n', '\n').replace('<!-- names -->', () => names)
    .replace('<!-- rooms -->', () => rooms.map(room).join('\n\n  ')).replace('<!-- older -->\n', () => rest)
    .replace('<!doctype html>', '<!doctype html>\n<!-- Written by npm run results from page.html and records/. Edit those, not this. -->');
}

// GitHub Pages tells capitals apart and Windows does not, so every part of the path must be spelled as it is on disk.
export function sizeOf(path) {
  const at = join(HERE, path);
  for (let part = at; part.length > SITE.length; part = dirname(part)) {
    if (!existsSync(part) || !readdirSync(dirname(part)).includes(basename(part))) return null;
  }
  return at.startsWith(SITE + sep) && statSync(at).isFile() ? statSync(at).size : null;
}

export function load() {
  const wrong = [], records = [], seen = new Set();
  for (const name of readdirSync(join(HERE, 'records')).filter(n => n.endsWith('.json')).sort()) {
    const id = name.match(/^(\d{4}-\d\d-\d\d)-([a-z0-9-]+)\.json$/);
    if (!id) { wrong.push(`${name}: name it date-short-name.json, such as 2026-12-23-living-skin.json`); continue; }
    let record;
    try { record = JSON.parse(readFileSync(join(HERE, 'records', name), 'utf8')); } catch (error) { wrong.push(`${name}: not valid JSON, ${error.message}`); continue; }
    if (record.date !== id[1]) wrong.push(`${name}: its name and its date differ`);
    if (seen.has(id[2])) wrong.push(`${name}: another record is already called ${id[2]}`);
    if (TAKEN.has(id[2])) wrong.push(`${name}: the page itself uses the name ${id[2]}, choose another`);
    if (/-(title|question)$/.test(id[2])) wrong.push(`${name}: a name cannot end in -title or -question, the page adds those itself`);
    seen.add(id[2]);
    wrong.push(...faults(record, { files: sizeOf }).map(words => `${name}: ${words}`));
    records.push({ ...record, id: id[2] });
  }
  // Newest first. Within a day the names decide, so the order never depends on the machine.
  records.sort((a, b) => (a.date === b.date ? (a.id < b.id ? -1 : 1) : a.date < b.date ? 1 : -1));
  return { records, wrong };
}

// Only GitHub knows whether a repository is public, so a page is never written on a record's word alone.
const visibility = repo => execFileSync('gh', ['api', `repos/${repo}`, '--jq', '.visibility'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
export function hidden(records, ask = visibility) {
  const wrong = [];
  for (const r of records.filter(record => record.state !== 'private')) {
    let answer;
    try { answer = ask(r.repo); } catch { answer = 'not known: GitHub did not answer (is gh signed in?)'; }
    if (answer !== 'public') wrong.push(`${r.id}: the record says ${r.state}, but the visibility of ${r.repo} is ${answer}`);
  }
  return wrong;
}

// An address can go stale without anyone touching the record.
async function gone(records) {
  const wrong = [];
  for (const r of records) {
    for (const url of new Set([r.open?.url, r.play?.url, r.state === 'private' ? null : r.proof.source])) {
      if (!url?.startsWith('https:')) continue;
      const answer = await fetch(url, { signal: AbortSignal.timeout(30_000) }).catch(error => ({ status: error.message }));
      if (answer.status !== 200) wrong.push(`${r.id}: ${url} answered ${answer.status}`);
    }
  }
  return wrong;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { records, wrong } = load(), check = process.argv.includes('--check'), online = process.argv.includes('--online');
  if (!wrong.length && (online || !check)) wrong.push(...hidden(records));
  if (!wrong.length && online) wrong.push(...await gone(records));
  const target = join(HERE, 'index.html');
  if (wrong.length) { console.error(wrong.join('\n')); process.exitCode = 1; }
  else if (check) {
    if (!existsSync(target) || readFileSync(target, 'utf8').replaceAll('\r\n', '\n') !== page(records).replaceAll('\r\n', '\n')) {
      console.error('results/index.html is out of date: run npm run results'); process.exitCode = 1;
    } else console.log(`results: ${records.length} records, page up to date`);
  } else { writeFileSync(target, page(records)); console.log(`results: wrote ${records.length} records; every result shown as public is in a public repository${online ? ', and every link away from this site opened' : ''}`); }
}
