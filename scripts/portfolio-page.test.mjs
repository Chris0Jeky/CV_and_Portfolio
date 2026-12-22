import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
