import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = name => readFileSync(new URL(`../Portfolio/projects/${name}`, import.meta.url), 'utf8');

test('the port check case study claims no scale or delays without a source', () => {
  assert.doesNotMatch(read('nmap-case-study.html'), /enterprise|dozens of|development delays|14[ -]mo|fourteen/i);
});

test('the coursework case study gives the scores its saved runs show', () => {
  const page = read('ai-analytics-case-study.html');
  assert.doesNotMatch(page, /98%|99\.73/);
  for (const score of ['0.68', '90.6%', '99.99%', '97.4%']) assert.ok(page.includes(score), score);
});
