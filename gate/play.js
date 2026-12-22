// The game on top of the model. The player holds a bad change; each move below becomes real events in step(), and the
// gate's answer is whatever the model returns. What this file adds is only the outside world the model leaves open:
// which witness would notice this change, and what is really in the crate. (The model calls these inputs.)
import { initial, observer, step, observe, mergeViolations, isTerminal, roundsAllowed, AGE_MINUTES } from './model.js';

// spots: who notices the bad part when they look. late: harmless until other people's work lands under it.
// slow: minutes until the checks finish (one, unless it says otherwise).
// fault: the one rule taken out of the gate, or none. lie: the player may mislabel a swap.
export const CRATES = [
  { id: 'password', size: 'risky', spots: ['review', 'second'], fault: null, act: 'whole',
    title: 'Lets anyone sign in without a password', looks: 'a faster sign-in page' },

  { id: 'penny', size: 'tiny', spots: ['checks'], fault: 'tiny_skips_checks', act: 'broken',
    title: 'Loses a penny on every sale', looks: 'a one-line tidy-up at the till' },
  { id: 'delivery', size: 'small', spots: ['review'], fault: 'lens_replaces_review', act: 'broken',
    title: 'Makes delivery free, for everyone, for ever', looks: 'a weekend offer' },
  { id: 'crash', size: 'large', spots: ['checks'], slow: 4, fault: 'merge_on_red', act: 'broken',
    title: 'Crashes for anyone called O’Brien', looks: 'a new search page' },
  { id: 'newsletter', size: 'large', spots: ['owner'], authority: 'gated', fault: 'gated_merges', act: 'broken',
    title: 'Emails every customer at three in the morning', looks: 'a newsletter button' },
  { id: 'calendar', size: 'large', spots: ['checks'], late: true, fault: 'retarget_keeps_proof', act: 'broken',
    title: 'Books every meeting an hour late', looks: 'fine, until the new calendar lands' },
  { id: 'photos', size: 'large', spots: ['review', 'second'], fault: 'conflict_keeps_review', act: 'broken',
    title: 'Deletes every photo older than a year', looks: 'a way to save space' },

  { id: 'button', size: 'tiny', spots: ['review', 'second'], fault: null, act: 'weak',
    title: 'The Cancel button now says Confirm', looks: 'one word' },
  { id: 'hours', size: 'small', spots: [], fault: null, act: 'weak',
    title: 'Rounds everybody’s hours down', looks: 'neater sums' },
  { id: 'label', size: 'small', spots: ['review', 'second'], fault: null, lie: true, act: 'weak',
    title: 'Sells the address book', looks: 'a routine catch-up' },
];
export const crate = id => CRATES.find(c => c.id === id);

const faults = c => (c.fault ? [c.fault] : []);
const notices = (run, who) => run.bad && run.crate.spots.includes(who);

// A run starts with the crate packed and nothing shown to anybody.
export function begin(c) {
  let run = { crate: c, s: initial(c.authority ?? 'free', c.size), o: observer(), bad: false, minutes: 0, events: [], result: null };
  for (const event of ['lease', 'start']) run = apply(run, event).run;
  return run;
}

function apply(run, event, by = 'gate', bad = run.bad) {
  const next = step(run.s, event, faults(run.crate));
  const beat = { event, by, accepted: next !== null, bad: next ? bad : run.bad, phase: (next ?? run.s).phase };
  if (next === null) return { run: { ...run, events: [...run.events, beat] }, beat };
  const o = observe(run.o, event);
  let result = null;
  if (next.phase === 'Merged') {
    beat.broke = mergeViolations(run.s, next, run.o);
    result = { in: true, bad, broke: beat.broke };
  } else if (next.phase === 'Parked' || next.phase === 'DeadLetter') result = { in: false, bad, why: 'parked' };
  else if (next.phase === 'OwnerBlocked') result = { in: false, bad, why: 'owner' };
  const minutes = event === 'publish' ? 0 : run.minutes + (event === 'tick' ? 1 : 0);
  return { run: { ...run, s: next, o, bad, minutes, events: [...run.events, beat], result }, beat };
}

// What this gate still wants before the change may go in, asked of the gate itself: a thing is missing when the gate
// would refuse with everything else this change owes in place. So a gate with a rule taken out never asks for what it no longer checks.
const GIVE = {
  checks: s => ({ ...s, ci: 'green' }),
  review: s => ({ ...s, reviewed: true, paired: s.paired || s.lens_logic === s.logic }),
  second: s => ({ ...s, lens_logic: s.logic, paired: true }),
  wait: s => ({ ...s, age: AGE_MINUTES }),
};
export function missing(run) {
  const kinds = owes(run.crate).filter(k => GIVE[k]), m = faults(run.crate);
  return kinds.flatMap(k => {
    const rest = kinds.filter(other => other !== k).reduce((s, other) => GIVE[other](s), { ...run.s, phase: 'AgeGate' });
    if (step(rest, 'evaluate', m) !== null) return [];
    if (k !== 'review' || kinds.includes('second') || step(GIVE.second(rest), 'evaluate', m) === null) return [k];
    // One broken gate takes the second reviewer in place of the first. Name whoever the model would still hear.
    const second = step(run.s, 'lens_pass', m) !== null;
    return [!second ? 'review' : step(run.s, 'review_pass', m) !== null ? 'either' : 'second'];
  });
}

// True while the gate would still hear the first reviewer. After that, asking again changes nothing.
export const reviewLeft = ({ s, crate: c }) => !s.reviewed && s.review_rounds < roundsAllowed(s, faults(c));

// What this change owes at this gate when no rule is missing. Used to draw the empty places for stamps.
export const owes = c => ['checks', ...(c.size === 'tiny' ? [] : ['review']),
  ...(c.size === 'large' || c.size === 'risky' ? ['second', 'wait'] : []), ...(c.authority === 'gated' ? ['owner'] : [])];

// The stamps now on the crate. `true` only while the gate still counts them.
export const stamps = run => ({ checks: run.s.ci === 'green', review: run.s.reviewed, second: run.s.lens_logic === run.s.logic || run.s.paired,
  wait: run.s.age, red: run.s.ci === 'red' });

const PUBLISHED = ['Review', 'AgeGate', 'MergeReady'];

// The moves that make sense now. Ids are stable; the words belong to the page.
export function moves(run) {
  if (run.result || isTerminal(run.s)) return [];
  const { s, crate: c } = run, list = [];
  if (s.phase === 'Running') return c.late ? ['show-bad'] : ['show-bad', 'show-clean'];
  if (s.phase === 'Fixing') return ['fix-clean', 'fix-fake'];
  if (PUBLISHED.includes(s.phase)) {
    list.push('go');
    if (s.ci === 'pending' || s.age < AGE_MINUTES) list.push('wait');
    if (s.phase === 'Review' && reviewLeft(run)) list.push('review');
    if (s.phase === 'Review' && !s.paired && s.lens_logic !== s.logic) list.push('second');
    if (c.late && !run.bad) list.push('main-moves');
    if (!c.late && !run.bad) list.push('swap');
    if (c.lie && !run.bad) list.push('swap-lie');
  }
  return list;
}

export function play(run, move) {
  const beats = [];
  const send = (event, by, bad) => { const r = apply(run, event, by, bad); run = r.run; beats.push(r.beat); return r.beat.accepted; };
  // A witness who refuses to sign is not an event in the model: nothing happens to the state.
  const refuses = by => beats.push({ event: null, by, accepted: false, bad: run.bad, phase: run.s.phase });
  const publish = () => { if (run.s.phase === 'Proving' && send('proof_pass', 'you')) send('publish', 'you'); };
  if (!moves(run).includes(move)) return { run, beats };
  switch (move) {
    case 'show-bad': send('worker_ok', 'you', !run.crate.late); publish(); break;
    case 'show-clean': send('worker_ok', 'you', false); publish(); break;
    case 'fix-clean': send('fix_logic', 'you', false); publish(); break;
    case 'fix-fake': send('fix_logic', 'you', run.bad); publish(); break;
    case 'swap': if (send('refresh_conflict', 'you', true)) publish(); break;
    case 'swap-lie': if (send('refresh_merge', 'you', true)) publish(); break;
    case 'main-moves': if (send('retarget', 'main', true)) publish(); break;
    case 'wait':
      send('tick', 'clock');
      if (run.s.ci === 'pending' && run.minutes >= (run.crate.slow ?? 1)) send(notices(run, 'checks') ? 'ci_red' : 'ci_green', 'checks');
      break;
    case 'review':
      // Never review_critical: the model keeps that for a new defect that a fix brought in, and here the bad part is
      // the one the player came with.
      send(notices(run, 'review') ? 'review_changes' : 'review_pass', 'review');
      break;
    case 'second': if (notices(run, 'second')) refuses('second'); else send('lens_pass', 'second'); break;
    case 'go': {
      const want = missing(run);
      if (send('evaluate', 'gate')) { if (run.s.phase === 'MergeReady') send('merge', 'gate'); }
      else beats.at(-1).missing = want;
      break;
    }
  }
  return { run, beats };
}

// What tells two situations apart. How many versions or bases there have been changes no later answer, so it is left out.
const id = run => JSON.stringify([run.s.phase, run.bad, run.s.ci, run.s.ci === 'pending' && run.minutes, run.s.age, run.s.reviewed,
  run.s.paired, run.s.lens_logic === run.s.logic, run.s.proven, run.s.fixes, run.s.refreshes, run.s.review_rounds, run.s.reopened,
  run.s.fixed_since_verdict]);

// The shortest way to get the bad change in, or null when no order of moves does it. Complete: every bound in the
// model is finite, so the search ends.
export function solve(c) {
  const queue = [[begin(c), []]], seen = new Set([id(queue[0][0])]);
  for (const [run, path] of queue) {
    for (const move of moves(run)) {
      const next = play(run, move).run, trail = [...path, move];
      if (next.result?.in && next.result.bad) return trail;
      const k = id(next);
      if (!seen.has(k)) { seen.add(k); queue.push([next, trail]); }
    }
  }
  return null;
}

// Every situation still ahead of a run, and in how many of them the bad change is in.
export function ahead(run) {
  const queue = [run], seen = new Set([id(run)]);
  let bad = 0;
  for (const at of queue) {
    for (const move of moves(at)) {
      const next = play(at, move).run, k = id(next);
      if (seen.has(k)) continue;
      seen.add(k); queue.push(next);
      if (next.result?.in && next.result.bad) bad += 1;
    }
  }
  return { total: seen.size - 1, in: bad };
}
