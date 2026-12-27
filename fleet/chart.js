// The harbour chart. Every vessel is one pull request and reaches its harbour at the minute it was merged.
// Where a vessel is depends only on the date shown, so the date can be dragged to and fro.
const {PI, sin, cos, min, max, hypot, sqrt, floor, round, atan2, abs, exp} = Math, TAU = 2 * PI;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
const ease = k => k * k * (3 - 2 * k);

/** Two UTC formatters for the date readout and month ticks; scrubbing must not build them per frame. */
export function chartCalendar(start) {
  const day = new Intl.DateTimeFormat("en-GB", {day: "numeric", month: "long", year: "numeric", timeZone: "UTC"});
  const month = new Intl.DateTimeFormat("en-GB", {month: "short", timeZone: "UTC"});
  return {day: min => day.format(start + min * 6e4), month: min => month.format(start + min * 6e4)};
}

/** A repeatable random number from 0 to 1 for a whole number and a salt. */
export function chance(n, salt = 0) {
  let z = Math.imul(n + 1, 0x9e3779b1) ^ Math.imul(salt + 7, 0x85ebca6b);
  z = Math.imul(z ^ z >>> 15, 1 | z); z ^= z + Math.imul(z ^ z >>> 7, 61 | z);
  return ((z ^ z >>> 14) >>> 0) / 2 ** 32;
}

// Harbours from north to south: how far down the coast (0 to 1), and how far the inlet cuts in (share of the width).
const ORDER = [3, 0, 6, 1, 9, 2, 8, 4, 7, 5];
const DAY = 1440;

export function createChart(canvas, fleet, hooks) {
  const g = canvas.getContext("2d");
  const N = fleet.port.length, ends = new Float64Array(N), counts = fleet.ports.map(() => 0);
  const rank = new Int32Array(N), ok = new Uint8Array(N);
  let sum = 0;
  for (let i = 0; i < N; i++) {
    sum += fleet.end[i]; ends[i] = sum; ok[i] = +fleet.ok[i];
    rank[i] = ok[i] ? counts[fleet.port[i]]++ : -1;
  }
  const last = ends[N - 1], SAIL = 6 * DAY;       // a vessel is drawn for the six days before it arrives
  const days = new Uint16Array(floor(last / DAY) + 1);
  for (let i = 0; i < N; i++) if (ok[i]) days[floor(ends[i] / DAY)]++;
  const perPort = fleet.ports.map(() => []);
  for (let i = 0; i < N; i++) if (ok[i]) perPort[fleet.port[i]].push(ends[i]);

  let w = 0, h = 0, small = false, coast = [], ports = [], base = null, towns = null, drawn = [], ratio = 1, ink = {};
  let now = 0, shown = [], picked = -1, hover = -1, clock = 0, quiet = {x: 0, y: 0, w: 0, h: 0}, soundings = [], keys = [], rose;

  // ---- The survey: coast, harbours, lanes ----------------------------------------------------
  const shore = y => {                              // the coast without its inlets, as x for a height from 0 to 1
    const b = small ? .60 : .655, wave = small ? .05 : .06;
    return w * (b + wave * sin(y * 5.1 + .6) + wave * .45 * sin(y * 12.7 + 2) + .008 * sin(y * 37 + 1) + .005 * sin(y * 83));
  };
  function survey() {
    small = w < 720;
    const top = small ? .06 : .075, step = (1 - top * 1.75) / (ORDER.length - 1);
    ports = [];
    ORDER.forEach((id, k) => {
      const v = top + step * k, deep = k % 2 ? (small ? .10 : .085) : (small ? -.012 : .012);
      ports[id] = {id, v, deep, k, y: v * h, x: shore(v) + deep * w};
    });
    coast = [];
    for (let i = 0, n = round(h / 3); i <= n; i++) {
      const v = -.03 + 1.06 * i / n;
      let x = shore(clamp(v, 0, 1));
      for (const p of ports) {                      // inlets and headlands
        const d = (v - p.v) * h, wide = p.deep > .02 ? (small ? 10 : 17) : (small ? 18 : 30);
        x += p.deep * w * exp(-d * d / (2 * wide * wide));
      }
      x += (chance(i, 3) - .5) * (small ? 2.2 : 3.4);
      coast.push([x, v * h]);
    }
    const c = small ? 1.04 : clamp(h / 455, 1.35, 1.95);
    for (const p of ports) {
      const R = c * sqrt(counts[p.id]);
      p.c = c; p.R = R;
      p.tx = min(p.x + R + (small ? 8 : 16), w - R - (small ? 10 : 34)); p.ty = p.y;
    }
    // Towns push each other apart up and down the coast until none overlap.
    // Each needs room below for its name, so the space it claims is a little lower than its dots.
    const room = small ? 8 : 11, air = small ? 4 : 8;
    for (let pass = 0; pass < 240; pass++) {
      for (const a of ports) for (const b of ports) if (a.id < b.id) {
        const dx = b.tx - a.tx, dy = b.ty - a.ty, d = hypot(dx, dy) || 1, gap = a.R + b.R + 2 * room + air - d;
        if (gap > 0) { const x = dx / d * gap * .22, y = dy / d * gap * .3 || .1; a.tx -= x; b.tx += x; a.ty -= y; b.ty += y; }
      }
      for (const p of ports) {                      // dry land only
        p.ty = clamp(p.ty, p.R + 12, h - p.R - 26);
        let dry = 0; for (let k = -8; k <= 8; k++) { const dy = k / 8 * p.R; dry = max(dry, coastAt(p.ty + dy) + sqrt(p.R * p.R - dy * dy)); }
        p.tx = clamp(p.tx, dry + (small ? 4 : 11), w - p.R - (small ? 6 : 22));
      }
    }
    rose = small ? {x: w * .2, y: h * .8, r: 42} : {x: w * .335, y: h * .8, r: clamp(h * .105, 60, 92)};
    if (!small && quiet.words) {                      // on a short screen the compass stays below the words
      const top = quiet.words + 14; rose.r = clamp((h - 12 - top) / 2, 34, rose.r); rose.y = min(max(rose.y, top + rose.r), h - rose.r - 10);
    }
    keys = (small ? [[.43, .455, 7], [.36, .115, 5]] : [[.53, .545, 13], [.49, .93, 8], [.57, .19, 7]]).map(([x, y, r]) => [x * w, y * h, r]);
    sound();
  }
  function sound() {                                // one sounding for each day: how many were merged
    soundings = [];
    const gap = small ? 30 : 46, spots = [];
    for (let y = gap * .7, r = 0; y < h - 50; y += gap * .86, r++) for (let x = gap * .6 + (r % 2) * gap * .5; x < w; x += gap) {
      const id = r * 97 + floor(x / gap), px = x + (chance(id, 1) - .5) * gap * .55, py = y + (chance(id, 2) - .5) * gap * .5;
      const edge = coastAt(py) - px;
      if (edge < (small ? 26 : 44) || px < 22) continue;
      if (px > quiet.x - 12 && px < quiet.x + quiet.w + 12 && py > quiet.y - 12 && py < quiet.y + quiet.h + 12) continue;
      if (hypot(px - rose.x, py - rose.y) < rose.r * 1.5 || keys.some(([x, y, r]) => hypot(px - x, py - y) < r * 3.4)) continue;
      spots.push([px, py, edge + (chance(id, 4) - .5) * gap * 2]);
    }
    spots.sort((a, b) => b[2] - a[2]);              // the year runs from the open sea to the shore
    const n = min(spots.length, days.length);
    for (let d = 0; d < n; d++) {
      const day = round(d * (days.length - 1) / max(1, n - 1)), s = spots[round(d * (spots.length - 1) / max(1, n - 1))];
      soundings.push({x: s[0], y: s[1], day, n: days[day]});
    }
  }
  const coastAt = y => { const i = clamp(round((y / h + .03) / 1.06 * (coast.length - 1)), 0, coast.length - 1); return coast[i][0]; };

  /** Where vessel i is when it has sailed share s of its way. */
  function lane(i) {
    const p = ports[fleet.port[i]], a = chance(i, 11), b = chance(i, 12), side = chance(i, 13);
    let x0, y0;
    if (small) { x0 = side < .7 ? -14 : w * .5 * a; y0 = side < .7 ? h * (.04 + .92 * b) : h + 14; }
    else if (side < .56) { x0 = w * (.04 + .5 * a); y0 = h + 16; }
    else if (side < .72) { x0 = -16; y0 = max(quiet.h + 24, h * .7) + (h - max(quiet.h + 24, h * .7)) * b; }
    else { x0 = max(quiet.x + quiet.w, w * .47) + w * .1 * a; y0 = -16; }
    // The last bend is outside the mouth of the inlet, so that nobody sails over a headland.
    const inlet = p.deep > .02, mouth = inlet ? shore(p.v) - (small ? 4 : 10) : p.x - 2, ax = mouth - (small ? 26 : 84) * (.7 + .5 * a), ay = p.y + (b - .5) * (small ? 8 : 16);
    const fan = (chance(i, 14) - .5) * (small ? 4 : 9);
    // Keep the open sea: the first bend stays low or far out, so lanes spread and then gather.
    if (small) return {x0, y0, x1: x0 + (ax - x0) * .45 + (b - .5) * w * .1, y1: y0 + (ay - y0) * .3, x2: ax, y2: ay + fan, x3: mouth, y3: p.y + fan * .4, x4: p.x - 2, y4: p.y, join: inlet ? .86 : 1};
    const out = max(quiet.x + quiet.w + 20, w * .46) + w * .13 * b;   // beyond the words
    return {x0, y0, x1: max(x0, out), y1: y0 < 0 ? y0 + (ay - y0) * .3 : min(h * 1.02, y0 - (y0 > h ? 0 : 10)), x2: ax, y2: ay + fan, x3: mouth, y3: p.y + fan * .4, x4: p.x - 2, y4: p.y, join: inlet ? .86 : 1};
  }
  const bez = (a, b, c, d, s) => { const r = 1 - s; return r * r * r * a + 3 * r * r * s * b + 3 * r * s * s * c + s * s * s * d; };
  const lanes = [];
  /** A point on a lane: a curve to the mouth of the inlet, then straight in. Islands push it aside. */
  function along(L, k) {
    const s = min(1, k / L.join), t = L.join < 1 ? max(0, k - L.join) / (1 - L.join) : 0;
    let x = bez(L.x0, L.x1, L.x2, L.x3, s), y = bez(L.y0, L.y1, L.y2, L.y3, s);
    if (t) { x += (L.x4 - L.x3) * t; y += (L.y4 - L.y3) * t; }
    for (const [ix, iy, r] of keys) { const dx = x - ix, dy = y - iy, d = hypot(dx, dy) || 1, R = r * 2.1, out = sqrt(d * d + R * R) / d; if (d < R * 6) { const k = 1 - ease(clamp((d / R - 3) / 3)); x = ix + dx * (1 + (out - 1) * k); y = iy + dy * (1 + (out - 1) * k); } }
    return [x, y];
  }
  function where(i, s) {
    const L = lanes[i] ??= lane(i);
    let k = s, fade = min(1, s * 9), turned = 0;
    if (!ok[i]) {                                   // closed without merging: it comes close, turns and leaves
      const near = .56 + .16 * chance(i, 15);
      if (s < .62) k = s / .62 * near;
      else { k = near; turned = (s - .62) / .38; fade = 1 - ease(clamp(turned * 1.5 - .5)); }
    }
    const [x, y] = along(L, k), q = min(1, k + .012), [bx, by] = along(L, q), [cx0, cy0] = along(L, q - .024), a = atan2(by - cy0, bx - cx0);
    if (!turned) return {x, y, a, fade};
    const hand = chance(i, 16) < .5 ? -1 : 1, r = small ? 11 : 20, turn = PI * ease(min(1, turned * 2)), out = max(0, turned - .35) * (small ? 50 : 110);
    const cx = x + r * cos(a + hand * PI / 2), cy = y + r * sin(a + hand * PI / 2), b = a + hand * turn;
    return {x: cx + r * cos(b - hand * PI / 2) + cos(b) * out, y: cy + r * sin(b - hand * PI / 2) + sin(b) * out, a: b, fade};
  }

  // ---- The printed sheet: drawn once for each size and palette ---------------------------------
  const line = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); };
  function sheet() { const c = document.createElement("canvas"); c.width = max(1, round(w * ratio)); c.height = max(1, round(h * ratio)); const q = c.getContext("2d"); q.setTransform(ratio, 0, 0, ratio, 0, 0); return [c, q]; }
  function print() {
    const style = getComputedStyle(canvas);
    for (const n of ["sea", "shoal", "shoal2", "land", "land2", "ink", "soft", "note", "town", "hull"]) ink[n] = style.getPropertyValue("--" + n).trim();
    const [c, q] = sheet(); base = c;
    q.lineJoin = q.lineCap = "round";
    q.fillStyle = ink.sea; q.fillRect(0, 0, w, h);
    const land = () => { line(q, coast); q.lineTo(w + 40, h * 1.04); q.lineTo(w + 40, -h * .04); q.closePath(); };
    const isles = islets();
    // Depth: each band is the coast drawn with a wide pen, deepest first. The engraved waterlines use the same trick.
    const band = (d, colour) => { q.strokeStyle = colour; q.lineWidth = 2 * d; line(q, coast); q.stroke(); for (const i of isles) { line(q, i); q.closePath(); q.stroke(); } };
    const u = small ? .62 : 1;
    band(64 * u, ink.shoal);
    q.setLineDash([1, 4]); q.setLineDash([]);
    band(34 * u + .7, ink.soft); band(34 * u, ink.shoal2);
    for (const [d, a] of [[21, .25], [15.5, .4], [11, .6], [7.2, .8], [4, 1]]) { q.globalAlpha = a; band(d * u + .45, ink.ink); q.globalAlpha = 1; band(d * u - .25, ink.shoal2); }
    // Rhumb lines from the compass.
    q.save();
    q.beginPath(); q.moveTo(-9, -9); coast.forEach(([x, y]) => q.lineTo(x, y)); q.lineTo(-9, h + 9); q.clip();
    q.lineWidth = .6;
    for (let k = 0; k < 32; k++) { q.globalAlpha = k % 4 ? .13 : .3; const a = k * TAU / 32 - PI / 2; q.strokeStyle = k % 4 ? ink.ink : ink.note; q.beginPath(); q.moveTo(rose.x + cos(a) * rose.r * 1.26, rose.y + sin(a) * rose.r * 1.26); q.lineTo(rose.x + cos(a) * 3000, rose.y + sin(a) * 3000); q.stroke(); }
    q.restore();
    // Land, with hachures on the seaward slopes.
    q.fillStyle = ink.land; land(); q.fill();
    for (const i of isles) { line(q, i); q.closePath(); q.fill(); }
    q.strokeStyle = ink.ink; q.lineWidth = small ? 1 : 1.35; line(q, coast); q.stroke();
    for (const i of isles) { line(q, i); q.closePath(); q.stroke(); }
    q.lineWidth = .55; q.globalAlpha = .55; q.beginPath();
    for (let i = 2; i < coast.length - 2; i++) {
      const [x, y] = coast[i], [ax, ay] = coast[i - 2], [bx, by] = coast[i + 2], l = hypot(bx - ax, by - ay), nx = (by - ay) / l, ny = -(bx - ax) / l;
      const len = (small ? 3 : 4.5) + chance(i, 8) * (small ? 3 : 6);
      q.moveTo(x + nx * 2.4, y + ny * 2.4); q.lineTo(x + nx * (2.4 + len), y + ny * (2.4 + len));
    }
    q.stroke(); q.globalAlpha = 1;
    contours(q); compass(q);
    towns = sheet(); drawn = ports.map(() => 0);
    mapNow = null;
  }
  function islets() {
    return keys.map(([x, y, r], k) => Array.from({length: 26}, (_, i) => { const a = i / 26 * TAU, q = r * (.75 + .3 * sin(a * 2 + k) + .28 * chance(i, 30 + k)); return [x + cos(a) * q * 1.35, y + sin(a) * q]; }));
  }
  function contours(q) {                            // low hills behind the towns
    q.save(); line(q, coast); q.lineTo(w + 40, h * 1.04); q.lineTo(w + 40, -h * .04); q.closePath(); q.clip();
    q.strokeStyle = ink.land2; q.lineWidth = .8;
    const hills = small ? [[.96, .25, 60], [.93, .7, 70]] : [[.94, .12, 130], [.97, .5, 170], [.9, .86, 140]];
    hills.forEach(([x, y, r], k) => { for (let n = 1; n < 12; n++) { q.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU, R = r * n / 9 * (1 + .16 * sin(a * 3 + k + n * .12) + .07 * sin(a * 7 - n * .2)); q.lineTo(x * w + cos(a) * R, y * h + sin(a) * R * .8); } q.stroke(); } });
    q.restore();
  }
  function compass(q) {
    const {x, y, r} = rose; q.save(); q.translate(x, y); q.strokeStyle = q.fillStyle = ink.note;
    // A woven ring, as on a banknote, then degrees.
    q.lineWidth = .5; q.globalAlpha = .8;
    for (let j = 0; j < 5; j++) { q.beginPath(); for (let i = 0; i <= 300; i++) { const a = i / 300 * TAU, R = r * (.79 + .085 * sin(15 * a + j * TAU / 5)); q.lineTo(cos(a) * R, sin(a) * R); } q.closePath(); q.stroke(); }
    q.globalAlpha = 1; q.lineWidth = .9;
    for (const R of [r, r * 1.16]) { q.beginPath(); q.arc(0, 0, R, 0, TAU); q.stroke(); }
    q.beginPath();
    for (let d = 0; d < 360; d += small ? 6 : 2) { const a = d * PI / 180, long = d % 30 === 0 ? .15 : d % 10 === 0 ? .1 : .055; q.moveTo(cos(a) * r * 1.16, sin(a) * r * 1.16); q.lineTo(cos(a) * r * (1.16 - long), sin(a) * r * (1.16 - long)); }
    q.stroke();
    q.restore();
  }

  // ---- What changes with the date ----------------------------------------------------------------
  let mapNow = null;
  function build(t) {                               // towns only ever gain dots, unless the date goes back
    const want = ports.map(p => { const L = perPort[p.id]; let a = 0, b = L.length; while (a < b) { const m = a + b >> 1; if (L[m] <= t) a = m + 1; else b = m; } return a; });
    const [c, q] = towns;
    if (want.some((n, id) => n < drawn[id])) { q.clearRect(0, 0, w, h); drawn = want.map(() => 0); }
    q.fillStyle = ink.town;
    for (const p of ports) {
      for (let n = drawn[p.id]; n < want[p.id]; n++) { const [x, y] = plot(p, n); q.beginPath(); q.arc(x, y, p.c * .56, 0, TAU); q.fill(); }
      drawn[p.id] = want[p.id];
    }
    return [c, want];
  }
  const GOLD = PI * (3 - sqrt(5));
  const plot = (p, n) => { const r = p.c * sqrt(n + .5), a = n * GOLD; return [p.tx + r * cos(a), p.ty + r * sin(a)]; };
  const hull = (c, l) => { c.beginPath(); c.moveTo(l, 0); c.quadraticCurveTo(l * .35, l * .42, -l * .85, l * .3); c.lineTo(-l * .85, -l * .3); c.quadraticCurveTo(l * .35, -l * .42, l, 0); c.closePath(); };
  const lengthOf = i => (small ? 2.1 : 3.3) + (small ? .9 : 1.5) * Math.log10(1 + fleet.size[i]);
  const firstAfter = t => { let a = 0, b = N; while (a < b) { const m = a + b >> 1; if (ends[m] <= t) a = m + 1; else b = m; } return a; };
  // A vessel that turned away was closed at the moment it turned, and then needs time to leave.
  const progress = (i, t) => ok[i] ? 1 - (ends[i] - t) / SAIL : .62 + (t - ends[i]) / SAIL * .62;

  function draw(t, dt, moving) {
    now = t; if (moving) clock += dt;
    if (!w) return;
    if (!base) print();
    const [built, want] = build(t);
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.drawImage(base, 0, 0, w, h);
    g.drawImage(built, 0, 0, w, h);
    // Soundings appear as their day passes.
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = `italic ${small ? 10 : 12.5}px Newsreader, Georgia, serif`; g.fillStyle = ink.soft2 ??= getComputedStyle(canvas).getPropertyValue("--sounding").trim();
    for (const s of soundings) { const k = clamp((t / DAY - s.day - 1) / 2); if (k && s.n) { g.globalAlpha = k; g.fillText(s.n, s.x, s.y); } }
    g.globalAlpha = 1;
    needle(t);
    // A light swell along the shore.
    g.strokeStyle = ink.ink; g.lineWidth = .5; g.globalAlpha = .35; g.beginPath();
    for (let k = 0; k < (small ? 26 : 70); k++) {
      const y = chance(k, 40) * h, off = (small ? 34 : 62) + chance(k, 41) * w * .4, x = coastAt(y) - off + 5 * sin(clock * .5 + k), l = 5 + 8 * chance(k, 42);
      if (x > quiet.x && x < quiet.x + quiet.w && y > quiet.y && y < quiet.y + quiet.h) continue;
      g.moveTo(x - l, y); g.quadraticCurveTo(x - l / 2, y - 2.4 - sin(clock + k), x, y); g.quadraticCurveTo(x + l / 2, y + 2.4 + sin(clock + k), x + l, y);
    }
    g.stroke(); g.globalAlpha = 1;
    // New arrivals ring out from their dot in the town.
    g.strokeStyle = ink.note; g.lineWidth = .9;
    const fresh = firstAfter(t);
    for (let i = fresh - 1; i >= 0 && ends[i] > t - 1.6 * DAY; i--) if (ok[i]) { const p = ports[fleet.port[i]], [x, y] = plot(p, rank[i]), k = (t - ends[i]) / (1.6 * DAY); g.globalAlpha = .8 * (1 - k); g.beginPath(); g.arc(x, y, 1.5 + 8 * k, 0, TAU); g.stroke(); }
    // Vessels.
    shown = [];
    const from = firstAfter(t - SAIL * .65), to = firstAfter(t + SAIL);
    for (let i = from; i < to; i++) {
      const s = progress(i, t); if (s <= 0 || s >= 1) continue;
      const v = where(i, s), l = lengthOf(i); v.i = i; v.l = l; shown.push(v);
      const bob = moving ? .05 * sin(clock * 2 + i) : 0;
      g.globalAlpha = v.fade; g.save(); g.translate(v.x, v.y); g.rotate(v.a + bob);
      g.strokeStyle = ok[i] ? ink.ink : ink.note; g.lineWidth = .55;
      g.globalAlpha = v.fade * .5; g.beginPath(); g.moveTo(-l, l * .3); g.lineTo(-l * 3.4, l * .95); g.moveTo(-l, -l * .3); g.lineTo(-l * 3.4, -l * .95); g.stroke(); g.globalAlpha = v.fade;
      hull(g, l); g.fillStyle = ok[i] ? ink.hull : ink.sea; g.fill(); if (!ok[i]) { g.lineWidth = 1.1; g.stroke(); }
      g.restore();
    }
    g.globalAlpha = 1;
    const mark = picked >= 0 ? picked : hover;
    if (mark >= 0) {
      const v = shown.find(v => v.i === mark);
      if (v) {
        const R = v.l + 9; g.strokeStyle = ink.note; g.lineWidth = 1.6; g.beginPath(); g.arc(v.x, v.y, R, 0, TAU); g.stroke();
        const L = lanes[mark]; g.setLineDash([2, 5]); g.lineWidth = 1.1; g.beginPath();
        for (let k = 0; k <= 60; k++) g.lineTo(...along(L, k / 60));
        g.stroke(); g.setLineDash([]);
        hooks.mark({i: mark, x: v.x, y: v.y, r: R, pinned: picked >= 0});
      } else { picked = hover = -1; hooks.mark(null); }
    }
    hooks.counts(want);
  }
  /** The compass needle turns to the harbours with the most arrivals in the last days. */
  function needle(t) {
    let x = 0, y = -.001;
    for (let i = firstAfter(t) - 1; i >= 0 && ends[i] > t - 12 * DAY; i--) if (ok[i]) { const p = ports[fleet.port[i]], a = atan2(p.y - rose.y, p.x - rose.x), k = exp((ends[i] - t) / (4 * DAY)); x += cos(a) * k; y += sin(a) * k; }
    const a = atan2(y, x), r = rose.r;
    g.save(); g.translate(rose.x, rose.y); g.rotate(a);
    for (const [len, wide, colour] of [[.66, .1, ink.note], [-.46, .08, ink.sea]]) { g.beginPath(); g.moveTo(r * len, 0); g.lineTo(0, r * wide); g.lineTo(0, -r * wide); g.closePath(); g.fillStyle = colour; g.fill(); g.strokeStyle = ink.note; g.lineWidth = .9; g.stroke(); }
    g.beginPath(); g.arc(0, 0, r * .05, 0, TAU); g.fillStyle = ink.sea; g.fill(); g.stroke(); g.restore();
  }

  return {
    last, days, ends, get ports() { return ports; }, get picked() { return picked; }, get size() { return {w, h, small}; },
    /** Fit the canvas. `calm` is the box of words that the drawing keeps clear of. */
    fit(calm) {
      const nw = canvas.clientWidth, nh = canvas.clientHeight;
      if (!nw || !nh) return;
      w = nw; h = nh; ratio = min(2, devicePixelRatio || 1, sqrt(3.2e6 / (w * h)));
      canvas.width = round(w * ratio); canvas.height = round(h * ratio);
      quiet = calm || {x: 0, y: 0, w: 0, h: 0}; lanes.length = 0; survey(); base = null;
    },
    recolour() { base = null; ink = {}; },
    draw,
    /** The vessel nearest to a point, or -1. */
    near(x, y, reach = 24) { let best = -1, d = reach; for (const v of shown) { if (v.fade < .5) continue; const q = hypot(v.x - x, v.y - y) - v.l; if (q < d) { d = q; best = v.i; } } return best; },
    hover(i) { hover = i; if (i < 0 && picked < 0) hooks.mark(null); },
    pick(i) { picked = i; if (i < 0) hooks.mark(null); },
    /** Any vessel in open water, for people who do not point. */
    any(fit = () => true) { const L = shown.filter(v => fit(v.i) && v.fade > .9 && v.x > 10 && v.y > 10 && v.x < w - 10 && v.y < h - 60 && v.x < coastAt(v.y) - 30 && v.i !== picked); return L.length ? L[floor(Math.random() * L.length)].i : -1; },
    info: i => ({port: fleet.port[i], end: ends[i], size: fleet.size[i], ok: !!ok[i]})
  };
}
