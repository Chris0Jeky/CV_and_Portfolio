// Where the lamps are and how the lantern moves. No drawing here, so that a test can walk the whole wood.
export const WORLD = {w: 1200, h: 628}, START = {x: 565, y: 520};
export const LAMPS = [{x: 90, y: 470}, {x: 335, y: 330}, {x: 505, y: 300}, {x: 672, y: 330}, {x: 868, y: 470}, {x: 1092, y: 300}];
const EDGE = 40, PACE = 260, CATCH = 46, within = (v, most) => Math.max(EDGE, Math.min(most - EDGE, v));

/** One moment of walking, towards a point or in the direction of the keys. */
export function step(at, target, push, dt) {
  let dx = 0, dy = 0, most = Infinity;
  if (push) [dx, dy] = push;
  else if (target) { target = {x: within(target.x, WORLD.w), y: within(target.y, WORLD.h)}; dx = target.x - at.x; dy = target.y - at.y; most = Math.hypot(dx, dy); }
  const far = Math.hypot(dx, dy);
  if (far < .01) return {at, target: null, facing: null};
  const go = Math.min(PACE * dt, most);
  const next = {x: within(at.x + dx / far * go, WORLD.w), y: within(at.y + dy / far * go, WORLD.h)};
  return {at: next, target: push || go === most ? null : target, facing: (Math.round(Math.atan2(dx, dy) / (Math.PI / 4)) + 8) % 8};
}
/** The first unlit lamp the lantern touches, or -1. */
export const reach = (at, lit) => LAMPS.findIndex((p, i) => !lit[i] && Math.hypot(p.x - at.x, p.y - at.y) < CATCH);
/** Where a tap leads: to the lamp under the finger if one is unlit there, otherwise to the spot itself. */
export const aim = (tap, lit) => ({...(LAMPS.find((p, i) => !lit[i] && Math.hypot(p.x - tap.x, p.y - tap.y) < 60) ?? tap)});
/** In words, where the nearest unlit lamp is. The walk is heard this way by someone who cannot see it. */
export function hint(at, lit) {
  const [near] = LAMPS.filter((p, i) => !lit[i]).sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y));
  if (!near) return "";
  const dx = near.x - at.x, dy = near.y - at.y, far = d => Math.abs(d) > 260 ? "far " : Math.abs(d) < 100 ? "a little " : "";
  const parts = [Math.abs(dx) > 25 && far(dx) + (dx < 0 ? "left" : "right"), Math.abs(dy) > 25 && far(dy) + (dy < 0 ? "up" : "down")].filter(Boolean);
  return `The nearest unlit lantern is ${parts.join(" and ") || "right here"}.`;
}
