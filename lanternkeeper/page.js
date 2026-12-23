// A dark wood, a lantern to carry, and six lamps to light. All sizes are in picture units, 1200 by 628.
import { LAMPS, START, WORLD, aim, hint, step, reach } from "./walk.js";

const $ = id => document.getElementById(id), canvas = $("wood"), g = canvas.getContext("2d"), dark = document.createElement("canvas"), d = dark.getContext("2d");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const KEYS = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]};
const picture = src => { const i = new Image(); i.src = src; return i.decode().then(() => i); };
let wood, lantern, at, target, lit, dawn, facing = 0, W = 0, H = 0, zoom = 1, cam = {x: 0, y: 0}, last = 0, frame = 0, seen = true;
const held = new Set();

function restart() { at = {...START}; target = null; lit = LAMPS.map(() => 0); dawn = 0; tell(); }
function tell() {
  const n = lit.filter(Boolean).length;
  $("tally").textContent = n === LAMPS.length ? "All six are lit" : n ? `${n} of ${LAMPS.length} lit` : "None lit yet";
  $("again").hidden = n < LAMPS.length;
  document.documentElement.classList.toggle("lit", n === LAMPS.length);
}
function fit() {
  const r = Math.min(2, devicePixelRatio || 1); W = canvas.clientWidth; H = canvas.clientHeight;
  canvas.width = W * r; canvas.height = H * r; dark.width = Math.ceil(W / 2); dark.height = Math.ceil(H / 2);
  zoom = Math.max(W / WORLD.w, H / WORLD.h); g.setTransform(r, 0, 0, r, 0, 0);
  look(1); wake();
}
/** Follow the lantern without ever showing past the edge of the picture. */
function look(share) {
  const w = W / zoom, h = H / zoom, to = (p, size, all) => Math.max(0, Math.min(all - size, p - size / 2));
  cam.x += (to(at.x, w, WORLD.w) - cam.x) * share; cam.y += (to(at.y, h, WORLD.h) - cam.y) * share;
}
const X = x => (x - cam.x) * zoom, Y = y => (y - cam.y) * zoom;

function glow(x, y, radius, strength) {
  const s = d.createRadialGradient(x / 2, y / 2, 0, x / 2, y / 2, radius / 2);
  s.addColorStop(0, `rgba(0,0,0,${strength})`); s.addColorStop(.45, `rgba(0,0,0,${strength * .7})`); s.addColorStop(1, "rgba(0,0,0,0)");
  d.fillStyle = s; d.fillRect((x - radius) / 2, (y - radius) / 2, radius, radius);
}
function lamp(x, y, size, side, phase, alpha) {
  const n = side * 4 + phase; // lantern.png holds eight sides of four frames, eight frames to a row
  g.globalAlpha = alpha; g.imageSmoothingEnabled = false;
  g.drawImage(lantern, 2 + 68 * (n % 8), 2 + 68 * Math.floor(n / 8), 64, 64, x - size / 2, y - size / 2, size, size);
  g.globalAlpha = 1; g.imageSmoothingEnabled = true;
}
function draw(t) {
  const phase = still.matches ? 0 : Math.floor(t / 160) % 4, breath = still.matches ? 1 : 1 + .035 * Math.sin(t / 420);
  g.drawImage(wood, X(0), Y(0), WORLD.w * zoom, WORLD.h * zoom);
  d.globalCompositeOperation = "source-over"; d.clearRect(0, 0, dark.width, dark.height); d.fillStyle = `rgba(3,8,13,${.9 * (1 - dawn)})`; d.fillRect(0, 0, dark.width, dark.height);
  d.globalCompositeOperation = "destination-out"; glow(X(at.x), Y(at.y), 200 * zoom * breath, 1);
  LAMPS.forEach((p, i) => { if (lit[i]) glow(X(p.x), Y(p.y), 210 * zoom * lit[i] * breath, .95); });
  g.drawImage(dark, 0, 0, W, H);
  LAMPS.forEach((p, i) => {
    const x = X(p.x), y = Y(p.y), near = Math.max(0, 1 - Math.hypot(p.x - at.x, p.y - at.y) / 190);
    if (lit[i]) return lamp(x, y, 58 * zoom, 1, phase, 1);
    lamp(x, y, 58 * zoom, 1, 0, .1 + .55 * near);
    g.fillStyle = `rgba(242,180,92,${still.matches ? .8 : .55 + .35 * Math.sin(t / 500 + i * 2)})`; g.beginPath(); // an ember, so that each can be found; past the edge of a small screen it becomes an arrow
    const ex = Math.max(14, Math.min(W - 14, x)), ey = Math.max(14, Math.min(H - 14, y)), turn = Math.atan2(y - ey, x - ex);
    if (ex === x && ey === y) g.arc(x, y + 4 * zoom, 3.2, 0, 7);
    else for (const [far, to] of [[8, 0], [8, 2.3], [8, -2.3]]) g.lineTo(ex + far * Math.cos(turn + to), ey + far * Math.sin(turn + to));
    g.fill();
  });
  if (target) { g.strokeStyle = "rgba(242,180,92,.7)"; g.lineWidth = 1.5; g.beginPath(); g.ellipse(X(target.x), Y(target.y) + 30 * zoom, 13, 5, 0, 0, 7); g.stroke(); }
  lamp(X(at.x), Y(at.y), 84 * zoom, facing, phase, 1);
}
function tick(t) {
  const dt = Math.min(.05, (t - last) / 1000); last = t;
  let push = null; if (held.size) { push = [0, 0]; for (const k of held) { push[0] += KEYS[k][0]; push[1] += KEYS[k][1]; } }
  const moved = step(at, target, push, dt), arrived = target && !moved.target && !push; at = moved.at; target = moved.target; if (moved.facing !== null) facing = moved.facing;
  const found = reach(at, lit); if (found >= 0) { lit[found] = .01; tell(); }
  if (arrived) $("say").textContent = hint(at, lit); // after a tap, directions from where the lantern now is
  lit = lit.map(v => v ? Math.min(1, still.matches ? 1 : v + dt * 1.4) : 0);
  if (lit.every(Boolean)) dawn = still.matches ? 1 : Math.min(1, dawn + dt * .5);
  look(still.matches ? 1 : Math.min(1, dt * 5)); draw(t);
  const busy = target || held.size || !still.matches;
  frame = seen && busy ? requestAnimationFrame(tick) : 0;
}
function wake() { if (!frame && wood && seen) { last = performance.now(); frame = requestAnimationFrame(tick); } }

canvas.addEventListener("click", e => { const r = canvas.getBoundingClientRect(); target = aim({x: (e.clientX - r.left) / zoom + cam.x, y: (e.clientY - r.top) / zoom + cam.y}, lit); wake(); });
canvas.addEventListener("keydown", e => { if (KEYS[e.key] && !e.altKey && !e.ctrlKey && !e.metaKey) { e.preventDefault(); held.add(e.key); target = null; wake(); } });
addEventListener("keyup", e => { if (held.delete(e.key) && !held.size) $("say").textContent = hint(at, lit); });
canvas.addEventListener("focus", () => { $("say").textContent = hint(at, lit); }); canvas.addEventListener("blur", () => held.clear());
$("again").addEventListener("click", () => { restart(); canvas.focus({preventScroll: true}); wake(); });
new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }).observe(canvas);
new ResizeObserver(() => { if (canvas.clientWidth !== W || canvas.clientHeight !== H) fit(); }).observe(canvas);
restart();
try { [wood, lantern] = await Promise.all([picture("wood.webp"), picture("lantern.png")]); fit(); }
catch { $("how").textContent = "The pictures could not be loaded. Reload the page to try again."; }
