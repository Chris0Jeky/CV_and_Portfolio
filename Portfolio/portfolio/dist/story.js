/* Generated from portfolio/story.jsx by scripts/build-jsx.mjs (@babel/standalone 7.29.0); edit the .jsx and rebuild. */
"use strict";

function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/* global React, SectionHeader */

// One rule, seven tools: a line of proof for each and something to open, then a closer look at four things.
// The layout lives in portfolio.html (.ledger and .plate), because it changes shape on a phone.
// Each line is backed by the project's public README, source or live page; Taskdeck's by its section of this page.
// Check it there before changing a word.
var LEDGER = [{
  name: 'Loomward',
  kind: 'file map · prototype',
  href: '#tool-loomward',
  proof: 'Is your disk full? See what fills it, and what you would lose if a folder were gone. It reads only the folders you pick, and does not move, rename or delete your files.',
  open: {
    label: 'Try a sketch of it',
    href: '../loomward/'
  }
}, {
  name: 'Taskdeck',
  kind: 'task board · beta',
  href: '#feature-taskdeck',
  proof: 'Turns a pasted email or a loose note into a drafted change to your board. The draft waits until you click apply.',
  open: {
    label: 'See a sample board',
    href: '#taskdeck-board'
  }
}, {
  name: 'Heedline',
  kind: 'browser guard · pre-alpha',
  href: '#tool-heedline',
  proof: 'Can stop a risky click, usually asks about a risky password form, and gives its reasons. It makes no network calls.',
  open: {
    label: 'See its fake CAPTCHA warning',
    href: 'https://chris0jeky.github.io/NavSentinel/',
    pb: 'navsentinel'
  }
}, {
  name: 'Local Asset Studio',
  kind: 'pictures and 3D · personal',
  href: '#tool-studio',
  proof: 'Saves the recipe behind each picture it makes. An agent can inspect a picture, but only a person can accept it.',
  open: {
    label: 'See a picture and its recipe',
    href: '../lanternkeeper/'
  }
}, {
  name: 'Alibi',
  kind: 'puzzle cabinet · live',
  proof: 'Hints never read the stored answer. Only a separate reveal does, and it places nothing until you confirm.',
  open: {
    label: 'Play a case',
    href: 'https://alibi-after-hours-preview.commit-atlas.workers.dev/'
  }
}];
var AGENT_LEDGER = [{
  name: 'agent-harness',
  kind: 'the rules · open source',
  href: '#feature-workshop',
  proof: 'Sets how much checking a change needs before it goes in. The more a mistake could cost, the more it asks for.',
  open: {
    label: 'Try to beat its merge rules',
    href: '../gate/'
  }
}, {
  name: 'estate-atlas',
  kind: 'the map · open source',
  href: '#feature-workshop',
  proof: 'Checks an architecture map against the code in git. If a file or passage the map points to is gone, the check fails.',
  open: {
    label: 'Open an example map',
    href: 'https://chris0jeky.github.io/estate-atlas/example/shop-atlas.html'
  }
}];
window.CommonThread = function CommonThread() {
  return /*#__PURE__*/React.createElement("section", {
    id: "thread",
    className: "thread",
    style: {
      padding: '64px 0'
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "container"
  }, /*#__PURE__*/React.createElement(SectionHeader, {
    num: "02.75",
    kicker: "The common thread",
    title: "One principle, seven tools."
  }), /*#__PURE__*/React.createElement("div", {
    className: "thread-lead"
  }, /*#__PURE__*/React.createElement("p", {
    className: "pull-quote"
  }, "Show the evidence. Leave the decision to a person."), /*#__PURE__*/React.createElement("p", null, "Files, task boards, browsers, pictures, puzzles: five different jobs, one rule. These tools run locally, show their working and leave the last word to a person. Heedline bends it: a hijacked click cannot wait, so it may stop one first and then say why.")), /*#__PURE__*/React.createElement("div", {
    className: "ledger"
  }, LEDGER.map(function (t) {
    return /*#__PURE__*/React.createElement(LedgerRow, _extends({
      key: t.name
    }, t));
  }), /*#__PURE__*/React.createElement("p", {
    className: "ledger-turn"
  }, "Two more are for the work itself. Coding agents do much of the typing, and can merge many changes without asking me, so a change goes in on checks that ran, not on an agent\u2019s word."), AGENT_LEDGER.map(function (t) {
    return /*#__PURE__*/React.createElement(LedgerRow, _extends({
      key: t.name
    }, t));
  })), /*#__PURE__*/React.createElement("p", {
    className: "label thread-sub"
  }, "Three of them up close, and the agents that help build them"), /*#__PURE__*/React.createElement(Plate, {
    id: "tool-loomward",
    shape: "wide",
    num: "050",
    name: "Loomward",
    tone: "var(--teal)",
    meta: "Rust \xB7 Svelte \xB7 Tauri \xB7 research prototype",
    image: {
      src: 'images/tools/loomward-atlas.webp',
      w: 1800,
      h: 1331,
      phone: 'images/tools/loomward-atlas-phone.webp',
      pw: 796,
      ph: 840,
      alt: 'Loomward’s atlas: folders drawn as woven blocks sized by how much they hold, with colours for what they belong to. Sizes that could not be read are marked unknown.'
    },
    caption: "The atlas, on invented folders.",
    links: [{
      label: 'Try it on a made-up folder',
      href: '../loomward/'
    }, {
      label: 'Windows test builds',
      href: 'https://github.com/Chris0Jeky/Loomward/releases'
    }, {
      label: 'Repo',
      href: 'https://github.com/Chris0Jeky/Loomward'
    }]
  }, /*#__PURE__*/React.createElement("p", null, "Is your disk full? Pick the folders to look at, and Loomward shows what takes the room and which files have the same content. Where it could not look it says so instead of showing a zero."), /*#__PURE__*/React.createElement("p", null, "It does not move, rename or delete your files. The Windows builds are unsigned and early."), /*#__PURE__*/React.createElement("p", null, "Newest, in the nightly test builds: \u201CMake room\u201D proposes what could move to another drive, and you do the moving. \u201CIf it were gone\u201D takes a folder away and says what you would really lose, counting a file as safe only after comparing it with its copy byte by byte.")), /*#__PURE__*/React.createElement("div", {
    className: "plate-pair"
  }, /*#__PURE__*/React.createElement(Plate, {
    id: "tool-studio",
    shape: "tall",
    num: "049",
    name: "Local Asset Studio",
    tone: "var(--forest)",
    meta: "Python \xB7 ComfyUI \xB7 one 16 GB GPU",
    image: {
      src: 'images/tools/studio-review.webp',
      w: 800,
      h: 937,
      alt: 'The studio’s review queue, one of three: a teal and copper lantern above the buttons Keep, Needs work, Not this and Skip.'
    },
    caption: "The review queue, with my own Blender lantern in it.",
    links: [{
      label: 'Repo',
      href: 'https://github.com/Chris0Jeky/local-asset-studio'
    }]
  }, /*#__PURE__*/React.createElement("p", null, "A finished run says nothing about whether the hand is right or the licence allows the use. So made and accepted are separate marks, an agent cannot give the second, and licensing stays a question of its own."), /*#__PURE__*/React.createElement("p", null, "Measuring helped too. Two launcher settings took one route from 17.7\xA0s to about 1\xA0s per step, and SDXL decode spill fell from 3.7\xA0GB to under 0.2\xA0GB in September 2026.")), /*#__PURE__*/React.createElement(Plate, {
    id: "tool-heedline",
    shape: "low",
    num: "037",
    name: "Heedline",
    tone: "var(--rouge)",
    meta: "TypeScript \xB7 Chrome MV3 \xB7 pre-alpha",
    image: {
      src: 'images/tools/heedline-prompt.webp',
      w: 1182,
      h: 855,
      phone: 'images/tools/heedline-prompt-phone.webp',
      pw: 684,
      ph: 1088,
      alt: 'Heedline’s prompt, “Credential submit blocked”: risk score 100, six reasons such as “Form submits to a different host than the page”, and buttons to cancel, proceed once or trust the site.'
    },
    caption: "A made-up login page from its own test gym.",
    links: [{
      label: 'See its fake CAPTCHA warning',
      href: 'https://chris0jeky.github.io/NavSentinel/',
      pb: 'navsentinel',
      kind: 'site'
    }, {
      label: 'How the scoring works',
      href: '#feature-heedline'
    }, {
      label: 'Repo',
      href: 'https://github.com/Chris0Jeky/NavSentinel',
      pb: 'navsentinel'
    }]
  }, /*#__PURE__*/React.createElement("p", null, "This password was about to go to a different address from the page asking for it. Heedline held it, listed its reasons and offered the choice. It works out the score on your machine and looks nothing up."))), /*#__PURE__*/React.createElement(Plate, {
    id: "tool-fleet",
    shape: "fleet",
    num: "051",
    name: "The fleet",
    tone: "var(--teal)",
    meta: "Coding agents \xB7 the rules they work under",
    image: {
      src: 'images/tools/fleet-chart.webp',
      w: 1200,
      h: 1199,
      alt: 'A sea chart: small black ships, each a pull request, cross to harbours named after projects such as Alibi, Heedline and WealthLens. A few outlined ships turn back.'
    },
    caption: "The chart of the fleet, stopped at 30 September 2026. An outlined ship was closed without merging.",
    links: [{
      label: 'Open the chart',
      href: '../fleet/index.html'
    }, {
      label: 'The public tools behind it',
      href: '#feature-workshop'
    }]
  }, /*#__PURE__*/React.createElement("p", null, "Agents do most of the typing in my own projects, and the rule covers them too. An agent\u2019s word that something is finished counts for nothing: a change needs checks that ran and, unless it is small and safe, a reviewer that never saw the author\u2019s reasoning."), /*#__PURE__*/React.createElement("p", null, "I choose what to build, set those rules, and settle what only a person should. The chart of the fleet draws my public pull requests, since May 2026, as ships."))));
};
function LedgerRow(_ref) {
  var name = _ref.name,
    kind = _ref.kind,
    href = _ref.href,
    proof = _ref.proof,
    open = _ref.open;
  var away = open.href.startsWith('https:');
  return /*#__PURE__*/React.createElement("div", {
    className: "ledger-row"
  }, /*#__PURE__*/React.createElement("div", {
    className: "ledger-tool"
  }, /*#__PURE__*/React.createElement("h3", null, href ? /*#__PURE__*/React.createElement("a", {
    href: href
  }, name) : name), /*#__PURE__*/React.createElement("div", {
    className: "label"
  }, kind)), /*#__PURE__*/React.createElement("p", null, proof), /*#__PURE__*/React.createElement("a", _extends({
    className: "ledger-open",
    href: open.href
  }, away ? {
    target: '_blank',
    rel: 'noopener noreferrer',
    'aria-label': "".concat(name, ": ").concat(open.label, " (opens in a new tab)")
  } : {}, open.pb ? {
    'data-pb-project': open.pb,
    'data-pb-link': 'site'
  } : {}), away ? '↗' : '→', " ", open.label));
}
function Plate(_ref2) {
  var id = _ref2.id,
    shape = _ref2.shape,
    num = _ref2.num,
    name = _ref2.name,
    tone = _ref2.tone,
    meta = _ref2.meta,
    image = _ref2.image,
    caption = _ref2.caption,
    links = _ref2.links,
    children = _ref2.children;
  return /*#__PURE__*/React.createElement("article", {
    id: id,
    className: "plate plate-".concat(shape),
    style: {
      '--tone': tone
    }
  }, /*#__PURE__*/React.createElement("header", null, /*#__PURE__*/React.createElement("div", {
    className: "label"
  }, "\u2116 ", num), /*#__PURE__*/React.createElement("h3", null, name), /*#__PURE__*/React.createElement("div", {
    className: "label"
  }, meta)), /*#__PURE__*/React.createElement("figure", null, /*#__PURE__*/React.createElement("picture", null, image.phone && /*#__PURE__*/React.createElement("source", {
    media: "(max-width: 600px)",
    srcSet: image.phone,
    width: image.pw,
    height: image.ph
  }), /*#__PURE__*/React.createElement("img", {
    src: image.src,
    width: image.w,
    height: image.h,
    alt: image.alt,
    loading: "lazy",
    decoding: "async"
  })), /*#__PURE__*/React.createElement("figcaption", null, caption)), /*#__PURE__*/React.createElement("div", {
    className: "plate-text"
  }, children, /*#__PURE__*/React.createElement("div", {
    className: "plate-links"
  }, links.map(function (l) {
    var away = l.href.startsWith('https:');
    return /*#__PURE__*/React.createElement("a", _extends({
      key: l.href,
      href: l.href
    }, away ? {
      target: '_blank',
      rel: 'noopener noreferrer',
      'aria-label': "".concat(name, ": ").concat(l.label, " (opens in a new tab)")
    } : {}, l.pb ? {
      'data-pb-project': l.pb,
      'data-pb-link': l.kind || 'repo'
    } : {}), away ? '↗' : '→', " ", l.label);
  }))));
}
