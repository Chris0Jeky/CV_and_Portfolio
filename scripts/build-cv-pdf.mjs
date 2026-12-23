// Prints CV/cv.html to CV/Cristian-Tcaci-CV.pdf with a local Chrome, and writes down which words and styles it was
// printed from, so that `npm test` can tell when the page has moved on and the file has not.
// Run: node scripts/build-cv-pdf.mjs            needs Chrome (or CHROME=<path>) and the network, for the fonts
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const cv = name => new URL(`../CV/${name}`, import.meta.url);
export const PDF = cv('Cristian-Tcaci-CV.pdf');
export const RECORD = cv('cv-pdf.json');

const sha = data => createHash('sha256').update(data).digest('hex');
export const sourceHash = () => sha(['cv.html', 'style.css'].map(name => readFileSync(cv(name), 'utf8').replaceAll('\r\n', '\n')).join('\0'));
export const pdfHash = () => sha(readFileSync(PDF));

/** What is wrong with a printed CV, in words. An empty list is a good one. */
export function problems(pdf) {
  const text = pdf.toString('latin1');
  const found = [];
  const pages = text.match(/\/Type\s*\/Page\b/g)?.length ?? 0;
  if (pages !== 2) found.push(`it has ${pages} pages, not two`);
  for (const font of ['Newsreader', 'IBMPlexSans']) if (!text.includes(font)) found.push(`${font} is missing, so the fonts did not arrive`);
  if (/\/Subtype\s*\/Type3\b/.test(text)) found.push('some letters are drawings, which breaks words for programs that read it');
  if (!text.includes('mailto:')) found.push('the mail link cannot be pressed');
  if (/file:|127\.0\.0\.1|localhost/i.test(text)) found.push('it names a place on this computer');
  return found;
}

function main() {
  const chrome = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium']
    .find(path => path && existsSync(path));
  if (!chrome) throw new Error('Chrome was not found. Set CHROME to its path.');
  const work = mkdtempSync(join(tmpdir(), 'cv-pdf-'));
  try {
    const out = join(work, 'cv.pdf');
    execFileSync(chrome, ['--headless', '--disable-gpu', `--user-data-dir=${join(work, 'profile')}`, '--no-first-run',
      '--virtual-time-budget=15000',
      // A browser Google Fonts does not know is sent one plain font file for each weight. Variable fonts end up in the
      // PDF as drawings (Type 3), and some of the programs that read CVs then break words: "gm ail.com".
      '--user-agent=cv-pdf', '--no-pdf-header-footer', `--print-to-pdf=${out}`, cv('cv.html').href], { stdio: 'ignore', timeout: 60000 });
    const pdf = readFileSync(out);
    const wrong = problems(pdf);
    if (wrong.length) throw new Error(`Nothing was written: ${wrong.join('; ')}.`);
    writeFileSync(PDF, pdf);
    writeFileSync(RECORD, `${JSON.stringify({ source: sourceHash(), pdf: sha(pdf) }, null, 2)}\n`);
    console.log(`wrote CV/Cristian-Tcaci-CV.pdf, ${Math.round(pdf.length / 1024)} KB, two pages`);
  } finally {
    rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main();
