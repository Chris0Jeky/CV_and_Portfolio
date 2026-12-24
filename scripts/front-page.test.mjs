// The front page: the offer, and the addresses that used to belong to the sea chart.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const html = read('index.html'), chart = read('fleet/index.html');
const offer = html.slice(html.indexOf('<!-- THE OFFER.'), html.indexOf('<!-- end of the offer -->'));

/** Where the page sends someone who arrives with this hash, or null if they stay. */
function sent(hash) {
  let to = null;
  runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1], { location: { hash, replace: address => { to = address; } } });
  return to;
}

test('every old link to a place on the chart still arrives there', () => {
  const places = [...chart.matchAll(/<(?:section|li)\b[^>]*\sid="([^"]+)"/g)].map(m => m[1]);
  assert.ok(places.length > 15);
  for (const id of places) assert.equal(sent(`#${id}`), `fleet/index.html#${id}`, id);
});

test('the places on the front page itself, and unknown ones, stay on it', () => {
  const own = [...html.matchAll(/ id="([^"]+)"/g)].map(m => `#${m[1]}`);
  for (const hash of ['', '#nowhere', ...own]) assert.equal(sent(hash), null, hash);
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.equal(html.split(` id="${id}"`).length, 2, id);
});

test('the offer is one part of the page: its line and its button are nowhere else', () => {
  const line = offer.match(/<h1[^>]*>([^<]+)</)[1], button = offer.match(/<a class="go" href="mailto:[^"]+">([^<]+)</)[1];
  for (const text of [line, button]) assert.equal(html.split(text).length, 2, text);
});

test('the made-up delivery note says it is made up, and is told in words', () => {
  assert.match(offer, /<figcaption>[^<]*made-up/);
  const told = offer.match(/role="img" aria-label="([^"]+)"/)[1].toLowerCase();
  const rows = [...offer.matchAll(/<p class="row(?: ask)?"><span>([^<,]+).*?<\/span><span>(\d+)<\/span><span>([\d?]+)<\/span><\/p>/g)];
  assert.equal(rows.length, 4);
  for (const [, item, ordered, arrived] of rows) {
    const words = told.slice(told.indexOf(item.toLowerCase())).split('.')[0];
    assert.ok(told.includes(item.toLowerCase()), item);
    assert.deepEqual(words.match(/\d+/g).slice(0, 2), arrived === '?' ? [ordered] : [ordered, arrived], item);
    if (arrived === '?') assert.match(words, /question mark/);
    else if (ordered !== arrived) assert.ok(words.includes(`${ordered - arrived} short`) && offer.includes(`>${ordered - arrived} short</small>`), item);
    const paper = offer.match(new RegExp(`<li><span>${item}[^<]*</span>(.*?)</li>`))[1].match(/\\d+/g);
    assert.deepEqual(paper.slice(0, arrived === '?' ? 1 : 2), ordered === arrived || arrived === '?' ? [ordered] : [ordered, arrived], item);
  }
  assert.ok(told.includes(offer.match(/<p class="hand">([^<]+)</)[1].toLowerCase()));
});

test('day and night colours are those of the chart', () => {
  const names = ['sea', 'shoal', 'land', 'land2', 'text', 'muted', 'rule', 'link', 'note', 'focus'];
  const palettes = css => {
    const night = css.indexOf('color-scheme: dark'), of = part => Object.fromEntries(names.map(name => [name, part.match(new RegExp(`--${name}: (#[0-9a-f]{6})`))?.[1]]));
    return { day: of(css.slice(0, night)), night: of(css.slice(night)) };
  };
  const own = palettes(read('front/style.css'));
  assert.deepEqual(own, palettes(read('fleet/style.css')));
  for (const palette of Object.values(own)) for (const name of names) assert.ok(palette[name], name);
});

test('its pictures exist', () => {
  for (const [, path] of html.matchAll(/(?:src|srcset)="([^":]+)"/g)) assert.ok(existsSync(new URL(`../${path}`, import.meta.url)), path);
});
