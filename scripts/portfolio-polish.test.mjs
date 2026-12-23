import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../Portfolio/portfolio/effects.js', import.meta.url), 'utf8');

// One effect from the file, run by itself.
function run(name, context) {
  const start = source.indexOf(`function ${name}() {`);
  assert.ok(start > 0, name);
  vm.runInNewContext(`${source.slice(start, source.indexOf('/* ──', start))}\n${name}();`, context);
}

function element(extra = {}) {
  const style = { setProperty(key, value) { this[key] = value; }, removeProperty(key) { delete this[key]; } };
  return { style, ...extra };
}

test('the counter names the section being read, however tall it is', () => {
  const sections = ['about', 'thread', 'projects', 'skills'].map(id => ({ id }));
  const number = {}, name = {};
  const counter = element({ firstChild: { nextSibling: number }, querySelector: () => name });
  let report, options;
  run('initPageCounter', {
    document: {
      querySelector: () => ({ lastElementChild: {}, insertBefore() {} }),
      querySelectorAll: () => sections, createElement: () => counter,
    },
    IntersectionObserver: class { constructor(call, given) { report = call; options = given; } observe() {} },
  });
  // Top and bottom margins that add up to the whole window leave a line, which a section of any height can cross.
  const [top, , bottom] = options.rootMargin.split(' ').map(parseFloat);
  assert.equal(top + bottom, -100);
  assert.equal(options.threshold ?? 0, 0);
  const reading = (id, ratio) => report([
    { target: sections[1], isIntersecting: false, intersectionRatio: 0 },
    { target: sections.find(s => s.id === id), isIntersecting: true, intersectionRatio: ratio },
  ]);
  reading('projects', 0.02);
  assert.deepEqual([number.textContent.trim(), name.textContent], ['03 / 04', 'projects']);
  reading('skills', 0.4);
  assert.deepEqual([number.textContent.trim(), name.textContent], ['04 / 04', 'apparatus']);
});

test('a button leans towards a mouse, and stays put for a finger or before anything moves', () => {
  const button = element({ getBoundingClientRect: () => ({ left: 10, top: 10, width: 60, height: 20 }) });
  let frame, move, leave;
  run('initMagnetic', {
    REDUCED: false,
    document: { querySelectorAll: () => [button], documentElement: { addEventListener: (type, call) => { leave = call; } } },
    addEventListener: (type, call) => { move = call; },
    requestAnimationFrame: call => { frame = call; },
  });
  frame();
  assert.equal(button.style.transform, undefined);
  move({ pointerType: 'touch', clientX: 60, clientY: 30 });
  frame();
  assert.equal(button.style.transform, undefined);
  move({ pointerType: 'mouse', clientX: 60, clientY: 30 });
  frame();
  assert.match(button.style.transform, /^translate\([1-9]/);
  leave();
  frame();
  assert.equal(button.style.transform, 'translate(0,0)');
});

test('on a phone a contact address and its arrow share a line', () => {
  const read = path => readFileSync(new URL(`../Portfolio/${path}`, import.meta.url), 'utf8');
  // Without data-keep-grid the page stacks every inline grid into one column.
  assert.match(read('portfolio/contact.jsx'), /className="contact-row" data-keep-grid=""/);
  assert.match(read('portfolio.html'), /\.contact-row \{ grid-template-columns: minmax\(0, 1fr\) 30px !important;/);
});

test('no button fixes its colours inline, where hovering could not change them', () => {
  const folder = new URL('../Portfolio/portfolio/', import.meta.url);
  let seen = 0;
  for (const file of readdirSync(folder).filter(name => name.endsWith('.jsx'))) {
    for (const [tag] of readFileSync(new URL(file, folder), 'utf8').matchAll(/<(?:a|button)\b[^>]*className="btn[^>]*>/g)) {
      seen += 1;
      assert.doesNotMatch(tag, /[{,]\s*(?:color|background|borderColor): '/, `${file}: ${tag}`);
    }
  }
  assert.ok(seen >= 15, `${seen} buttons`);
});
