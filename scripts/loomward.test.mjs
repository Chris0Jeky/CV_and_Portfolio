import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const code = readFileSync(new URL('../loomward/page.js', import.meta.url), 'utf8');

/** The page with just enough of a browser under it to press buttons and read the words. */
function page() {
  let focused = null;
  const pen = new Proxy({}, { get: () => () => {}, set: () => true });
  class El {
    kids = []; style = {}; dataset = {}; attrs = {}; own = '';
    get textContent() { return this.own + this.kids.map(k => k.textContent ?? k).join(''); }
    set textContent(v) { this.own = v; this.kids = []; }
    append(...k) { this.kids.push(...k); }
    insertBefore(k) { this.kids.push(k); }
    replaceChildren(...k) { this.own = ''; this.kids = k; }
    setAttribute(k, v) { this.attrs[k] = v; }
    getBoundingClientRect() { return { width: 390, height: 440 }; }
    getContext() { return pen; }
    contains() { return false; }
    focus() { focused = this; }
    querySelector() { return null; }
  }
  const ids = {}, get = id => ids[id] ??= new El();
  runInNewContext(code, {
    document: { getElementById: get, createElement: () => new El() }, matchMedia: () => ({ matches: true }), devicePixelRatio: 1,
    addEventListener() {}, performance: { now: () => 0 }, requestAnimationFrame: () => 0, setTimeout() {}, clearTimeout() {},
  });
  const folder = name => get('stage').kids.find(k => k.attrs['aria-label']?.startsWith(`${name}, `));
  return { press: name => folder(name).onclick(), folder, all: () => get('all').onclick(), back: () => get('back').onclick(), title: () => get('h').textContent, note: () => get('s').textContent, list: () => get('list').kids, focused: () => Object.keys(ids).find(id => ids[id] === focused) };
}

test('a copy can go, and the pictures only its original held are lost once both are out', () => {
  const p = page();
  p.press('Camera 2019 - Copy');
  assert.match(p.title(), /you would lose nothing\.$/);
  p.press('Camera 2019');
  assert.match(p.title(), /60 pictures of 2019/);
  p.press('Old laptop (do not delete)');
  assert.match(p.title(), /you would lose 727 files for good/); // all 420 pictures, the mail archive and 306 papers
});

test('the whole drive counts each picture once, and every file is accounted for', () => {
  const p = page(), files = ['Camera 2019', 'Camera 2019 - Copy', 'Old laptop (do not delete)', 'Wedding J+P', 'iPhone old', 'Lisbon, Gran, unsorted', 'Band', 'Bakery site', 'Downloads', 'Documents', 'Desktop old', 'New folder, sort this!!']
    .reduce((sum, name) => sum + Number(p.folder(name).attrs['aria-label'].match(/, ([\d,]+) files/)[1].replace(',', '')), 0);
  assert.equal(files, 8191);
  p.all();
  assert.match(p.title(), /you would lose 7,531 files for good/); // 8,191 less the 660 second copies
  for (const row of p.list()) row.kids[2].onclick();
  assert.match(p.title(), /you would lose nothing\.$/);
  p.back();
  assert.match(p.title(), /^Pull a folder out/);
});

test('pictures in two folders are counted once, and the stick keeps exactly the pictures it was given', () => {
  const p = page(), keep = i => p.list()[i].kids[2].onclick();
  p.press('Camera 2019 - Copy');
  p.press('Camera 2019');
  assert.match(p.note(), /^360 of the pictures are also somewhere else\./);
  keep(0);
  assert.match(p.title(), /you would lose nothing\.$/);
  p.press('Old laptop (do not delete)');
  const rows = p.list().filter(row => /pictures of 2019/.test(row.textContent)).map(row => row.textContent);
  assert.equal(rows.length, 2);
  assert.match(rows.find(t => /Take off/.test(t)), /^60 pictures/);
  const lost = rows.find(t => /Keep a copy/.test(t));
  assert.match(lost, /^360 pictures/);
  assert.doesNotMatch(lost, /Only in/); // the laptop held them too
  assert.match(rows.find(t => /Take off/.test(t)), /on your stick/);
});

test('losing or restoring everything switches off the pressed button and moves focus to the other', () => {
  const p = page();
  p.all();
  assert.equal(p.focused(), 'back');
  p.back();
  assert.equal(p.focused(), 'all');
});
