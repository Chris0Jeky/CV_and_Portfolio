// Brings the rooms to life. Without this file every room still shows its picture, its film or its numbers, and its words.
import { hang } from './sky.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const button = (words, press) => {
  const made = document.createElement('button');
  made.type = 'button'; made.className = 'act'; made.textContent = words; made.addEventListener('click', press);
  return made;
};

// How much of a piece must be in view before it starts. A window lower than the piece can never show that much.
const mostOf = (piece, share) => Math.min(share, share * innerHeight / Math.max(1, piece.getBoundingClientRect().height));

// The opening
const names = [...document.querySelectorAll('#names a')], canvas = document.querySelector('#sky');
const sky = canvas && hang(canvas, names, { calm });
if (sky) {
  names.forEach((name, k) => {
    for (const on of ['pointerenter', 'focus']) name.addEventListener(on, () => sky.show(k));
    for (const off of ['pointerleave', 'blur']) name.addEventListener(off, () => sky.show(null));
  });
  const still = document.querySelector('#still');
  still.hidden = calm;
  still.addEventListener('click', () => {
    const on = still.getAttribute('aria-pressed') !== 'true';
    still.setAttribute('aria-pressed', String(on)); sky.hold(on);
  });
  canvas.addEventListener('webglcontextlost', () => { still.hidden = true; document.querySelector('.opening').classList.add('flat'); });
} else document.querySelector('.opening')?.classList.add('flat');

// Something to play with: the real page opens in place, only when asked for.
for (const piece of document.querySelectorAll('[data-play]')) {
  const start = piece.querySelector('.act');
  const close = button('Close', () => {
    piece.querySelector('iframe')?.remove(); piece.classList.remove('open'); close.remove(); start.hidden = false; start.focus();
  });
  close.classList.add('quiet'); close.setAttribute('aria-label', `Close ${piece.dataset.name}`);
  start.addEventListener('click', () => {
    const frame = document.createElement('iframe');
    frame.src = piece.dataset.play; frame.title = piece.dataset.name; frame.allow = 'autoplay; fullscreen';
    frame.addEventListener('load', () => { piece.classList.add('ready'); if (document.activeElement === close) frame.focus({ preventScroll: true }); });
    piece.classList.remove('ready'); piece.classList.add('open'); piece.append(frame);
    start.hidden = true; start.parentElement.append(close); close.focus({ preventScroll: true });
    piece.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
  });
}

// Before and after: one line of light to push across. It shows the whole of before, then sweeps to rest with most of
// after in view. A hand on it stops that.
const REST = 18, SWEEP = 2600;
for (const piece of document.querySelectorAll('[data-compare]')) {
  const wipe = document.createElement('input');
  Object.assign(wipe, { type: 'range', min: 0, max: 100, step: 1, value: REST, className: 'wipe' });
  const [before, after] = [...piece.querySelectorAll('figcaption')].map(words => words.textContent);
  wipe.setAttribute('aria-label', `${before}, then ${after}`);
  const set = () => {
    piece.style.setProperty('--at', `${wipe.value}%`);
    wipe.setAttribute('aria-valuetext', `${100 - wipe.value}% ${after}`);
  };
  let sweeping = !calm, held = false;
  wipe.addEventListener('input', () => { sweeping = false; set(); });
  // A finger that lands here only to scroll the page ends in pointercancel, and the sweep goes on.
  wipe.addEventListener('pointerdown', () => { held = true; });
  wipe.addEventListener('pointercancel', () => { held = false; });
  wipe.addEventListener('pointerup', () => { sweeping = false; });
  wipe.addEventListener('keydown', ({ key }) => { if (key !== 'Tab' && key !== 'Shift') sweeping = false; });   // passing by is not taking hold
  if (sweeping) wipe.value = 100;
  set(); piece.append(wipe); piece.classList.add('wiping');
  if (calm) continue;
  const watch = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    watch.disconnect();
    let gone = -900, last = performance.now();
    const sweep = now => {
      if (!sweeping) return;
      if (!held) gone += Math.min(50, now - last);
      last = now;
      if (held) { requestAnimationFrame(sweep); return; }
      const t = Math.min(1, Math.max(0, gone / SWEEP)), eased = t * t * (3 - 2 * t);
      wipe.value = 100 - (100 - REST) * eased; set();
      if (t < 1) requestAnimationFrame(sweep);
    };
    requestAnimationFrame(sweep);
  }, { threshold: mostOf(piece, .6) });
  watch.observe(piece);
}

// One number: guess it, then wait for the light to get there. Each unit takes as long as the one before.
const PER_UNIT = 420;
for (const piece of document.querySelectorAll('[data-number]')) {
  const { known, answer, reach, unit } = piece.dataset, beam = piece.querySelector('.answer'), said = beam.querySelector('span');
  const first = piece.querySelector('.beam:not(.answer)'), acts = piece.querySelector('.acts'), full = said.innerHTML;
  const guess = document.createElement('input');
  Object.assign(guess, { type: 'range', min: 0, max: reach, step: .1, value: known, className: 'guess' });
  guess.setAttribute('aria-labelledby', piece.querySelector('.question').id);
  const tell = () => {
    guess.setAttribute('aria-valuetext', `${guess.value} ${unit}`); piece.style.setProperty('--guess', guess.value);
    said.innerHTML = `<strong>${guess.value}</strong> is your guess`;
  };
  const result = document.createElement('p'); result.className = 'result'; result.setAttribute('role', 'status');
  const run = async () => {
    guess.disabled = true; piece.classList.replace('asking', 'running'); go.remove();
    said.innerHTML = '';
    if (!calm) {
      const lit = [first, beam].map(b => b.querySelector('i').animate({ clipPath: ['inset(-40px 100% -40px -40px)', 'inset(-40px -40px -40px -40px)'] }, { duration: PER_UNIT * parseFloat(b.style.getPropertyValue('--value')), fill: 'backwards' }));
      await lit[1].finished.catch(() => {});
    }
    piece.classList.replace('running', 'told'); said.innerHTML = full;
    const off = Math.abs(guess.value - answer).toFixed(1);
    result.textContent = +off === 0 ? `You said ${guess.value}. Exactly right.` : `You said ${guess.value}, which is ${off} too ${+guess.value > +answer ? 'high' : 'low'}.`;
    acts.append(again);
    if (document.activeElement === document.body) again.focus({ preventScroll: true });   // the button that was pressed is gone
  };
  const ask = () => { guess.disabled = false; piece.classList.remove('told'); piece.classList.add('asking'); result.textContent = ''; again.remove(); acts.append(go); tell(); };
  const go = button('See the answer', run), again = button('Guess again', () => { ask(); guess.focus(); });
  guess.addEventListener('input', tell);
  beam.append(guess); piece.append(result); ask();
}

// A short film: it runs once when you reach it, and rests on its last picture.
for (const piece of document.querySelectorAll('[data-film]')) {
  const film = piece.querySelector('video'), acts = piece.querySelector('.acts');
  const initial = calm ? `Play the film, ${piece.dataset.seconds} seconds` : 'Play it';
  let watch, handled = false;
  const play = () => {
    if (film.ended) film.currentTime = 0;
    // Pressing pause before the film has started also rejects. Any other reason means that the browser will not play it
    // for us, so its own controls take over, in the same place as the button.
    film.play().catch(error => {
      if (error.name === 'AbortError') return;
      const held = document.activeElement === go;
      film.controls = true; go.hidden = true; if (held) film.focus();
    });
  };
  const go = button(initial, () => {
    handled = true; watch?.disconnect();
    if (film.paused || film.ended) play(); else film.pause();
  });
  const label = () => {
    go.textContent = film.ended ? 'Play it again' : !film.paused ? 'Pause the film' : film.currentTime > 0 ? 'Resume the film' : initial;
  };
  for (const event of ['play', 'pause', 'ended']) film.addEventListener(event, label);
  film.controls = false; acts.append(go);
  if (calm) continue;
  watch = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    watch.disconnect();
    // Someone already on the button has the choice: a film that starts under their finger would be paused by it.
    if (!handled && document.activeElement !== go) play();
  }, { threshold: mostOf(film, .7) });
  watch.observe(film);
}
