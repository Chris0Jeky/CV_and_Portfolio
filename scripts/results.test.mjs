// The results page: its records, its builder, and the angles its opening is drawn with.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ROOMS, faults, hidden, load, page, reach, sizeOf } from './build-results.mjs';
import { CAPTURE, table, turn } from '../results/bend.js';

const TODAY = '2026-12-23';
const good = () => ({
  title: 'A thing', project: 'A project', repo: 'Chris0Jeky/thing', date: '2026-12-20', state: 'live', what: 'It does one thing at 3.5 times the speed.',
  proof: { fact: 'It was measured.', source: 'https://example.org/proof', read: '2026-12-21' },
  open: { url: 'https://example.org/', label: 'Open it' },
  shape: 'number', number: { question: 'How many?', unit: 'years', known: { label: 'Then', value: 2 }, answer: { label: 'Now', value: 5 } },
});
const picture = { file: 'a.webp', alt: 'A picture of the thing.' };
const wrong = change => { const record = good(); change(record); return faults(record, { today: TODAY }); };

test('every record can be shown, and the page is built from them', () => {
  const { records, wrong: found } = load();
  assert.deepEqual(found, []);
  assert.ok(records.length >= 3);
  assert.equal(readFileSync(new URL('../results/index.html', import.meta.url), 'utf8').replaceAll('\r\n', '\n'), page(records), 'run npm run results');
});

test('a good record has no faults, in every shape', () => {
  assert.deepEqual(wrong(() => {}), []);
  assert.deepEqual(wrong(r => { r.shape = 'play'; delete r.number; r.play = { url: '../gate/index.html', label: 'Play' }; r.picture = picture; }), []);
  assert.deepEqual(wrong(r => { r.shape = 'film'; delete r.number; r.film = { file: 'a.mp4', seconds: 4 }; r.picture = picture; }), []);
  assert.deepEqual(wrong(r => { r.shape = 'compare'; delete r.number; r.compare = { before: { ...picture, label: 'Before' }, after: { ...picture, label: 'After' } }; }), []);
});

test('a private result needs the owner’s day and carries no link', () => {
  const hide = r => { r.state = 'private'; delete r.open; };
  assert.match(wrong(hide).join(), /ownerSaidYes/);
  assert.match(wrong(r => { hide(r); r.ownerSaidYes = '2026-12-24'; }).join(), /ownerSaidYes/);
  assert.deepEqual(wrong(r => { hide(r); r.ownerSaidYes = '2026-12-22'; }), []);
  assert.match(wrong(r => { r.state = 'private'; r.ownerSaidYes = '2026-12-22'; }).join(), /no link/);
  const html = page([{ ...good(), id: 'x', state: 'private', open: undefined }]);
  assert.ok(!html.includes('example.org'), 'a private source is not linked');
  assert.ok(html.includes('Read in the project’s own records on 21 December 2026.'));
});

test('a result is not shown as public on its own word', () => {
  const records = [{ ...good(), id: 'a', state: 'sketch' }], says = answer => hidden(records, () => answer).join();
  assert.equal(says('public'), '');
  assert.match(says('private'), /says sketch, but the visibility of Chris0Jeky\/thing is private/);
  assert.match(hidden(records, () => { throw new Error('offline'); }).join(), /not known/);
  assert.deepEqual(hidden([{ ...records[0], state: 'private' }], () => 'private'), []);
});

test('each mistake is named', () => {
  for (const [change, words] of [
    [r => { delete r.open; }, /needs open/], [r => { r.what = 'One. Two.'; }, /one sentence/], [r => { r.date = '2026-12-24'; }, /future/],
    [r => { r.date = '2026-02-30'; }, /real day/], [r => { delete r.proof.read; }, /proof\.read/], [r => { r.proof.source = 'a colleague'; }, /proof\.source/],
    [r => { r.open.url = 'javascript:alert(1)'; }, /open\.url/], [r => { r.state = 'shipped'; }, /state must/], [r => { r.shape = 'card'; }, /shape must/],
    [r => { r.number.answer.value = 28710; }, /at most 40/], [r => { r.title = 'x'.repeat(40); }, /at most 32/], [r => { r.what = 'A thing — done.'; }, /long dash/],
    [r => { r.picture = { file: 'a.webp', alt: 'A picture.' }; }, /picture does not belong/], [r => { r.film = { file: 'a.mp4', seconds: 3 }; }, /film does not belong/],
    [r => { r.users = 500; }, /users is not a field/], [r => { r.repo = 'thing'; }, /owner\/name/],
    [r => { r.state = ['private']; }, /state must/], [r => { r.repo = ['a/b']; }, /owner\/name/], [r => { r.date = ['2026-12-20']; }, /real day/],
    [r => { r.open.url = ['https://example.org/']; }, /open\.url/], [r => { r.number.answer.value = true; }, /must be a number/],
    [r => { r.number.answer.value = 7.64; }, /in tenths/], [r => { r.shape = 'film'; delete r.number; r.film = { file: 'a.mp4', seconds: true }; r.picture = picture; }, /film\.seconds/],
    [r => { r.shape = 'film'; delete r.number; r.film = { file: 'a.mov', seconds: 4 }; r.picture = { ...picture, file: 'a.png' }; }, /ending in \.mp4\n.*ending in \.webp$/],
  ]) assert.match(wrong(change).join('\n'), words);
  const record = { ...good(), number: undefined, shape: 'film', film: { file: 'a.mp4', seconds: 4 }, picture };
  assert.match(faults(record, { today: TODAY, files: () => null }).join(), /films\/a\.mp4 does not exist/);
  assert.match(faults(record, { today: TODAY, files: () => 9e6 }).join(), /9000 KB, at most 2500/);
  assert.match(faults({ ...record, film: { file: 'a.mp4', seconds: 9 } }, { today: TODAY }).join(), /at most 5/);
});

test('files and addresses on this site must exist, spelled as they are on disk', () => {
  const play = url => faults({ ...good(), shape: 'play', number: undefined, play: { url, label: 'Play' }, picture: { file: 'living-skin.webp', alt: 'A fish.' } }, { today: TODAY, files: sizeOf });
  assert.deepEqual(play('../gate/index.html?x#y'), []);
  assert.deepEqual(play('../gate/'), []);
  for (const url of ['../gate/idnex.html', '../Gate/index.html', '../../outside.html']) assert.match(play(url).join(), /does not exist on this site/, url);
  assert.equal(sizeOf('pictures/Living-Skin.webp'), null);
});

test('a shared link shows the picture, at the size the page says', () => {
  const html = page([]), jpg = readFileSync(new URL('../results/preview.jpg', import.meta.url));
  let at = 2;
  while (!(jpg[at + 1] >= 0xc0 && jpg[at + 1] <= 0xc2)) at += 2 + jpg.readUInt16BE(at + 2);   // to the block that holds the size
  assert.ok(html.includes('<meta name="twitter:card" content="summary_large_image">') && /og:image:alt" content="[^"]+"/.test(html));
  assert.deepEqual(['width', 'height'].map(side => +html.match(`og:image:${side}" content="(\\d+)"`)[1]), [jpg.readUInt16BE(at + 7), jpg.readUInt16BE(at + 5)]);
});

test('words from a record cannot become markup', () => {
  const html = page([{ ...good(), id: 'x', title: '<img src=x onerror=a()>', project: '"><u>' }]);
  assert.ok(!html.includes('<img src=x') && !html.includes('"><u>'));
});

test('the newest get a room and older ones a line, so the page does not grow without end', () => {
  const html = page(Array.from({ length: ROOMS + 3 }, (_, k) => ({ ...good(), id: `r${k}`, title: `Result ${k}` })));
  assert.equal(html.match(/<section class="room/g).length, ROOMS);
  assert.equal(html.match(/<li id="r\d+">/g).length, 3);
  assert.ok(html.includes('id="older"'));
});

test('a guess can always be too high', () => {
  for (const value of [.4, 7.6, 40]) assert.ok(reach({ known: { value: 1 }, answer: { value } }) > value);
});

test('light turns as Schwarzschild’s solution says', () => {
  // Far away: 2/b + 15 pi / (16 b^2), the first two terms of the known series, with the hole's radius as the unit.
  for (const b of [50, 200, 1000]) assert.ok(Math.abs(turn(b) / (2 / b + 15 * Math.PI / (16 * b * b)) - 1) < .003, `b = ${b}`);
  // Close in: the angle grows like -ln(b / CAPTURE - 1) + ln(216 (7 - 4 sqrt 3)) - pi.
  for (const near of [1e-3, 1e-4]) assert.ok(Math.abs(turn(CAPTURE * (1 + near), 4000) - (-Math.log(near) + Math.log(216 * (7 - 4 * Math.sqrt(3))) - Math.PI)) < .01);
  assert.equal(turn(CAPTURE), Infinity);
  const all = table();
  assert.ok(all.every((angle, k) => Number.isFinite(angle) && (k === 0 || angle < all[k - 1])), 'the table falls away from the hole and stays finite');
});
