import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PDF, RECORD, pdfHash, problems, sourceHash } from './build-cv-pdf.mjs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('the CV as a PDF is the CV on the page', () => {
  const record = JSON.parse(readFileSync(RECORD, 'utf8'));
  assert.equal(record.source, sourceHash(), 'cv.html or style.css changed: run node scripts/build-cv-pdf.mjs');
  assert.equal(record.pdf, pdfHash(), 'the PDF is not the one that was printed: run node scripts/build-cv-pdf.mjs');
});

test('the PDF has two pages, real letters and no path from the computer it was made on', () => {
  const pdf = readFileSync(PDF);
  assert.deepEqual(problems(pdf), []);
  const spoilt = (from, to) => problems(Buffer.from(pdf.toString('latin1').replaceAll(from, to), 'latin1')).length;
  assert.ok(spoilt('/Subtype /Type0', '/Subtype /Type3'));
  assert.ok(spoilt('Newsreader', 'Times'));
  assert.ok(spoilt('mailto:', 'file:///C:/'));
  assert.ok(spoilt(/\/Type\s*\/Page\b/g, '/Type /Pages'));
});

test('the CV can be reached from the portfolio at the top, in both menus and beside the contact details', () => {
  const page = 'href="../CV/cv.html"';
  for (const file of ['hero', 'app', 'contact']) assert.ok(read(`Portfolio/portfolio/${file}.jsx`).includes(page), file);
  const menu = read('Portfolio/portfolio.html').split('id="mobile-nav"')[1].split('</dialog>')[0];
  assert.ok(menu.includes(page), 'phone menu');
  assert.ok(read('Portfolio/portfolio/contact.jsx').includes('href="../CV/Cristian-Tcaci-CV.pdf"'));
  assert.ok(read('CV/cv.html').includes('<nav aria-label="Site"><a href="Cristian-Tcaci-CV.pdf">'));
});
