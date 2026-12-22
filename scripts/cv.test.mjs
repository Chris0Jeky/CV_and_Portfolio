import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = name => readFileSync(new URL(`../CV/${name}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const experience = html => {
  const section = html.split('<h2>Experience</h2>')[1].split('</section>')[0];
  return section.match(/<article>[\s\S]*?<\/article>/g);
};

test('a job on both CVs has the same dates, title and words', () => {
  const web = experience(read('cv.html'));
  const academic = experience(read('cv-academic.html'));
  assert.ok(academic.length > 0);
  for (const job of academic) assert.ok(web.includes(job), `not on cv.html word for word: ${job}`);
});

test('the CVs give no phone number', () => {
  for (const name of ['cv.html', 'cv-academic.html']) {
    assert.doesNotMatch(read(name), /tel:|(?:\+44|\b07)[\d ()-]{8,}/, name);
  }
});

test('the old tabloid address leads to the CV', () => {
  assert.match(read('cv-tabloid.html'), /http-equiv="refresh" content="0; url=cv\.html"/);
});

test('no page claims more about the GE port checks than was done', () => {
  for (const name of ['cv.html', 'cv-academic.html', '../Portfolio/projects/nmap-case-study.html', '../Portfolio/portfolio/experience.jsx', '../Portfolio/portfolio/about.jsx']) {
    assert.doesNotMatch(read(name), /sole (?:project )?owner|enterprise-(?:wide|scale)|vulnerability assessment|framework/i, name);
  }
});

test('the port check case study claims no scale or delays without a source', () => {
  assert.doesNotMatch(read('../Portfolio/projects/nmap-case-study.html'), /enterprise|dozens of|development delays|14[ -]mo|fourteen/i);
});
