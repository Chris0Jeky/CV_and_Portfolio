// The opening: the results hang in the sky behind a black hole, and the hole bends their light.
// Every pixel asks one question: where would this ray have come from? bend.js holds the angles.
import { CAPTURE, table } from './bend.js';

const PIC = { w: 768, h: 480 };
const FAR = 9;                 // how far behind the hole the pictures hang; chosen by eye

const VERTEX = `#version 300 es
in vec2 at; void main() { gl_Position = vec4(at, 0., 1.); }`;

const FRAGMENT = `#version 300 es
precision highp float; precision highp sampler2DArray;
uniform sampler2D bend; uniform sampler2DArray pics;
uniform vec2 size, hole, home, pic; uniform float radius, gap, turned, count, side, px;
out vec4 colour;
const float CAPTURE = ${CAPTURE.toFixed(6)};

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

float angle(float b) {
  float at = sqrt(max(0., 1. - CAPTURE / b)) * 512. - .5, k = clamp(floor(at), 0., 510.);
  return mix(texelFetch(bend, ivec2(int(k), 0), 0).r, texelFetch(bend, ivec2(int(k) + 1, 0), 0).r, clamp(at - k, 0., 1.));
}

vec3 stars(vec2 q, float blur) {
  vec3 sum = vec3(0.);
  for (int layer = 0; layer < 2; layer++) {
    float cell = layer == 0 ? 38. : 91.;
    vec2 g = q / cell, id = floor(g);
    float r = hash(id + float(layer) * 17.);
    if (r < .62) continue;
    vec2 spot = vec2(hash(id + 3.1), hash(id + 7.7)) * .7 + .15;
    float far = length((g - id - spot) * cell), wide = (layer == 0 ? .75 : 1.15) * max(1., blur);
    float glow = exp(-far * far / (wide * wide)) * (layer == 0 ? .34 : .8) * (r - .5) * 2. / max(1., blur * .7);
    sum += glow * mix(vec3(1., .86, .7), vec3(.75, .86, 1.), hash(id + 1.3));
  }
  return sum;
}

vec3 sky(vec2 q, vec2 dx, vec2 dy) {
  float along = q.x - home.x + turned, k = floor(along / gap + .5);
  float which = mod(k, count);
  vec2 from = vec2(along - k * gap, q.y - home.y), uv = from / pic + .5;
  vec2 edge = abs(from) / (pic * .5);
  float seen = 1. - smoothstep(.55, 1., length(pow(min(edge, 1.), vec2(2.6))));
  vec3 found = seen > 0. ? textureGrad(pics, vec3(uv, which), dx / pic, dy / pic).rgb : vec3(0.);
  float blur = max(length(dx), length(dy));
  return stars(q + vec2(turned * .35, 0.), blur) * (1. - seen) + found * seen;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / px, d = p - hole;
  float r = max(length(d), .001), b = r / radius * CAPTURE;
  float out_ = b > CAPTURE ? angle(b) : 0.;
  vec2 q = hole + d / r * (r - ${FAR.toFixed(1)} * out_ * radius / CAPTURE);
  vec2 dx = clamp(dFdx(q), -400., 400.) , dy = clamp(dFdy(q), -400., 400.);
  vec3 c = sky(q, dx, dy) * smoothstep(radius, radius + 1.6 / px, r);
  float quiet = side > 0. ? mix(.03, 1., smoothstep(side * .9, side * 1.35, p.x)) : 1.;
  float ends = smoothstep(0., 90., size.y / px - p.y);
  c *= quiet * ends;
  colour = vec4(c + (hash(gl_FragCoord.xy) - .5) / 255., 1.);
}`;

function program(gl) {
  const made = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, text); gl.compileShader(shader); gl.attachShader(made, shader);
  }
  gl.linkProgram(made);
  if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(made) || 'the sky could not be drawn');
  return made;
}

// A result with two numbers and no picture is drawn as its two beams.
function beams(pen, from, to) {
  const { w, h } = PIC, unit = w * .84 / Math.max(from, to), left = w * .08;
  pen.fillStyle = '#0b0806'; pen.fillRect(0, 0, w, h);
  for (const [value, y, colour] of [[from, h * .36, '#8fb9d8'], [to, h * .62, '#ffc074']]) {
    pen.fillStyle = colour; pen.shadowColor = colour; pen.shadowBlur = 26;
    for (let k = 0; k < value; k++) pen.fillRect(left + k * unit + 2, y - 26, Math.min(1, value - k) * unit - 5, 52);
  }
  pen.shadowBlur = 0;
}

async function paint(name) {
  const sheet = document.createElement('canvas'); sheet.width = PIC.w; sheet.height = PIC.h;
  const pen = sheet.getContext('2d');
  if (name.dataset.picture) {
    const image = new Image(); image.src = name.dataset.picture; await image.decode();
    const scale = Math.max(PIC.w / image.naturalWidth, PIC.h / image.naturalHeight), w = image.naturalWidth * scale, h = image.naturalHeight * scale;
    pen.drawImage(image, (PIC.w - w) / 2, (PIC.h - h) / 2, w, h);
  } else beams(pen, +name.dataset.from, +name.dataset.to);
  return sheet;
}

// Returns null where the sky cannot be drawn; the page reads well without it.
export function hang(canvas, names, { calm }) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl || !names.length) return null;
  let draws;
  try { draws = program(gl); } catch (error) { console.warn(error); return null; }
  gl.useProgram(draws);
  const at = name => gl.getUniformLocation(draws, name);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(gl.getAttribLocation(draws, 'at')); gl.vertexAttribPointer(gl.getAttribLocation(draws, 'at'), 2, gl.FLOAT, false, 0, 0);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, 512, 1, 0, gl.RED, gl.FLOAT, table());
  for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, side, gl.NEAREST);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture());
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 8, gl.RGBA8, PIC.w, PIC.h, names.length);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.uniform1i(at('bend'), 0); gl.uniform1i(at('pics'), 1); gl.uniform1f(at('count'), names.length);
  const where = Object.fromEntries(['size', 'hole', 'home', 'pic', 'radius', 'gap', 'turned', 'side', 'px'].map(n => [n, at(n)]));

  let box, home, radius, pic, gap, side, px, wide;
  const hole = { x: 0, y: 0, vx: 0, vy: 0 }, sky = { turned: 0, speed: 0, wanted: null };
  let hand = null, held = calm, seen = true, frame = 0, last = 0;

  function measure() {
    const first = !box, was = gap;
    box = canvas.getBoundingClientRect(); wide = box.width >= 860;
    px = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(box.width * px); canvas.height = Math.round(box.height * px);
    radius = wide ? Math.min(box.height * .125, box.width * .085) : Math.min(box.width * .15, box.height * .09);
    // On a phone the hole hangs below the words, however many names there are.
    const words = canvas.parentElement.querySelector('.say').getBoundingClientRect().bottom - box.top;
    home = wide ? { x: box.width * .67, y: box.height * .47 } : { x: box.width * .5, y: (words + box.height) / 2 - 10 };
    pic = wide ? { w: radius * 5.4, h: radius * 5.4 * PIC.h / PIC.w } : { w: radius * 5.2, h: radius * 5.2 * PIC.h / PIC.w };
    gap = pic.w * 1.22; side = wide ? box.width * .42 : 0;
    if (first || calm) Object.assign(hole, home);
    if (first) { sky.turned = calm ? 0 : -gap * .05; } else sky.turned *= gap / was;
    if (sky.wanted !== null) sky.wanted *= gap / was;
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  function draw() {
    gl.uniform2f(where.size, canvas.width, canvas.height); gl.uniform2f(where.hole, hole.x, hole.y); gl.uniform2f(where.home, home.x, home.y);
    gl.uniform2f(where.pic, pic.w, pic.h); gl.uniform1f(where.radius, radius); gl.uniform1f(where.gap, gap);
    gl.uniform1f(where.turned, sky.turned); gl.uniform1f(where.side, side); gl.uniform1f(where.px, px);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function step(dt) {
    // The hole is heavy: it follows a hand late, and comes home by itself.
    const to = hand ?? home, pull = hand ? 26 : 9, drag = 2 * Math.sqrt(pull);
    hole.vx += ((to.x - hole.x) * pull - hole.vx * drag) * dt; hole.vy += ((to.y - hole.y) * pull - hole.vy * drag) * dt;
    hole.x += hole.vx * dt; hole.y += hole.vy * dt;
    if (sky.wanted !== null) sky.speed += ((sky.wanted - sky.turned) * 12 - sky.speed * 7) * dt;
    else sky.speed += ((held ? 0 : gap * .035) - sky.speed) * Math.min(1, dt * 1.6);
    sky.turned += sky.speed * dt;
  }

  const resting = () => held && !hand && sky.wanted === null && Math.abs(sky.speed) < .05 && Math.hypot(hole.vx, hole.vy) < .05 && Math.hypot(hole.x - home.x, hole.y - home.y) < .5;
  function tick(now) {
    frame = 0;
    step(Math.min(.033, (now - last) / 1000 || .016)); last = now;
    draw();
    wake();
  }
  function wake() {
    if (calm) { draw(); return; }
    if (!frame && seen && !document.hidden && !resting()) frame = requestAnimationFrame(tick);
  }

  const point = event => ({ x: event.clientX - canvas.getBoundingClientRect().left, y: event.clientY - canvas.getBoundingClientRect().top });
  // Over the words the hole stays where it is, so that it never sits on what someone is reading.
  const area = canvas.parentElement, onWords = event => event.target.closest?.('.say');
  let shown = false;
  if (!calm) {
    area.addEventListener('pointermove', event => { if (shown || !(event.pointerType === 'mouse' || hand)) return; hand = onWords(event) ? null : point(event); wake(); });
    canvas.addEventListener('pointerdown', event => { hand = point(event); wake(); });
    for (const over of ['pointerleave', 'pointercancel']) area.addEventListener(over, () => { hand = null; wake(); });
    addEventListener('pointerup', event => { if (event.pointerType !== 'mouse') { hand = null; wake(); } });
  }
  new ResizeObserver(() => { measure(); draw(); wake(); }).observe(canvas);
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; wake(); }).observe(canvas);
  document.addEventListener('visibilitychange', wake);
  canvas.addEventListener('webglcontextlost', () => { seen = false; });

  measure();
  names.forEach((name, k) => paint(name).then(sheet => {
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, k, PIC.w, PIC.h, 1, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY); draw(); wake();
  }).catch(error => console.warn(`${name.textContent} has no picture in the sky`, error)));

  return {
    // Turns the sky the short way round to result k while the hole steps aside, so that it can be seen. Null lets go.
    show(k) {
      shown = k !== null;
      if (!shown) { sky.wanted = null; hand = null; if (calm) Object.assign(hole, home); wake(); return; }
      const round = gap * names.length, to = k * gap;
      sky.wanted = to + Math.round((sky.turned - to) / round) * round;
      hand = { x: Math.min(home.x + pic.w * .56, box.width - radius * 1.1), y: home.y - pic.h * .62 };
      if (calm) { sky.turned = sky.wanted; Object.assign(hole, hand); draw(); } else wake();
    },
    hold(on) { held = on; wake(); },
  };
}
