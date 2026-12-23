import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const read = path => readFileSync(new URL(`../Portfolio/${path}`, import.meta.url), 'utf8');

test('the ticker and the bulletin quote the same merge-model figure as the numbers section', () => {
  const [, figure] = read('portfolio/numbers.jsx').match(/v: '([\d,]+)', l: 'merge-model states checked'/);
  for (const file of ['portfolio/effects.js', 'portfolio/effects-extra.js']) {
    const quoted = [...read(file).matchAll(/([\d,]+) (?:MERGE )?STATES CHECKED/g)].map(m => m[1]);
    assert.deepEqual(quoted, [figure], file);
  }
});

function runSharedScript(loader) {
  const handlers = {};
  const on = (type, run) => (handlers[type] ??= []).push(run);
  const element = () => ({ style: {}, classList: { add() {}, remove() {} }, appendChild() {}, addEventListener() {} });
  const document = {
    addEventListener: on, body: element(), documentElement: element(), head: element(), createElement: element,
    getElementById: id => (id === 'page-loader' ? loader : null), querySelector: () => null, querySelectorAll: () => [],
  };
  const window = { addEventListener: on, pageYOffset: 0, innerWidth: 1280, innerHeight: 900 };
  class IntersectionObserver { observe() {} }
  vm.runInNewContext(read('portfolio-script.js'), {
    document, window, console, IntersectionObserver, setTimeout: run => run(), requestAnimationFrame() {},
  });
  for (const type of ['DOMContentLoaded', 'load']) handlers[type].forEach(run => run({}));
}

test('the shared script runs on a case study page, which has no loader', () => {
  runSharedScript(null);
});

test('the shared script still dismisses a loader where there is one', () => {
  const added = [];
  runSharedScript({ classList: { add: name => added.push(name) } });
  assert.deepEqual(added, ['fade-out']);
});

// The compiled sections are classic scripts, so a sandbox can read their top-level names back.
function section(name, { state, wide = false } = {}) {
  const context = {
    window: { matchMedia: () => ({ matches: wide, addEventListener() {}, removeEventListener() {} }) },
    React: {
      createElement: (type, props, ...children) => ({ type, props: props || {}, children }),
      useState: initial => [state ?? (typeof initial === 'function' ? initial() : initial), () => {}],
      useEffect() {}, useRef: () => ({}), useMemo: make => make(),
    },
  };
  vm.runInNewContext(read(`portfolio/dist/${name}.js`), context);
  return context;
}

// Elements and strings in document order, with components expanded.
function render(node) {
  if (Array.isArray(node)) return node.flatMap(render);
  if (node == null || typeof node === 'boolean') return [];
  if (typeof node !== 'object') return [String(node)];
  if (typeof node.type === 'function') return render(node.type({ ...node.props, children: node.children }));
  return [node, ...render(node.children)];
}

test('every catalogue row but Historical Stats Tools leads somewhere', () => {
  const { CATALOG, CatalogRow } = section('projects');
  assert.equal(CATALOG.slice(0, 2).map(row => row.name).join(), 'Alibi,SwarmingLilMen');
  for (const row of CATALOG) {
    const links = render(CatalogRow(row)).filter(node => node.type === 'a');
    if (row.name === 'Historical Stats Tools') {
      assert.equal(links.length, 0, 'it has no public page');
      continue;
    }
    assert.ok(links.length, `${row.name} has no link`);
    for (const { props } of links) {
      if (props.href.startsWith('https://')) {
        assert.equal(props.target, '_blank', props.href);
        assert.equal(props.rel, 'noopener noreferrer', props.href);
      } else {
        assert.ok(existsSync(new URL(`../Portfolio/${props.href}`, import.meta.url)), `${props.href} is missing`);
      }
    }
  }
});

test('no catalogue row shows a hover state that reads as a project status', () => {
  for (const hover of [false, true]) {
    const { CATALOG, CatalogRow } = section('projects', { state: hover });
    for (const row of CATALOG) {
      for (const text of render(CatalogRow(row)).filter(node => typeof node === 'string')) {
        assert.ok(text !== 'idle' && text !== '→ open', `${row.name} shows "${text}"`);
      }
    }
  }
});

test('Taskdeck says the key for direct changes is built but not released', () => {
  const flat = path => read(path).replace(/\s+/g, ' ');
  const projects = flat('portfolio/projects.jsx');
  assert.ok(projects.includes('Built since v0.3.1 and not released yet: a key that lets an agent change a board '
    + 'directly. Those changes are recorded, and most can be undone until a later change touches the same fields.'));
  const story = flat('portfolio/story.jsx');
  assert.ok(story.includes("yours: 'Approving it. The draft waits for you.'"));
  for (const text of [projects, story]) assert.doesNotMatch(text, /give an agent a key/);
});

test('a folded block starts closed on a phone and open from 720px up', () => {
  for (const wide of [false, true]) {
    const { window } = section('utils', { wide });
    const details = window.Fold({ title: 'Seven things', children: 'them' });
    assert.equal(details.type, 'details');
    assert.equal(details.props.open, wide);
    assert.equal(render(details).filter(node => node.type === 'summary').length, 1);
  }
  const folds = ['projects', 'wealthlens', 'skills']
    .flatMap(name => [...read(`portfolio/${name}.jsx`).matchAll(/<Fold title="([^"]+)">/g)]);
  assert.equal(folds.length, 4);
  assert.match(read('portfolio.html'), /@media \(min-width: 720px\) \{ \.fold > summary,/);
});

test('no two figures on the page share a number', () => {
  const files = ['hero', 'experience', 'numbers', 'projects', 'wealthlens', 'navsentinel', 'skills', 'story', 'about', 'contact', 'credentials'];
  const seen = files.flatMap(name => [...read(`portfolio/${name}.jsx`).matchAll(/fig\. (\d+) — /gi)].map(m => m[1]));
  assert.ok(seen.length >= 10);
  assert.equal(new Set(seen).size, seen.length, seen.join());
});

test('a folded block opens before the page is printed', () => {
  let print; const block = { open: false };
  const context = {
    window: { matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }), addEventListener: (type, run) => { if (type === 'beforeprint') print = run; }, removeEventListener() {} },
    React: { createElement: (type, props) => { if (type === 'details') props.ref.current = block; return {}; }, useState: make => [make(), () => {}], useEffect: run => run(), useRef: () => ({}), useMemo: make => make() },
  };
  vm.runInNewContext(read('portfolio/dist/utils.js'), context);
  context.window.Fold({ title: 'x' });
  print();
  assert.equal(block.open, true);
});

test('the words painted before the scripts are the words of the hero', () => {
  const html = read('portfolio.html'), hero = section('hero').window.Hero;
  const plain = text => text.replace(/\s+/g, ' ').trim();
  const first = plain(html.match(/<main class="first-words[\s\S]*?<p>([\s\S]*?)<\/p>/)[1]);
  const nodes = render({ type: hero, props: {}, children: [] });
  assert.ok(plain(nodes.filter(n => typeof n === 'string').join('')).includes(first), first);
  assert.doesNotMatch(html, /<script src="https:\/\/unpkg/, 'React must not hold up the first paint');
});

test('the cover art is not played on a phone or on the way to a linked section', () => {
  const boot = read('portfolio/effects.js').match(/ {2}function initBoot\(\) \{[\s\S]*?\n {2}\}/)[0];
  for (const [phone, hash, seen, shown] of [[true, '', null, false], [false, '#projects', null, false], [false, '', '1', false], [false, '', null, true], [true, '#about', 'replay', true]]) {
    let played = false;
    const element = () => ({ style: {}, addEventListener() {} });
    vm.runInNewContext(`${boot}\ninitBoot()`, {
      window: { matchMedia: () => ({ matches: phone }) }, location: { hash }, sessionStorage: { getItem: () => seen, setItem() {} },
      document: { createElement: element, body: { appendChild() { played = true; } } }, setTimeout() {},
    });
    assert.equal(played, shown, `phone ${phone}, hash "${hash}", seen ${seen}`);
  }
});

test('a hidden button on the front page stays hidden on a phone', () => {
  const css = read('../fleet/style.css');
  for (const [, selectors] of css.matchAll(/([^{}]+)\{[^{}]*display:/g)) {
    assert.doesNotMatch(selectors, /\.quiet(?!:not\(\[hidden\]\))/, 'display on .quiet would show the button before page.js can run it');
  }
});
