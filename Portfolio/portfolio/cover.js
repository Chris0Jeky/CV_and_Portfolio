/* eslint-disable */
// The "PRESS RUN" cover. It has its own small file, run before the rest of the body, so that nobody
// starts to read and is then interrupted.
// It plays on a first visit from a desktop, for three seconds. A click or a key ends it.
// Three seconds is too long on a phone or on the way to a linked section, and it is all movement, so nobody who asked
// for less motion gets it. The "boring" code asks for it by name, so there it always plays.
(function () {
  const KEY = 'tcaci_boot_seen';
  let seen = null;
  try { seen = localStorage.getItem(KEY); } catch (_) { /* storage is off: it plays */ }
  const is = query => window.matchMedia(query).matches;
  if (seen !== 'replay' && (seen || is('(max-width: 719px)') || is('(prefers-reduced-motion: reduce)') || location.hash.length > 1)) return;
  try { localStorage.setItem(KEY, '1'); } catch (_) { /* as above */ }

  const overlay = document.createElement('div');
  overlay.id = 'tcaci-boot';
  overlay.setAttribute('aria-hidden', 'true');   // decoration: the page is already there to be read
  overlay.style.cssText = `
    position: fixed; inset: 0; z-index: 9999;
    background: #f4f1ea;
    display: flex; flex-direction: column;
    align-items: center; justify-content: center;
    cursor: pointer; overflow: hidden;
    animation: tcaci-boot-out 0.55s ease-in 2.4s forwards;
  `;
  overlay.innerHTML = `
    <style>
      @keyframes tcaci-boot-out { to { opacity: 0; pointer-events: none; transform: translateY(-1.5%); } }
      @keyframes tcaci-press { 0%,100%{transform:translate(0,0)} 20%{transform:translate(-3px,1px)} 40%{transform:translate(3px,-1px)} 60%{transform:translate(-2px,2px)} 80%{transform:translate(2px,-2px)} }
      @keyframes tcaci-line-in { from { opacity: 0; transform: translateX(-12px); } to { opacity: 1; transform: translateX(0); } }
      @keyframes tcaci-bar-fill { from { transform: scaleX(0); } to { transform: scaleX(1); } }
      @keyframes tcaci-strip { from { transform: scaleX(0); } to { transform: scaleX(1); } }
      .tcaci-boot-rouge { position: absolute; top: 0; left: 0; height: 6px; width: 100%; background: #cc3a2e; transform-origin: left; animation: tcaci-strip 0.5s ease-out forwards; }
      .tcaci-boot-rouge.bottom { top: auto; bottom: 0; transform-origin: right; animation-delay: 0.2s; }
      .tcaci-boot-press { font-family: 'Newsreader', serif; font-size: clamp(72px, 14vw, 168px); font-weight: 400; color: #161514; letter-spacing: -0.045em; line-height: 0.9; animation: tcaci-press 0.13s steps(2) infinite; }
      .tcaci-boot-kicker { font-family: 'IBM Plex Sans', system-ui, sans-serif; font-size: 11px; letter-spacing: 0.28em; color: #cc3a2e; margin-bottom: 20px; }
      .tcaci-boot-sub { font-family: 'Newsreader', serif; font-style: italic; font-size: clamp(18px, 2.6vw, 26px); color: #cc3a2e; margin-top: 10px; }
      .tcaci-boot-stack { font-family: 'IBM Plex Mono', monospace; font-size: 12px; color: #5a554d; letter-spacing: 0.06em; margin-top: 28px; width: min(360px, 80vw); }
      .tcaci-boot-row { display: flex; align-items: center; gap: 10px; margin: 6px 0; opacity: 0; animation: tcaci-line-in 0.35s ease-out forwards; }
      .tcaci-boot-row .bar { flex: 1; height: 2px; background: rgba(22,21,20,0.1); position: relative; overflow: hidden; }
      .tcaci-boot-row .bar::after { content:''; position:absolute; inset:0; background:#1a4d3a; transform:scaleX(0); transform-origin:left; animation: tcaci-bar-fill 0.45s ease-out forwards; }
      .tcaci-boot-row .ok { color: #1a4d3a; font-weight: 600; }
      .tcaci-boot-hint { position: absolute; bottom: 24px; right: 24px; font-family: 'IBM Plex Mono', monospace; font-size: 9px; color: rgba(22,21,20,0.5); letter-spacing: 0.18em; text-transform: uppercase; }
      @media (prefers-reduced-motion: reduce) {
        #tcaci-boot, #tcaci-boot *, #tcaci-boot *::after { animation: none !important; }
        #tcaci-boot .tcaci-boot-row { opacity: 1; }
        #tcaci-boot .bar::after { transform: none; }
      }
    </style>
    <div class="tcaci-boot-rouge"></div>
    <div class="tcaci-boot-rouge bottom"></div>
    <div class="tcaci-boot-kicker">★ THE TCACI QUARTERLY · VOL. IV · N° 043 ★</div>
    <div class="tcaci-boot-press">PRESS RUN</div>
    <div class="tcaci-boot-sub">— a practitioner's notebook —</div>
    <div class="tcaci-boot-stack">
      <div class="tcaci-boot-row" style="animation-delay: 0.25s"><span>▸ ink_loaded</span><span class="bar"></span><span class="ok">ok</span></div>
      <div class="tcaci-boot-row" style="animation-delay: 0.55s"><span>▸ plates_set</span><span class="bar"></span><span class="ok">ok</span></div>
      <div class="tcaci-boot-row" style="animation-delay: 0.85s"><span>▸ paper_loaded</span><span class="bar"></span><span class="ok">ok</span></div>
      <div class="tcaci-boot-row" style="animation-delay: 1.15s"><span>▸ rollers_engaged</span><span class="bar"></span><span class="ok">go</span></div>
    </div>
    <div class="tcaci-boot-hint">click or press a key to skip</div>
  `;

  function onKey(e) {
    if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
    if (e.key === ' ') e.preventDefault();          // it would scroll the page behind the cover
    skip();
  }
  function end() {
    overlay.remove();
    removeEventListener('keydown', onKey, true);
  }
  function skip() {
    overlay.style.transition = 'opacity 0.3s ease';
    overlay.style.opacity = '0';
    overlay.style.pointerEvents = 'none';
    removeEventListener('keydown', onKey, true);
    setTimeout(end, 320);
  }
  overlay.addEventListener('click', skip);
  addEventListener('keydown', onKey, true);
  document.body.appendChild(overlay);
  setTimeout(end, 3200);
})();
