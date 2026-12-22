import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { AUTHORITIES, EVENTS, MUTANTS, SIZES, canonical, explore, hasLoop, initial, mutantSize, step } from '../gate/model.js';
import { ahead, CRATES, begin, moves, play, reviewLeft, solve } from '../gate/play.js';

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

// Every situation of every level, with every move on offer there.
function* everyMove(c) {
  const queue = [begin(c)], seen = new Set();
  for (const at of queue) for (const move of moves(at)) {
    const { run, beats } = play(at, move), k = JSON.stringify([run.s, run.bad, run.minutes]);
    yield { at, move, run, beats };
    if (!seen.has(k)) { seen.add(k); queue.push(run); }
  }
}

test('every refused event has a reason: the gate names what is missing, or a second reviewer declines', () => {
  for (const c of CRATES) for (const { move, beats } of everyMove(c)) for (const beat of beats) {
    if (beat.accepted) { assert.equal(beat.missing, undefined); continue; }
    if (move === 'go') assert.ok(beat.event === 'evaluate' && beat.missing?.length, `${c.id}: the gate refuses without a reason`);
    else assert.ok(move === 'second' && beat.event === null, `${c.id}: ${move} sends ${beat.event}, which is refused`);
  }
});

test('what the gate names is what the model would take, no less and no more', () => {
  const EVENT = { checks: ['ci_green'], review: ['review_pass'], second: ['lens_pass'], wait: ['tick', 'tick', 'tick'] };
  const heard = new Set();
  for (const c of CRATES) {
    const m = c.fault ? [c.fault] : [];
    const opens = (s, kinds) => {
      for (const e of kinds.flatMap(k => EVENT[k])) { s = step(s, e, m); if (s === null) return false; }
      return step(s, 'evaluate', m) !== null;
    };
    for (const { at, move, beats } of everyMove(c)) {
      const names = move === 'go' && beats.at(-1).missing;
      if (!names) continue;
      const who = names.find(k => ['review', 'second', 'either'].includes(k)), where = `${c.id}: ${names} at ${JSON.stringify(at.s)}`;
      const ways = names.includes('either') ? ['review', 'second'].map(k => names.map(n => (n === 'either' ? k : n))) : [names];
      if (names.includes('review') && !reviewLeft(at)) {
        // A dead end, which the page says in words. Nobody the gate would take can still sign.
        assert.equal(step(at.s, 'review_pass', m), null, where);
        assert.ok(!opens(at.s, names.map(n => (n === 'review' ? 'second' : n))), where);
        continue;
      }
      for (const way of ways) {
        assert.ok(opens(at.s, way), where);
        for (const k of way) assert.ok(!opens(at.s, way.filter(x => x !== k)), `${where}: ${k} is not needed`);
      }
      if (!names.includes('either') && who === 'review' && !names.includes('second')) assert.ok(!opens(at.s, names.map(n => (n === 'review' ? 'second' : n))), `${where}: the second would do too`);
      if (c.id === 'delivery' && who) heard.add(who);
    }
  }
  assert.deepEqual([...heard].sort(), ['either', 'second'], 'the delivery gate hears either, then only the second');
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
