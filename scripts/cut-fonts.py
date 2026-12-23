"""Cut the portfolio page's fonts down to the characters and weights it uses.

    py -3 -m pip install fonttools brotli
    py -3 scripts/cut-fonts.py

Run it again whenever the page gains a character it did not have; scripts/portfolio-fonts.test.mjs says when.
Newsreader and Caveat are cut here from their originals and kept in Portfolio/fonts, with their licences. IBM Plex
reserves its name for unaltered copies, so Google keeps serving it, asked only for the characters in the link this writes.
"""
import html, io, json, pathlib, re, urllib.parse, urllib.request

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

SOURCE = "https://raw.githubusercontent.com/google/fonts/ba5b6e57f9ba58c967fbe54dafb5eaa12fcc77c9/ofl/"
PAGE = pathlib.Path(__file__).resolve().parent.parent / "Portfolio"
OUT = PAGE / "fonts"
CUTS = {
    "newsreader.woff2": ("newsreader/Newsreader[opsz,wght].ttf", {"wght": (400, 700)}),
    "newsreader-italic.woff2": ("newsreader/Newsreader-Italic[opsz,wght].ttf", {"wght": (300, 500)}),
    "caveat.woff2": ("caveat/Caveat[wght].ttf", {"wght": 400}),
    "caveat-games.woff2": ("caveat/Caveat[wght].ttf", {"wght": 400}),
}
# The handwriting on the page itself. Only the games write more by hand, so the rest waits in its own file.
HAND = '— Chris rhymes w/ "lychee"'
PLEX = ["ibmplexsans/IBMPlexSans[wdth,wght].ttf", "ibmplexmono/IBMPlexMono-Regular.ttf"]
LINK = "https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600;700&family=IBM+Plex+Sans:wght@400..700&display=swap&text="


def fetch(name):
    with urllib.request.urlopen(SOURCE + urllib.parse.quote(name), timeout=60) as answer:
        return answer.read()


def characters():
    """Every printable ASCII character, and every other one written anywhere in the page's sources, with its capital."""
    found = set(map(chr, range(32, 127)))
    for file in [PAGE / "portfolio.html", PAGE / "pulseboard.js", *(PAGE / "portfolio").glob("*.js*")]:
        text = re.sub(r"&text=[^\"]*", "", file.read_text("utf8"))
        text = html.unescape(re.sub(r"\\u\{?([0-9a-fA-F]{4,5})\}?", lambda m: chr(int(m[1], 16)), text))
        found |= {c for c in text + text.upper() if ord(c) > 159}   # the page sets some words in capitals with CSS
    return found


def main():
    used, held = characters(), {}
    OUT.mkdir(exist_ok=True)
    for name, (source, limits) in CUTS.items():
        font = instancer.instantiateVariableFont(TTFont(io.BytesIO(fetch(source)), recalcTimestamp=False), limits)
        options = subset.Options(flavor="woff2", hinting=False)
        cutter = subset.Subsetter(options)
        wanted = {"caveat.woff2": set(HAND), "caveat-games.woff2": used - set(HAND)}.get(name, used)
        cutter.populate(text="".join(wanted))
        cutter.subset(font)
        subset.save_font(font, OUT / name, options)
        held[name] = "".join(sorted(wanted & set(map(chr, font.getBestCmap()))))
        print(name, round((OUT / name).stat().st_size / 1024, 1), "KB", len(held[name]), "characters")
    for family in ("newsreader", "caveat"):
        (OUT / f"OFL-{family}.txt").write_bytes(fetch(family + "/OFL.txt"))
    plex = used & set().union(*(map(chr, TTFont(io.BytesIO(fetch(name))).getBestCmap()) for name in PLEX))
    held["IBM Plex"] = "".join(sorted(plex))
    held["none"] = "".join(sorted(used - set("".join(held.values()))))   # drawn by the device's own symbol font
    (OUT / "characters.json").write_text(json.dumps(held, ensure_ascii=False, indent=1) + "\n", "utf8", newline="\n")
    page = PAGE / "portfolio.html"
    text = page.read_bytes().decode("utf8")
    text, links = re.subn(r'https://fonts\.googleapis\.com/css2\?[^"]*', lambda _: LINK + urllib.parse.quote(held["IBM Plex"], safe=""), text)
    assert links == 1, "portfolio.html should have one Google Fonts link"
    page.write_bytes(text.encode("utf8"))


main()
