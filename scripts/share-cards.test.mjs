// What someone sees when a link to this site is shared, or typed wrong.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const HOME = 'https://chris0jeky.github.io/CV_and_Portfolio/';
const read = path => readFileSync(new URL(path, root), 'utf8');
const pages = ['Portfolio/portfolio.html', 'CV/cv.html', 'CV/cv-academic.html', 'CV/cv-in-depth.html',
  ...readdirSync(new URL('Portfolio/projects/', root)).filter(name => name.endsWith('.html')).map(name => `Portfolio/projects/${name}`)];
const property = (html, name) => html.match(new RegExp(`<meta property="${name}" content="([^"]+)">`))?.[1];

test('the CVs, the portfolio and every case study say what they are when they are shared', () => {
  for (const page of pages) {
    const html = read(page);
    assert.ok(property(html, 'og:title') && property(html, 'og:description'), page);
    assert.equal(property(html, 'og:url'), HOME + page);
    assert.equal(property(html, 'og:image'), `${HOME}Portfolio/images/share.png`, page);
    assert.match(property(html, 'og:image:alt') ?? '', /Cristian Tcaci/, page);
    assert.ok(html.includes('<meta name="twitter:card" content="summary_large_image">'), page);
  }
});

test('each CV and case study is shared under its own title and description', () => {
  for (const page of pages.filter(path => path !== 'Portfolio/portfolio.html')) {
    const html = read(page);
    assert.equal(property(html, 'og:title'), html.match(/<title>([^<]+)<\/title>/)[1], page);
    assert.equal(property(html, 'og:description'), html.match(/<meta name="description"\s+content="([^"]+)"/)[1], page);
  }
});

test('the picture is the size the pages say it is', () => {
  const png = readFileSync(new URL('Portfolio/images/share.png', root));
  for (const page of pages) {
    const said = ['width', 'height'].map(side => Number(property(read(page), `og:image:${side}`)));
    assert.deepEqual(said, [png.readUInt32BE(16), png.readUInt32BE(20)], page);
  }
  assert.ok(png.length < 300_000);
});

test('the page for a wrong address works at any depth: whole links to pages that exist, and no other files', () => {
  const html = read('404.html');
  const links = [...html.matchAll(/<a\b[^>]*?\shref="([^"]+)"/g)].map(match => match[1]);
  assert.equal(links.length, html.match(/<a\b/g).length);
  assert.ok(links.length >= 3);
  for (const link of links) {
    assert.ok(link.startsWith(HOME), link);
    // Pages tells capital letters apart and Windows does not, so look the name up in its folder.
    const [, folder, name] = (link.slice(HOME.length) || 'index.html').match(/^(.*?)([^/]+)$/);
    const parts = folder.split('/').filter(Boolean);
    parts.forEach((part, i) => assert.ok(readdirSync(new URL(`./${parts.slice(0, i).map(x => `${x}/`).join('')}`, root)).includes(part), link));
    assert.ok(readdirSync(new URL(`./${folder}`, root)).includes(name), link);
  }
  assert.doesNotMatch(html, /<script|<img|stylesheet|@import|url\(/);
});
