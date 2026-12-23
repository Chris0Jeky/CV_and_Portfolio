import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const root = new URL('../Portfolio/', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const html = read('portfolio.html'), held = JSON.parse(read('fonts/characters.json'));
const link = new URL(html.match(/https:\/\/fonts\.googleapis\.com\/css2\?[^"]*/)[0]);

test('every character written on the page is in the cut fonts, or known to be in none of them', () => {
  const known = new Set(Object.values(held).join(''));
  const files = ['portfolio.html', 'pulseboard.js', ...readdirSync(new URL('portfolio/', root)).filter(f => /\.jsx?$/.test(f)).map(f => `portfolio/${f}`)];
  assert.ok(files.length > 20);
  for (const file of files) {
    const text = read(file).replace(/\\u\{?([0-9a-fA-F]{4,5})\}?/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)));
    const named = [...text.matchAll(/&(#?\w+);/g)].map(m => m[1]).filter(e => !['amp', 'lt', 'gt', 'quot', 'nbsp'].includes(e));
    assert.deepEqual(named, [], `${file}: write the character itself, so that this test can see it`);
    const lost = [...new Set(text + text.toUpperCase())].filter(c => c > '\u009f' && !known.has(c));
    assert.deepEqual(lost, [], `${file}: run scripts/cut-fonts.py again`);
  }
});

test('letters, figures and accents are held by every font that sets words', () => {
  const plain = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i));
  const hand = held['caveat.woff2'] + held['caveat-games.woff2'];
  for (const [name, set] of [['newsreader.woff2', held['newsreader.woff2']], ['newsreader-italic.woff2', held['newsreader-italic.woff2']], ['caveat', hand], ['IBM Plex', link.searchParams.get('text')]]) {
    assert.deepEqual([...plain, ...'£éàÉÀ–—’“”·'].filter(c => !set.includes(c)), [], name);
  }
  assert.equal(link.searchParams.get('text'), held['IBM Plex'], 'the Google link and characters.json disagree');
});

test('the small handwriting file is asked only for the letters it has', () => {
  const [, range] = html.match(/caveat\.woff2\)[^}]*unicode-range: ([^;]+);/);
  assert.deepEqual(range.split(', ').map(u => String.fromCodePoint(parseInt(u.slice(2), 16))).join(''), held['caveat.woff2']);
});

test('each font file is there, is named by the page and has its licence beside it', () => {
  for (const name of Object.keys(held).filter(n => n.endsWith('.woff2'))) {
    assert.equal(readFileSync(new URL(`fonts/${name}`, root)).toString('latin1', 0, 4), 'wOF2', name);
    assert.ok(html.includes(`url(fonts/${name})`), name);
  }
  for (const family of ['newsreader', 'caveat']) assert.match(read(`fonts/OFL-${family}.txt`), /SIL Open Font License/i);
});

test('the cover is up before the page is drawn, and the effects and games come after', () => {
  const app = html.indexOf('dist/app.js');
  for (const name of ['effects', 'effects-extra', 'survivors-game', 'arcade-plus']) {
    assert.ok(html.indexOf(`<script defer src="portfolio/${name}.js">`) > app, name);
  }
  assert.ok(html.includes('<script src="portfolio/pulseboard-events.js">'));
  assert.match(html, /<body>\s*<!--[^>]*-->\s*<script src="portfolio\/cover\.js"><\/script>/, 'nothing may be read before the cover');
});

test('Yokai Survivors waits for its script when a visitor is quicker', () => {
  const effects = [], timers = [], refs = [], part = { focus() {}, showModal() {} };
  const React = { useState: v => [typeof v === 'boolean' ? true : v, () => {}], useRef: v => { const ref = { current: v }; refs.push(ref); return ref; }, useEffect: run => effects.push(run), useCallback: f => f, createElement: () => ({}) };
  const window = { addEventListener() {}, removeEventListener() {} };
  let started = 0;
  vm.runInNewContext(read('portfolio/dist/survivors.js'), { React, window, setTimeout() {}, clearTimeout() {}, setInterval: run => timers.push(run), clearInterval: () => { timers.length = 0; } });
  window.YokaiSurvivors();
  refs[0].current = refs[3].current = part;   // the canvas and the window it opens in
  effects.forEach(run => run());
  timers[0]();
  assert.equal(started, 0);
  window.SurvivorsGame = class { start() { started++; } destroy() {} };
  timers[0]();
  assert.equal(started, 1);
  assert.equal(timers.length, 0);
});
