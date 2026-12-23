import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';

const dir = new URL('../Portfolio/projects/', import.meta.url), read = name => readFileSync(new URL(name, dir), 'utf8');
const pages = readdirSync(dir).filter(name => name.endsWith('.html')), css = read('project-detail.css');

test('every case study loads the fonts that its styles ask for', () => {
  const asked = ['--font-body', '--font-head'].map(name => css.match(new RegExp(`${name}: '([^']+)'`))[1]);
  assert.match(css, /body \{[^}]*font-family: var\(--font-body\)/);
  assert.equal(pages.length, 8);
  for (const page of pages) {
    const loaded = read(page).match(/fonts\.googleapis\.com\/css2\?([^"]+)"/)[1];
    for (const font of asked) assert.ok(loaded.includes(`family=${font.replace(' ', '+')}:`), `${page}: ${font}`);
  }
});

/** Contrast of a text colour on the dark page, by the WCAG formula. */
function contrast(hex) {
  const light = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)); return .2126 * r + .7152 * g + .0722 * b; };
  return (light(hex) + .05) / (light('#0a0a0f') + .05);
}

test('no case study sets text too dark to read on its dark page, or a white card', () => {
  for (const page of pages) {
    const style = read(page).match(/<style>[\s\S]*?<\/style>/)?.[0] ?? '';
    assert.doesNotMatch(style, /background: (?:white|#fff)/, page);
    for (const [, hex] of style.matchAll(/[\s;{]color: (#[0-9a-f]{6})/gi)) assert.ok(contrast(hex) >= 4.5, `${page}: ${hex} is ${contrast(hex).toFixed(1)} to 1`);
  }
});

test('links that open a new tab do not hand over this one', () => {
  for (const page of pages) for (const [tag] of read(page).matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)) assert.match(tag, /rel="noopener/, `${page}: ${tag}`);
});

test('a filled button keeps its white label when it is pointed at, in the top bar and below', () => {
  const rule = css.match(/([^{}]*)\{\s*background: var\(--gradient-1\);\s*color: white;/)[1];
  assert.match(rule, /\.nav-container \.btn-primary:hover/);
  assert.match(rule, /(?:^|,)\s*\.btn-primary:hover/);
});

test('no grid asks for a column wider than a small phone', () => {
  for (const [name, text] of [['project-detail.css', css], ...pages.map(page => [page, read(page)])]) assert.doesNotMatch(text, /minmax\(\d{3}px/, name);
});
