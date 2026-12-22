// The merge-gate model from https://github.com/Chris0Jeky/agent-harness (scripts/merge_gate_model.py at cc95728,
// GPL-3.0, same author), ported to JavaScript function by function. The rules are the model's; nothing here is
// written for the game. scripts/gate-model.test.mjs replays walks recorded from the Python original through step(),
// and counts every reachable state, so a drift from the original fails the tests.

export const MAX_ATTEMPTS = 3, MAX_FIXES = 3, MAX_REFRESHES = 3, MAX_REVIEW_ROUNDS = 2, AGE_MINUTES = 3;
export const AUTHORITIES = ['free', 'gated', 'human-only', 'none'];
export const SIZES = ['tiny', 'small', 'large', 'risky'];
export const PHASES = ['Candidate', 'Tasked', 'Running', 'Proving', 'Proven', 'Review', 'Fixing', 'AgeGate', 'MergeReady',
  'Merged', 'PostMerge', 'Revert', 'OwnerBlocked', 'Closed', 'Parked', 'DeadLetter'];
export const EVENTS = ['lease', 'start', 'worker_ok', 'worker_fail', 'lease_expired', 'proof_pass', 'proof_fail', 'publish',
  'review_pass', 'review_changes', 'review_critical', 'fix_logic', 'fix_mechanical', 'fix_failed', 'tick', 'ci_green', 'ci_red',
  'retarget', 'refresh_merge', 'refresh_conflict', 'retarget_semantic', 'lens_pass', 'oracle_pass', 'evaluate', 'merge',
  'postmerge_start', 'postmerge_pass', 'postmerge_regression', 'revert_done', 'revert_irreversible', 'owner_answer'];
// The 23 seeded faults, in the model's own words, with the size each one is checked on.
export const MUTANTS = {
  no_age_gate: 'evaluate ignores the three-minute aging floor',
  stale_review: 'a logic fix keeps the previous review',
  third_round: 'the review-round ceiling is off by one, so a third round runs',
  unbounded_fixes: 'fix attempts are not counted',
  merge_on_red: 'evaluate ignores CI state',
  retarget_keeps_proof: 'a retarget keeps the proof and CI of the old base',
  gated_merges: 'gated authority merges autonomously',
  draft_merge: 'publish leaves the PR in draft',
  age_kept_on_push: "publishing a new head keeps the previous head's age",
  uncounted_review: 'a passing review does not count as a round',
  changes_reopen: 'requested changes set the CRITICAL reopen flag',
  conflict_keeps_review: 'a conflicting base refresh keeps the review',
  semantic_retarget_keeps_review: 'a semantically interacting retarget keeps the review',
  early_critical: 'a CRITICAL in the first round opens the reopen allowance',
  unfixed_critical: 'a CRITICAL on a round with no fix since the last verdict reopens',
  tick_before_push: 'a new head ages from its creation, before it is pushed',
  pair_skipped: 'a change above the small tier merges on the fresh review alone',
  aging_exempt_large: 'the aging exemption reaches a change above the small tier',
  oracle_on_seam: 'the proof route stands in for review on a pair-keeping seam',
  stale_oracle: 'an oracle proof survives a change to the head',
  lens_replaces_review: 'the cross-vendor lens stands in for the fresh-context review',
  tiny_skips_checks: 'the no-review tier merges before its checks are green',
  unpaired_lens: 'a lens on logic the fresh review never saw completes the pair',
};
export const MUTANT_SIZE = { oracle_on_seam: 'risky', stale_oracle: 'small', lens_replaces_review: 'small', tiny_skips_checks: 'tiny' };
export const mutantSize = name => MUTANT_SIZE[name] ?? 'large';

const TERMINAL = new Set(['Closed', 'Parked', 'DeadLetter']);
const PUBLISHED = new Set(['Review', 'AgeGate', 'MergeReady']);
const VERDICTS = new Set(['review_pass', 'review_changes', 'review_critical']);
const NONE = Object.freeze([]);
export const isTerminal = s => TERMINAL.has(s.phase);

export const initial = (authority, size = 'large') => ({
  phase: 'Candidate', authority, size, head: 0, base: 0, logic: 0, pushed_head: -1, ready: false,
  proven: false, ci: 'none', reviewed: false, age: 0,
  proven_for: null, ci_for: null, reviewed_logic: -1, age_head: -1, oracle_for: -1, lens_logic: -1, paired: false,
  attempts: 0, fixes: 0, refreshes: 0, review_rounds: 0, reopened: false, fixed_since_verdict: false,
  merged_head: -1, reverted: false,
});

const same = (pair, s) => pair !== null && pair[0] === s.head && pair[1] === s.base;
const oracleCounts = (s, m) => s.oracle_for === s.head && (s.size !== 'risky' || m.includes('oracle_on_seam'));

export function gateMet(s, m = NONE) {
  if (s.size === 'tiny' || oracleCounts(s, m)) return true;
  const reviewed = s.reviewed || (m.includes('lens_replaces_review') && s.lens_logic === s.logic);
  if ((s.size === 'large' || s.size === 'risky') && !m.includes('pair_skipped')) return reviewed && s.paired;
  return reviewed;
}
const agingExempt = (s, m) => s.size === 'tiny' || s.size === 'small' || (m.includes('aging_exempt_large') && s.size === 'large');
export const roundsAllowed = (s, m = NONE) => MAX_REVIEW_ROUNDS + (s.reopened ? 1 : 0) + (m.includes('third_round') ? 1 : 0);
const enterFixing = (s, changes) => ({ ...s, ...changes, phase: s.fixes >= MAX_FIXES ? 'Parked' : 'Fixing' });

function newHead(s, logicChanged, m, counted = true) {
  const keepReview = !logicChanged || m.includes('stale_review');
  return { ...s,
    phase: 'Proving', head: s.head + 1, logic: s.logic + (logicChanged ? 1 : 0), proven: false, ci: 'none',
    reviewed: s.reviewed && keepReview,
    oracle_for: m.includes('stale_oracle') ? s.head + 1 : s.oracle_for,
    fixes: s.fixes + (counted && !m.includes('unbounded_fixes') ? 1 : 0),
    age: m.includes('tick_before_push') ? 0 : s.age,
  };
}

// The successor state, or null when the event is refused in this state. `m` lists the faults in force.
export function step(s, event, m = NONE) {
  switch (s.phase) {
    case 'Closed': case 'Parked': case 'DeadLetter': return null;
    case 'Candidate': return event === 'lease' ? { ...s, phase: 'Tasked' } : null;
    case 'Tasked':
      if (event !== 'start') return null;
      return s.attempts >= MAX_ATTEMPTS ? { ...s, phase: 'DeadLetter' } : { ...s, phase: 'Running', attempts: s.attempts + 1 };
    case 'Running':
      if (event === 'worker_ok') return newHead(s, true, m, false);
      return event === 'worker_fail' || event === 'lease_expired' ? { ...s, phase: 'Tasked' } : null;
  }
  if ((s.phase === 'Proving' || s.phase === 'Proven') && event === 'tick' && m.includes('tick_before_push')) {
    return { ...s, age: Math.min(s.age + 1, AGE_MINUTES) };
  }
  if (s.phase === 'Proving') {
    if (event === 'proof_pass') return { ...s, phase: 'Proven', proven: true, proven_for: [s.head, s.base] };
    if (event === 'proof_fail') return s.ready ? enterFixing(s) : { ...s, phase: 'Tasked' };
    return null;
  }
  if (s.phase === 'Proven') {
    if (event !== 'publish') return null;
    const pushed = s.pushed_head !== s.head;
    s = { ...s,
      ready: s.ready || !m.includes('draft_merge'), pushed_head: s.head,
      ci: pushed || s.ci !== 'green' ? 'pending' : s.ci,
      age: pushed && !m.includes('age_kept_on_push') && !m.includes('tick_before_push') ? 0 : s.age,
      age_head: pushed ? s.head : s.age_head,
    };
    if (gateMet(s, m)) return { ...s, phase: 'AgeGate' };
    if (!s.reviewed && s.review_rounds >= roundsAllowed(s, m) && s.size === 'risky' && !m.includes('oracle_on_seam')) {
      return { ...s, phase: 'Parked' };
    }
    return { ...s, phase: 'Review' };
  }
  if (s.phase === 'Fixing') {
    if (event === 'fix_logic') return { ...newHead(s, true, m), fixed_since_verdict: true };
    if (event === 'fix_mechanical') return { ...newHead(s, false, m), fixed_since_verdict: true };
    return event === 'fix_failed' ? { ...s, phase: 'Parked' } : null;
  }
  if (PUBLISHED.has(s.phase)) {
    const shared = publishedEvent(s, event, m);
    if (shared) return shared;
  }
  switch (s.phase) {
    case 'Review': return reviewEvent(s, event, m);
    case 'AgeGate': {
      if (event !== 'evaluate') return null;
      const aged = s.age >= AGE_MINUTES || agingExempt(s, m) || m.includes('no_age_gate');
      const green = s.ci === 'green' || m.includes('merge_on_red') || (m.includes('tiny_skips_checks') && s.size === 'tiny');
      if (!(s.proven && gateMet(s, m) && aged && green)) return null;
      return { ...s, phase: s.authority === 'free' || m.includes('gated_merges') ? 'MergeReady' : 'OwnerBlocked' };
    }
    case 'MergeReady': return event === 'merge' ? { ...s, phase: 'Merged', merged_head: s.head } : null;
    case 'Merged': return event === 'postmerge_start' ? { ...s, phase: 'PostMerge' } : null;
    case 'PostMerge':
      if (event === 'postmerge_pass') return { ...s, phase: 'Closed' };
      return event === 'postmerge_regression' ? { ...s, phase: 'Revert' } : null;
    case 'Revert':
      if (event === 'revert_done') return { ...s, phase: 'Closed', reverted: true };
      return event === 'revert_irreversible' ? { ...s, phase: 'OwnerBlocked' } : null;
    case 'OwnerBlocked': return event === 'owner_answer' ? { ...s, phase: 'Closed' } : null;
  }
  throw new Error(`unknown phase ${s.phase}`);
}

function reviewEvent(s, event, m) {
  const allowed = roundsAllowed(s, m), spent = s.review_rounds >= allowed, fixed = s.fixed_since_verdict;
  const settle = next => (gateMet(next, m) ? { ...next, phase: 'AgeGate' } : next);
  if (event === 'lens_pass' && !s.paired && s.lens_logic !== s.logic) {
    return settle({ ...s, lens_logic: s.logic, paired: s.reviewed || m.includes('unpaired_lens') });
  }
  if (event === 'oracle_pass' && s.oracle_for !== s.head) return settle({ ...s, oracle_for: s.head });
  if (spent || !VERDICTS.has(event) || s.reviewed) return null;
  s = { ...s, fixed_since_verdict: false };
  const rounds = s.review_rounds + 1;
  if (event === 'review_pass') {
    return settle({ ...s, reviewed: true, reviewed_logic: s.logic, paired: s.paired || s.lens_logic === s.logic,
      review_rounds: m.includes('uncounted_review') ? s.review_rounds : rounds });
  }
  if (event === 'review_changes') {
    if (rounds < allowed) return enterFixing(s, { review_rounds: rounds, reopened: s.reopened || m.includes('changes_reopen') });
    return { ...s, phase: 'Parked', review_rounds: rounds };
  }
  const introduced = s.review_rounds >= 1 && (fixed || m.includes('unfixed_critical'));
  if (!introduced && !m.includes('early_critical')) return null;
  return s.reopened ? { ...s, phase: 'Parked', review_rounds: rounds } : enterFixing(s, { review_rounds: rounds, reopened: true });
}

function publishedEvent(s, event, m) {
  if (event === 'tick') return { ...s, age: Math.min(s.age + 1, AGE_MINUTES) };
  if (event === 'ci_green' && s.ci === 'pending') return { ...s, ci: 'green', ci_for: [s.head, s.base] };
  if (event === 'ci_red' && s.ci === 'pending') return enterFixing(s, { ci: 'red' });
  if (!BASE_EVENTS.has(event)) return null;
  if (s.refreshes >= MAX_REFRESHES) return { ...s, phase: 'Parked' };
  if (event === 'retarget_semantic') {
    const keep = m.includes('semantic_retarget_keeps_review');
    return { ...s, phase: 'Proving', base: s.base + 1, logic: s.logic + (keep ? 0 : 1), refreshes: s.refreshes + 1,
      proven: false, ci: 'none', reviewed: s.reviewed && keep, oracle_for: keep ? s.oracle_for : -1 };
  }
  if (event === 'retarget') {
    const keep = m.includes('retarget_keeps_proof');
    return { ...s, phase: keep ? s.phase : 'Proving', base: s.base + 1, refreshes: s.refreshes + 1,
      proven: s.proven && keep, ci: keep ? s.ci : 'none' };
  }
  const logicChanged = event === 'refresh_conflict' && !m.includes('conflict_keeps_review');
  return { ...newHead(s, logicChanged, m, false), base: s.base + 1, refreshes: s.refreshes + 1 };
}

// ---- The independent checker: an observer that watches events only, and the rules a merge must satisfy ------------

const HEAD_EVENTS = new Set(['worker_ok', 'fix_logic', 'fix_mechanical', 'refresh_merge', 'refresh_conflict']);
const BASE_EVENTS = new Set(['retarget', 'retarget_semantic', 'refresh_merge', 'refresh_conflict']);
const LOGIC_EVENTS = new Set(['worker_ok', 'fix_logic', 'refresh_conflict', 'retarget_semantic']);

export const observer = () => ({ rounds: 0, criticals: 0, age: 0, reviewed: false, proven: false, green: false,
  unpushed: false, fixed: false, lens: false, paired: false, oracle: false });

export function observe(o, event) {
  const headMoved = HEAD_EVENTS.has(event), moved = headMoved || BASE_EVENTS.has(event);
  const verdict = VERDICTS.has(event), logic = LOGIC_EVENTS.has(event);
  return {
    rounds: Math.min(o.rounds + (verdict ? 1 : 0), MAX_REVIEW_ROUNDS + 2),
    criticals: Math.min(o.criticals + (event === 'review_critical' && o.rounds >= 1 && o.fixed ? 1 : 0), 2),
    fixed: event === 'fix_logic' || event === 'fix_mechanical' || (o.fixed && !verdict),
    age: headMoved || (event === 'publish' && o.unpushed) ? 0 : Math.min(o.age + (event === 'tick' ? 1 : 0), AGE_MINUTES),
    unpushed: headMoved || (o.unpushed && event !== 'publish'),
    reviewed: logic ? false : o.reviewed || event === 'review_pass',
    proven: moved ? false : (o.proven || event === 'proof_pass') && event !== 'proof_fail',
    green: moved ? false : (o.green || event === 'ci_green') && event !== 'ci_red',
    lens: logic ? false : o.lens || event === 'lens_pass',
    paired: o.paired || (event === 'lens_pass' && o.reviewed) || (event === 'review_pass' && o.lens),
    oracle: headMoved || event === 'retarget_semantic' ? false : o.oracle || event === 'oracle_pass',
  };
}

// Why merging from `s` breaks the rules; empty when the merge is lawful.
export function mergeViolations(s, successor, o) {
  const reasons = [];
  if (s.authority !== 'free') reasons.push('authority');
  if (!s.ready) reasons.push('draft');
  if (s.pushed_head !== s.head) reasons.push('unpushed');
  if (!o.proven || !same(s.proven_for, s)) reasons.push('proof');
  if (!o.green || !same(s.ci_for, s)) reasons.push('ci');
  const proofRoute = s.size !== 'risky' && o.oracle && s.oracle_for === s.head;
  if (s.size !== 'tiny' && !proofRoute) {
    if (!o.reviewed || s.reviewed_logic !== s.logic) reasons.push('review');
    if ((s.size === 'large' || s.size === 'risky') && !(o.paired && s.paired)) reasons.push('pair');
  }
  if (s.size !== 'tiny' && s.size !== 'small' && (o.age < AGE_MINUTES || s.age_head !== s.head)) reasons.push('age');
  if (o.rounds > MAX_REVIEW_ROUNDS + Math.min(o.criticals, 1)) reasons.push('rounds');
  if (successor.merged_head !== s.head) reasons.push('sha');
  return reasons;
}

export function stateViolations(s) {
  const reasons = [];
  if (s.review_rounds > MAX_REVIEW_ROUNDS + (s.reopened ? 1 : 0)) reasons.push('rounds');
  if (s.attempts > MAX_ATTEMPTS) reasons.push('attempts');
  if (s.fixes > MAX_FIXES) reasons.push('fixes');
  if (s.refreshes > MAX_REFRESHES) reasons.push('refreshes');
  if (['Merged', 'PostMerge', 'Revert'].includes(s.phase) && s.merged_head < 0) reasons.push('no merge');
  return reasons;
}

// Collapse evidence to current (0) or stale (-1): older heads, bases and logic can never become current again.
export function canonical(s) {
  if (TERMINAL.has(s.phase)) {
    return { ...initial(s.authority, s.size), phase: s.phase, merged_head: s.merged_head >= 0 ? 0 : -1, reverted: s.reverted };
  }
  return { ...s, head: 0, base: 0, logic: 0,
    pushed_head: s.pushed_head === s.head ? 0 : -1,
    proven_for: same(s.proven_for, s) ? ZERO : null, ci_for: same(s.ci_for, s) ? ZERO : null,
    reviewed_logic: s.reviewed_logic === s.logic ? 0 : -1, age_head: s.age_head === s.head ? 0 : -1,
    oracle_for: s.oracle_for === s.head ? 0 : -1, lens_logic: s.lens_logic === s.logic ? 0 : -1,
    merged_head: s.merged_head === s.head ? 0 : -1 };
}
const ZERO = Object.freeze([0, 0]);
const CI = ['none', 'pending', 'green', 'red'];

// One canonical (state, observer) pair as one integer below 2^53, so a phone can hold every state at once.
export function key(s, o) {
  let k = PHASES.indexOf(s.phase);
  const put = (value, size) => { k = k * size + Number(value); };
  put(AUTHORITIES.indexOf(s.authority), 4); put(SIZES.indexOf(s.size), 4); put(CI.indexOf(s.ci), 4);
  put(s.age, 4); put(s.attempts, 4); put(s.fixes, 4); put(s.refreshes, 4); put(s.review_rounds, 8);
  for (const bit of [s.pushed_head === 0, s.ready, s.proven, s.reviewed, s.proven_for !== null, s.ci_for !== null,
    s.reviewed_logic === 0, s.age_head === 0, s.oracle_for === 0, s.lens_logic === 0, s.paired, s.reopened,
    s.fixed_since_verdict, s.merged_head === 0, s.reverted]) put(bit, 2);
  put(o.rounds, 8); put(o.criticals, 4); put(o.age, 4);
  for (const bit of [o.reviewed, o.proven, o.green, o.unpushed, o.fixed, o.lens, o.paired, o.oracle]) put(bit, 2);
  return k;
}

// Breadth-first search of everything reachable from one start. A generator, so a page can draw while it runs:
// it yields running totals every `chunk` states and returns the final ones.
export function* explore(authority, size, m = NONE, { chunk = 4000, onState } = {}) {
  let layer = [[initial(authority, size), observer()]], depth = 0;
  const seen = new Set([key(...layer[0])]);
  const total = { states: 1, transitions: 0, merges: 0, illegal: 0, broken: 0, first: null };
  onState?.(layer[0][0], layer[0][1], 0);
  while (layer.length) {
    const next = [];
    depth += 1;
    for (const [s, o] of layer) {
      const here = key(s, o);
      for (const event of EVENTS) {
        const raw = step(s, event, m);
        if (raw === null) continue;
        if (raw.phase === 'Merged') {
          total.merges += 1;
          const why = mergeViolations(s, raw, o);
          if (why.length) { total.illegal += 1; total.first ??= why; }
        }
        const broken = stateViolations(raw);
        if (broken.length) { total.broken += 1; total.first ??= broken; }
        const after = canonical(raw), seenBy = observe(o, event), k = key(after, seenBy);
        if (k === here) continue;
        total.transitions += 1;
        if (seen.has(k)) continue;
        seen.add(k);
        total.states += 1;
        onState?.(after, seenBy, depth);
        next.push([after, seenBy]);
        if (total.states % chunk === 0) yield total;
      }
    }
    layer = next;
  }
  return total;
}

// Whether some moves can repeat for ever: a loop in the graph means a counter that no longer counts.
export function hasLoop(authority, size, m = NONE) {
  const start = [canonical(initial(authority, size)), observer()], state = new Map();
  const successors = ([s, o]) => EVENTS.flatMap(event => {
    const raw = step(s, event, m);
    return raw === null ? [] : [[canonical(raw), observe(o, event)]];
  });
  const OPEN = 1, DONE = 2, stack = [[key(...start), successors(start)]];
  state.set(stack[0][0], OPEN);
  while (stack.length) {
    const [here, rest] = stack.at(-1), next = rest.pop();
    if (!next) { state.set(here, DONE); stack.pop(); continue; }
    const k = key(...next);
    if (k === here) continue;
    if (state.get(k) === OPEN) return true;
    if (!state.has(k)) { state.set(k, OPEN); stack.push([k, successors(next)]); }
  }
  return false;
}
