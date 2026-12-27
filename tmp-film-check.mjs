import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
const { chromium } = createRequire('/tmp/pw/')('playwright-core');
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
for (const [name, port] of [['main', 8101], ['new', 8102]]) for (const width of [390, 1280]) for (const calm of [false, true]) {
  const p = await b.newPage({ viewport: { width, height: 800 }, reducedMotion: calm ? 'reduce' : 'no-preference' });
  const errors = []; p.on('pageerror', e => errors.push(e.message)); p.on('console', m => m.type() === 'error' && errors.push(m.text()));
  await p.goto(`http://localhost:${port}/results/`, { waitUntil: 'load' });
  const film = p.locator('[data-film] video'), go = p.locator('[data-film] .acts button').first();
  const now = async () => ({ label: await go.textContent(), shown: await go.isVisible(), ...(await film.evaluate(v => ({ t: +v.currentTime.toFixed(2), paused: v.paused, ended: v.ended }))) });
  const log = []; const note = async w => log.push([w, await now()]);
  await note('start'); await film.scrollIntoViewIfNeeded(); await film.evaluate(v => v.scrollIntoView({ block: 'center' })); await p.waitForTimeout(calm ? 200 : 900); await note('reached');
  if (name === 'new') {
    await go.focus(); if (calm) { await p.keyboard.press('Space'); await p.waitForTimeout(700); await note('space: play'); }
    await p.keyboard.press('Space'); await p.waitForTimeout(300); await note('space: pause');
    const box = await p.locator('[data-film]').boundingBox(); if (!calm) console.log(`IMG ${name}-${width} ` + (await p.screenshot({ type: 'jpeg', quality: 45 })).toString('base64'));
    await p.waitForTimeout(500); await note('still paused'); await p.keyboard.press('Enter'); await p.waitForTimeout(300); await note('enter: resume');
    log.push(['focus kept', await go.evaluate(e => e === document.activeElement)]);
  }
  await film.evaluate(v => v.ended || new Promise(r => { v.addEventListener('ended', r, { once: true }); setTimeout(r, 6000); })); await p.waitForTimeout(100); await note('end');
  if (name === 'new') { await p.keyboard.press('Space'); await p.waitForTimeout(300); await note('space: again'); }
  console.log(name, width, calm ? 'calm' : 'motion', JSON.stringify(log), 'errors', JSON.stringify(errors)); await p.close();
}
for (const width of [390, 1280]) {
  const p = await b.newPage({ viewport: { width, height: 800 } });
  await p.goto('http://localhost:8102/results/'); const go = p.locator('[data-film] .acts button').first(), film = p.locator('[data-film] video');
  await go.focus(); await p.waitForTimeout(900); console.log('new tabbed-to', width, await go.textContent(), await film.evaluate(v => v.paused));
  await p.keyboard.press('Enter'); await p.waitForTimeout(400); console.log('new then enter', width, await go.textContent(), await film.evaluate(v => v.paused)); await p.close();
  const q = await b.newPage({ viewport: { width, height: 800 } }); await q.addInitScript(() => { HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException('no', 'NotAllowedError')); });
  await q.goto('http://localhost:8102/results/'); await q.locator('[data-film] video').evaluate(v => v.scrollIntoView({ block: 'center' })); await q.waitForTimeout(900);
  console.log('new refused', width, 'controls', await q.locator('[data-film] video').evaluate(v => v.controls), 'button shown', await q.locator('[data-film] .acts button').first().isVisible()); await q.close();
}
for (const width of [390, 1280]) { const seen = {};
  for (const [name, port] of [['main', 8101], ['new', 8102]]) {
    const p = await b.newPage({ viewport: { width, height: 800 }, reducedMotion: 'reduce' }); const errors = []; p.on('pageerror', e => errors.push(e.message));
    await p.addInitScript(() => { const R = Intl.DateTimeFormat; window.made = 0; Intl.DateTimeFormat = new Proxy(R, { construct(t, a) { window.made++; return new t(...a); } }); });
    await p.goto(`http://localhost:${port}/fleet/`, { waitUntil: 'load' }); await p.waitForTimeout(1500);
    const out = await p.evaluate(async () => {
      const range = document.querySelector('input[type=range]'), tide = document.getElementById('tide') ?? [...document.querySelectorAll('canvas')].at(-1); const shots = []; window.made = 0; const t = performance.now();
      for (let k = 0; k <= 30; k++) { range.value = String(Math.round(k / 30 * range.max)); range.dispatchEvent(new Event('input', { bubbles: true })); await new Promise(r => requestAnimationFrame(r)); shots.push(document.getElementById('day').textContent + tide.toDataURL()); }
      return { shots, made: window.made, ms: performance.now() - t, id: tide.id };
    });
    seen[name] = out; console.log('fleet', name, width, 'formatters made in 31 scrubs', out.made, 'canvas', out.id, 'distinct', new Set(out.shots).size, 'hash', createHash('sha256').update(out.shots.join()).digest('hex').slice(0, 16), 'errors', errors.length); await p.close();
  }
  console.log('fleet same pictures and dates', width, JSON.stringify(seen.main.shots) === JSON.stringify(seen.new.shots));
}
await b.close();
