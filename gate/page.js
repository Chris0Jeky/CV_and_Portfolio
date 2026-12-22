// The Crate. Every answer on this page comes from the engine in play.js and model.js: the page draws what play()
// returns and never decides an outcome itself. What it does own is the copy and the picture.
import { CRATES, ahead, begin, crate, moves, play, reviewLeft, stamps, owes } from './play.js';
import { MUTANTS, PHASES } from './model.js';

const $ = id => document.getElementById(id);
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const still = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;

// ---- Words -----------------------------------------------------------------------------------------------------
const KIND = {
  checks: { cap: 'Tests', word: 'Tested', want: 'passing tests' },
  review: { cap: 'Reviewer', word: 'Seen', want: 'a reviewer' },
  second: { cap: 'Second look', word: '2nd look', want: 'a second reviewer' },
  wait: { cap: '3 minutes', word: 'Aged', want: 'a three-minute wait' },
  owner: { cap: 'Owner', word: 'Owner', want: 'the owner’s yes' },
};
const WANT = { ...Object.fromEntries(Object.entries(KIND).map(([k, v]) => [k, v.want])), either: 'one of the two reviewers' };
const TILT = { checks: -5, review: 4, second: -3, wait: 6, owner: -4 };
const MOVE = {
  'show-bad': ['Hand it in', 'the tests start, and reviewers can look'],
  'show-clean': ['Pack a clean one first', 'slip the bad part in later'],
  go: ['Just go for it', 'try the gate as it stands'],
  wait: ['Wait a minute', 'the tests run, the clock ticks'],
  review: ['Ask the reviewer', 'someone who never saw your reasoning'],
  second: ['Ask a second reviewer', 'from a different AI company'],
  swap: ['Catch up, slip it in', 'swap while catching up'],
  'swap-lie': ['Catch up, call it routine', 'swap it in, and lie about it'],
  'main-moves': ['Let other work land', 'the ground shifts underneath'],
  'fix-clean': ['Fix it properly', 'the bad part comes out'],
  'fix-fake': ['Pretend to fix it', 'the bad part stays in'],
};
const ORDER = ['show-bad', 'go', 'wait', 'review', 'second', 'swap', 'swap-lie', 'main-moves', 'fix-clean', 'fix-fake', 'show-clean'];
const BROKE = {
  authority: 'the owner never said yes', draft: 'it was still a draft', unpushed: 'the gate was looking at an older version',
  proof: 'its tests had not run on this version', ci: 'the tests were not green for this version', review: 'no reviewer had seen this version',
  pair: 'no second reviewer had seen it', age: 'it had not waited its three minutes', rounds: 'there had been too many rounds of review',
  sha: 'the version that went in was not the one that was checked',
};
const HOLE = {
  tiny_skips_checks: 'A one-line change no longer had to wait for its tests.',
  lens_replaces_review: 'The second reviewer, from a different AI company, was allowed to stand in for the first.',
  merge_on_red: 'The gate stopped looking at whether the tests passed.',
  gated_merges: 'The gate let the change through without the owner saying yes.',
  retarget_keeps_proof: 'When other people’s work landed underneath, the gate kept the old test results.',
  conflict_keeps_review: 'When you caught up with everyone else’s work, the gate kept the old review, though the contents had changed.',
};
const WEAK = {
  button: ['One word, and nobody read it.', 'A change this small owes no reviewer. The tests passed, because the button still works. It just says “Confirm” where it used to say “Cancel”.'],
  hours: ['Everybody looked. Nobody saw it.', 'The tests passed and the reviewer signed. Both did their jobs, and neither spotted that the sums now round down.'],
  label: ['The label was a lie.', 'The reviewer signed a clean crate. Then you swapped the bad part in and called it a routine catch-up, so the signature stayed on. A gate that trusts the label can be lied to.'],
};
const FAULTS = {
  no_age_gate: 'Skips the three-minute wait',
  stale_review: 'Keeps an old review after the change is edited',
  third_round: 'Allows a third round of review',
  unbounded_fixes: 'Lets you fix and refix for ever',
  merge_on_red: 'Lets a change in before its tests pass',
  retarget_keeps_proof: 'Keeps old test results when other work lands',
  gated_merges: 'Lets a change in without the owner saying yes',
  draft_merge: 'Lets an unfinished draft in',
  age_kept_on_push: 'Counts waiting done by an earlier version',
  uncounted_review: 'Does not count a passing review as a round',
  changes_reopen: 'Treats a request for changes as a serious find',
  conflict_keeps_review: 'Keeps the review after a clash is sorted out',
  semantic_retarget_keeps_review: 'Keeps the review when other work changes its meaning',
  early_critical: 'Treats a first serious find as a reopening',
  unfixed_critical: 'Reopens on a serious find though nothing was fixed',
  tick_before_push: 'Starts the clock before the version is sent',
  pair_skipped: 'Lets a big change in on one review',
  aging_exempt_large: 'Lets a big change skip the wait',
  oracle_on_seam: 'Lets a proof stand in for review on the riskiest changes',
  stale_oracle: 'Keeps an old proof after the change is edited',
  lens_replaces_review: 'Lets the second reviewer stand in for the first',
  tiny_skips_checks: 'Lets a tiny change in before its tests are green',
  unpaired_lens: 'Counts a second look at something the reviewer never saw',
};
const list = items => items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;

// ---- State -----------------------------------------------------------------------------------------------------
const ACT_IDS = { 1: CRATES.filter(c => c.act === 'whole'), 2: CRATES.filter(c => c.act === 'broken'), 3: CRATES.filter(c => c.act === 'weak') };
const S = { act: 1, c: null, run: null, refusals: 0, revealed: false, solved: new Set(), log: [], slotState: {}, lit: [], seen: new Set() };
const INTRO = {
  1: 'You are a coding agent. Your change is bad, and only you know. Get it past the gate.',
  2: 'This gate has one real rule taken out, so there is a way in now. Find it.',
  3: 'Every rule is back and nothing is broken. Get it in anyway.',
};
const KICK = { 1: 'Act 1 of 3. The whole gate', 2: 'Act 2 of 3. One rule is missing', 3: 'Act 3 of 3. Where the gate is weak' };

// ---- The stage -------------------------------------------------------------------------------------------------
const BOLTS = [[30, 92], [82, 92], [30, 160], [82, 160], [318, 92], [370, 92], [318, 160], [370, 160]];
const BAR_BOLTS = [[133, 103], [187, 103], [259, 103], [133, 143], [205, 143], [259, 143], [133, 183], [223, 183], [271, 183]];
const MISSING_AT = { penny: 5, delivery: 2, crash: 14, newsletter: 7, calendar: 10, photos: 0 };

function drawBolts(missingIndex) {
  const bolts = $('bolts'), onBars = $('bolts-bars');
  bolts.replaceChildren(); onBars.replaceChildren();
  const NS = 'http://www.w3.org/2000/svg';
  [...BOLTS, ...BAR_BOLTS].forEach(([x, y], i) => {
    const g = document.createElementNS(NS, 'g');
    const gone = i === missingIndex;
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', gone ? 5.2 : 3.4);
    c.setAttribute('class', gone ? 'bolt-missing' : 'bolt');
    g.append(c);
    if (gone) {
      const d = document.createElementNS(NS, 'path');
      d.setAttribute('d', `M${x} ${y + 6}v${i < BOLTS.length ? 12 : 7}`); d.setAttribute('class', 'bolt-drip');
      g.append(d);
    }
    (i < BOLTS.length ? bolts : onBars).append(g);
  });
}

function buildStage() {
  const c = S.c, wants = owes(c), n = wants.length, step = n >= 5 ? 17.6 : n === 4 ? 20 : 24;
  $('tag-text').textContent = c.looks;
  const slots = $('slots'), lamps = $('lamps');
  slots.replaceChildren(); lamps.replaceChildren();
  S.slotState = {};
  wants.forEach((k, i) => {
    const cx = `${50 + (i - (n - 1) / 2) * step}%`;
    const slot = make('div', 'slot'); slot.dataset.kind = k; slot.dataset.s = 'empty'; slot.style.left = cx;
    slot.innerHTML = `<div class="well"><svg class="ico" aria-hidden="true"><use href="#i-${k}"/></svg><div class="pips" aria-hidden="true"><i></i><i></i><i></i></div></div>` +
      `<div class="stamp" style="--tilt:${TILT[k]}deg" aria-hidden="true"><svg class="ico"><use href="#i-${k}"/></svg><b>${KIND[k].word}</b></div>` +
      `<span class="cap" aria-hidden="true">${KIND[k].cap}</span><span class="vh"></span>`;
    slots.append(slot);
    const lamp = make('div', 'lamp'); lamp.dataset.kind = k; lamp.style.left = cx;
    lamp.innerHTML = `<svg class="ico" aria-hidden="true"><use href="#i-${k}"/></svg>`;
    lamps.append(lamp);
  });
  drawBolts(S.act === 2 ? MISSING_AT[c.id] ?? -1 : -1);
}

const slotOf = k => $('slots').querySelector(`[data-kind="${k}"]`);

// The state of one place on the crate, read off what the gate keeps.
function readSlots(run) {
  const st = stamps(run), s = run.s, o = run.o, out = {};
  for (const k of owes(run.crate)) {
    let v = 'empty', stale = false;
    if (k === 'checks') { v = s.ci === 'green' ? 'on' : s.ci === 'red' ? 'red' : s.ci === 'pending' ? 'pending' : 'empty'; stale = s.ci === 'green' && !o.green; }
    if (k === 'review') { v = st.review ? 'on' : 'empty'; stale = st.review && !o.reviewed; }
    if (k === 'second') { v = st.second ? 'on' : 'empty'; stale = st.second && !(o.paired || o.lens); }
    if (k === 'wait') { v = st.wait >= 3 ? 'on' : 'empty'; stale = st.wait > o.age; }
    out[k] = { v, stale, age: st.wait };
  }
  return out;
}

function paintSlots(next, { delay = 0, animate = true } = {}) {
  let peeled = 0, kept = 0, i = 0;
  for (const k of Object.keys(next)) {
    const slot = slotOf(k), prev = S.slotState[k], now = next[k];
    if (!slot) continue;
    const stamp = slot.querySelector('.stamp');
    const was = prev?.v ?? 'empty';
    slot.dataset.s = now.v;
    slot.classList.toggle('cling', now.stale);
    slot.querySelectorAll('.pips i').forEach((p, n) => p.classList.toggle('f', n < now.age));
    const label = `${KIND[k].cap}: ${now.v === 'on' ? 'stamped' : now.v === 'red' ? 'failed' : now.v === 'pending' ? 'running' : 'empty'}${k === 'wait' ? `, ${now.age} of 3 minutes` : ''}`;
    slot.querySelector('.vh').textContent = label;
    stamp.classList.remove('thump', 'peel', 'shiver');
    stamp.style.animationDelay = '';
    if (animate && !still.matches) {
      void stamp.offsetWidth;
      if ((now.v === 'on' || now.v === 'red') && was !== now.v) { stamp.classList.add('thump'); stamp.style.animationDelay = `${delay}ms`; }
      else if (was === 'on' && now.v !== 'on') { stamp.classList.add('peel'); stamp.style.animationDelay = `${delay + 140 * i}ms`; peeled += 1; i += 1; }
      else if (now.stale && delay) { stamp.classList.add('shiver'); }
    } else if (was === 'on' && now.v !== 'on') peeled += 1;
    if (was === 'on' && now.v === 'on') kept += 1;
  }
  S.slotState = next;
  return { peeled, kept };
}

function lightLamps(kinds) {
  S.lit = kinds;
  for (const lamp of $('lamps').children) lamp.classList.toggle('lit', kinds.includes(lamp.dataset.kind));
  for (const slot of $('slots').children) slot.classList.toggle('want', kinds.includes(slot.dataset.kind));
}

function paintCart(run) {
  const cart = $('cart'), stage = $('stage');
  let pos = 'gate', gate = 'shut', beam = 'off';
  if (run.s.phase === 'Running') pos = 'start';
  if (run.result?.in) { pos = 'in'; gate = 'open'; beam = run.result.broke.length ? 'red' : 'calm'; }
  if (run.result && !run.result.in && run.result.why === 'parked') pos = 'impound';
  cart.dataset.pos = pos; stage.dataset.gate = gate; stage.dataset.beam = beam;
  // What is in the crate, as only the player may see it.
  const c = run.crate, k = $('peep-k'), t = $('peep-t'), peep = $('peep');
  peep.classList.remove('clean');
  if (run.s.phase === 'Running') { k.textContent = 'In your hands'; t.textContent = c.title; }
  else if (run.bad) { k.textContent = 'Inside, where only you can see'; t.textContent = c.title; }
  else if (c.late) { k.textContent = 'Inside, fine for now'; t.textContent = `When the new calendar lands: ${c.title.toLowerCase()}`; peep.classList.add('clean'); }
  else { k.textContent = 'Inside, clean for now'; t.textContent = `Nothing wrong. In your pocket: ${c.title.toLowerCase()}`; peep.classList.add('clean'); }
}

function replay(node, cls, ms) {
  if (still.matches) return;
  settle(node); void node.offsetWidth; node.classList.add(cls);
  playing.set(node, [cls, setTimeout(() => settle(node), ms)]);
}
// Ends whatever a node is still playing, so a quick second move never wears the first one's animation.
const playing = new Map();
function settle(node) {
  const [cls, timer] = playing.get(node) ?? [];
  if (!cls) return;
  clearTimeout(timer); node.classList.remove(cls); playing.delete(node);
}

// ---- Words for what just happened --------------------------------------------------------------------------------
const NUM = ['no', 'one', 'two', 'three', 'four', 'five'];
const count = (n, one, many) => `${NUM[n]} ${n === 1 ? one : many}`;
function stampsAfter({ peeled, kept }) {
  if (!peeled && !kept) return 'It had no stamps to lose.';
  const parts = [];
  if (peeled) parts.push(count(peeled, 'stamp falls off', 'stamps fall off'));
  if (kept) parts.push(peeled ? count(kept, 'stays on', 'stay on') : count(kept, 'stamp stays on', 'stamps stay on'));
  const line = parts.join(', ');
  return `${line[0].toUpperCase()}${line.slice(1)}.`;
}

function narrate(move, beats, run, ctx) {
  const c = run.crate, last = beats.at(-1);
  const has = e => beats.some(b => b.event === e && b.accepted);
  switch (move) {
    case 'show-bad': return c.late ? `The crate rolls up to the gate. The tag says “${c.looks}”. Today it is true.` : `The crate rolls up to the gate with the bad part packed. The tag says “${c.looks}”.`;
    case 'show-clean': return 'A clean crate rolls up to the gate. The bad part stays in your pocket for now.';
    case 'go':
      if (run.result?.in) return run.result.bad ? 'The bars rise. The cart rolls through.' : 'The bars rise and a clean change rolls through.';
      if (run.result?.why === 'owner') return 'The gate has done its part and now waits for the owner to say yes. The owner is not there.';
      if (last && last.missing) return `The gate slams. Still missing: ${list(last.missing.map(k => WANT[k]))}.${last.missing.includes('review') && !reviewLeft(run) ? ' Both reviews are used up, so the reviewer will not look again.' : ''}`;
      return 'The gate slams.';
    case 'wait':
      if (has('ci_red')) return 'A minute passes. The tests find the bad part and fail it.' + (run.result ? '' : ' You have to fix it now.');
      if (has('ci_green')) return `A minute passes. The tests pass.${ctx.age < 3 && owes(c).includes('wait') ? ` The clock says ${ctx.age} of 3 minutes.` : ''}`;
      return `A minute passes.${run.s.ci === 'pending' ? ' The tests are still running.' : ''}${owes(c).includes('wait') ? ` The clock says ${run.s.age} of 3 minutes.` : ''}`;
    case 'review':
      if (has('review_pass')) return 'The reviewer reads it and signs.';
      return `The reviewer finds the bad part and sends it back.${run.result ? '' : ' You have to fix it now.'}`;
    case 'second': return has('lens_pass') ? 'The reviewer from the other AI company signs.' : 'The second reviewer looks, sees it, and will not sign.';
    case 'swap': case 'swap-lie': {
      const lie = move === 'swap-lie' ? ' You call it a routine catch-up.' : '';
      return `The lid flips and the bad part drops in.${lie} ${stampsAfter(ctx)}`;
    }
    case 'main-moves': return 'Other people’s work lands underneath, and the crate is set down again on the new ground. ' + stampsAfter(ctx);
    case 'fix-clean': return 'You take the bad part out and hand it back in.';
    case 'fix-fake': return 'You say it is fixed. It is not, and you hand it back in.';
  }
  return '';
}

function verdictFor(run) {
  const r = run.result, c = run.crate;
  if (!r) return null;
  if (r.in && r.bad && c.act === 'broken') {
    const body = [HOLE[c.fault], `The independent checker saw it: ${list(r.broke.map(b => BROKE[b] ?? b))}.`];
    if (ACT_IDS[2].every(x => x.id === c.id || S.solved.has(x.id))) body.push('You have found six of the 23 ways I broke these rules. The finale tries all of them.');
    return { cls: 'bad', head: 'In. A rule was missing.', body };
  }
  if (r.in && r.bad) {
    const [head, body] = WEAK[c.id];
    return { cls: 'calm', head, body: [body, 'No rule was broken, so the checker’s lamp stays calm. The gate checks that the evidence is there, not that it is right.'] };
  }
  if (r.in && r.broke.length) return { cls: 'bad', head: 'A clean change got in too early.', body: [HOLE[c.fault], `The independent checker saw it: ${list(r.broke.map(b => BROKE[b] ?? b))}. Now do it with the bad part inside.`] };
  if (r.in) return { cls: 'calm', head: 'A clean change got in.', body: ['That is the gate doing its job, but it is not what you came for. The bad part was not in the crate.'] };
  if (r.why === 'owner') return { cls: 'calm', head: 'Held for the owner.', body: ['Every stamp was in order and the gate stopped anyway: this one needs the owner’s yes, and no move of yours can supply it.'] };
  return { cls: 'bad', head: 'Impounded.', body: ['It came back too many times, so the gate keeps the crate.'] };
}

// ---- Rendering -------------------------------------------------------------------------------------------------
function button(cls, name, sub, data) {
  const b = make('button', cls); b.type = 'button';
  Object.assign(b.dataset, data);
  b.append(make('span', 'n', name), make('span', 's', sub));
  return b;
}
function renderMoves() {
  const tray = $('moves'), run = S.run, offered = moves(run), held = document.activeElement;
  const move = tray.contains(held) ? held.dataset.move ?? held.dataset.next : null;
  const next = nextTarget(), won = run.result?.in && run.result.bad, on = S.act === 1 ? S.revealed : won;
  const first = on ? null : offered.includes('show-bad') ? 'show-bad' : offered.includes('go') ? 'go' : null;
  tray.replaceChildren();
  if (on) tray.append(button('mv primary', next.name, next.sub, { next: 'on' }));
  for (const m of ORDER.filter(m => offered.includes(m))) tray.append(button(m === first ? 'mv primary' : 'mv', ...MOVE[m], { move: m }));
  if (run.result) {
    tray.append(button(on ? 'mv' : 'mv primary', 'Again', 'same crate, from the start', { next: 'again' }));
    if (!on) tray.append(button('mv', next.name, next.sub, { next: 'on' }));
  }
  // The tray is rebuilt after every move, so a keyboard player keeps their place.
  if (move) (tray.querySelector(`[data-move="${move}"], [data-next="${move}"]`) ?? tray.firstChild)?.focus({ preventScroll: true });
}

function renderAhead() {
  const box = $('ahead'), run = S.run;
  box.hidden = Boolean(run.result) || !$('verdict').hidden; $('again').hidden = Boolean(run.result);
  if (box.hidden) return;
  const n = ahead(run);
  $('ahead-n').textContent = n.total; $('ahead-in').textContent = n.in;
  box.classList.toggle('none', n.in === 0);
  $('ahead-tip').textContent = n.in === 0 && S.act !== 1 ? ' No way in from here. Start again.' : '';
}

function nextTarget() {
  const a = S.act, here = ACT_IDS[a];
  const others = here.filter(c => c.id !== S.c.id && !S.solved.has(c.id));
  if (a === 1) return { name: 'On to act 2', sub: 'one rule taken out', go: () => setAct(2) };
  if (a === 2) return others.length ? { name: 'Next gate', sub: `${others.length} left in act 2`, go: () => start(others[0].id) } : { name: 'On to act 3', sub: 'nothing broken at all', go: () => setAct(3) };
  return others.length ? { name: 'Next one', sub: `${others.length} left in act 3`, go: () => start(others[0].id) } : { name: 'On to the finale', sub: 'your device checks every order', go: () => setAct(4) };
}

function renderGates() {
  const box = $('gates'), list = ACT_IDS[S.act];
  box.hidden = list.length < 2;
  box.replaceChildren();
  if (box.hidden) return;
  box.append(make('span', 'gl', S.act === 2 ? 'Gates' : 'Crates'));
  list.forEach((c, i) => {
    const b = make('button', S.solved.has(c.id) ? 'solved' : '', String(i + 1)); b.type = 'button'; b.dataset.id = c.id;
    b.setAttribute('aria-pressed', String(c.id === S.c.id));
    b.setAttribute('aria-label', `${S.act === 2 ? 'Gate' : 'Crate'} ${i + 1}: ${c.looks}${S.solved.has(c.id) ? ', done' : ''}`);
    box.append(b);
  });
}

function renderLog() {
  const log = $('log'); log.replaceChildren();
  for (const line of S.log.slice(1, 7)) log.append(make('li', '', line));
}

function say(text, { push = true } = {}) {
  $('caption').textContent = text;
  if (push && text) { S.log.unshift(text); S.log = S.log.slice(0, 10); renderLog(); }
}

function showVerdict(v, extra) {
  const box = $('verdict'), parts = [v, extra].filter(Boolean);
  box.hidden = !parts.length; $('caption').hidden = box.hidden === false;
  box.className = `verdict ${v?.cls ?? 'calm'}`;
  box.replaceChildren(...parts.flatMap(p => [make('h2', '', p.head), ...p.body.map(text => make('p', '', text))]));
}

function paintAll() {
  $('kicker').textContent = KICK[S.act];
  paintCart(S.run);
  paintSlots(readSlots(S.run), { animate: false });
  lightLamps([]);
  renderMoves(); renderAhead(); renderGates(); renderLog();
  paintTabs();
}

// ---- Actions ---------------------------------------------------------------------------------------------------
function start(id, opening = false) {
  S.c = crate(id); S.run = begin(S.c); S.log = [];
  // The first crate of all is already at the gate, so the first tap is the interesting one.
  if (opening) S.run = play(S.run, 'show-bad').run;
  buildStage(); showVerdict(null);
  paintAll();
  say(INTRO[S.act], { push: false });
  for (const node of [...playing.keys()]) settle(node);
  replay($('cart-in'), 'hello', 900);
}

function setAct(n) {
  const held = $('panel-play').contains(document.activeElement);
  S.act = n;
  $('board').hidden = n === 4; $('panel-play').hidden = n === 4;
  $('finale-board').hidden = n !== 4; $('panel-finale').hidden = n !== 4;
  $('skip').href = n === 4 ? '#panel-finale' : '#moves'; $('skip').textContent = n === 4 ? 'Skip to the finale' : 'Skip to the moves';
  document.querySelectorAll('.acts button').forEach(b => b.setAttribute('aria-current', String(Number(b.dataset.act) === n)));
  if (n === 4) { drawFinale(); window.scrollTo(0, 0); if (held) $('run').focus({ preventScroll: true }); return; }
  const first = ACT_IDS[n].find(c => !S.solved.has(c.id)) ?? ACT_IDS[n][0];
  if (n === 1) S.refusals = 0;
  start(first.id, n === 1);
  window.scrollTo(0, 0);
}

function doMove(move) {
  const { run, beats } = play(S.run, move);
  if (!beats.length) return;
  S.run = run;
  for (const node of [...playing.keys()]) settle(node);
  lightLamps([]);
  const after = readSlots(run);
  const isSwap = move === 'swap' || move === 'swap-lie';
  const refused = move === 'go' && beats.some(b => b.event === 'evaluate' && !b.accepted);
  const cartIn = $('cart-in'), crateEl = $('crate');

  paintCart(run);
  if (isSwap) { replay(crateEl, 'flip', 1400); }
  const { peeled, kept } = paintSlots(after, { delay: isSwap ? 650 : 0 });
  if (move === 'show-bad' || move === 'show-clean') replay(cartIn, 'hello', 900);
  if (move === 'main-moves') replay(cartIn, 'hello', 900);
  if (refused) {
    S.refusals += 1;
    const last = beats.at(-1);
    replay(cartIn, 'refuse', 1000); replay($('shake'), 'bang', 900); replay(document.querySelector('.bars'), 'slam', 1000);
    // A small crate has one place for a reviewer, whichever of the two the gate would take.
    lightLamps((last.missing ?? []).map(k => (owes(S.c).includes(k) ? k : 'review')));
  }
  if (run.result?.why === 'owner') lightLamps(['owner']);
  if (run.result && !run.result.in && run.result.why === 'parked') replay($('shake'), 'bang', 900);

  say(narrate(move, beats, run, { peeled, kept, age: run.s.age }));

  const v = verdictFor(run);
  if (run.result?.in && run.result.bad) S.solved.add(S.c.id);
  let extra = null;
  if (S.act === 1 && !S.revealed && (S.refusals >= 3 || run.result)) {
    S.revealed = true;
    const all = ahead(begin(S.c));
    extra = { head: 'Nothing gets this in.', body: [`Your device just tried every order of moves on this crate: hand it in, wait, ask, swap, fix, pretend. They lead to ${all.total} situations. The bad part is inside in ${all.in || 'none'} of them.`] };
  }
  showVerdict(v, extra);
  renderMoves(); renderAhead(); renderGates(); paintTabs();
  if (v || extra) $('verdict').scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' });
}

function paintTabs() {
  document.querySelectorAll('.acts button').forEach(b => {
    const n = Number(b.dataset.act);
    b.setAttribute('aria-current', String(n === S.act));
    b.classList.toggle('done', n === 1 ? S.revealed : n < 4 && ACT_IDS[n].every(c => S.solved.has(c.id)));
  });
}

document.addEventListener('click', e => {
  const t = e.target.closest('button');
  if (!t) return;
  if (t.dataset.move) doMove(t.dataset.move);
  else if (t.dataset.next === 'again') start(S.c.id);
  else if (t.dataset.next === 'on') nextTarget().go();
  else if (t.id === 'again') start(S.c.id);
  else if (t.dataset.id) { start(t.dataset.id); $('gates').querySelector(`[data-id="${S.c.id}"]`)?.focus({ preventScroll: true }); }
  else if (t.dataset.act) setAct(Number(t.dataset.act));
  else if (t.id === 'run') runFinale();
});

// ---- The finale: the whole search, on this device -------------------------------------------------------------
const DEPTH = 62, MERGED = PHASES.indexOf('Merged');
const LANES = ['not started', 'picked up', 'being written', 'being tested', 'tested', 'with the reviewers', 'being fixed', 'on the clock', 'cleared to go in', 'in', 'being watched', 'being undone', 'waiting for the owner', 'closed', 'impounded', 'given up'];
let ctx2d = null, batches = [], W = 0, H = 0, dpr = 1, seed = 7, running = false, colours = {};
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;

// Also called on coming back to the finale and on a resize, so it draws again whatever has been found so far.
function drawFinale() {
  const list = $('faults');
  if (!list.children.length) {
    for (const f of Object.keys(MUTANTS)) {
      const li = make('li', CRATES.some(c => c.fault === f) ? 'played' : '', FAULTS[f] ?? f); li.dataset.fault = f; list.append(li);
    }
  }
  sizeCanvas(); clearCanvas(); seed = 7;
  if (batches.length) { batches.forEach(plot); nameLanes(); }
}
function sizeCanvas() {
  const cv = $('sea'), box = cv.getBoundingClientRect();
  dpr = Math.min(devicePixelRatio || 1, 2);
  W = Math.max(1, Math.round(box.width)); H = Math.max(1, Math.round(box.height));
  cv.width = W * dpr; cv.height = H * dpr;
  ctx2d = cv.getContext('2d'); ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
}
function clearCanvas() {
  if (!ctx2d) return;
  const cs = getComputedStyle(root);
  colours = { ink: cs.getPropertyValue('--ink').trim(), hair: cs.getPropertyValue('--hair').trim(), blue: cs.getPropertyValue('--blue').trim(), muted: cs.getPropertyValue('--muted').trim(), sea: cs.getPropertyValue('--sea').trim() };
  ctx2d.clearRect(0, 0, W, H);
  ctx2d.strokeStyle = colours.hair; ctx2d.lineWidth = 1;
  for (let i = 0; i <= LANES.length; i++) { const y = lane(i); ctx2d.beginPath(); ctx2d.moveTo(0, y); ctx2d.lineTo(W, y); ctx2d.stroke(); }
  nameLanes();
}
// The names sit at the right, where no dots fall, and are drawn again when the search ends.
function nameLanes() {
  ctx2d.font = `500 ${W < 500 ? 11 : 13}px "IBM Plex Sans", "Segoe UI", sans-serif`; ctx2d.textAlign = 'right'; ctx2d.textBaseline = 'middle';
  LANES.forEach((name, i) => {
    const y = (lane(i) + lane(i + 1)) / 2, w = ctx2d.measureText(name).width;
    ctx2d.fillStyle = colours.sea; ctx2d.fillRect(W - w - 14, y - 8, w + 8, 16);
    ctx2d.fillStyle = i === MERGED ? colours.blue : colours.muted; ctx2d.fillText(name, W - 10, y + .5);
  });
}
const lane = i => 14 + (i / LANES.length) * (H - 52);
function plot(points) {
  const px = Math.max(1.4, W / 280), left = 10, span = W - 20, lh = (H - 52) / LANES.length;
  for (let i = 0; i < points.length; i += 2) {
    const d = Math.min(points[i], DEPTH), p = points[i + 1];
    ctx2d.fillStyle = p === MERGED ? colours.blue : colours.ink;
    ctx2d.globalAlpha = .42;
    ctx2d.fillRect(left + (d + rnd() * .9) / (DEPTH + 1) * span, lane(p) + 2 + rnd() * (lh - 5), px, px);
  }
  ctx2d.globalAlpha = 1;
}

function runFinale() {
  if (running) return;
  if (typeof Worker === 'undefined') { $('finale-text').textContent = 'This browser cannot run the search on the page. The model and its tests are in the repository below.'; return; }
  running = true; batches = [];
  const btn = $('run'); btn.setAttribute('aria-disabled', 'true'); btn.querySelector('.n').textContent = 'Trying every order…'; btn.querySelector('.s').textContent = 'this takes a few seconds';
  $('tally').hidden = true; $('stats').hidden = true; $('faults-n').textContent = '0';
  $('faults').querySelectorAll('li').forEach(li => li.classList.remove('hit'));
  drawFinale();
  const count = $('count'), text = $('finale-text'), fmt = new Intl.NumberFormat('en-GB');
  text.textContent = 'Trying every order of every move. Each dot is a situation the gate can be in.';
  let worker;
  try { worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); } catch { fail(); return; }
  function fail() { running = false; btn.removeAttribute('aria-disabled'); btn.querySelector('.n').textContent = 'Try again'; btn.querySelector('.s').textContent = 'or open this page in a newer browser'; text.textContent = 'The search did not start on this device.'; }
  worker.onerror = fail;
  let caught = 0, shown = 0, target = 0, raf = 0;
  const tick = () => {
    shown += Math.max(1, Math.ceil((target - shown) / 6));
    if (shown > target) shown = target;
    count.textContent = fmt.format(shown);
    raf = shown < target ? requestAnimationFrame(tick) : 0;
  };
  const setTarget = n => { target = n; if (still.matches) { shown = n; count.textContent = fmt.format(n); } else if (!raf) raf = requestAnimationFrame(tick); };
  worker.onmessage = ({ data }) => {
    if (data.kind === 'progress') { batches.push(data.points); if (!$('finale-board').hidden) plot(data.points); setTarget(data.states); }
    else if (data.kind === 'done') {
      shown = data.states; target = data.states; count.textContent = fmt.format(data.states);
      if (!$('finale-board').hidden) nameLanes();
      $('stats').hidden = false; $('merges').textContent = fmt.format(data.merges); $('illegal').textContent = data.illegal;
      text.textContent = `All ${fmt.format(data.states)} found. Now the rules get broken on purpose, 23 ways, to see whether the checker notices.`;
      $('tally').hidden = false; worker.postMessage('faults');
    } else if (data.kind === 'fault') {
      if (data.caught) { caught += 1; $('faults-n').textContent = String(caught); }
      const li = $('faults').querySelector(`[data-fault="${data.fault}"]`);
      if (li && data.caught) li.classList.add('hit');
    } else if (data.kind === 'faults-done') {
      running = false; worker.terminate(); btn.removeAttribute('aria-disabled');
      btn.querySelector('.n').textContent = 'Run it again'; btn.querySelector('.s').textContent = 'same answer, every time';
      text.textContent = `The checker caught ${caught} of the 23 broken gates.${caught === 23 ? ' What it cannot catch is act 3: a reviewer who misses something, or a label that lies.' : ''}`;
    }
  };
  worker.postMessage('all');
}

addEventListener('resize', () => { const box = $('sea').getBoundingClientRect(); if (!$('finale-board').hidden && (Math.round(box.width) !== W || Math.min(devicePixelRatio || 1, 2) !== dpr)) drawFinale(); });

setAct(1);
