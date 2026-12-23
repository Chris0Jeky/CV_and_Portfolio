# Results

One page for finished work, newest first: https://chris0jeky.github.io/CV_and_Portfolio/results/

## Add a result

1. Write one file, `records/<date>-<short-name>.json`. Copy the record below and change it.
2. If its shape needs a picture or a film, put that in `pictures/` or `films/`.
3. Run `npm run results`. It checks the record, says in words what is wrong, and writes `index.html`.
4. Look at the page at 390 and 1280 px (`python -m http.server --bind 127.0.0.1 8000`, then `/results/`).
5. Run `npm run results -- --online`. It asks GitHub whether the repository is public and opens every link.
6. Commit the record, its picture and `index.html`. Every push to `main` is live, so work on a branch.

There is no layout to do. The shape decides how the room looks, the date decides where it goes, and the picture also
hangs behind the black hole at the top. The newest eight get a room; older ones become a line under "Earlier".

## A record

```json
{
  "title": "A sealed case",
  "project": "Alibi",
  "repo": "Chris0Jeky/Alibi",
  "date": "2026-12-23",
  "state": "live",
  "what": "Solve a puzzle and send it to a friend, who breaks the wax and finds the board inside.",
  "proof": {
    "fact": "The link holds the puzzle’s name and version and nothing else: not your moves, not your time.",
    "source": "https://github.com/Chris0Jeky/Alibi/pull/1006",
    "read": "2026-12-23"
  },
  "open": { "url": "https://example.org/", "label": "Break this seal yourself" },
  "shape": "film",
  "film": { "file": "sealed-case.mp4", "seconds": 4 },
  "picture": { "file": "sealed-case.webp", "alt": "A cream envelope closed with red wax, lying in a pool of lamplight." }
}
```

- `what`: one plain sentence, at most 140 characters. What someone can do or see, not how it was made.
- `proof`: the one fact that shows it is true, where you read it, and the day you read it. Open the source and read the
  number there; do not copy it from a summary. No invented users, quotes or measurements.
- `date`: the day it was finished, the same as in the file name.
- `state`: `live` (anyone can open it now, so `open` is required), `sketch` (not finished, and the page says so) or
  `private`. A private result has no `open` and needs `"ownerSaidYes"` with the day the owner agreed to show it. This
  repository is public, so even an unmerged branch shows a record to everyone. Ask first.

## Choose the shape by what the result is

| `shape` | For | Its own fields |
| --- | --- | --- |
| `play` | something you can put a hand in | `"play": { "url", "label" }` and `picture`. The page at `url` opens in place when pressed, so it must allow framing: pages on chris0jeky.github.io do, Alibi does not |
| `compare` | the same thing before and after | `"compare": { "before": { "file", "alt", "label" }, "after": { ... } }`, two pictures of the same size, no `picture` |
| `number` | one number people guess wrong | `"number": { "question", "unit", "known": { "label", "value" }, "answer": { "label", "value" } }`, values up to 40, no picture. `question` gives the known value and asks for the other; `what` must not give the answer away |
| `film` | something that happens in a few seconds | `"film": { "file", "seconds" }` and `picture`, the first frame. Square, silent, dark at the edges, ending on the frame worth keeping |

Pictures are WebP, 1600 by 1000, at most 350 KB, with the thing itself in the middle, no
buttons or titles in them, and nothing that matters in the outer fifth: a phone cuts the sides off. Films are MP4
(H.264), at most 2.5 MB. `alt` says what is in the picture.

## How it is made

`page.html` is the frame round the rooms, `scripts/build-results.mjs` checks the records and writes `index.html`,
`style.css` holds the four shapes, `page.js` makes them answer, `sky.js` draws the opening and `bend.js` works out how
light turns near the hole. `scripts/results.test.mjs` tests the records, the builder and the angles.
