import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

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
  for (const name of ['cv.html', 'cv-academic.html', 'cv-in-depth.html']) {
    assert.doesNotMatch(read(name), /tel:|(?:\+44|\b07)[\d ()-]{8,}/, name);
  }
});

test('the old tabloid address leads to the CV', () => {
  assert.match(read('cv-tabloid.html'), /http-equiv="refresh" content="0; url=cv\.html"/);
});

test('no page claims more about the GE port checks than was done', () => {
  for (const name of ['cv.html', 'cv-academic.html', 'cv-in-depth.html', '../Portfolio/projects/nmap-case-study.html', '../Portfolio/portfolio/experience.jsx', '../Portfolio/portfolio/about.jsx']) {
    assert.doesNotMatch(read(name), /sole (?:project )?owner|enterprise-(?:wide|scale)|vulnerability assessment|framework/i, name);
  }
});

test('DeliveraSoft is one person, with no client or company it cannot show', () => {
  for (const name of ['cv.html', 'cv-academic.html', 'cv-in-depth.html', '../Portfolio/projects/deliverasoft-case-study.html', '../Portfolio/portfolio/experience.jsx', '../Portfolio/portfolio/about.jsx']) {
    assert.doesNotMatch(read(name), /two-person|team of two|small-business clients|fortune 500/i, name);
  }
});

test('Italian and Romanian are both native, on every CV and in both places on the portfolio', () => {
  for (const name of ['cv.html', 'cv-academic.html']) assert.match(read(name), /Italian and Romanian, native\. English, fluent\./, name);
  assert.match(read('cv-in-depth.html'), /Italian and Romanian \(native\), English \(fluent\)/);
  const about = read('../Portfolio/portfolio/about.jsx').replace(/\s+/g, ' ');
  assert.match(about, /Italian and Romanian are my native languages/);
  assert.match(about, /it, ro \(native\) · en \(fluent\)/);
});

const text = html => html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

test('each job on the longer CV has the employer, title and dates of the short one, in one article', () => {
  const long = read('cv-in-depth.html').match(/<article>[\s\S]*?<\/article>/g).map(job => ({
    heading: text(job.match(/<h3>([\s\S]*?)<\/h3>/)[1]).toLowerCase(),
    when: text(job.match(/<p class="mono">([\s\S]*?)<\/p>/)[1]).split(' · ')[0].toLowerCase(),
  }));
  const short = experience(read('cv.html')).map(job => {
    const [, title, employer] = job.match(/<h3>([^<]+)<span>· ([^<,]+)/);
    return { title: text(title), employer: text(employer), when: text(job.match(/class="when">([^<]+)/)[1]) };
  }).filter(job => !/^(Researcher|Lead Ambassador|Student Ambassador|Stock Controller)/.test(job.title)); // left out, or only named in a list
  assert.equal(short.length, 5);
  assert.equal(long.length, short.length);
  for (const { title, employer, when } of short) {
    const found = long.filter(job => job.heading.includes(employer.toLowerCase()) && job.heading.includes(title.toLowerCase()));
    assert.equal(found.length, 1, `${title}, ${employer}`);
    assert.equal(found[0].when, when.toLowerCase(), `${title}, ${employer}`);
  }
});

test('the longer CV has its three pages, seven diagrams, stylesheet and links', () => {
  const html = read('cv-in-depth.html');
  assert.match(html, /<link rel="stylesheet" href="in-depth\.css">/);
  assert.ok(existsSync(new URL('../CV/in-depth.css', import.meta.url)));
  const nav = html.match(/<nav[\s\S]*?<\/nav>/)[0];
  assert.deepEqual([...nav.matchAll(/<a href="([^"]+)">/g)].map(link => link[1]), ['cv.html', '../Portfolio/portfolio.html']);
  assert.match(read('cv.html'), /<a href="cv-in-depth\.html">/);
  assert.match(read('../index.html'), /<a href="CV\/cv-in-depth\.html">/);

  const pages = html.split('<div class="page"').slice(1);
  assert.deepEqual(pages.map(page => page.match(/<span>(\d \/ \d)<\/span><\/footer>/)?.[1]), ['1 / 3', '2 / 3', '3 / 3']);

  const diagrams = pages[2].match(/<section class="flow">[\s\S]*?<\/section>/g);
  assert.deepEqual(diagrams.map(diagram => text(diagram.match(/<h3[\s\S]*?<\/h3>/)[0]).split(' · ')[0]),
    ['Metricalgo', 'Middlesex', 'Taskdeck', 'Development pipeline', 'Heedline', 'Local Asset Studio', 'Open Trading Lab']);
  assert.deepEqual(diagrams.map(diagram => diagram.match(/<li class="box/g).length), [5, 5, 8, 5, 5, 5, 5]);
  for (const diagram of diagrams) {
    assert.match(diagram, /<li class="box rule">/); // the step that can refuse
  }
});

test('the longer CV calls Open Trading Lab a simulation and a plan, and links no private code', () => {
  const page = read('cv-in-depth.html');
  assert.match(page, /Simulation only: no broker, no real orders/);
  assert.match(page, /I plan to use it for my work at Metricalgo/);
  assert.doesNotMatch(page, /href="[^"]*open-trading-lab/i);
});

test('the longer CV keeps the limits that a check against the code found', () => {
  const page = text(read('cv-in-depth.html'));
  assert.match(page, /when switched on, refuses a large job/);
  assert.match(page, /only results the user can see/);
  assert.match(page, /not released yet: a key that lets an agent change a board/);
  assert.match(page, /most can be undone until a later change touches the same fields/);
});
