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
    SectionHeader: 'header',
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

test('every harbour on the chart of the fleet is on the portfolio too', () => {
  const front = readFileSync(new URL('../fleet/index.html', import.meta.url), 'utf8');
  const ports = [...front.matchAll(/data-port="([^"]+)"/g)].map(m => m[1]);
  assert.ok(ports.length > 5);
  const page = ['projects', 'story', 'navsentinel', 'wealthlens'].map(name => read(`portfolio/${name}.jsx`)).join('\n');
  for (const port of ports) assert.ok(page.includes(`github.com/Chris0Jeky/${port}'`) || page.includes(`github.com/Chris0Jeky/${port}"`), port);
});

test('a live link opens something a visitor can use', () => {
  const { CATALOG } = section('projects');
  // The desk is empty without a token; its sample data is not.
  const desk = [...read('portfolio/projects.jsx').matchAll(/https:\/\/pulseboard-observatory[^']*/g)].map(m => m[0]);
  assert.deepEqual(desk, ['https://pulseboard-observatory.commit-atlas.workers.dev/?demo=release']);
  // The row names its number of simulations twice, and the two agree.
  const swarm = CATALOG.find(row => row.name === 'SwarmingLilMen');
  const [, count] = swarm.desc.match(/(\w+) simulations/);
  assert.ok(swarm.links.some(link => link.label === `all ${count.toLowerCase()}`), count);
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
  assert.ok(story.includes('The draft waits until you click apply.'));
  for (const text of [projects, story]) assert.doesNotMatch(text, /give an agent a key/);
});

test('the shared story gives all seven tools a proof and something to open, on a phone too', () => {
  const page = ['projects', 'story', 'navsentinel'].map(name => read(`portfolio/${name}.jsx`)).join('\n');
  const nodes = render({ type: section('story').window.CommonThread, props: {}, children: [] });
  const rows = nodes.filter(node => node.props?.className === 'ledger-row');
  assert.equal(rows.length, 7);
  const opens = rows.map(row => {
    const inner = render(row.children);
    assert.ok(inner.find(node => node.type === 'p').children.join('').length > 40, 'a proof');
    const { href, target, rel } = inner.find(node => node.props?.className === 'ledger-open').props;
    if (href.startsWith('https:')) assert.deepEqual([target, rel], ['_blank', 'noopener noreferrer']);
    else if (!href.startsWith('#')) assert.ok(existsSync(new URL(`../Portfolio/${href}index.html`, import.meta.url)), href);
    return href;
  });
  assert.equal(new Set(opens).size, 7);
  // Every link inside the page lands on something that exists.
  for (const [, id] of read('portfolio/story.jsx').matchAll(/href: '#([\w-]+)'/g)) {
    assert.ok(page.includes(`id="${id}"`), id);
  }
  const words = nodes.filter(node => typeof node === 'string').join(' ');
  assert.doesNotMatch(words, /never act without/i, 'agents merge changes, so the page must not say they never act alone');
});

test('a folded block starts closed on a phone and open from 720px up', () => {
  for (const wide of [false, true]) {
    const { window } = section('utils', { wide });
    const details = window.Fold({ title: 'Seven things', children: 'them' });
    assert.equal(details.type, 'details');
    assert.equal(details.props.open, wide);
    assert.equal(render(details).filter(node => node.type === 'summary').length, 1);
  }
  const count = Object.fromEntries(['projects', 'wealthlens', 'navsentinel', 'experience', 'story', 'skills']
    .map(name => [name, read(`portfolio/${name}.jsx`).split('<Fold ').length - 1]));
  // Unfolded, these blocks make the page about 10,000 px longer on a phone.
  assert.deepEqual(count, { projects: 6, wealthlens: 3, navsentinel: 2, experience: 1, story: 0, skills: 2 });
  assert.match(read('portfolio.html'), /@media \(min-width: 720px\) \{ \.fold > summary,/);
});

test('a phone gets the short masthead and buttons a thumb can hit, and a printout does not', () => {
  const css = read('portfolio.html');
  const phone = css.match(/@media screen and \(max-width: 719px\) \{([\s\S]*?)\n  \}/)?.[1] ?? '';
  assert.match(phone, /#marquee, \.masthead-sub, \.desk-only \{ display: none !important; \}/);
  assert.match(phone, /\.btn \{ min-height: 44px; \}/);
  const hidden = ['hero', 'utils', 'projects'].map(name => read(`portfolio/${name}.jsx`)).join('');
  assert.equal(hidden.match(/desk-only/g).length, 3);
  assert.equal(hidden.match(/className="masthead-sub"/g).length, 1);
});

test('the newsboy stays off phones, where he walks over the words', () => {
  const walks = innerWidth => {
    const timers = [];
    let made = 0;
    const node = () => new Proxy(function () {}, { get: (_, key) => key === Symbol.toPrimitive ? () => 0 : node(), set: () => true, apply: () => node() });
    const document = new Proxy({}, { get: (_, key) => key === 'createElement' ? () => { made += 1; return node(); } : node() });
    const context = {
      innerWidth, innerHeight: 800, document, setTimeout: (run, wait) => timers.push({ run, wait }),
      requestAnimationFrame() {}, addEventListener() {}, matchMedia: () => ({ matches: false }), location: {}, console,
    };
    context.window = context;
    vm.runInNewContext(read('portfolio/effects-extra.js'), context);
    const first = timers.find(timer => timer.wait === 22000);
    made = 0;
    first.run();
    return made > 0;
  };
  assert.equal(walks(375), false);
  assert.equal(walks(1280), true);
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
  const first = plain(html.match(/<main id="main" class="first-words[\s\S]*?<p>([\s\S]*?)<\/p>/)[1]);
  const nodes = render({ type: hero, props: {}, children: [] });
  assert.ok(plain(nodes.filter(n => typeof n === 'string').join('')).includes(first), first);
  assert.doesNotMatch(html, /<script src="https:\/\/unpkg/, 'React must not hold up the first paint');
});

/** Runs the cover's script for one kind of visitor. */
function cover({ phone = false, less = false, hash = '', seen = null, storage = true } = {}) {
  const on = {}, timers = [], state = { shown: false, stored: seen, gone: 0 };
  const overlay = { style: {}, setAttribute(k, v) { this[k] = v; }, addEventListener: (type, run) => { on[type] = run; }, remove() { state.gone++; state.shown = false; } };
  const localStorage = { getItem: () => { if (!storage) throw new Error('off'); return state.stored; }, setItem: (_, v) => { if (!storage) throw new Error('off'); state.stored = v; } };
  vm.runInNewContext(read('portfolio/cover.js'), {
    window: { matchMedia: q => ({ matches: q.includes('max-width') ? phone : less }) }, location: { hash }, localStorage,
    document: { createElement: () => overlay, body: { appendChild() { state.shown = true; } } }, setTimeout: (run, ms) => timers.push([run, ms]),
    addEventListener: (type, run) => { on[type] = run; }, removeEventListener: type => { delete on[type]; },
  });
  return { state, on, timers, overlay };
}

test('the cover plays on a first desktop visit only, and whenever it is asked for by name', () => {
  for (const [visitor, shown] of [
    [{}, true], [{ seen: '1' }, false], [{ phone: true }, false], [{ less: true }, false], [{ hash: '#projects' }, false],
    [{ seen: 'replay', phone: true, less: true, hash: '#about' }, true], [{ storage: false }, true],
  ]) assert.equal(cover(visitor).state.shown, shown, JSON.stringify(visitor));
  assert.equal(cover().state.stored, '1');
  assert.equal(cover({ hash: '#projects' }).state.stored, null, 'a cover that was not shown is still to come');
  assert.equal(cover({ seen: 'replay' }).state.stored, '1', 'a replay is played once');
  assert.match(read('portfolio/effects.js'), /localStorage\.setItem\('tcaci_boot_seen', 'replay'\)/);
});

test('a click or a key ends the cover, a modifier alone does not, and nothing listens afterwards', () => {
  const press = (page, key) => { let held = false; page.on.keydown({ key, preventDefault: () => { held = true; } }); return held; };
  const byKey = cover();
  assert.equal(byKey.overlay['aria-hidden'], 'true');
  press(byKey, 'Shift');
  assert.equal(byKey.timers.length, 1);
  assert.equal(press(byKey, 'Tab'), false, 'Tab still moves the focus');
  assert.equal(byKey.on.keydown, undefined);
  byKey.timers.at(-1)[0]();
  assert.equal(byKey.state.shown, false);
  assert.ok(byKey.timers.at(-1)[1] < 500);
  assert.equal(press(cover(), ' '), true, 'Space must not scroll the page behind');
  const byClick = cover();
  byClick.on.click();
  assert.equal(byClick.overlay.style.pointerEvents, 'none');
  byClick.timers.at(-1)[0]();
  assert.equal(byClick.state.shown, false);
  const left = cover();
  left.timers[0][0]();
  assert.equal(left.state.shown, false);
  assert.equal(left.on.keydown, undefined);
});

test('a hidden button on the chart page stays hidden on a phone', () => {
  const css = read('../fleet/style.css');
  for (const [, selectors] of css.matchAll(/([^{}]+)\{[^{}]*display:/g)) {
    assert.doesNotMatch(selectors, /\.quiet(?!:not\(\[hidden\]\))/, 'display on .quiet would show the button before page.js can run it');
  }
});
