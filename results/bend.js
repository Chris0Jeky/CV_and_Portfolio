// How far light turns when it passes a black hole that does not spin (Schwarzschild, 1916).
// Lengths are in units of the hole's own radius. `b` is how far off-centre a ray would pass if nothing bent it.
// A ray closer than CAPTURE falls in. No drawing happens here, so the numbers can be tested by themselves.
export const CAPTURE = Math.sqrt(27) / 2;

// The angle in radians. The integral runs from far away to the closest point and out again; writing the variable as
// top * (1 - s * s) removes the infinity at the closest point.
export function turn(b, steps = 400) {
  if (b <= CAPTURE) return Infinity;
  const nearest = 2 / Math.sqrt(3) * b * Math.cos(Math.acos(-CAPTURE / b) / 3), top = 1 / nearest;
  const slope = s => {
    if (s === 0) return 2 * top / Math.sqrt(2 * top * top - 3 * top ** 3);
    const u = top * (1 - s * s);
    return 2 * top * s / Math.sqrt(Math.max(1e-18, 1 / (b * b) - u * u * (1 - u)));
  };
  let sum = slope(0) + slope(1);
  for (let k = 1; k < steps; k++) sum += slope(k / steps) * (k % 2 ? 4 : 2);
  return 2 * sum / (3 * steps) - Math.PI;
}

// A table for the graphics card. Entry t in 0..1 stands for b = CAPTURE / (1 - t * t), so most entries lie close to the
// hole, where the angle changes fastest.
export function table(size = 512) {
  const out = new Float32Array(size);
  for (let k = 0; k < size; k++) {
    const t = Math.min(.9995, (k + .5) / size);
    out[k] = turn(CAPTURE / (1 - t * t), 200);
  }
  return out;
}
