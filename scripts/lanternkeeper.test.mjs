import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { LAMPS, START, WORLD, aim, hint, reach, step } from '../lanternkeeper/walk.js';

const walk = (at, target, push, seconds, each = () => {}) => {
  for (let t = 0; t < seconds; t += 1 / 60) { const m = step(at, target, push, 1 / 60); at = m.at; if (!push) target = m.target; each(at); if (!push && !target) break; }
  return at;
};

test('a tap on each lamp lights all six, one at a time', () => {
  const lit = LAMPS.map(() => 0);
  let at = { ...START };
  assert.equal(reach(at, lit), -1);
  LAMPS.forEach((lamp, i) => {
    at = walk(at, lamp, null, 10, now => { const n = reach(now, lit); if (n >= 0) lit[n] = 1; });
    assert.ok(lit[i], `lamp ${i}`);
  });
  assert.equal(reach(at, lit), -1);
});

test('the keys carry the lantern, and it never leaves the picture', () => {
  assert.ok(walk({ ...START }, null, [1, 0], .5).x > START.x + 100);
  for (const push of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1]]) {
    const { x, y } = walk({ ...START }, null, push, 20);
    assert.ok(x > 0 && x < WORLD.w && y > 0 && y < WORLD.h, String(push));
  }
  const far = walk({ ...START }, { x: 5000, y: -5000 }, null, 20);
  assert.ok(far.x < WORLD.w && far.y > 0);
});

test('opposite keys cancel out', () => {
  assert.deepEqual(step(START, null, [0, 0], 1 / 60).at, START);
});

test('a tap beside an unlit lamp leads to it, and elsewhere or once it is lit to the spot itself', () => {
  const lamp = LAMPS[0], near = { x: lamp.x + 40, y: lamp.y - 30 }, none = LAMPS.map(() => 0);
  assert.deepEqual(aim(near, none), lamp);
  assert.deepEqual(aim(near, none.with(0, 1)), near);
  assert.deepEqual(aim({ x: 600, y: 100 }, none), { x: 600, y: 100 });
});

test('the lantern picture holds every side the walk can face', () => {
  const png = readFileSync(new URL('../lanternkeeper/lantern.png', import.meta.url)), width = png.readUInt32BE(16), height = png.readUInt32BE(20);
  const sides = new Set();
  for (const push of [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]]) sides.add(step(START, null, push, .01).facing);
  assert.deepEqual([...sides].sort(), [0, 1, 2, 3, 4, 5, 6, 7]);
  const last = 7 * 4 + 3;
  assert.ok(2 + 68 * (last % 8) + 64 <= width && 2 + 68 * Math.floor(last / 8) + 64 <= height, `${width} by ${height}`);
});

test('following the spoken directions alone lights all six', () => {
  const lit = LAMPS.map(() => 0), way = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
  let at = { ...START }, presses = 0;
  while (hint(at, lit) && presses++ < 200) {
    const words = hint(at, lit).match(/left|right|up|down/);
    if (words) at = walk(at, null, way[words[0]], .1, now => { const n = reach(now, lit); if (n >= 0) lit[n] = 1; });
  }
  assert.ok(lit.every(Boolean), `${lit.filter(Boolean).length} lit after ${presses} presses`);
});
