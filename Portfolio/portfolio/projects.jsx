/* global React, Sparkline, WealthLensFeature, NavSentinelFeature */
const { useState, useEffect, useRef, useMemo } = React;

window.Projects = function Projects() {
  return (
    <section id="projects" style={{ padding: '64px 0' }}>
      <div className="container">
        <SectionHeader num="03" kicker="Catalogue raisonné" title="Selected work." />

        {/* Featured: Metricalgo (employer work) with backtest demo */}
        <MetricalgoFeature />

        {/* Featured: Taskdeck */}
        <div id="feature-taskdeck" className="feature-anchor" style={{ marginTop: 64 }}>
          <TaskdeckFeature />
        </div>

        {/* Featured: the workshop (public agent-operations tools) */}
        <div id="feature-workshop" className="feature-anchor" style={{ marginTop: 64 }}>
          <WorkshopFeature />
        </div>

        {/* Featured: NavSentinel with CDS demo */}
        <div id="feature-heedline" className="feature-anchor" style={{ marginTop: 64 }}>
          <NavSentinelFeature />
        </div>

        {/* Featured: WealthLens */}
        <div style={{ marginTop: 64 }}>
          <WealthLensFeature />
        </div>

        {/* Featured: NPDL with live sim */}
        <div style={{ marginTop: 64 }}>
          <IPDFeature />
        </div>

        {/* Catalogue rows for the rest */}
        <div style={{ marginTop: 64 }}>
          <div className="label" style={{ marginBottom: 16 }}>The rest of the catalogue</div>
          {CATALOG.slice(0, 5).map((p) => <CatalogRow key={p.num} {...p} />)}
          <Fold title={`${CATALOG.length - 5} more, mostly older`}>
            {CATALOG.slice(5).map((p) => <CatalogRow key={p.num} {...p} />)}
          </Fold>
        </div>
      </div>
    </section>);

};

const TASKDECK_GPS = [
{ id: 'GP-01', title: 'Layer boundaries', body: 'Domain / application / infrastructure / API stay coherent. No forbidden dependency direction.' },
{ id: 'GP-02', title: 'Claims-first identity', body: 'Never trust caller-supplied identity. Derive it from authenticated claims.' },
{ id: 'GP-03', title: 'Stable error contracts', body: 'Predictable JSON errors. `errorCode`, non-empty `message`, consistent status semantics.' },
{ id: 'GP-04', title: 'Test & CI evidence', body: 'Behaviour changes ship with deterministic tests and verification commands.' },
{ id: 'GP-05', title: 'Canonical docs sync', body: 'Active docs stay aligned with shipped reality when behaviour or workflow changes.' },
{ id: 'GP-06', title: 'Review-first automation', body: 'Automation-originated board writes are proposal-first. No silent autonomy by default.' },
{ id: 'GP-07', title: 'Lightweight governance', body: 'Maintainable, low-brittleness checks over regex / policy sprawl.' },
{ id: 'GP-08', title: 'Legibility before breadth', body: 'No surface area ahead of a clear golden path. No orphan pages without a next step.' },
{ id: 'GP-09', title: 'Traceable agent expansion', body: 'No agent / autonomy breadth unless runs, policies, and artifacts stay inspectable.' },
{ id: 'GP-10', title: 'Explicit egress & telemetry', body: 'Every external destination disclosed. Local telemetry rejects user content by default.' }];


const CATALOG = [
{ num: '045', name: 'Alibi', cat: 'game · offline-first PWA · live', stack: 'JavaScript · PWA · Cloudflare',
  desc: 'An illustrated puzzle cabinet: hundreds of logic puzzles across thirteen families, mystery casebooks and a small house to wander, with device-local saves. No account, no subscription, no lives and no always-on connection. Newest: solve a crime scene, then send it to a friend as a sealed envelope.',
  links: [{ label: 'open a sealed case', href: 'https://alibi-after-hours-preview.commit-atlas.workers.dev/case/#/play/scene-02@1?sealed' }, { label: 'play', href: 'https://alibi-after-hours-preview.commit-atlas.workers.dev/' }, { label: 'repo', href: 'https://github.com/Chris0Jeky/Alibi' }] },
{ num: '030', name: 'SwarmingLilMen', cat: 'simulation · in your browser · live', stack: 'JavaScript · C# · .NET 8 · Raylib',
  desc: 'How does a crowd with no leader move as one? Fourteen simulations that run in the browser: circle a shoal of sardines as the dolphin, find the lowest valley under the fog, watch ants work a night market, let roads grow at night. Alongside them, a C# engine built on a Structure-of-Arrays layout, seeded and reproducible.',
  links: [{ label: 'be the dolphin', href: 'https://chris0jeky.github.io/SwarmingLilMen/bait-ball/index.html' }, { label: 'all fourteen', href: 'https://chris0jeky.github.io/SwarmingLilMen/' }, { label: 'repo', href: 'https://github.com/Chris0Jeky/SwarmingLilMen' }] },
{ num: '047', name: 'Developer Lens', cat: 'devtool · runs on your machine · live demo', stack: 'TypeScript · React · Node',
  desc: 'Where did the attention go? Replays months of commits, pull requests and reviews week by week, each repository drifting towards the centre as it takes more of the work. Every reading lists its evidence and what it cannot show, and it is not a productivity score. The demo runs on invented projects; your own history is read on your own computer.',
  links: [{ label: 'play the replay', href: 'https://chris0jeky.github.io/developer-lens/' }, { label: 'repo', href: 'https://github.com/Chris0Jeky/developer-lens' }] },
{ num: '046', name: 'MDviewer', cat: 'reader · in your browser · live', stack: 'TypeScript · Shiki · KaTeX',
  desc: 'A Markdown reader and editor whose PDFs keep tables, figures and code blocks whole when they fit on a page. The document never leaves the browser. There is a Windows app too, still a preview.',
  links: [{ label: 'try a sample document', href: 'https://mdviewer-c9r.pages.dev/' }, { label: 'repo', href: 'https://github.com/Chris0Jeky/MDviewer' }] },
{ num: '044', name: 'IdleHarbor', cat: 'utility · Windows · v0.2.0', stack: 'C++20 · Win32',
  desc: 'Keeps a Windows PC awake while you wait for something long, and always shows its status and a way to stop it. It opens stopped, and the app has no network code and no telemetry.',
  links: [{ label: 'project site', href: 'https://chris0jeky.github.io/IdleHarbor/' }, { label: 'repo', href: 'https://github.com/Chris0Jeky/IdleHarbor' }] },
{ num: '038', name: 'RepoScope', cat: 'devtool · offline · 100% local', stack: 'C# / .NET 8 · LibGit2Sharp · Vue 3',
  desc: 'Git repository analyzer that runs on your machine and stays there. CLI + Vue dashboard + static HTML reports. File-level hotspots, code churn over time, contributor patterns. The kind of insight you used to need a SaaS dashboard and a credit card for.',
  links: [{ label: 'repo', href: 'https://github.com/Chris0Jeky/RepoScope' }] },
{ num: '036', name: 'DevFoundry', cat: 'toolbox · cli + ui · offline', stack: 'C# · .NET 8 · Vue 3',
  desc: 'An offline Swiss-army knife: JSON formatter, JSON⇄YAML, Base64, URL encoder, UUID, MD5/SHA, JWT decoder, timestamp converter, case converter, text diff, colour converter — 11 tools sharing one core, none of them sending your data to a random website that has "free" in the title.',
  links: [{ label: 'repo', href: 'https://github.com/Chris0Jeky/DevFoundry' }] },
{ num: '035', name: 'Historical Stats Tools', cat: 'finance · analytics', stack: 'Python · MySQL',
  desc: 'A suite of statistical tools that crunches historical options data into validated inputs for backtests.' },
{ num: '034', name: 'AgentForge', cat: 'devtool · agent orchestration', stack: 'Python 3.11 · git worktrees · MCP · GitHub CLI',
  desc: 'A local-first "agent farm" for running multiple coding agents without them stepping on each other. Each task gets its own git worktree, the orchestrator handles spawning, harness checks, PR comment commands, MCP toolkit sync, and policy-as-code. Trust-first automation for the case where the automation itself is plural.',
  links: [{ label: 'repo', href: 'https://github.com/Chris0Jeky/AgentForgeProject' }] },
{ num: '029', name: 'EduHub', cat: 'edtech · fullstack · coursework', stack: 'Vue · Node · MongoDB',
  desc: 'University coursework: an after-school lessons shop with a Vue 2 frontend and a Node/Express API over MongoDB. The frontend is still online; the API behind it is switched off.',
  links: [{ label: 'open the shop front', href: 'https://chris0jeky.github.io/EduHub-Vue-Client/' }, { label: 'case study', href: 'projects/eduhub-case-study.html' }] },
{ num: '028', name: 'AI Data Analytics Suite', cat: 'ml · dual model', stack: 'Python · PyTorch · scikit-learn',
  desc: 'Team coursework, two models. A random forest predicts exam scores from messy data (R² 0.68), and an LSTM tells fake news from real: 99.99% accurate in its best recorded run, 97.4% in another. Nearly every real article in that dataset names Reuters in its first line, so my faith in the second model is calibrated accordingly.',
  links: [{ label: 'repo', href: 'https://github.com/Chris0Jeky/AI-Data-Analytics-Suite-Python' }, { label: 'case study', href: 'projects/ai-analytics-case-study.html' }] },
{ num: '027', name: 'Java ML Classifiers (from scratch)', cat: 'ml · educational', stack: 'Java · no libraries',
  desc: '15+ machine-learning classifiers — k-NN, SVM, MLP, the lot — implemented from scratch in pure Java for digit recognition. The kind of project you do once so you never wonder how it works again.',
  links: [{ label: 'repo', href: 'https://github.com/Chris0Jeky/Java-ML-Classifiers-From-Scratch' }, { label: 'case study', href: 'projects/ml-digit-recognition.html' }] },
{ num: '026', name: 'Celestial Siege', cat: 'game · realtime · multiplayer', stack: 'C++17 · HTML5 Canvas · WebSocket',
  desc: 'Real-time multiplayer tower defence with a C++ WebSocket game server, HTML5 Canvas frontend, and a JSON-based client-server protocol. The least forgiving WebSocket use-case there is: low latency, high frequency, no excuses.',
  links: [{ label: 'repo', href: 'https://github.com/Chris0Jeky/Celestial-Siege' }] },
{ num: '022', name: 'Thread-safe C++ Music Library', cat: 'systems · c++17', stack: 'C++17 · std::thread',
  desc: 'Thread-safe music library with its own search engine and full metadata support. In one of its tests a writer changes a track 200 times while a reader checks that the copy it holds stays the same.',
  links: [{ label: 'project page', href: 'https://chris0jeky.github.io/CPP-ThreadSafe-Music-Library/' }, { label: 'case study', href: 'projects/cpp-audio-library.html' }] }];


/* ============ WORKSHOP FEATURE ============ */
const WORKSHOP_TOOLS = [
{ name: 'agent-harness', role: 'the rules',
  line: 'A tier ladder that scales review with blast radius, guarded worktree tooling, and an experimental replay lab for checking policy changes.',
  links: [{ label: 'replay lab', href: 'https://chris0jeky.github.io/agent-harness/docs/POLICY_LAB.html' }, { label: 'repo', href: 'https://github.com/Chris0Jeky/agent-harness' }] },
{ name: 'estate-atlas', role: 'the map',
  line: 'Components, contracts and flows in one JSON file, each claim proven against git, real traffic laid over the flows, drawn as an offline HTML atlas.',
  links: [{ label: 'docs', href: 'https://chris0jeky.github.io/estate-atlas/' }, { label: 'repo', href: 'https://github.com/Chris0Jeky/estate-atlas' }] },
{ name: 'Pulseboard', role: 'the pulse',
  line: 'Product signals, synthetic probes and release context in one desk, producing an evidence-backed next check instead of a score. Runs on Cloudflare Workers and D1.',
  links: [{ label: 'try the desk on sample data', href: 'https://pulseboard-observatory.commit-atlas.workers.dev/?demo=release' }, { label: 'repo', href: 'https://github.com/Chris0Jeky/Pulseboard' }] },
{ name: 'CommitAtlas', role: 'the public view',
  line: 'GitHub analytics and a portfolio Studio where every reading names its source, window and freshness, and stale data is marked stale. Its stories draw ten projects, from CPython to curl, as islands in one sea.',
  links: [{ label: 'watch ten projects rise', href: 'https://commit-atlas.commit-atlas.workers.dev/story' }, { label: 'studio', href: 'https://commit-atlas.commit-atlas.workers.dev/studio' }, { label: 'repo', href: 'https://github.com/Chris0Jeky/CommitAtlas' }] }];


function WorkshopFeature() {
  return (
    <article style={{ borderTop: '1px solid var(--rule)', paddingTop: 32 }}>
      <FeatureHeader num="048" name="The Workshop" cat="Open source · Agent operations · Evidence"
      years="2026 — active" team="four public repositories" tone="teal" />

      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 48 }}>
        <div>
          <p className="dropcap" style={{ fontSize: 18, lineHeight: 1.65, marginTop: 0 }}>
            I run coding agents across a few dozen repositories, so one question comes up
            every day: when an agent (or I) changes something, how do we know it was right?{' '}
            <em style={{ color: 'var(--teal)' }}>The workshop</em> is the public half of my
            answer: four tools, each covering one part of it. <strong>agent-harness</strong> sets the rules, so a
            sandbox runs free and a production repository earns extra checks.{' '}
            <strong>estate-atlas</strong> keeps the architecture map honest by proving it
            against git. <strong>Pulseboard</strong> watches what actually ships, and{' '}
            <strong>CommitAtlas</strong> shows the public side.
          </p>
          <p style={{ fontSize: 16, lineHeight: 1.7, color: 'var(--ink-2)' }}>
            Each one produces evidence and says plainly what it does not know, which turns out
            to be the hard part. They are small (standard-library Python or a few edge
            services) and built alongside the agents they keep in line.
          </p>
        </div>

        <div className="term">
          <span className="term-label">$ cat workshop.rules</span>
          <div><span className="prompt">▸</span> checks scale with <span className="ok">blast radius</span>; a sandbox runs free.</div>
          <div><span className="prompt">▸</span> a map nobody can prove against git is a <span className="warn">rumour</span>.</div>
          <div><span className="prompt">▸</span> stale data is labelled <span className="warn">stale</span>, never painted healthy.</div>
          <div><span className="prompt">▸</span> evidence first; the <span className="cyan">verdict</span> stays with a person.</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 24, marginTop: 32 }}>
        {WORKSHOP_TOOLS.map((t) =>
        <div key={t.name} style={{ border: '1px solid var(--rule)', padding: '16px 18px', background: 'var(--paper-2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
              <h4 style={{ fontFamily: 'var(--serif)', fontSize: 24, fontWeight: 400, letterSpacing: '-0.01em', margin: 0 }}>{t.name}</h4>
              <div className="label" style={{ color: 'var(--teal)' }}>{t.role}</div>
            </div>
            <div style={{ fontFamily: 'var(--sans)', fontSize: 13.5, color: 'var(--ink-dim)', lineHeight: 1.55, marginTop: 8 }}>{t.line}</div>
            <div className="tool-links">
              {t.links.map((l) => <ToolLink key={l.href} name={t.name} {...l} />)}
            </div>
          </div>
        )}
      </div>
    </article>);

}

/* ============ METRICALGO FEATURE ============ */
function MetricalgoFeature() {
  return (
    <article>
      <FeatureHeader num="042" name="Metricalgo" cat="Options analytics · closed beta"
      years="Jul 2025 — present" team="software engineer"
      tone="rouge" />

      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 48 }}>
        <div>
          <p className="dropcap" style={{ fontSize: 18, lineHeight: 1.65, marginTop: 0 }}>
            <em style={{ color: 'var(--rouge)' }}>Metricalgo</em> is an options analytics
            platform in closed beta, where I work as a software engineer. I built its <strong>AI research
            assistant</strong>. The model sees only a summary of backtests the user can see,
            tied to a content hash, so a changed result returns a conflict instead of a stale
            answer. Tool output is stripped of provider role markers, escaped and wrapped before
            it re-enters the model.
          </p>
          <Fold title="How the assistant and the backtests work">
          <p style={{ fontSize: 16, lineHeight: 1.7, color: 'var(--ink-2)' }}>
            Each tool call's arguments are schema-checked and every call is recorded by a
            policy layer. Admin tools re-check the user's role in the database at execution
            time, in case it was revoked mid-conversation. Credit is reserved before any
            provider call and released even if the client drops the stream.
          </p>
          <p style={{ fontSize: 16, lineHeight: 1.7, color: 'var(--ink-2)' }}>
            On the backtest side, profiling showed row loading dominated, so I built an indexed
            in-memory options store with normalised strikes, an optional Parquet and DuckDB
            reader that produces identical state, and an atomic warm cache, over a legacy MySQL
            store kept read-only. Every run is stamped with the engine version and input hashes.
          </p>
          </Fold>
          <div style={{ marginTop: 20, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {['React', 'SSE', 'Tool calling', 'Policy layer', 'MySQL', 'Parquet', 'DuckDB', 'QuantLib', 'Decimal', 'Mutation tests'].map((s) =>
            <span key={s} style={{
              fontFamily: 'var(--mono)', fontSize: 11, padding: '3px 8px',
              border: '1px solid var(--rule)', color: 'var(--ink-2)'
            }}>{s}</span>
            )}
          </div>
        </div>

        <BacktestDemo />
      </div>

      {/* Field note */}
      <Fold title="Metricalgo, in five notes">
      <div className="term" style={{ marginTop: 32 }}>
        <span className="term-label">$ tail -f architecture.notes</span>
        <div><span className="prompt">▸</span> the assistant only sees what the user can see; a <span className="ok">content hash</span> catches a changed result.</div>
        <div><span className="prompt">▸</span> tool arguments are <span className="ok">schema-checked</span>; every call is recorded by a policy layer.</div>
        <div><span className="prompt">▸</span> admin tools re-check the role in the database <span className="cyan">at execution time</span>.</div>
        <div><span className="prompt">▸</span> a written calculation spec is the authority for P&amp;L and fees, checked by an independent Decimal reference calculator.</div>
        <div><span className="prompt">▸</span> golden cases, QuantLib cross-checks and mutation tests guard the engine.</div>
      </div>
      </Fold>
    </article>);

}

function BacktestDemo() {
  const [fast, setFast] = useState(10);
  const [slow, setSlow] = useState(40);
  const [vol, setVol] = useState(50);

  // generative strategy result based on inputs
  const data = useMemo(() => {
    const N = 120;
    const seed = (fast * 31 + slow * 7 + vol * 13) % 1000;
    const rand = (i) => {
      const x = Math.sin(seed + i * 1.7) * 10000;
      return x - Math.floor(x);
    };
    const series = [100];
    for (let i = 1; i < N; i++) {
      const trend = (fast - slow) / 80;
      const noise = (rand(i) - 0.5) * (vol / 25);
      series.push(Math.max(50, series[i - 1] * (1 + trend * 0.005 + noise * 0.012)));
    }
    return series;
  }, [fast, slow, vol]);

  const start = data[0],end = data[data.length - 1];
  const pct = (end - start) / start * 100;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const dd = (min - max) / max * 100;

  return (
    <div data-tilt style={{
      border: '1.5px solid var(--rule)', boxShadow: '4px 4px 0 var(--rouge)',
      background: 'var(--paper-2)', padding: 0
    }}>
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '10px 16px', borderBottom: '1px solid var(--rule)',
        fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-dim)'
      }}>
        <span><span style={{ color: pct > 0 ? 'var(--forest)' : 'var(--rouge)' }} className="pulse">●</span> LIVE BACKTEST · MA-CROSS</span>
        <span>SAMPLE · NOT FINANCIAL ADVICE</span>
      </div>

      <div style={{ padding: 18 }}>
        {/* result */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
          <div>
            <div className="label" style={{ fontSize: 9 }}>RETURN</div>
            <div style={{ fontFamily: 'var(--serif)', fontSize: 32, fontWeight: 400,
              color: pct > 0 ? 'var(--forest)' : 'var(--rouge)', lineHeight: 1, letterSpacing: '-0.02em' }}>
              {pct > 0 ? '+' : ''}{pct.toFixed(1)}%
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="label" style={{ fontSize: 9 }}>MAX DD</div>
            <div style={{ fontFamily: 'var(--mono)', fontSize: 14, color: 'var(--ink-2)' }}>{dd.toFixed(1)}%</div>
          </div>
        </div>

        <div style={{ height: 80, color: pct > 0 ? 'var(--forest)' : 'var(--rouge)', marginBottom: 16 }}>
          <Sparkline data={data} color="currentColor" height={80} />
        </div>

        {/* sliders */}
        <ParamRow label="Fast MA" value={fast} min={2} max={30} unit="d"
        onChange={setFast} />
        <ParamRow label="Slow MA" value={slow} min={20} max={120} unit="d"
        onChange={setSlow} />
        <ParamRow label="Volatility" value={vol} min={10} max={100} unit="·"
        onChange={setVol} />
      </div>

      <div style={{
        borderTop: '1px solid var(--rule)', padding: '10px 16px',
        background: 'var(--paper-3)',
        fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-mute)',
        letterSpacing: '0.1em', textTransform: 'uppercase'
      }}>
        Fig. 3 — a toy moving-average demo, not the product. Drag the sliders.
      </div>
    </div>);

}

function ParamRow({ label, value, min, max, onChange, unit }) {
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-dim)', marginBottom: 4 }}>
        <span>{label}</span>
        <span style={{ color: 'var(--ink)' }}>{value}{unit}</span>
      </div>
      <input type="range" aria-label={label} aria-valuetext={unit === 'd' ? `${value} days` : undefined}
        min={min} max={max} value={value} onChange={(e) => onChange(+e.target.value)} />
    </div>);

}

/* ============ TASKDECK FEATURE ============ */
function TaskdeckFeature() {
  return (
    <article style={{ borderTop: '1px solid var(--rule)', paddingTop: 32 }}>
      <FeatureHeader num="041" name="Taskdeck" cat="Local-first Devtool · Clean Architecture"
      years="2025 — active · v0.3.1 beta" team="solo · .NET 8 · Vue 3 · SQLite · MCP" tone="forest" />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 48 }}>
        <div>
          <p className="dropcap" style={{ fontSize: 18, lineHeight: 1.65, marginTop: 0 }}>
            <em style={{ color: 'var(--forest)' }}>Taskdeck</em> exists because most
            "AI productivity tools" mutate your data first and apologise later. Taskdeck
            does the opposite. The loop is{' '}
            <strong>Capture → Triage → Review → Apply</strong>:{' '}
            you paste anything (an email, a voice-note transcript, a checklist dump),
            it generates a structured <em>proposal diff</em> of what would change on
            your board, and <strong>the change waits</strong> until you click
            "apply." Built since v0.3.1 and not released yet: a key that lets an agent change
            a board directly. Those changes are recorded, and most can be undone until a
            later change touches the same fields.
          </p>
          <Fold title="How Taskdeck is built and tested">
          <p style={{ fontSize: 16, lineHeight: 1.65, color: 'var(--ink-2)' }}>
            Backend is .NET 8 ASP.NET Core + EF Core + SQLite, structured as a strict
            four-layer Clean Architecture (Domain → Application → Infrastructure → Api)
            with <strong>architecture tests mechanically enforcing layer purity</strong>
            — forbidden imports caught in CI before merge. Frontend is Vue 3 + TypeScript
            + Pinia + Vite + Tailwind. Realtime via SignalR with claims-derived
            authorisation. <strong>9,799 tests</strong> at the May 2026 count: 6,532 backend (incl. FsCheck
            property tests + fuzz tests), 3,267 frontend unit + integration, plus 24 Playwright E2E
            and k6 load profiles. CI ships CycloneDX SBOMs and SLSA provenance.
          </p>
          <p style={{ fontSize: 16, lineHeight: 1.65, color: 'var(--ink-2)' }}>
            LLM is multi-provider behind <code style={{ fontFamily: 'var(--mono)', fontSize: 14, background: 'var(--paper-3)', padding: '0 4px' }}>ILlmProvider</code>:
            Mock (deterministic, default), OpenAI, or any OpenAI-compatible endpoint you point it
            at. All config-gated, never on by accident. The chat-to-proposal pipeline asks the model for structured
            JSON, parses to planner calls, and falls back to a static regex-based intent
            classifier when parsing fails. The LLM is a tool, not a coworker.
          </p>
          <p style={{ fontSize: 16, lineHeight: 1.65, color: 'var(--ink-2)' }}>
            Three workspace modes (<em>guided</em> / <em>workbench</em> / <em>agent</em>),
            partitioned rate limiting, full OWASP baseline (CSP, X-Frame-Options, HSTS),
            OpenTelemetry instrumentation, and an MCP server for tool extensibility. The
            kind of plumbing you usually have to apologise for shipping without.
          </p>
          </Fold>
          <div style={{ marginTop: 16, padding: 14,
            background: 'var(--paper-2)', border: '1px solid var(--rule)',
            borderLeft: '4px solid var(--forest)' }}>
            <div className="label" style={{ marginBottom: 6, color: 'var(--forest)' }}>What Taskdeck is NOT</div>
            <div style={{ fontFamily: 'var(--mono)', fontSize: 12, lineHeight: 1.7, color: 'var(--ink-2)' }}>
              <div><span style={{ color: 'var(--rouge)' }}>✕</span> not a cloud SaaS (yet)</div>
              <div><span style={{ color: 'var(--rouge)' }}>✕</span> not a team platform (boards can be shared, but it is built for one person)</div>
              <div><span style={{ color: 'var(--rouge)' }}>✕</span> not an autonomous AI agent</div>
            </div>
          </div>

          <div style={{ marginTop: 16, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {['.NET 8', 'EF Core', 'SQLite', 'Vue 3', 'TypeScript', 'Pinia', 'Tailwind', 'SignalR', 'MCP', 'OpenTelemetry', 'CycloneDX SBOM', 'xUnit', 'FsCheck', 'k6', 'Playwright'].map((s) =>
            <span key={s} style={{
              fontFamily: 'var(--mono)', fontSize: 11, padding: '3px 8px',
              border: '1px solid var(--rule)', color: 'var(--ink-2)'
            }}>{s}</span>
            )}
          </div>
          <div style={{ marginTop: 20, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <a className="btn" href="https://github.com/Chris0Jeky/Taskdeck-Releases/releases/latest" target="_blank" rel="noopener" data-pb-project="taskdeck" data-pb-link="site"
            style={{ borderColor: 'var(--forest)', color: 'var(--forest)' }}>↗ Download for Windows</a>
            <a className="btn" href="#contact">▷ Beta interest</a>
          </div>
        </div>

        {/* Visual: a simulated Taskdeck UI */}
        <TaskdeckMock />
      </div>

      {/* Golden Principles — repo invariants */}
      <div style={{ marginTop: 32 }}>
        <Fold title="Taskdeck's ten rules for its own code">
          <div className="label" style={{ marginBottom: 10 }}>
            Fig. 5 — Taskdeck's repo invariants · <em>10 Golden Principles</em>
          </div>
          <div style={{
            border: '1.5px solid var(--rule)', background: 'var(--paper-2)',
            padding: 20
          }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px 32px' }}>
              {TASKDECK_GPS.map((gp) =>
              <div key={gp.id} style={{ display: 'grid', gridTemplateColumns: '64px 1fr', gap: 10, alignItems: 'baseline', padding: '6px 0', borderBottom: '1px dashed var(--rule)' }}>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--forest)', fontWeight: 700, letterSpacing: '0.08em' }}>
                    {gp.id}
                  </span>
                  <div>
                    <div style={{ fontFamily: 'var(--serif)', fontSize: 14, fontWeight: 500, color: 'var(--ink)', letterSpacing: '-0.005em' }}>
                      {gp.title}
                    </div>
                    <div style={{ fontFamily: 'var(--sans)', fontSize: 11.5, color: 'var(--ink-dim)', lineHeight: 1.4, marginTop: 2 }}>
                      {gp.body}
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--rule)',
              fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-mute)' }}>
              // mechanically enforced by check-golden-principles.mjs. yes, the principles themselves have a CI check.
            </div>
          </div>
        </Fold>
      </div>
    </article>);

}

function TaskdeckMock() {
  const [tick, setTick] = useState(0);
  const LOG_LINES = [
    { t: '14:02:11', lvl: 'ok',    msg: 'proposal #4811 applied · 3 cards moved' },
    { t: '14:02:09', lvl: 'dim',   msg: 'audit.append → boards/jeky/audit.jsonl' },
    { t: '14:01:58', lvl: 'warn',  msg: 'reviewer touched 2 fields · re-validating' },
    { t: '14:01:42', lvl: 'cyan',  msg: 'llm: mock → parsed 1 instruction in 4ms' },
    { t: '14:01:30', lvl: 'ok',    msg: 'capture 0x7f · classified → triage' },
    { t: '14:01:18', lvl: 'dim',   msg: 'signalR · 1 client subscribed' },
    { t: '14:00:55', lvl: 'rouge', msg: 'rejected · stale baseline · no apply' },
    { t: '14:00:41', lvl: 'ok',    msg: 'GP-06 check passed · proposal-first ✓' },
    { t: '14:00:22', lvl: 'cyan',  msg: 'CI · all checks passed' },
  ];
  useEffect(() => {
    const id = setInterval(() => setTick((t) => (t + 1) % LOG_LINES.length), 1700);
    return () => clearInterval(id);
  }, []);
  const visible = [];
  for (let i = 0; i < 5; i++) {
    visible.push(LOG_LINES[(tick + i) % LOG_LINES.length]);
  }
  const lvlColor = {
    ok: 'var(--term-green)', warn: 'var(--term-amber)',
    cyan: 'var(--term-cyan)', rouge: 'var(--term-red)',
    dim: 'var(--term-dim)'
  };

  return (
    <div data-tilt style={{
      background: 'var(--term-bg)', color: 'var(--term-fg)',
      border: '1px solid #000', boxShadow: '6px 6px 0 var(--forest)',
      fontFamily: 'var(--mono)', fontSize: 12,
      alignSelf: 'start'
    }}>
      <div style={{
        display: 'flex', justifyContent: 'space-between',
        padding: '8px 12px', borderBottom: '1px solid #1a2329',
        color: 'var(--term-dim)', fontSize: 10, letterSpacing: '0.1em'
      }}>
        <span>TASKDECK · SAMPLE BOARD · v0.3.1</span>
        <span><span style={{ color: 'var(--term-green)' }}>●</span> SYNCED · OFFLINE</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 1, background: '#1a2329' }}>
        {[
        { title: 'CAPTURE', items: ['~ refactor scan stage', '~ write up case study', '~ retire jenkins-prod-2'] },
        { title: 'PROPOSED', items: ['+ add audit trail', '+ rename pipeline-77', '− deprecate legacy-aws-key'], badge: '3' },
        { title: 'APPLIED', items: ['✓ rotate scan secrets', '✓ split deploy stage', '✓ ship taskdeck v0.3.1'] }].
        map((col) =>
        <div key={col.title} style={{ background: 'var(--term-bg)', padding: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span style={{ color: 'var(--term-amber)', letterSpacing: '0.12em', fontSize: 10 }}>{col.title}</span>
              {col.badge && <span style={{
              background: 'var(--term-amber)', color: '#000',
              fontSize: 9, padding: '0 5px'
            }}>{col.badge}</span>}
            </div>
            {col.items.map((it, i) => {
            const sign = it[0];
            const color = sign === '+' ? 'var(--term-green)' : sign === '−' ? 'var(--term-red)' : sign === '✓' ? 'var(--term-dim)' : 'var(--term-fg)';
            return (
              <div key={i} style={{
                borderLeft: `2px solid ${color}`, paddingLeft: 8,
                marginBottom: 8, color: color, fontSize: 11.5, lineHeight: 1.4
              }}>{it}</div>);

          })}
          </div>
        )}
      </div>

      {/* Live audit tail — fills the right column nicely */}
      <div className="desk-only" style={{
        borderTop: '1px solid #1a2329', padding: '10px 14px',
        background: 'rgba(0,0,0,0.18)'
      }}>
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          marginBottom: 8
        }}>
          <span style={{ color: 'var(--term-amber)', letterSpacing: '0.14em', fontSize: 9 }}>
            $ tail -f ~/taskdeck.audit
          </span>
          <span style={{ color: 'var(--term-dim)', fontSize: 9, letterSpacing: '0.1em' }}>
            <span style={{ color: 'var(--term-green)' }} className="pulse">●</span> LIVE
          </span>
        </div>
        <div style={{ display: 'grid', gap: 4 }}>
          {visible.map((l, i) => (
            <div key={`${tick}-${i}`} style={{
              display: 'grid', gridTemplateColumns: '70px 1fr',
              gap: 10, fontSize: 11, lineHeight: 1.45,
              opacity: 1 - i * 0.18,
              transition: 'opacity 0.6s'
            }}>
              <span style={{ color: 'var(--term-mute)' }}>{l.t}</span>
              <span style={{ color: lvlColor[l.lvl] }}>
                {l.msg}{i === 0 ? <span className="blink" style={{ color: 'var(--term-fg)' }}>▍</span> : null}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Sparkline — illustrative CI history, not real builds */}
      <div className="desk-only" style={{
        borderTop: '1px solid #1a2329', padding: '10px 14px',
        display: 'grid', gridTemplateColumns: '1fr auto', alignItems: 'center', gap: 12
      }}>
        <div>
          <div style={{ color: 'var(--term-dim)', fontSize: 9, letterSpacing: '0.14em', marginBottom: 4 }}>
            CI · 24 BUILDS · SAMPLE DATA
          </div>
          <div style={{
            display: 'flex', alignItems: 'flex-end', gap: 2, height: 22
          }}>
            {Array.from({ length: 24 }, (_, i) => {
              const seed = Math.sin(i * 1.7) * 10000;
              const h = 6 + (Math.abs(seed - Math.floor(seed))) * 16;
              const failed = (i === 7 || i === 18);
              return (
                <div key={i} style={{
                  width: 4, height: h, background: failed ? 'var(--term-red)' : 'var(--term-green)',
                  opacity: 0.55 + (i / 24) * 0.45
                }} />
              );
            })}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ color: 'var(--term-green)', fontFamily: 'var(--mono)', fontSize: 16 }}>
            91.6%
          </div>
          <div style={{ color: 'var(--term-mute)', fontSize: 9, letterSpacing: '0.1em' }}>
            GREEN BUILDS
          </div>
        </div>
      </div>

      <div style={{
        padding: '8px 12px', borderTop: '1px solid #1a2329',
        fontSize: 10, color: 'var(--term-mute)', display: 'flex', justifyContent: 'space-between'
      }}>
        <span><span style={{ color: 'var(--term-amber)' }}>⌘ K</span> capture · <span style={{ color: 'var(--term-amber)' }}>⌘ ↩</span> apply · <span style={{ color: 'var(--term-amber)' }}>⌘ Z</span> reject</span>
        <span>local · ~/taskdeck.db</span>
      </div>
    </div>);

}

/* ============ N-IPD FEATURE — live simulation ============ */
function IPDFeature() {
  const [n, setN] = useState(8); // number of agents
  const [defectorRatio, setDefectorRatio] = useState(0.3);
  const [round, setRound] = useState(0);
  const [running, setRunning] = useState(true);
  const [grid, setGrid] = useState(() => initAgents(8, 0.3));
  const [coopHistory, setCoopHistory] = useState([0.7]);

  function initAgents(nn, dRatio) {
    return Array.from({ length: nn * nn }, () => Math.random() > dRatio ? 'C' : 'D');
  }

  // Reset when params change
  useEffect(() => {
    setGrid(initAgents(n, defectorRatio));
    setRound(0);
    setCoopHistory([1 - defectorRatio]);
  }, [n, defectorRatio]);

  // Tick simulation
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      setGrid((g) => stepAgents(g, n));
      setRound((r) => r + 1);
    }, 800);
    return () => clearInterval(t);
  }, [running, n]);

  // Track cooperation rate
  useEffect(() => {
    const coop = grid.filter((c) => c === 'C').length / grid.length;
    setCoopHistory((h) => [...h.slice(-39), coop]);
  }, [round]);

  function stepAgents(g, nn) {
    // Tit-for-Tat-ish: each cell looks at neighbors. If majority defect, defect. Else cooperate.
    return g.map((cell, i) => {
      const r = Math.floor(i / nn),c = i % nn;
      const neighbors = [];
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const rr = (r + dr + nn) % nn;
          const cc = (c + dc + nn) % nn;
          neighbors.push(g[rr * nn + cc]);
        }
      }
      const dCount = neighbors.filter((x) => x === 'D').length;
      // Slight noise + payoff bias toward dominant strategy
      if (dCount >= 5) return Math.random() < 0.85 ? 'D' : 'C';
      if (dCount <= 2) return Math.random() < 0.9 ? 'C' : 'D';
      return cell;
    });
  }

  const cellSize = 18;
  const coopRate = grid.filter((c) => c === 'C').length / grid.length;

  return (
    <article style={{ borderTop: '1px solid var(--rule)', paddingTop: 32 }}>
      <FeatureHeader num="031" name="N-Person Prisoner's Dilemma" cat="Research · Springer · SGAI-AI 2025"
      years="2023–2025 · published" team="lead author · presented" tone="gold" />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 48 }}>
        <div>
          <p className="dropcap" style={{ fontSize: 18, lineHeight: 1.65, marginTop: 0 }}>
            <em style={{ color: 'var(--gold)' }}>NPDL</em> — the N-Person Prisoner's
            Dilemma Learning framework — is a research codebase and accompanying
            paper exploring <em>cooperation emergence</em> in repeated multi-agent
            games. <strong>Published in Springer proceedings at SGAI-AI 2025</strong>,
            lead author, presented at conference.
          </p>
          <Fold title="The strategies, the networks and the citation">
          <p style={{ fontSize: 16, lineHeight: 1.65, color: 'var(--ink-2)' }}>
            Twelve-plus strategies, from classical reactive policies (Tit-for-Tat,
            Pavlov, Generous TFT) to reinforcement learners (Q-Learning, Hysteretic-Q,
            WOLF-PHC, LRA-Q, UCB1-Q). Five network topologies (fully-connected,
            small-world, scale-free, random, regular). Two interaction modes
            (neighbourhood and pairwise). An evolutionary scenario generator that
            ranks results by an <em>"interestingness score"</em> — a composite metric
            that explicitly rewards dynamics over flat equilibria, because watching
            everyone cooperate forever is not science, it's a screensaver.
          </p>
          <p style={{ fontSize: 16, lineHeight: 1.65, color: 'var(--ink-2)' }}>
            The fun part is watching cooperation collapse and re-emerge in islands.
            It's the same instinct behind WealthLens: <em>trust spreads locally,
            defection spreads in clusters, and a good system makes the cost of
            defection visible to everyone.</em>
          </p>

          <pre style={{
            fontFamily: 'var(--mono)', fontSize: 12, lineHeight: 1.6, color: 'var(--ink-2)',
            background: 'var(--paper-3)', padding: 16, borderLeft: '3px solid var(--rouge)',
            margin: '20px 0', overflow: 'auto'
          }}>{`@inproceedings{tcaci_nipd_2025,
  title     = "Navigating the N-Person Prisoners' Dilemma:
               From the Tragic Valley to the Collaborative Hill",
  author    = "Tcaci, C. and Huyck, C.",
  booktitle = "Artificial Intelligence XLII (SGAI-AI 2025)",
  publisher = "Springer",
  year      = 2025,
  note      = "lead author · presented at conference"
}`}</pre>
          </Fold>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <span className="stamp" style={{ color: 'var(--gold)' }}>Springer 2025</span>
            {['Python', 'NumPy', 'Pandas', 'Matplotlib', 'Plotly Dash', 'NetworkX', 'Game Theory', 'MARL'].map((s) =>
            <span key={s} style={{ fontFamily: 'var(--mono)', fontSize: 11, padding: '3px 8px', border: '1px solid var(--rule)' }}>{s}</span>
            )}
          </div>
          <div style={{ marginTop: 16 }}>
            <a className="btn" href="https://github.com/Chris0Jeky/N-person-prisoners-dilemma-simulation" target="_blank" rel="noopener" data-pb-project="npdl" data-pb-link="repo"
            style={{ borderColor: 'var(--gold)', color: 'var(--gold)' }}>↗ NPDL repo</a>
          </div>
        </div>

        {/* Live IPD board */}
        <div data-tilt className="term-focus" style={{
          background: 'var(--term-bg)', color: 'var(--term-fg)',
          border: '1px solid #000', boxShadow: '6px 6px 0 var(--gold)',
          padding: 18, fontFamily: 'var(--mono)', fontSize: 11
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, color: 'var(--term-dim)', letterSpacing: '0.12em' }}>
            <span>IPD.LIVE · GRID {n}×{n}</span>
            <span>round <span style={{ color: 'var(--term-fg)' }}>{round.toString().padStart(3, '0')}</span></span>
          </div>

          <div data-keep-grid style={{
            display: 'grid', gridTemplateColumns: `repeat(${n}, 1fr)`,
            gap: 2, marginBottom: 12,
            aspectRatio: '1 / 1'
          }}>
            {grid.map((cell, i) =>
            <div key={i} style={{
              background: cell === 'C' ? 'var(--term-green)' : 'var(--term-red)',
              opacity: cell === 'C' ? 0.85 : 0.85,
              transition: 'background 0.5s'
            }} />
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <span style={{ color: 'var(--term-green)' }}>● cooperate <span style={{ color: 'var(--term-fg)' }}>{(coopRate * 100).toFixed(0)}%</span></span>
            <span style={{ color: 'var(--term-red)' }}>● defect <span style={{ color: 'var(--term-fg)' }}>{((1 - coopRate) * 100).toFixed(0)}%</span></span>
          </div>

          <div style={{ height: 30, color: 'var(--term-cyan)', marginBottom: 12 }}>
            {coopHistory.length > 1 && <Sparkline data={coopHistory} color="currentColor" height={30} />}
          </div>

          <div style={{ borderTop: '1px dashed var(--term-mute)', paddingTop: 10 }}>
            <div style={{ marginBottom: 6, color: 'var(--term-dim)' }}>Population</div>
            <input type="range" aria-label="Population" aria-valuetext={`${n * n} players, ${n} by ${n}`} min="4" max="14" value={n} onChange={(e) => setN(+e.target.value)} />
            <div style={{ margin: '10px 0 6px', color: 'var(--term-dim)' }}>Initial defectors {(defectorRatio * 100).toFixed(0)}%</div>
            <input type="range" aria-label="Initial defectors" aria-valuetext={`${(defectorRatio * 100).toFixed(0)}%`} min="0" max="100" value={defectorRatio * 100} onChange={(e) => setDefectorRatio(+e.target.value / 100)} />
            <button className="btn" style={{
              marginTop: 12, background: 'transparent',
              borderColor: 'var(--term-amber)', color: 'var(--term-amber)',
              fontSize: 10, padding: '6px 12px'
            }} onClick={() => setRunning((r) => !r)}>
              {running ? '⏸ pause' : '▷ run'}
            </button>
            <button className="btn" style={{
              marginTop: 12, marginLeft: 8, background: 'transparent',
              borderColor: 'var(--term-dim)', color: 'var(--term-dim)',
              fontSize: 10, padding: '6px 12px'
            }} onClick={() => {setGrid(initAgents(n, defectorRatio));setRound(0);}}>
              ↺ reset
            </button>
          </div>
        </div>
      </div>

      <div style={{
        marginTop: 24, padding: '10px 16px', background: 'var(--paper-3)',
        fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-dim)',
        borderLeft: '3px solid var(--rouge)'
      }}>
        Fig. 4 — toy version of the simulation. The paper covers actual strategies, payoffs, and emergence conditions. This is the GIF of it.
      </div>
    </article>);

}

/* ============ Shared bits ============ */
function FeatureHeader({ num, name, cat, years, team, tone }) {
  const color = tone === 'rouge' ? 'var(--rouge)' : tone === 'forest' ? 'var(--forest)' : tone === 'gold' ? 'var(--gold)' : tone === 'teal' ? 'var(--teal)' : 'var(--ink)';
  return (
    <div className="feature-head" style={{
      display: 'grid', gridTemplateColumns: '90px 1fr auto', gap: 24, alignItems: 'baseline',
      borderBottom: '2px solid var(--rule)', paddingBottom: 12, marginBottom: 24
    }}>
      <div className="label" style={{ color }}>№ {num}</div>
      <div>
        <h3 style={{
          fontFamily: 'var(--serif)', fontSize: 52, fontWeight: 400,
          letterSpacing: '-0.025em', margin: 0, lineHeight: 1, color
        }}>
          {name}
        </h3>
        <div className="label" style={{ marginTop: 6 }}>{cat}</div>
      </div>
      <div style={{ textAlign: 'right' }}>
        <div className="label">{years}</div>
        <div className="label" style={{ marginTop: 4 }}>{team}</div>
      </div>
    </div>);

}

// An address on another site opens in a new tab; a case study opens here.
function ToolLink({ name, label, href }) {
  const away = href.startsWith('https:');
  return (
    <a href={href} {...(away ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      aria-label={`${name}: ${label}${away ? ' (opens in a new tab)' : ''}`}>→ {label}</a>);
}

function CatalogRow({ num, name, cat, stack, desc, links }) {
  const [hover, setHover] = useState(false);
  return (
    <div className="catalog-row" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
    style={{
      display: 'grid', gridTemplateColumns: '60px 1fr 1.4fr 180px', gap: 24,
      padding: '18px 0', borderTop: '1px solid var(--rule)', alignItems: 'baseline',
      background: hover ? 'var(--paper-2)' : 'transparent',
      transition: 'background 0.15s', cursor: 'default',
      paddingLeft: hover ? 12 : 0, paddingRight: hover ? 12 : 0,
      margin: hover ? '0 -12px' : '0'
    }}>
      <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-mute)' }}>№ {num}</div>
      <div>
        <div style={{ fontFamily: 'var(--serif)', fontSize: 26, letterSpacing: '-0.01em', color: hover ? 'var(--rouge)' : 'var(--ink)' }}>
          {name}
        </div>
        <div className="label" style={{ marginTop: 4 }}>{cat}</div>
      </div>
      <div style={{ fontFamily: 'var(--sans)', fontSize: 13.5, color: 'var(--ink-dim)', lineHeight: 1.55 }}>
        {desc}
      </div>
      <div className="catalog-side">
        <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-dim)' }}>{stack}</div>
        {links &&
        <div className="tool-links">
            {links.map((l) => <ToolLink key={l.href} name={name} {...l} />)}
          </div>
        }
      </div>
    </div>);

}