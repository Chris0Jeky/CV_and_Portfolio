# CV & Portfolio

Cristian Tcaci's static [portfolio](https://chris0jeky.github.io/CV_and_Portfolio/),
with project case studies and three CV layouts.

- [Front page](index.html): what I can automate for a small team, and the work that shows it.
- [The fleet](fleet/index.html): how one person runs a fleet of agents, drawn from public pull requests.
- [Results](results/index.html): finished work, newest first. [How to add one](results/README.md).
- [Portfolio](Portfolio/portfolio.html) and [project case studies](Portfolio/projects/).
- CV layouts: [standard](CV/cv.html), [academic](CV/cv-academic.html), [in depth, three pages](CV/cv-in-depth.html).

## Preview locally

From the checkout root, run a local server on loopback, then open
[http://127.0.0.1:8000/](http://127.0.0.1:8000/). The root page is the front page; it links to the portfolio and the CV.

```sh
python -m http.server --bind 127.0.0.1 8000
```

The repository contains the built assets, so you do not need to build just to preview.
No live site is changed by serving this local copy.

## Edit and verify

With Node.js installed, restore dependencies from the lockfile and run the checks:

```sh
npm ci --ignore-scripts
npm test
npm run check:links
```

`npm test` checks the committed JSX output, the SDK wiring, and script behavior.
`npm run check:links` checks relative paths in published HTML, not external sites
or real browser interactions. Browser checks are a separate step for UI changes.

For changes to [portfolio JSX sources](Portfolio/portfolio/), run `npm run build`
and include the regenerated `Portfolio/portfolio/dist/` files in the same PR.
After any change to `CV/cv.html` or `CV/style.css`, run `node scripts/build-cv-pdf.mjs` (it needs Chrome) and
commit the new `CV/Cristian-Tcaci-CV.pdf` and `CV/cv-pdf.json` with it; `npm test` fails while the PDF is behind.
See [AGENTS.md](AGENTS.md) for project conventions. The live site is served from
`main`; work on a separate branch rather than pushing an unreviewed change there.
