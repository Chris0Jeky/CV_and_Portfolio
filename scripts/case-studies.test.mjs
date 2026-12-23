// The case studies state only what a reader can check in the public code.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';

const folder = new URL('../Portfolio/projects/', import.meta.url);
const read = name => readFileSync(new URL(name, folder), 'utf8');

test('the classifier table is ranked, and its best result is the one the page leads with', () => {
  const page = read('ml-digit-recognition.html');
  const rows = [...page.matchAll(/<th scope="row">([^<]+)<\/th><td>([\d.]+)(?: to ([\d.]+))?%<\/td>/g)]
    .map(([, name, low, high]) => ({ name, low: Number(low), high: Number(high ?? low) }));
  assert.equal(rows.length, 12);
  for (const [i, row] of rows.entries()) {
    assert.ok(row.low <= row.high, row.name);
    if (i) assert.ok(row.high <= rows[i - 1].high, `${row.name} is out of order`);
  }
  const lead = page.match(/The best one reads <strong>([\d.]+)%<\/strong>/)[1];
  assert.equal(Number(lead), rows[0].low);
  assert.ok(page.match(/name="description" content="([^"]+)"/)[1].includes(`${lead}%`));
  assert.ok(page.includes(`${lead}% at best`));
});

test('no case study claims a score or a size that its repository does not show', () => {
  const unproven = /lighthouse score|security headers<|100K\+|100,000\+|memory leaks|industry-standard librar|production quality/i;
  for (const name of readdirSync(folder).filter(file => file.endsWith('.html'))) assert.doesNotMatch(read(name), unproven, name);
});

test('the words of a case study are there as soon as you reach them', () => {
  const css = read('project-detail.css');
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, selector]) => /\.content-section\s*(,|$)/.test(selector.trim()));
  assert.ok(rules.length);
  for (const [, , body] of rules) assert.doesNotMatch(body, /opacity|animation/);
});

test('the research page shows the paper\'s results and links to its code', () => {
  const page = read('nipd-research.html');
  const rows = [...page.matchAll(/<th scope="row">(\d+) agents<\/th><td>(\d+)%<\/td><td>(\d+)%<\/td>/g)].map(row => row.slice(1).map(Number));
  assert.deepEqual(rows, [[5, 93, 68], [7, 94, 48], [25, 92, 12]], 'Table 2 of the paper, lines 3a to 5b');
  assert.doesNotMatch(page, /critical mass|small-world networks promote|reputation-based/i);
  assert.ok(page.includes('href="https://github.com/Chris0Jeky/N-person-prisoners-dilemma-simulation"'));
});
