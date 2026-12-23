import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const code = readFileSync(new URL('../Portfolio/portfolio/dist/command-palette.js', import.meta.url), 'utf8');

/** Runs the shipped component with just enough of React and the page to press its keys. */
function palette() {
  const state = [], effects = [], events = [], listeners = {};
  let cursor = 0, mounted = false, tree;
  const launcher = { name: 'launcher', blur() { document.activeElement = document.body; } };
  const body = { name: 'body', blur() {}, dispatchEvent: e => events.push(`key ${e.key}`) };
  const list = { name: 'list', scrollTop: 0 };
  const input = { name: 'input', focus() { document.activeElement = input; } };
  const document = { activeElement: launcher, body, getElementById: () => null };
  const dialog = {
    open: false,
    showModal() { assert.equal(this.open, false); this.open = true; this.opener = document.activeElement; events.push('open'); },
    close() { if (!this.open) return; this.open = false; document.activeElement = this.opener; events.push('close'); },
  };
  const React = {
    Fragment: 'fragment',
    createElement: (type, props, ...children) => ({ type, props: props || {}, children: children.flat(Infinity) }),
    useState(initial) {
      const i = cursor++;
      if (!(i in state)) state[i] = initial;
      return [state[i], v => { state[i] = typeof v === 'function' ? v(state[i]) : v; }];
    },
    useRef(initial) { const i = cursor++; return state[i] ??= { current: initial }; },
    useMemo: fn => { cursor++; return fn(); },
    useEffect: fn => { cursor++; if (!mounted) effects.push(fn); },
  };
  const location = { set hash(v) { events.push(`go ${v}`); } };
  const window = {
    addEventListener: (type, fn) => { listeners[type] = fn; }, removeEventListener() {},
    open: url => events.push(`open ${url}`),
    __launchDoom: () => events.push('doom'),
    __launchSurvivors: () => events.push('survivors'),
  };
  const alert = () => events.push('alert');
  runInNewContext(code, { React, alert, window, document, location, setTimeout: fn => fn(), KeyboardEvent: function (type, init) { Object.assign(this, init); } });
  const all = (node = tree) => !node || typeof node !== 'object' ? [] : [node, ...node.children.flatMap(c => all(c))];
  const find = test => all().filter(n => test(n.props, n.type));
  function render() {
    cursor = 0; tree = window.CommandPalette();
    find((p, type) => type === 'dialog')[0].props.ref.current = dialog;
    find((p, type) => type === 'input')[0].props.ref.current = input;
    find(p => p.role === 'listbox')[0].props.ref.current = list;
    if (!mounted) { mounted = true; effects.forEach(fn => fn()); }
  }
  render();
  return {
    dialog, document, events, launcher, list, find, window,
    act(fn) { fn(); render(); },
    search: () => find((p, type) => type === 'input')[0].props,
    options: () => find(p => p.role === 'option').map(n => n.props),
    shortcut(key = 'k', how = { ctrlKey: true }) { let stopped = false; listeners.keydown({ key, ...how, preventDefault() { stopped = true; } }); render(); return stopped; },
    press(key) { this.search().onKeyDown({ key, preventDefault() {} }); render(); },
    type(value) { this.search().onChange({ target: { value } }); render(); },
  };
}
const text = node => typeof node === 'string' ? node : node?.children?.map(text).join('') ?? '';

test('the launcher, dialog, search field and commands have names and roles', () => {
  const p = palette();
  const [launcher] = p.find(x => x.className === 'cp-launcher');
  assert.equal(launcher.type, 'button');
  assert.equal(launcher.props['aria-haspopup'], 'dialog');
  assert.match(text(launcher), /command palette/);
  const [dialog] = p.find((x, type) => type === 'dialog');
  assert.equal(launcher.props['aria-controls'], dialog.props.id);
  const [title] = p.find(x => x.id === dialog.props['aria-labelledby']);
  assert.equal(text(title), 'command palette');
  const [close] = p.find(x => x['aria-label'] === 'Close command palette');
  assert.equal(close.type, 'button');
  const [list] = p.find(x => x.role === 'listbox');
  assert.equal(p.search().role, 'combobox');
  assert.equal(p.search()['aria-label'], 'Search commands');
  assert.equal(p.search()['aria-controls'], list.props.id);
  assert.ok(p.options().length > 50);
});

test('it opens as a modal from the launcher and from both shortcuts, with focus in the search field', () => {
  const p = palette();
  p.act(() => p.find(x => x.className === 'cp-launcher')[0].props.onClick());
  assert.equal(p.dialog.open, true);
  assert.equal(p.document.activeElement.name, 'input');
  assert.equal(p.shortcut(), true, 'Ctrl+K is taken from the browser');
  assert.equal(p.dialog.open, false, 'the shortcut also closes it');
  assert.equal(p.document.activeElement, p.launcher);
  p.shortcut('K', { metaKey: true });
  assert.equal(p.dialog.open, true);
  assert.equal(p.shortcut('k', {}), false, 'a plain k is left alone');
});

test('the close button and the backdrop close it, a click inside does not', () => {
  const p = palette(), dialog = p.find((x, type) => type === 'dialog')[0].props;
  p.shortcut();
  dialog.onClick({ target: {}, currentTarget: p.dialog });
  assert.equal(p.dialog.open, true);
  dialog.onClick({ target: p.dialog, currentTarget: p.dialog });
  assert.equal(p.dialog.open, false);
  p.shortcut();
  p.find(x => x['aria-label'] === 'Close command palette')[0].props.onClick();
  assert.equal(p.dialog.open, false);
  assert.equal(p.document.activeElement, p.launcher);
});

test('the arrow keys move one announced selection and stop at both ends', () => {
  const p = palette();
  const chosen = () => { const on = p.options().filter(o => o['aria-selected']); assert.equal(on.length, 1); assert.equal(p.search()['aria-activedescendant'], on[0].id); return on[0].id; };
  p.shortcut();
  assert.equal(chosen(), 'cp-option-0');
  p.press('ArrowUp'); assert.equal(chosen(), 'cp-option-0');
  p.press('ArrowDown'); assert.equal(chosen(), 'cp-option-1');
  p.type('taskdeck');
  assert.equal(p.options().length, 1);
  p.press('ArrowDown'); assert.equal(chosen(), 'cp-option-0');
  p.type('nothing like this');
  assert.equal(p.options().length, 0);
  assert.equal(p.search()['aria-activedescendant'], undefined);
  p.press('ArrowDown'); p.press('Enter');
  assert.equal(p.dialog.open, true);
  p.shortcut(); p.shortcut();
  assert.equal(p.search().value, '', 'it reopens with an empty search');
});

test('a command closes the dialog first and then acts, with focus back on the launcher', () => {
  const p = palette();
  p.shortcut(); p.press('ArrowDown'); p.press('Enter');
  assert.deepEqual(p.events, ['open', 'close', 'go #experience']);
  assert.equal(p.document.activeElement, p.launcher);
  p.events.length = 0;
  p.shortcut(); p.type('taskdeck'); p.press('Enter');
  assert.deepEqual(p.events, ['open', 'close', 'open https://github.com/Chris0Jeky/Taskdeck-Releases/releases/latest']);
});

test('a game gets the keyboard: Enter and Space must not press the launcher again', () => {
  for (const [label, event] of [['play doom', 'doom'], ['play yokai', 'survivors']]) {
    const p = palette();
    p.shortcut(); p.type(label); p.press('Enter');
    assert.deepEqual(p.events, ['open', 'close', event]);
    assert.equal(p.document.activeElement, p.document.body, label);
  }
});

test('a game that cannot start leaves focus on the launcher', () => {
  for (const [label, name] of [['play doom', '__launchDoom'], ['play yokai', '__launchSurvivors']]) {
    const missing = palette();
    delete missing.window[name];
    missing.shortcut(); missing.type(label); missing.press('Enter');
    assert.deepEqual(missing.events, ['open', 'close']);
    assert.equal(missing.document.activeElement, missing.launcher, `${label}, missing`);

    const broken = palette();
    broken.window[name] = () => { throw new Error('no game'); };
    broken.shortcut(); broken.type(label);
    assert.throws(() => broken.press('Enter'), /no game/);
    assert.equal(broken.document.activeElement, broken.launcher, `${label}, broken`);
  }
});

test('every command that starts no game gives focus back to the launcher', () => {
  const labels = palette().find(x => x.role === 'option').map(o => text(o.children[0].children[1]));
  const others = labels.filter(l => !l.startsWith('play '));
  assert.equal(others.length, labels.length - 2);
  for (const label of others) {
    const p = palette();
    p.shortcut();
    p.act(() => p.options()[labels.indexOf(label)].onClick());
    assert.equal(p.dialog.open, false, label);
    assert.equal(p.document.activeElement, p.launcher, label);
  }
  const p = palette();
  p.shortcut(); p.type('type: d20'); p.press('Enter');
  assert.deepEqual(p.events, ['open', 'close', 'key d', 'key 2', 'key 0']);
});

test('reopening or searching scrolls the list back to the chosen first command', () => {
  const p = palette();
  p.shortcut(); p.list.scrollTop = 900; p.shortcut(); p.shortcut();
  assert.equal(p.list.scrollTop, 0);
  p.list.scrollTop = 900; p.type('type');
  assert.equal(p.list.scrollTop, 0);
});
