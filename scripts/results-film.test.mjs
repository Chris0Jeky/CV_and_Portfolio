import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

// Exercise the shipped enhancement without a decoder, network, or particular media format.
const code = readFileSync(new URL('../results/page.js', import.meta.url), 'utf8').replace(/^import .+;$/m, '');
function scene(calm) {
  let go, watch, disconnected = false;
  const listeners = {}, film = {
    currentTime: 0, paused: true, ended: false,
    addEventListener(key, fn) { listeners[key] = fn; },
    play() { this.paused = false; this.ended = false; listeners.play?.(); return Promise.resolve(); },
    pause() { this.paused = true; listeners.pause?.(); },
    getBoundingClientRect: () => ({ height: 200 }),
  };
  const piece = { dataset: { seconds: '4' }, querySelector: s => s === 'video' ? film : { append(b) { go = b; } } };
  const doc = { querySelectorAll: s => s === '[data-film]' ? [piece] : [], querySelector: () => null,
    createElement: () => ({ hidden: false, addEventListener(k, f) { this[k] = f; } }) };
  runInNewContext(code, { document: doc, matchMedia: () => ({ matches: calm }), innerHeight: 800,
    IntersectionObserver: class { constructor(fn) { watch = fn; } observe() {} disconnect() { disconnected = true; } } });
  return { film, go, doc, listeners, enter() { if (!disconnected) watch([{ isIntersecting: true }]); } };
}

test('one keyboard-operable film button pauses, resumes in place and replays only after ending', () => {
  const { film, go, listeners } = scene(true);
  assert.equal(go.textContent, 'Play the film, 4 seconds');
  go.click(); assert.equal(go.textContent, 'Pause the film');
  film.currentTime = 1.75;
  go.click(); assert.equal(film.paused, true); assert.equal(go.textContent, 'Resume the film');
  go.click(); assert.equal(film.currentTime, 1.75); assert.equal(film.paused, false);
  film.currentTime = 4; film.ended = true; film.paused = true; listeners.ended();
  assert.equal(go.textContent, 'Play it again');
  go.click(); assert.equal(film.currentTime, 0);
});

test('automatic playback keeps a pause button; entering the viewport does not override a manual pause', () => {
  const auto = scene(false); auto.enter();
  assert.equal(auto.go.hidden, false); assert.equal(auto.go.textContent, 'Pause the film');
  const manual = scene(false);
  manual.go.click(); manual.film.currentTime = 1; manual.go.click(); manual.enter();
  assert.equal(manual.film.paused, true); assert.equal(manual.film.currentTime, 1);
});

test('a film that starts as you reach its button waits for your press', () => {
  const { film, go, doc, enter } = scene(false);
  doc.activeElement = go; enter();
  assert.equal(film.paused, true);
  go.click(); assert.equal(film.paused, false); assert.equal(go.textContent, 'Pause the film');
});

test('when the browser refuses to play, its own controls replace the button and keep the focus', async () => {
  const { film, go, doc } = scene(true);
  let focused = false; film.focus = () => { focused = true; }; doc.activeElement = go;
  film.play = () => Promise.reject(new Error('not allowed'));
  go.click(); await new Promise(setImmediate);
  assert.equal(film.controls, true); assert.equal(go.hidden, true); assert.equal(focused, true);
});

test('a pause before the film has started keeps the button', async () => {
  const { film, go } = scene(true);
  film.play = () => Promise.reject(Object.assign(new Error('interrupted'), { name: 'AbortError' }));
  go.click(); await new Promise(setImmediate);
  assert.equal(film.controls, false); assert.equal(go.hidden, false);
});
