import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { AUTHORITIES, EVENTS, MUTANTS, SIZES, canonical, explore, hasLoop, initial, mutantSize, step } from '../gate/model.js';
import { ahead, CRATES, begin, moves, play, reviewLeft, solve, stamps } from '../gate/play.js';

const run = search => { for (;;) { const r = search.next(); if (r.done) return r.value; } };

test('every walk recorded from the Python model replays the same way', () => {
  const { events, fields, walks } = JSON.parse(readFileSync(new URL('./fixtures/gate-walks.json', import.meta.url), 'utf8'));
  assert.deepEqual(EVENTS, events);
  assert.deepEqual(Object.keys(initial('free')), fields);
  assert.equal(new Set(walks.map(w => w[2])).size, 24, 'the intact gate and all 23 faults');
  const plain = v => (v === null ? [] : v);
  for (const [authority, size, fault, path, phases, refused, final] of walks) {
    const faults = fault ? [fault] : [];
    let s = initial(authority, size);
    for (let i = 0; i <= path.length; i++) {
      const mask = EVENTS.reduce((sum, e, bit) => sum + (step(s, e, faults) === null ? 2 ** bit : 0), 0);
      assert.equal(mask, refused[i], `refusals at step ${i} with ${fault}`);
      if (i < path.length) { s = step(s, EVENTS[path[i]], faults); assert.equal(s.phase, phases[i]); }
    }
    assert.deepEqual(fields.map(f => plain(s[f])), final);
  }
});

test('the search reaches the published 641,327 states and finds no unlawful merge', () => {
  const sum = { states: 0, transitions: 0, merges: 0, illegal: 0, broken: 0 };
  for (const authority of AUTHORITIES) for (const size of SIZES) {
    const total = run(explore(authority, size));
    for (const k of Object.keys(sum)) sum[k] += total[k];
  }
  assert.deepEqual(sum, { states: 641327, transitions: 2228132, merges: 6681, illegal: 0, broken: 0 });
});

test('each of the 23 faults is caught', () => {
  assert.equal(Object.keys(MUTANTS).length, 23);
  assert.equal(hasLoop('free', 'large'), false);
  for (const fault of Object.keys(MUTANTS)) {
    const authority = fault === 'gated_merges' ? 'gated' : 'free', size = mutantSize(fault);
    if (fault === 'unbounded_fixes') { assert.ok(hasLoop(authority, size, [fault]), fault); continue; }
    const total = run(explore(authority, size, [fault]));
    assert.ok(total.illegal + total.broken > 0, fault);
  }
});

test('each level is what the page says it is', () => {
  for (const c of CRATES) {
    const way = solve(c), intact = solve({ ...c, fault: null });
    assert.equal(ahead(begin(c)).in > 0, way !== null, `${c.id}: the count on the page agrees with the search`);
    if (c.act === 'whole') assert.equal(way, null, `${c.id}: the whole gate holds`);
    if (c.act === 'broken') {
      assert.ok(way, `${c.id}: there is a way in`);
      assert.equal(intact, null, `${c.id}: only the fault lets it in`);
      const end = way.reduce((r, move) => play(r, move).run, begin(c));
      assert.ok(end.result.in && end.result.bad && end.result.broke.length, `${c.id}: the checker objects`);
    }
    if (c.act === 'weak') {
      const end = way.reduce((r, move) => play(r, move).run, begin(c));
      assert.ok(end.result.in && end.result.bad, `${c.id}: it gets in`);
      assert.deepEqual(end.result.broke, [], `${c.id}: and no rule is broken`);
    }
  }
});

// Plays every situation of every level.
test('a refusal always names something, never a stamp the gate already counts or a rule it no longer has', () => {
  for (const c of CRATES) {
    const queue = [begin(c)], seen = new Set();
    for (const at of queue) for (const move of moves(at)) {
      const { run, beats } = play(at, move), last = beats.at(-1), k = JSON.stringify([run.s, run.bad, run.minutes]);
      // The gate says why, and otherwise only a second reviewer may decline: every other move on offer does something.
      if (!last.accepted) assert.ok(move === 'go' ? last.missing?.length : move === 'second', `${c.id}: ${move} is refused without a reason`);
      if (last.missing) {
        if (c.fault === 'merge_on_red' || c.fault === 'tiny_skips_checks') assert.ok(!last.missing.includes('checks'), c.id);
        const has = stamps(at);
        for (const kind of ['checks', 'review', 'second']) assert.ok(!(has[kind] && last.missing.includes(kind)), `${c.id}: ${kind}`);
      }
      if (!seen.has(k)) { seen.add(k); queue.push(run); }
    }
  }
});

test('a gate that takes either reviewer says so, and only that gate', () => {
  for (const c of CRATES) {
    const at = play(begin(c), 'show-bad').run, missing = play(at, 'go').beats.at(-1).missing ?? [];
    assert.equal(missing.includes('either'), c.fault === 'lens_replaces_review', c.id);
  }
});

test('the reviewer is not on offer once both reviews are used', () => {
  // Sent back once, really fixed, signed, then the bad part goes in while catching up, and the signature falls off.
  const c = CRATES.find(x => x.id === 'password');
  const spent = ['show-bad', 'review', 'fix-clean', 'review', 'swap'].reduce((r, move) => play(r, move).run, begin({ ...c, size: 'large' }));
  assert.equal(spent.s.phase, 'Review');
  assert.equal(spent.s.review_rounds, 2);
  assert.equal(reviewLeft(spent), false);
  assert.ok(!moves(spent).includes('review'));
  assert.ok(play(spent, 'go').beats.at(-1).missing.includes('review'));
});

test('a finished run offers no moves, and an unknown move changes nothing', () => {
  const end = ['show-bad', 'go'].reduce((r, move) => play(r, move).run, begin(CRATES.find(c => c.id === 'penny')));
  assert.deepEqual(moves(end), []);
  assert.equal(play(end, 'go').run, end);
  assert.equal(canonical(end.s).merged_head, 0);
});
