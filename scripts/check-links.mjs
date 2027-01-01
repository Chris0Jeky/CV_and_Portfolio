// Checks that every relative link in the published HTML resolves to a file in this repository, so the site works
// unchanged at any base path: the GitHub Pages project path today, a custom domain's root later.
// Also lists the absolute references to the current GitHub Pages origin, which a domain cutover must review.
// Run: node scripts/check-links.mjs [--touchpoints]   (no dependencies; exits 1 on a broken link)
// Tests: node --test scripts/   (checkSite is the pure entry point they exercise)
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ORIGIN = 'chris0jeky.github.io';
// This site's own address, or the bare origin (Pulseboard registers the origin alone). Links to the owner's other
// GitHub Pages projects are not touchpoints: they keep working when this site moves. The repository name needs a
// boundary after it, so a look-alike such as CV_and_Portfolio-old does not count.
const SELF = /chris0jeky\.github\.io(?:\/CV_and_Portfolio(?![\w.-])|\/?(?=$|[\s"'`<>),;]|\.(?:\s|$)))/i;
// Reference-only copies of earlier site versions; AGENTS.md says not to edit them, so they are not checked.
const SKIP_DIRS = new Set(['.git', '.claude', 'node_modules', 'archive']);
const SOURCE_EXT = /\.(html|jsx|js|mjs|json|md)$/;
// These two name the origin on purpose (the regex above, its fixtures), so they are not touchpoints.
const SELF_FILES = new Set(['scripts/check-links.mjs', 'scripts/check-links.test.mjs']);
// A page is read as comments, whole scripts and styles, and tags, whichever starts first, so a "<!--" inside a script
// or a quoted attribute cannot open a comment that hides the live HTML after it. An unclosed comment runs to the end.
// As in a browser, a quote opens a value only after "=", so a stray one (title=Cris's) does not hide the tag.
const INSIDE_TAG = `(?:=\\s*(?:"[^"]*"|'[^']*')|=(?!\\s*["'])|[^=>])*`;
const MARKUP = new RegExp(`<!--[\\s\\S]*?(?:-->|$)|(<(script|style)(?=[\\s/>])${INSIDE_TAG}>)[\\s\\S]*?</\\2\\s*>|(<[a-z]${INSIDE_TAG}>)`, 'gi');
const ATTRIBUTE = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

const decodeReferences = text => text.replace(/&(?:#x([\da-f]+)|#(\d+)|(amp|lt|gt|quot|apos));/gi, (whole, hex, decimal, name) => {
  if (name) return NAMED[name.toLowerCase()];
  const code = hex ? parseInt(hex, 16) : Number(decimal);
  return code <= 0x10ffff ? String.fromCodePoint(code) : whole;
});

// Every href and src in the live tags of a page. A script or style gives only its opening tag (its own src is a real
// link): its body is code or CSS, where `const src = f()` or `a[href=x]` is not an attribute.
function* links(text) {
  for (const [, raw, , tag] of text.matchAll(MARKUP)) {
    if (!raw && !tag) continue;
    for (const [, name, double, single, bare] of (raw ?? tag).slice(1, -1).matchAll(ATTRIBUTE)) {
      const value = double ?? single ?? bare;
      if (value !== undefined && /^(?:(?:xlink:)?href|src)$/i.test(name)) yield decodeReferences(value).trim();
    }
  }
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      if (!SKIP_DIRS.has(name)) walk(path, out);
    } else {
      out.push(path);
    }
  }
  return out;
}

// Decodes each path component on its own, so %23 is a literal "#" and %2F cannot smuggle in a separator.
// Returns the decoded components, or a string naming why the path cannot be decoded.
function decodeComponents(path) {
  const parts = [];
  for (const raw of path.split('/')) {
    let part;
    try {
      part = decodeURIComponent(raw);
    } catch {
      return 'has invalid percent-encoding';
    }
    if (/[/\\]/.test(part)) return 'encodes a path separator';
    parts.push(part);
  }
  return parts;
}

// Pages serve from a case-sensitive file system, but Windows and macOS checkouts are not, so a mis-cased link works
// locally and 404s live. Compare each component's spelling with its parent's listing; a directory needs an index.html,
// and an address that ends in a slash needs a directory.
function resolvesExactly(root, resolved, asDirectory, directoryEntries) {
  const where = relative(root, resolved);
  if (where === '..' || where.startsWith(`..${sep}`) || isAbsolute(where)) return false;
  let current = root;
  for (const part of where ? where.split(sep) : []) {
    if (!directoryEntries(current)?.has(part)) return false;
    current = join(current, part);
  }
  if (!existsSync(current)) return false;
  if (!statSync(current).isDirectory()) return !asDirectory;
  return Boolean(directoryEntries(current)?.has('index.html')) && statSync(join(current, 'index.html')).isFile();
}

export function checkSite(rootDir) {
  const root = resolve(rootDir);
  const rel = path => relative(root, path).split(sep).join('/');
  const files = walk(root);
  const html = files.filter(path => path.endsWith('.html'));

  // One snapshot per check, populated only for directories a link actually uses. A new check sees edits.
  const listings = new Map();
  const directoryEntries = path => {
    if (!listings.has(path)) {
      try { listings.set(path, new Set(readdirSync(path))); }
      catch { listings.set(path, null); }
    }
    return listings.get(path);
  };
  const broken = [];
  let checked = 0;
  for (const file of html) {
    for (const target of links(readFileSync(file, 'utf8'))) {
      if (!target || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(target)) continue;
      const path = target.split(/[?#]/)[0];
      if (!path) continue;
      checked += 1;
      // A leading slash would resolve against the host root, which moves when the base path changes.
      if (path.startsWith('/')) {
        broken.push(`${rel(file)}: root-absolute link "${target}" breaks when the base path changes`);
        continue;
      }
      const parts = decodeComponents(path);
      if (typeof parts === 'string') {
        broken.push(`${rel(file)}: "${target}" ${parts}`);
        continue;
      }
      if (!resolvesExactly(root, resolve(dirname(file), ...parts), ['', '.', '..'].includes(parts.at(-1)), directoryEntries)) {
        broken.push(`${rel(file)}: "${target}" does not resolve to a file in the repository (exact case, directory needs index.html)`);
      }
    }
  }

  const touchpoints = [];
  for (const file of files.filter(path => SOURCE_EXT.test(path) && !SELF_FILES.has(rel(path)))) {
    readFileSync(file, 'utf8').split('\n').forEach((line, index) => {
      if (SELF.test(line)) touchpoints.push(`${rel(file)}:${index + 1}`);
    });
  }

  return { broken, touchpoints, checked, htmlCount: html.length, cname: existsSync(join(root, 'CNAME')) };
}

function main() {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const { broken, touchpoints, checked, htmlCount, cname } = checkSite(root);
  console.log(`checked ${checked} relative links in ${htmlCount} HTML files (archive excluded)`);
  console.log(`custom domain: ${cname ? 'root CNAME present' : 'inactive (no root CNAME)'}`);
  console.log(`${touchpoints.length} lines reference this site's ${ORIGIN} address; review them at a domain cutover (--touchpoints lists them)`);
  if (process.argv.includes('--touchpoints')) for (const line of touchpoints) console.log(`  ${line}`);
  if (broken.length) {
    for (const line of broken) console.error(`BROKEN ${line}`);
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main();
