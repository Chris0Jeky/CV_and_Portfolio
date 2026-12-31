/* global React, SectionHeader */

// One rule, seven tools: a line of proof for each and something to open, then a closer look at four things.
// The layout lives in portfolio.html (.ledger and .plate), because it changes shape on a phone.
// Each line is backed by the project's public README, source or live page; Taskdeck's by its section of this page.
// Check it there before changing a word.
const LEDGER = [
  { name: 'Loomward', kind: 'file map · prototype', href: '#tool-loomward',
    proof: 'Is your disk full? See what fills it, and what you would lose if a folder were gone. It reads only the folders you pick, and does not move, rename or delete your files.',
    open: { label: 'Try a sketch of it', href: '../loomward/' } },
  { name: 'Taskdeck', kind: 'task board · beta', href: '#feature-taskdeck',
    proof: 'Turns a pasted email or a loose note into a drafted change to your board. The draft waits until you click apply.',
    open: { label: 'See a sample board', href: '#taskdeck-board' } },
  { name: 'Heedline', kind: 'browser guard · pre-alpha', href: '#tool-heedline',
    proof: 'Can stop a risky click, usually asks about a risky password form, and gives its reasons. It makes no network calls.',
    open: { label: 'See its fake CAPTCHA warning', href: 'https://chris0jeky.github.io/NavSentinel/', pb: 'navsentinel' } },
  { name: 'Local Asset Studio', kind: 'pictures and 3D · personal', href: '#tool-studio',
    proof: 'Saves the recipe behind each picture it makes. An agent can inspect a picture, but only a person can accept it.',
    open: { label: 'See a picture and its recipe', href: '../lanternkeeper/' } },
  { name: 'Alibi', kind: 'puzzle cabinet · live',
    proof: 'Hints never read the stored answer. Only a separate reveal does, and it places nothing until you confirm.',
    open: { label: 'Play a case', href: 'https://alibi-after-hours-preview.commit-atlas.workers.dev/' } },
];

const AGENT_LEDGER = [
  { name: 'agent-harness', kind: 'the rules · open source', href: '#feature-workshop',
    proof: 'Sets how much checking a change needs before it goes in. The more a mistake could cost, the more it asks for.',
    open: { label: 'Try to beat its merge rules', href: '../gate/' } },
  { name: 'estate-atlas', kind: 'the map · open source', href: '#feature-workshop',
    proof: 'Checks an architecture map against the code in git. If a file or passage the map points to is gone, the check fails.',
    open: { label: 'Open an example map', href: 'https://chris0jeky.github.io/estate-atlas/example/shop-atlas.html' } },
];

window.CommonThread = function CommonThread() {
  return (
    <section id="thread" className="thread" style={{ padding: '64px 0' }}>
      <div className="container">
        <SectionHeader num="02.75" kicker="The common thread" title="One principle, seven tools." />

        <div className="thread-lead">
          <p className="pull-quote">Show the evidence. Leave the decision to a person.</p>
          <p>
            Files, task boards, browsers, pictures, puzzles: five different jobs, one rule. These tools
            run locally, show their working and leave the last word to a person. Heedline bends
            it: a hijacked click cannot wait, so it may stop one first and then say why.
          </p>
        </div>

        <div className="ledger">
          {LEDGER.map((t) => <LedgerRow key={t.name} {...t} />)}
          <p className="ledger-turn">
            Two more are for the work itself. Coding agents do much of the typing, and can merge many
            changes without asking me, so a change goes in on checks that ran, not on an agent’s word.
          </p>
          {AGENT_LEDGER.map((t) => <LedgerRow key={t.name} {...t} />)}
        </div>
        <p className="label thread-sub">Three of them up close, and the agents that help build them</p>

        <Plate id="tool-loomward" shape="wide" num="050" name="Loomward" tone="var(--teal)"
          meta="Rust · Svelte · Tauri · research prototype"
          image={{ src: 'images/tools/loomward-atlas.webp', w: 1800, h: 1331,
            phone: 'images/tools/loomward-atlas-phone.webp', pw: 796, ph: 840,
            alt: 'Loomward’s atlas: folders drawn as woven blocks sized by how much they hold, with colours for what they belong to. Sizes that could not be read are marked unknown.' }}
          caption="The atlas, on invented folders."
          links={[{ label: 'Try it on a made-up folder', href: '../loomward/' },
            { label: 'Windows test builds', href: 'https://github.com/Chris0Jeky/Loomward/releases' },
            { label: 'Repo', href: 'https://github.com/Chris0Jeky/Loomward' }]}>
          <p>
            Is your disk full? Pick the folders to look at, and Loomward shows what takes the room
            and which files have the same content. Where it could not look it says so instead of
            showing a zero.
          </p>
          <p>
            It does not move, rename or delete your files. The Windows builds are unsigned and early.
          </p>
          <p>
            Newest, in the nightly test builds: “Make room” proposes what could move to another drive, and you do the moving.
            “If it were gone” takes a folder away and says what you would really lose,
            counting a file as safe only after comparing it with its copy byte by byte.
          </p>
        </Plate>

        <div className="plate-pair">
          <Plate id="tool-studio" shape="tall" num="049" name="Local Asset Studio" tone="var(--forest)"
            meta="Python · ComfyUI · one 16 GB GPU"
            image={{ src: 'images/tools/studio-review.webp', w: 800, h: 937,
              alt: 'The studio’s review queue, one of three: a teal and copper lantern above the buttons Keep, Needs work, Not this and Skip.' }}
            caption="The review queue, with my own Blender lantern in it."
            links={[{ label: 'Repo', href: 'https://github.com/Chris0Jeky/local-asset-studio' }]}>
            <p>
              A finished run says nothing about whether the hand is right or the licence allows the
              use. So made and accepted are separate marks, an agent cannot give the second, and
              licensing stays a question of its own.
            </p>
            <p>
              Measuring helped too. Two launcher settings took one route from 17.7 s to about 1 s
              per step, and SDXL decode spill fell from 3.7 GB to under 0.2 GB in September 2026.
            </p>
          </Plate>

          <Plate id="tool-heedline" shape="low" num="037" name="Heedline" tone="var(--rouge)"
            meta="TypeScript · Chrome MV3 · pre-alpha"
            image={{ src: 'images/tools/heedline-prompt.webp', w: 1182, h: 855,
              phone: 'images/tools/heedline-prompt-phone.webp', pw: 684, ph: 1088,
              alt: 'Heedline’s prompt, “Credential submit blocked”: risk score 100, six reasons such as “Form submits to a different host than the page”, and buttons to cancel, proceed once or trust the site.' }}
            caption="A made-up login page from its own test gym."
            links={[{ label: 'See its fake CAPTCHA warning', href: 'https://chris0jeky.github.io/NavSentinel/', pb: 'navsentinel', kind: 'site' },
              { label: 'How the scoring works', href: '#feature-heedline' },
              { label: 'Repo', href: 'https://github.com/Chris0Jeky/NavSentinel', pb: 'navsentinel' }]}>
            <p>
              This password was about to go to a different address from the page asking for it.
              Heedline held it, listed its reasons and offered the choice. It works out the score on
              your machine and looks nothing up.
            </p>
          </Plate>
        </div>

        <Plate id="tool-fleet" shape="fleet" num="051" name="The fleet" tone="var(--teal)"
          meta="Coding agents · the rules they work under"
          image={{ src: 'images/tools/fleet-chart.webp', w: 1200, h: 1199,
            alt: 'A sea chart: small black ships, each a pull request, cross to harbours named after projects such as Alibi, Heedline and WealthLens. A few outlined ships turn back.' }}
          caption="The chart of the fleet, stopped at 30 September 2026. An outlined ship was closed without merging."
          links={[{ label: 'Open the chart', href: '../fleet/index.html' },
            { label: 'The public tools behind it', href: '#feature-workshop' }]}>
          <p>
            Agents do most of the typing in my own projects, and the rule covers them too. An
            agent’s word that something is finished counts for nothing: a change needs checks that
            ran and, unless it is small and safe, a reviewer that never saw the author’s reasoning.
          </p>
          <p>
            I choose what to build, set those rules, and settle what only a person should. The chart of the fleet draws my public pull requests, since May 2026, as ships.
          </p>
        </Plate>
      </div>
    </section>
  );
};

function LedgerRow({ name, kind, href, proof, open }) {
  const away = open.href.startsWith('https:');
  return (
    <div className="ledger-row">
      <div className="ledger-tool">
        <h3>{href ? <a href={href}>{name}</a> : name}</h3>
        <div className="label">{kind}</div>
      </div>
      <p>{proof}</p>
      <a className="ledger-open" href={open.href}
        {...(away ? { target: '_blank', rel: 'noopener noreferrer', 'aria-label': `${name}: ${open.label} (opens in a new tab)` } : {})}
        {...(open.pb ? { 'data-pb-project': open.pb, 'data-pb-link': 'site' } : {})}>
        {away ? '↗' : '→'} {open.label}</a>
    </div>
  );
}

function Plate({ id, shape, num, name, tone, meta, image, caption, links, children }) {
  return (
    <article id={id} className={`plate plate-${shape}`} style={{ '--tone': tone }}>
      <header>
        <div className="label">№ {num}</div>
        <h3>{name}</h3>
        <div className="label">{meta}</div>
      </header>
      <figure>
        <picture>
          {image.phone && <source media="(max-width: 600px)" srcSet={image.phone} width={image.pw} height={image.ph} />}
          <img src={image.src} width={image.w} height={image.h} alt={image.alt} loading="lazy" decoding="async" />
        </picture>
        <figcaption>{caption}</figcaption>
      </figure>
      <div className="plate-text">
        {children}
        <div className="plate-links">
          {links.map((l) => {
            const away = l.href.startsWith('https:');
            return (
              <a key={l.href} href={l.href}
                {...(away ? { target: '_blank', rel: 'noopener noreferrer', 'aria-label': `${name}: ${l.label} (opens in a new tab)` } : {})}
                {...(l.pb ? { 'data-pb-project': l.pb, 'data-pb-link': l.kind || 'repo' } : {})}>
                {away ? '↗' : '→'} {l.label}</a>
            );
          })}
        </div>
      </div>
    </article>
  );
}
