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
  assert.match(rows[0].name, /^Vote of/);
  assert.deepEqual(rows.filter(row => row.low === row.high).map(row => [row.name, row.low]), [
    ['Weighted 4-nearest neighbours', 98.33], ['1-nearest neighbour', 98.26], ['Weighted 3-nearest neighbours', 98.19], ['Weighted 5-nearest neighbours', 98.11],
    ['Linear support vector machine', 92.81], ['Support vector machine with centroid distances', 90.52], ['Decision tree', 85.59],
  ], 'the classifiers without random numbers give these every time');
  const lead = page.match(/The best one reads <strong>([\d.]+)%<\/strong>/)[1];
  assert.equal(Number(lead), rows[0].low);
  assert.ok(page.match(/name="description" content="([^"]+)"/)[1].includes(`${lead}%`));
  assert.ok(page.includes(`${lead}% at best`));
});

test('claims that the repositories did not bear out stay off the case studies', () => {
  const unproven = /lighthouse score|security headers<|100K\+|100,000\+|3,000\+|12\+ (?:algorithms|example)|memory leaks|industry-standard librar|production quality|rollback handling|extensive test suite/i;
  for (const name of readdirSync(folder).filter(file => file.endsWith('.html'))) assert.doesNotMatch(read(name), unproven, name);
});

test('the words of a case study are there as soon as you reach them', () => {
  const css = read('project-detail.css');
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, selector]) => selector.includes('.content-section'));
  assert.ok(rules.length);
  for (const [, , body] of rules) assert.doesNotMatch(body, /opacity\s*:\s*0|visibility|animation/);
});

test('the glow behind the last section does not catch the clicks and swipes meant for it', () => {
  assert.match(read('project-detail.css').match(/\.cta-section::before\s*\{([^}]*)\}/)[1], /pointer-events:\s*none/);
});

test('the research page shows the paper\'s results and links to its code', () => {
  const page = read('nipd-research.html');
  const rows = [...page.matchAll(/<th scope="row">(\d+) agents<\/th><td>(\d+)%<\/td><td>(\d+)%<\/td>/g)].map(row => row.slice(1).map(Number));
  assert.match(page, /<th scope="col">A choice for each<\/th><th scope="col">One choice for all<\/th>/);
  assert.deepEqual(rows, [[5, 93, 68], [7, 94, 48], [25, 92, 12]], 'Table 2 of the paper, lines 3a to 5b');
  assert.doesNotMatch(page, /critical mass|small-world networks promote|reputation-based/i);
  assert.ok(page.includes('href="https://github.com/Chris0Jeky/N-person-prisoners-dilemma-simulation"'));
});

test('the C++ library card claims no speed, since nothing in its repository measures it', () => {
  const card = readFileSync(new URL('../portfolio/projects.jsx', folder), 'utf8').match(/desc: '([^']*music library[^']*)'/)[1];
  assert.doesNotMatch(card, /performance|fast|speed|latency|throughput|blazing/i);
});
