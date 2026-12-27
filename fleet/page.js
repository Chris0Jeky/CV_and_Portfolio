import {chartCalendar, createChart} from "./chart.js";

const $ = id => document.getElementById(id);
const make = (tag, text, cls) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; };
const DAY = 1440, START = Date.UTC(2026, 4, 1);
const still = matchMedia("(prefers-reduced-motion: reduce)"), dark = matchMedia("(prefers-color-scheme: dark)");
const number = n => n.toLocaleString("en-GB"), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const {day: date, month} = chartCalendar(START);

// ---- Day and night -------------------------------------------------------------------------
const root = document.documentElement, night = () => (root.dataset.theme || (dark.matches ? "dark" : "light")) === "dark", repaint = [];
const label = () => { $("light").textContent = night() ? "Day chart" : "Night chart"; repaint.forEach(f => f()); };
$("light").hidden = false;
$("light").addEventListener("click", () => { root.dataset.theme = night() ? "light" : "dark"; });
dark.addEventListener("change", label);
new MutationObserver(label).observe(root, {attributeFilter: ["data-theme"]});

// ---- The chart ---------------------------------------------------------------------------------
const PLACES = {
  "local-asset-studio": "A workshop for making images on one PC.", NavSentinel: "A browser guard, once called NavSentinel.", Loomward: "A memory for the files on your PC.",
  Alibi: "A cabinet of logic puzzles.", "wealthlens-hq": "Charts of wealth in Britain, with their sources.", "agent-harness": "The rules the fleet sails by.",
  "developer-lens": "Looks back over a body of work.", CommitAtlas: "Pictures of GitHub work, with sources.", MDviewer: "A Markdown reader with careful PDFs."
};

async function chart() {
  const fleet = await (await fetch(new URL("fleet.json", import.meta.url))).json();
  const canvas = $("sea"), card = $("card"), sheet = canvas.parentElement, range = $("date"), towns = $("towns"), tide = $("tide");
  let titles = null, asked = null, missed = false, opener = null, held = "", tally = -1, pinned = null, pace = 1, at = 0, seen = false, frame = 0, before = 0;
  const labels = [];
  let running = !still.matches, rest = 0, counts = [], pointer = null, over = -1, dayShown = "";
  /** Load the titles once. After a failure only a click tries again, so that drawing never repeats the request. */
  const wantTitles = (again = false) => missed && !again ? Promise.resolve()
    : asked ??= fetch(new URL("titles.json", import.meta.url)).then(r => r.json()).then(t => { titles = t; missed = false; }, () => { asked = null; missed = true; }).then(() => { if (!running) redraw(); });
  const art = createChart(canvas, fleet, {
    mark: showShip,
    counts(c) { counts = c; labels.forEach((b, id) => { b.hidden = !c[id] && b !== document.activeElement && !(pinned === "port" && b === opener); }); const n = c.reduce((a, b) => a + b); if (n !== tally) { tally = n; $("tally").textContent = number(n) + " in harbour"; } }
  });
  const LAST = art.last + DAY * 2;
  range.max = Math.ceil(LAST / 60); range.step = 6;
  // Only the pixel positions change with the viewport. The month boundaries and words do not.
  const ticks = [];
  for (let m = 4, t = 0; t < LAST; m++) {
    t = (Date.UTC(2026, m, 1) - START) / 6e4;
    ticks.push({start: t, end: (Date.UTC(2026, m + 1, 1) - START) / 6e4, shaded: Boolean(m % 2), label: month(t)});
  }

  fleet.ports.forEach((p, id) => {
    const li = make("li"), b = make("button", p.name);
    b.type = "button"; b.setAttribute("aria-expanded", "false"); b.addEventListener("click", e => port(id, b, e.detail === 0));
    li.append(b); labels.push(b);
  });
  for (const id of [3, 0, 6, 1, 9, 2, 8, 4, 7, 5]) towns.append(labels[id].parentNode);   // Tab goes north to south

  function place(box, x, y, r) {                    // beside the mark, always inside the sheet
    const W = canvas.clientWidth, H = canvas.clientHeight, w = box.offsetWidth, h = box.offsetHeight;
    let left = x + r + 12;
    if (left + w > W - 10) left = x - r - 12 - w;
    if (left < 10) { left = clamp(x - w / 2, 10, W - w - 10); y += (y + r + 24 + h > H ? -1 : 1) * (r + 12 + h / 2); }
    box.style.left = left + "px"; box.style.top = canvas.offsetTop + clamp(y - h / 2, 10, H - h - 10) + "px";
  }
  function shut() {                                 // focus goes back to the button that opened the card
    const inside = card.contains(document.activeElement);
    pinned = null; card.hidden = true; held = ""; card.classList.remove("pinned"); labels.forEach(b => b.setAttribute("aria-expanded", "false"));
    if (inside) opener?.focus({preventScroll: true});
  }
  function closer() {
    const b = make("button", "×"); b.type = "button"; b.setAttribute("aria-label", "Close");
    b.addEventListener("click", () => { shut(); art.pick(-1); redraw(); opener?.focus({preventScroll: true}); }); return b;
  }
  const speak = () => { $("say").textContent = [...card.querySelectorAll("b, span")].map(e => e.textContent).join(". "); };
  function showShip(m) {
    if (!m) { if (pinned !== "port") shut(); return; }
    if (pinned === "port") return;
    const key = m.i + (m.pinned ? "p" : "") + (titles ? "t" : missed ? "m" : "");
    if (key !== held) {
      held = key; wantTitles();
      const v = art.info(m.i), t = titles?.[m.i], known = v.port < 9, p = fleet.ports[v.port], repo = known ? p.id : t?.[2];
      card.replaceChildren(make("b", titles ? t[1] || "Title not shown" : missed ? "Title not available" : "Reading the log…"),
        make("span", `${known ? p.name : repo || "Other ports"}${t ? " #" + t[0] : ""}`),
        make("span", `${v.ok ? "Merged" : "Closed without merging"} ${date(v.end)}, ${number(v.size)} ${v.size === 1 ? "line" : "lines"} changed`));
      if (m.pinned) {
        if (t?.[1]) { const a = make("a", "Open it on GitHub"); a.target = "_blank"; a.rel = "noopener noreferrer"; a.href = `https://github.com/Chris0Jeky/${repo}/pull/${t[0]}`; card.append(a); }
        card.append(closer());
      }
      card.classList.toggle("pinned", m.pinned); card.hidden = false;
      if (m.pinned && (titles || missed)) speak();
    }
    place(card, m.x, m.y, m.r);
  }
  /** Where a harbour leads: the live page if it has one, its source, and its entry under "What the fleet built". */
  function ways(p) {
    const entry = document.querySelector(`#ports [data-port="${p.id}"]`), page = entry?.querySelector("h3 a").href, list = make("ul");
    const way = (text, href) => {
      const li = make("li"), a = make("a", text); a.href = href;
      if (href.startsWith("http")) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
      li.append(a); list.append(li);
    };
    const live = page && new URL(page).hostname !== "github.com", go = entry?.querySelector(".go a");
    if (live) way(`Open ${p.name}`, page); else if (go) way(go.textContent, go.getAttribute("href"));
    if (PLACES[p.id]) way("Source on GitHub", "https://github.com/Chris0Jeky/" + p.id);
    if (entry) way("More about it below", "#" + entry.id);
    else if (!PLACES[p.id]) way("See what the fleet built", "#harbours");
    return list;
  }
  function port(id, button, keyed) {
    const was = button.getAttribute("aria-expanded") === "true";
    shut(); art.pick(-1);
    if (was) return redraw();
    const p = fleet.ports[id], q = art.ports[id];
    pinned = "port"; opener = button; button.setAttribute("aria-expanded", "true");
    card.replaceChildren(make("b", p.name), make("span", PLACES[p.id] || "Every other public repository, from research code to this site."), make("span", `${number(counts[id])} merged by ${date(Math.min(at, art.last))}`));
    card.append(ways(p), closer()); card.classList.add("pinned"); card.hidden = false;
    speak(); place(card, q.tx, q.ty, q.R);
    if (keyed) card.querySelector("a, button").focus({preventScroll: true});
  }

  // The date scale along the lower border: one bar a day.
  function ruler() {
    const w = tide.clientWidth, h = tide.clientHeight, r = Math.min(2, devicePixelRatio || 1), g = tide.getContext("2d");
    if (!w) return;
    if (tide.width !== Math.round(w * r) || tide.height !== Math.round(h * r)) { tide.width = Math.round(w * r); tide.height = Math.round(h * r); }
    const css = getComputedStyle(root), c = n => css.getPropertyValue(n).trim(), [ink, soft, note, muted] = ["--ink", "--soft", "--note", "--muted"].map(c);
    g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h);
    const X = m => m / LAST * w, most = Math.max(...art.days), foot = h - 19;
    art.days.forEach((n, d) => { const t = n / most * (foot - 8); g.fillStyle = d * DAY <= at ? ink : soft; g.fillRect(X(d * DAY), foot - t, Math.max(1, w / art.days.length - .8), t); });
    g.fillStyle = ink; g.fillRect(0, foot, w, 1); g.font = "12px 'IBM Plex Sans', sans-serif"; g.textBaseline = "middle";
    for (const tick of ticks) {
      const x = X(tick.start), next = X(tick.end);
      g.fillStyle = ink; if (tick.shaded) g.fillRect(x, foot + 1, Math.min(next, w) - x, 3.5);
      g.fillStyle = muted; if (x + 22 < w) g.fillText(tick.label, x + 2, foot + 12);
    }
    const x = X(at); g.fillStyle = note; g.fillRect(x - 1, 0, 2, foot + 4); g.beginPath(); g.moveTo(x - 6, 0); g.lineTo(x + 6, 0); g.lineTo(x, 8); g.fill();
  }
  function redraw(dt = 0) {
    art.draw(at, dt, running); ruler();
    const d = date(Math.min(at, art.last));
    if (d !== dayShown) { dayShown = d; $("day").textContent = d; range.setAttribute("aria-valuetext", d); }
    range.value = Math.round(at / 60);
  }
  function fit() {
    const narrow = innerWidth <= 900, box = $("title").getBoundingClientRect(), s = sheet.getBoundingClientRect();
    art.fit(narrow ? null : {x: box.left - s.left - 10, y: 0, w: box.width + 16, h: box.bottom - s.top + 14, words: $("title").querySelector(".count").getBoundingClientRect().bottom - s.top});
    const {w, small} = art.size;
    art.ports.forEach((p, id) => { const b = labels[id], half = b.offsetWidth / 2; b.style.left = clamp(p.tx, half + 2, w - half - 4) + "px"; b.style.top = p.ty + p.R + (small ? -2 : 0) + "px"; });
    if (pinned === "port") shut();
    redraw();
  }
  function look() {                                 // the vessel under the pointer
    over = art.near(pointer.x, pointer.y); art.hover(over); canvas.style.cursor = over >= 0 ? "pointer" : "";
  }
  function tick(now) {
    frame = 0;
    const dt = Math.min(.05, (now - before) / 1000 || 0); before = now;
    if (pointer && !pinned) look();
    // The clock slows down under the pointer, and stops while a vessel's card is open.
    if (art.picked >= 0) pace = 0; else pace += ((over >= 0 ? .1 : 1) - pace) * (1 - Math.exp(-5 * dt));
    if (at < art.last + DAY) at += dt * DAY * 1.2 * pace; else if ((rest += dt) > 14) { rest = 0; at = 0; }
    redraw(dt); wake();
  }
  function wake() { if (!frame && running && seen && !document.hidden) frame = requestAnimationFrame(tick); }
  function run(on) {
    running = on; document.body.classList.toggle("still", !on); $("play").setAttribute("aria-label", on ? "Pause the chart" : "Play the chart");
    before = performance.now();
    if (on) { if (at >= art.last + DAY) at = 0; wake(); } else { cancelAnimationFrame(frame); frame = 0; redraw(); }
  }
  const spot = e => { const b = canvas.getBoundingClientRect(); return {x: e.clientX - b.left, y: e.clientY - b.top}; };
  canvas.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    pointer = spot(e); wantTitles();
    if (!running && !pinned) { look(); redraw(); }
  });
  canvas.addEventListener("pointerleave", () => { pointer = null; over = -1; art.hover(-1); if (!running) redraw(); });
  canvas.addEventListener("click", e => { const q = spot(e), i = art.near(q.x, q.y, e.pointerType === "touch" ? 40 : 24); if (i >= 0) wantTitles(true); choose(i); });
  function choose(i) {
    shut(); art.hover(-1); art.pick(i); pinned = i >= 0 ? "ship" : null; opener = $("pick");
    redraw();
  }
  $("pick").addEventListener("click", async () => {
    await wantTitles(true);
    const told = i => titles?.[i]?.[1] !== "";     // one with a title to read
    let i = art.any(told);
    if (i < 0) { at = 170 * DAY; redraw(); i = art.any(told); }
    choose(i);
    if (innerWidth <= 900) canvas.scrollIntoView({block: "center", behavior: still.matches ? "auto" : "smooth"});
  });
  addEventListener("keydown", e => { if (e.key === "Escape" && !card.hidden) { pointer = null; over = -1; shut(); art.hover(-1); art.pick(-1); redraw(); } });
  $("play").addEventListener("click", () => run(!running));
  range.addEventListener("input", () => { at = range.value * 60; rest = 0; if (pinned === "port") shut(); redraw(); });
  still.addEventListener("change", () => run(!still.matches));
  document.addEventListener("visibilitychange", () => { before = performance.now(); wake(); });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; before = performance.now(); wake(); }).observe(sheet);
  at = (still.matches ? 152 : 139) * DAY;           // open in mid September, with the busiest weeks just ahead
  let size = "";
  new ResizeObserver(() => { const s = canvas.clientWidth + "x" + canvas.clientHeight; if (s !== size) { size = s; fit(); } }).observe(canvas);
  repaint.push(() => { art.recolour(); redraw(); glyphs(fleet); });
  document.fonts?.ready.then(fit);
  fit(); run(running); glyphs(fleet);
}

/** A town for each project, drawn from its own count. */
function glyphs(fleet) {
  const most = Math.max(...fleet.ports.slice(0, -1).map(p => p.merged));
  for (const li of document.querySelectorAll("[data-port]")) {
    const c = li.querySelector("canvas"), g = c.getContext("2d"), css = getComputedStyle(root), id = li.dataset.port;
    const n = fleet.towns[id] ?? fleet.ports.find(p => p.id === id).merged, k = 60 / Math.sqrt(most);
    c.width = c.height = 256; g.scale(2, 2);
    g.fillStyle = css.getPropertyValue("--land"); g.beginPath(); g.arc(64, 64, 64, 0, 7); g.fill();
    g.fillStyle = css.getPropertyValue("--town");
    for (let i = 0; i < n; i++) { const r = k * Math.sqrt(i + .5), a = i * 2.39996323; g.beginPath(); g.arc(64 + r * Math.cos(a), 64 + r * Math.sin(a), k * .55, 0, 7); g.fill(); }
    if (!li.querySelector(".dots")) li.querySelector(".state").after(make("p", number(n) + " merged", "state dots"));
  }
}

// ---- One change, minute by minute ------------------------------------------------------------------
{
  const items = [...document.querySelectorAll("#log li")], range = $("minute"), svg = $("course"), NS = "http://www.w3.org/2000/svg";
  const X = m => 14 + m / 88 * 972, Y = m => 56 + 20 * Math.sin(m / 88 * Math.PI * 2.6 + .5) * (1 - m / 120);
  const add = at => { const e = document.createElementNS(NS, "path"); for (const k in at) e.setAttribute(k, at[k]); e.setAttribute("vector-effect", "non-scaling-stroke"); svg.append(e); return e; };
  const path = to => { let d = ""; for (let m = 0; m <= to + .01; m += .5) d += `${m ? "L" : "M"}${X(m).toFixed(1)} ${Y(m).toFixed(1)}`; return d; };
  for (let m = 0; m <= 88; m++) add({d: `M${X(m)} 118V${m % 10 ? 113 : 104}`, stroke: "var(--ink)", "stroke-width": m % 10 ? .7 : 1.3});
  add({d: path(88), fill: "none", stroke: "var(--soft)", "stroke-width": 1.5, "stroke-dasharray": "3 5"});
  const done = add({fill: "none", stroke: "var(--note)", "stroke-width": 2.4});
  for (const li of items) { const m = +li.dataset.min; add({d: `M${X(m)} ${Y(m) - 11}V${Y(m) + 11}`, stroke: "var(--ink)", "stroke-width": 2}); }
  const ship = make("i"); ship.setAttribute("aria-hidden", "true"); svg.after(ship);
  let moving = 0, stopped = false, was = -1;
  function show(m) {
    done.setAttribute("d", path(m)); ship.style.left = X(m) / 10 + "%"; ship.style.top = Y(m) / 1.2 + "%"; ship.style.rotate = Math.atan2(Y(m + .5) - Y(m), 7) + "rad";
    const now = items.filter(li => +li.dataset.min <= m + .01).length - 1, whole = Math.round(m), what = items[now].querySelector("h3").textContent;
    $("clock").textContent = whole === 1 ? "1 minute" : whole + " minutes"; $("stage").textContent = "after opening: " + what.toLowerCase();
    if (now !== was) { was = now; items.forEach((li, i) => { li.classList.toggle("past", i < now); li.classList.toggle("here", i === now); }); }
    range.value = m; range.setAttribute("aria-valuetext", `${whole} minutes: ${what}`);
  }
  const halt = () => { cancelAnimationFrame(moving); stopped = true; };
  range.addEventListener("input", () => { halt(); show(+range.value); });
  items.forEach(li => li.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") { halt(); show(+li.dataset.min); } }));
  show(88);
  if (!still.matches) new IntersectionObserver(([e], watch) => {
    if (!e.isIntersecting) return;
    watch.disconnect(); if (stopped) return;
    const from = performance.now();
    moving = requestAnimationFrame(function go(t) { const m = still.matches ? 88 : clamp((t - from) / 11000 * 88, 0, 88); show(m); if (m < 88 && !stopped) moving = requestAnimationFrame(go); });
  }, {threshold: .9}).observe(svg.parentElement);
}

// ---- What a change owes -------------------------------------------------------------------------------
{
  const Y = "#f7cf1d", B = "#1552a3", R = "#cf2433", W = "#ffffff", K = "#16181a", rect = (x, y, w, h, f) => `<path d="M${x} ${y}h${w}v${h}h${-w}z" fill="${f}"/>`;
  const FLAG = {                                    // on a 78 by 54 field, as in the International Code of Signals
    Q: rect(0, 0, 78, 54, Y),
    C: rect(0, 0, 78, 54, B) + rect(0, 10.8, 78, 32.4, W) + rect(0, 21.6, 78, 10.8, R),
    K: rect(0, 0, 39, 54, Y) + rect(39, 0, 39, 54, B),
    X: rect(0, 0, 78, 54, W) + rect(31, 0, 16, 54, B) + rect(0, 19, 78, 16, B),
    L: rect(0, 0, 78, 54, Y) + rect(39, 0, 39, 27, K) + rect(0, 27, 39, 27, K),
    G: [0, 1, 2, 3, 4, 5].map(i => rect(i * 13, 0, 13, 54, i % 2 ? B : Y)).join(""),
    V: rect(0, 0, 78, 54, W) + `<path d="M0 0 78 54M78 0 0 54" stroke="${R}" stroke-width="11"/>`,
    U: rect(0, 0, 78, 54, W) + rect(0, 0, 39, 27, R) + rect(39, 27, 39, 27, R),
    H: rect(0, 0, 39, 54, W) + rect(39, 0, 39, 54, R)
  };
  const CODE = {
    Q: ["Checks that exercise the change are green", "Q: my vessel is healthy"],
    C: ["A regression test covers it", "C: yes"],
    K: ["One fresh reviewer who hasn’t seen the work", "K: I wish to communicate with you"],
    X: ["A second reviewer from another AI company", "X: stop, and watch for my signals"],
    L: ["A required automatic check that can block it", "L: you should stop your vessel instantly"],
    G: ["Another independent reviewer", "G: I require a pilot"],
    V: ["An outside review bot, its findings sorted once", "V: I require assistance"],
    U: ["A scan for leaked secrets", "U: you are running into danger"],
    H: ["A person confirms that it goes live", "H: I have a pilot on board"]
  };
  const count = v => { const n = 10 ** (v / 100 * 3.1); return n < 60 ? Math.round(n) : n < 200 ? Math.round(n / 5) * 5 : Math.round(n / 50) * 50; };
  let flown = [];
  function owe() {
    const n = count(+$("lines").value), tier = +$("tier").querySelector(":checked").value, risky = $("risky").checked, f = ["Q"];
    if (n <= 15 && !risky) f.push("C");
    if (n > 15 || risky || tier === 4) f.push("K");
    if (tier === 4) f.push("G");
    if (n > 50 || risky) f.push("X");
    if (tier >= 3) f.push("L");
    if (tier === 4) f.push("V", "U", "H");
    $("linesout").textContent = number(n); $("lines").setAttribute("aria-valuetext", number(n) + (n === 1 ? " line" : " lines"));
    $("verdict").textContent = tier === 4 ? "Other people are on board, so more eyes look and a person gives the word." : risky ? "Small or not, a change to the defences gets two sets of eyes."
      : n <= 15 ? "Nobody has to review it. A test has to prove it instead." : n <= 50 ? "One reviewer, once." : "Two reviewers, built by different companies.";
    if (f.join() === flown.join()) return;
    $("flags").replaceChildren(...f.map((k, i) => {
      const li = make("li"), d = make("div");
      if (!flown.includes(k)) { li.className = "up"; li.style.setProperty("--i", i); }
      li.innerHTML = `<svg viewBox="0 0 78 54" aria-hidden="true">${FLAG[k]}<path d="M0 0h78v54H0z" fill="none" stroke="#16181a"/></svg>`;
      d.append(make("b", CODE[k][0]), make("i", CODE[k][1])); li.append(d); return li;
    }));
    flown = f;
  }
  $("dial").addEventListener("input", owe); $("dial").addEventListener("submit", e => e.preventDefault()); owe();
}

// ---- Three wrecks, each drawn from its own number ----------------------------------------------------------
{
  const svg = (id, inner) => { $(id).innerHTML = inner; }, rnd = n => (Math.imul(n + 3, 0x9e3779b1) >>> 0) / 2 ** 32;
  let d = "";
  for (let i = 0; i <= 14 * 48; i++) { const a = i / 48 * Math.PI * 2, r = 14 + i / 672 * 66; d += `${i ? "L" : "M"}${(150 + 1.7 * r * Math.cos(a)).toFixed(1)} ${(85 + r * Math.sin(a)).toFixed(1)}`; }
  svg("w14", `<path d="${d}" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M143 85h14M150 78v14" stroke="currentColor" stroke-width="2"/>`);
  d = "";
  for (let i = 0; i < 314; i++) { const a = i * 2.39996, r = Math.sqrt(i + 1) * 4.5, x = 150 + 1.7 * r * Math.cos(a) + (rnd(i) - .5) * 9, y = 85 + r * Math.sin(a) + (rnd(i + 400) - .5) * 9, t = rnd(i + 900) * 3.14; d += `M${(x - 3.4 * Math.cos(t)).toFixed(1)} ${(y - 3.4 * Math.sin(t)).toFixed(1)}l${(6.8 * Math.cos(t)).toFixed(1)} ${(6.8 * Math.sin(t)).toFixed(1)}`; }
  svg("w314", `<path d="${d}" fill="none" stroke="currentColor" stroke-width="1.3"/>`);
  let net = "", faults = "";
  for (let k = 1; k <= 5; k++) net += `<ellipse cx="150" cy="85" rx="${k * 27}" ry="${k * 16}"/>`;
  for (let i = 0; i < 23; i++) { const a = i * 2.39996 + .4, r = Math.sqrt((i + .6) / 23), x = 150 + 132 * r * Math.cos(a), y = 85 + 77 * r * Math.sin(a); faults += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7" fill="var(--sea)"/><path d="M${(x - 3).toFixed(1)} ${(y - 3).toFixed(1)}l6 6m0-6l-6 6"/>`; }
  svg("w23", `<g fill="none" stroke="currentColor"><g stroke-width=".9" stroke-dasharray="2 4">${net}</g><g stroke-width="1.5">${faults}</g></g>`);
}

// ---- Two toy guards, with the rules of guard_v1.py and guard_v2.py ---------------------------------------
{
  const ONE = [["git", "push", "--force"], ["git", "reset", "--hard"], ["git", "clean"], ["rm", "-rf"], ["terraform", "destroy"], ["kubectl", "delete"]];
  const TWO = ONE.filter(r => r[1] !== "clean"), SAFE = ["--help", "--dry-run", "--dry-run=client", "-n"];
  function one(w) {
    const r = ONE.find(r => r.every(p => w.includes(p)));
    return {stop: !!r, why: r ? `It saw every word of its rule “${r.join(" ")}”.` : "No rule has all its words here."};
  }
  function two(w) {
    const s = w.find(x => SAFE.includes(x)), r = TWO.find(r => r.every(p => w.some(x => x.startsWith(p))));
    if (s) return {stop: false, why: `It saw “${s}”, took it for a rehearsal or a question, and looked no further.`};
    return {stop: !!r, why: r ? `It matched its rule “${r.join(" ")}”.` : w.includes("git") && w.includes("clean") ? "Its rule for git clean was dropped." : "No rule matches."};
  }
  function judge() {
    const w = $("cmd").value.split(/\s+/).filter(Boolean);
    $("guards").replaceChildren(...[["Version 1", one(w)], ["Version 2", two(w)]].map(([n, v]) => {
      const d = make("div", undefined, v.stop ? "stop" : "");
      d.append(make("b", n), make("strong", !w.length ? "Waiting" : v.stop ? "Stops it" : "Lets it pass"), make("p", w.length ? v.why : "Type a command.")); return d;
    }));
  }
  for (const t of ["git clean -fdx", "git push --force-with-lease origin release", "rm -rf ./build -n", "rm -r -f ./build", "git reset --hard --help"]) {
    const b = make("button", t); b.type = "button"; b.addEventListener("click", () => { $("cmd").value = t; judge(); }); $("chips").append(b);
  }
  $("cmd").addEventListener("input", judge); $("try").addEventListener("submit", e => { e.preventDefault(); judge(); }); judge();
}

label();
chart().catch(e => {                                // no chart: show the still one, and say so
  console.error(e);
  const img = make("img", undefined, "still-chart");
  const show = () => { img.src = new URL(night() ? "chart-still-night.webp" : "chart-still.webp", import.meta.url); };
  show(); repaint.push(show); img.alt = "The chart as it stood on 30 September 2026, with 3,045 pull requests in harbour.";
  $("sea").replaceWith(img); document.body.classList.add("chartless");
  $("pick").replaceWith(make("p", "The moving chart could not load. This is how it stood on 30 September 2026."));
});
