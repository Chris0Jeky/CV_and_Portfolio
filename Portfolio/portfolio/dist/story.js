/* Generated from portfolio/story.jsx by scripts/build-jsx.mjs (@babel/standalone 7.29.0); edit the .jsx and rebuild. */
"use strict";

function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/* global React, SectionHeader */

// One rule, seven tools: a ledger of who does what, then a closer look at four of them.
// The layout lives in portfolio.html (.ledger and .plate), because it changes shape on a phone.
var LEDGER = [{
  name: 'Loomward',
  kind: 'file memory · prototype',
  href: '#tool-loomward',
  does: 'Maps the folders you grant it: what a file seems to belong to, where it lives, and what it could not read.',
  yours: 'Moving, renaming or deleting any of those files. It does none of that.'
}, {
  name: 'Taskdeck',
  kind: 'task board · beta',
  href: '#feature-taskdeck',
  does: 'Turns a pasted email or a loose note into a drafted change to your board.',
  yours: 'Approving it. The draft waits for you.'
}, {
  name: 'Heedline',
  kind: 'browser guard · pre-alpha',
  href: '#tool-heedline',
  does: 'Scores clicks and password forms as they happen. It can stop a risky click, usually asks about a risky password form, and shows its reasons.',
  yours: 'What happens next, when it asks: cancel, go on once, or trust the site.'
}, {
  name: 'Local Asset Studio',
  kind: 'pictures and 3D · personal',
  href: '#tool-studio',
  does: 'Makes pictures on my own GPU and keeps the recipe beside each one.',
  yours: 'Whether a picture is any good. An agent’s opinion does not count as a yes.'
}, {
  name: 'Alibi',
  kind: 'puzzle cabinet · live',
  href: 'https://alibi-after-hours-preview.commit-atlas.workers.dev/',
  external: true,
  does: 'Sets the puzzle and, if you ask for a hint, explains the deduction.',
  yours: 'The move.'
}, {
  name: 'Focus',
  kind: 'daily screen · private',
  does: 'Shows me one task I have already chosen.',
  yours: 'What comes next. It reorders nothing by itself.'
}, {
  name: 'The console',
  kind: 'agent watch · private',
  does: 'Shows what my coding agents are doing, and can stop them.',
  yours: 'Merging, deleting and deploying. It has no button for any of them.'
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
  }, "Show the evidence. Leave the decision to a person."), /*#__PURE__*/React.createElement("p", null, "I build tools for very different jobs: files, task boards, browsers, pictures, puzzles. They share that one rule. Heedline bends it: a hijacked click cannot wait for an answer, so it may stop one first and then say why.")), /*#__PURE__*/React.createElement(Fold, {
    title: "What each tool does, and what it leaves to you"
  }, /*#__PURE__*/React.createElement("div", {
    className: "ledger"
  }, /*#__PURE__*/React.createElement("div", {
    className: "ledger-head",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("span", {
    className: "label"
  }, "The tool"), /*#__PURE__*/React.createElement("span", {
    className: "label"
  }, "does this by itself"), /*#__PURE__*/React.createElement("span", {
    className: "label"
  }, "leaves this to you")), LEDGER.map(function (t) {
    return /*#__PURE__*/React.createElement(LedgerRow, _extends({
      key: t.name
    }, t));
  }))), /*#__PURE__*/React.createElement("p", {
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
  }, /*#__PURE__*/React.createElement("p", null, "What is this file part of, where does it live, and may anything act on it? Most disk tools blur the three. Loomward keeps them apart, and where it could not look it says so instead of showing a zero."), /*#__PURE__*/React.createElement("p", null, "It does not move, rename or delete your files. The Windows builds are unsigned and early."), /*#__PURE__*/React.createElement("p", null, "Newest, in the nightly test builds: \u201CIf it were gone\u201D. Take a folder away and it says what you would really lose, counting a file as safe only after comparing it with its copy byte by byte.")), /*#__PURE__*/React.createElement("div", {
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
      label: 'See it catch a fake CAPTCHA',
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
    caption: "The front-page chart, stopped at 30 September 2026. An outlined ship was closed without merging.",
    links: [{
      label: 'Open the chart',
      href: '../index.html'
    }, {
      label: 'The public tools behind it',
      href: '#feature-workshop'
    }]
  }, /*#__PURE__*/React.createElement("p", null, "Agents do most of the typing in my own projects, and the rule covers them too. An agent\u2019s word that something is finished counts for nothing: a change needs checks that ran and, unless it is small and safe, a reviewer that never saw the author\u2019s reasoning."), /*#__PURE__*/React.createElement("p", null, "I choose what to build, set those rules, and settle what only a person should. The front page draws my public pull requests, since May 2026, as ships."))));
};
function LedgerRow(_ref) {
  var name = _ref.name,
    kind = _ref.kind,
    href = _ref.href,
    external = _ref.external,
    does = _ref.does,
    yours = _ref.yours;
  return /*#__PURE__*/React.createElement("div", {
    className: "ledger-row"
  }, /*#__PURE__*/React.createElement("div", {
    className: "ledger-tool"
  }, /*#__PURE__*/React.createElement("h3", null, href ? /*#__PURE__*/React.createElement("a", _extends({
    href: href
  }, external ? {
    target: '_blank',
    rel: 'noopener noreferrer',
    'aria-label': "".concat(name, " (opens in a new tab)")
  } : {}), name) : name), /*#__PURE__*/React.createElement("div", {
    className: "label"
  }, kind)), /*#__PURE__*/React.createElement("dl", null, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("dt", {
    className: "label"
  }, "By itself"), /*#__PURE__*/React.createElement("dd", null, does)), /*#__PURE__*/React.createElement("div", {
    className: "ledger-yours"
  }, /*#__PURE__*/React.createElement("dt", {
    className: "label"
  }, "Yours"), /*#__PURE__*/React.createElement("dd", null, yours))));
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
