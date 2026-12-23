import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const read = path => readFileSync(new URL(`../Portfolio/${path}`, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

/** Loads shipped sections into one sandbox, with just enough of React to draw them once. A game starts `open`. */
function page(names, open = false) {
  const effects = [], set = [];
  const React = {
    Fragment: 'fragment', createElement: (type, props, ...children) => ({ type, props: props || {}, children }),
    useState: v => [typeof v === 'function' ? v() : v === false ? open : v, to => set.push(to)], useEffect: run => effects.push(run),
    useRef: v => ({ current: v }), useMemo: make => make(), useCallback: f => f,
  };
  const window = { matchMedia: () => ({ matches: true, addEventListener() {} }), addEventListener() {}, removeEventListener() {} };
  const context = { React, ReactDOM: { createRoot: () => ({ render() {} }) }, document: { getElementById: () => null }, setTimeout() {}, clearTimeout() {}, setInterval() {}, clearInterval() {} };
  context.window = Object.assign(context, window);
  vm.createContext(context);
  for (const name of names) vm.runInContext(read(`portfolio/dist/${name}.js`), context);
  return { context, effects, set };
}

/** Every element drawn, with components expanded where they are known. */
function draw(node) {
  if (Array.isArray(node)) return node.flatMap(draw);
  if (!node || typeof node !== 'object') return [];
  if (typeof node.type === 'function') return draw(node.type({ ...node.props, children: node.children }));
  return [node, ...node.children.flatMap(draw)];
}

test('every slider and number box on the page has a name', () => {
  const { context } = page(['utils', 'wealthlens', 'navsentinel', 'projects']);
  const inputs = draw({ type: context.Projects, props: {}, children: [] }).filter(n => n.type === 'input');
  assert.equal(inputs.length, 7);
  for (const i of inputs) assert.ok(i.props['aria-label'], JSON.stringify(i.props));
  assert.ok(inputs.every(i => !('outline' in (i.props.style ?? {}))), 'a focus mark was removed');
  assert.doesNotMatch(read('portfolio.html'), /^ *input[^{]*\{[^}]*outline: none/m, 'a focus mark was removed');
});

test('each axis of the radar is a button that Enter and Space press', () => {
  const { context, set } = page(['utils', 'skills']);
  const axes = draw({ type: context.Skills, props: {}, children: [] }).filter(n => n.type === 'g');
  assert.equal(axes.length, 8);
  for (const { props } of axes) {
    assert.deepEqual([props.role, props.tabIndex, props['aria-expanded']], ['button', 0, false]);
    assert.match(props['aria-label'], /\w, \d+%$/);
    props.onClick();
    assert.equal(set.splice(0).length, 1, 'and so does a click');
    for (const key of ['Enter', ' ', 'Tab']) {
      let stopped = false;
      props.onKeyDown({ key, preventDefault() { stopped = true; } });
      assert.equal(stopped, key !== 'Tab', key);
    }
    assert.equal(set.length, 2, 'Enter and Space each open the axis');
    assert.ok(set.splice(0).every(key => typeof key === 'string'));
  }
});

test('the page has one main part, a named menu and a link that skips to the page', () => {
  const { context } = page(['app']);
  for (const name of read('portfolio/app.jsx').match(/<([A-Z]\w+)\/>/g).map(t => t.slice(1, -2))) if (!['Nav', 'App'].includes(name)) context[name] = name;
  const nodes = draw({ type: context.App, props: {}, children: [] });
  const [main, ...more] = nodes.filter(n => n.type === 'main');
  assert.equal(more.length, 0);
  assert.equal(main.props.id, 'main');
  assert.deepEqual(main.children.map(c => c.type), ['Hero', 'About', 'Experience', 'ByTheNumbers', 'Credentials', 'CommonThread', 'Projects', 'Skills', 'Contact']);
  assert.ok(nodes.find(n => n.type === 'nav').props['aria-label']);
  assert.match(read('portfolio.html'), /<a class="skip" href="#main">/);
});

test('a heading taken apart into letters is still heard as one line', () => {
  const [source] = read('portfolio/effects.js').match(/ {2}function initScramble\(\) \{[\s\S]*?\n {2}\}\n/);
  class Node {
    constructor() { this.children = []; this.dataset = {}; this.attributes = {}; this.classList = { add() {} }; }
    appendChild(c) { this.children.push(c); }
    replaceChildren(...c) { this.children = c; }
    setAttribute(k, v) { this.attributes[k] = v; }
    querySelectorAll() { return []; }
    set textContent(v) { this.children = [v]; }
    get textContent() { return this.children.map(c => c.textContent ?? c).join(''); }
  }
  const h = new Node(); h.textContent = 'A note from Chris.';
  vm.runInNewContext(`${source} initScramble();`, {
    REDUCED: true, getComputedStyle: () => ({ fontSize: '88px' }), IntersectionObserver: class { observe() {} }, window: {}, setTimeout() {},
    document: { head: new Node(), createElement: () => new Node(), createTextNode: t => t, querySelectorAll: () => [h] },
  });
  const [heard, letters] = h.children;
  assert.equal(h.children.length, 2);
  assert.equal(heard.textContent, 'A note from Chris.');
  assert.equal(heard.attributes['aria-hidden'], undefined);
  assert.equal(letters.textContent, 'A note from Chris.');
  assert.equal(letters.attributes['aria-hidden'], 'true');
  assert.match(read('portfolio.html'), /\.heard \{[^}]*clip-path/);
});

test('the keys of the game leave its close button alone', () => {
  const on = {}, window = { addEventListener: (type, run) => { on[type] = run; } };
  vm.runInNewContext(read('portfolio/survivors-game.js'), { window, document: {}, Math, console });
  const game = Object.create(window.SurvivorsGame.prototype), keys = [];
  Object.assign(game, { cvs: { addEventListener() {} }, _handleKey: key => keys.push(key) });
  game.bindInput();
  const press = (key, inButton) => { let stopped = false; on.keydown({ key, code: key, target: { closest: () => (inButton ? {} : null) }, preventDefault() { stopped = true; } }); return stopped; };
  assert.deepEqual([press('Enter', true), press(' ', true), press('Enter', false), press(' ', false)], [false, false, true, true]);
  assert.deepEqual(keys, ['Enter', ' ']);
});

test('the pointer comes back over a dialog, which covers the drawn one', () => {
  assert.match(read('portfolio/effects.js'), /\* \{ cursor: none !important; \}[\s\S]*dialog\[open\] \* \{ cursor: auto !important; \}/);
});

test('a game opens as a window that holds the keyboard, away from the close button', () => {
  for (const [name, part, label] of [['doom', 'DoomEasterEgg', 'Doom'], ['survivors', 'YokaiSurvivors', 'Yokai Survivors']]) {
    const { context, effects, set } = page([name], true), done = [];
    const nodes = draw({ type: context[part], props: {}, children: [] });
    const [dialog] = nodes.filter(n => n.type === 'dialog');
    assert.equal(dialog.props['aria-label'], label);
    assert.equal(typeof dialog.props.onClose, 'function', 'Escape has to close it');
    for (const n of nodes) if (n.props.ref) n.props.ref.current = { showModal: () => done.push('open'), focus: () => done.push(n.type), close: () => done.push('close') };
    effects.forEach(run => run());
    assert.deepEqual(done, ['open', name === 'doom' ? 'dialog' : 'canvas']);
    nodes.find(n => n.type === 'button').props.onClick();
    assert.equal(done.at(-1), 'close');
    dialog.props.onClose();
    assert.deepEqual(set, [false], 'or it could not be opened again');
  }
});
