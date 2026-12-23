/* global React */
const { useState, useEffect, useRef, useMemo } = React;

// ⌘K / Ctrl+K command palette — fits the keyboard-first ethos.
window.CommandPalette = function CommandPalette() {
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const dialogRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  function fireCode(name) {
    name.split('').forEach((ch, i) => {
      setTimeout(() => {
        document.body.dispatchEvent(new KeyboardEvent('keydown', { key: ch, bubbles: true }));
      }, i * 20);
    });
  }

  const COMMANDS = useMemo(() => [
    // ── Navigation ──
    { kind: 'nav', label: 'go to · about',       hint: '§01',   action: () => location.hash = '#about' },
    { kind: 'nav', label: 'go to · experience',  hint: '§02',   action: () => location.hash = '#experience' },
    { kind: 'nav', label: 'go to · credentials', hint: '§02.5', action: () => location.hash = '#credentials' },
    { kind: 'nav', label: 'go to · one principle, seven tools', hint: '§02.75', action: () => location.hash = '#thread' },
    { kind: 'nav', label: 'go to · projects',    hint: '§03',   action: () => location.hash = '#projects' },
    { kind: 'nav', label: 'go to · skills',      hint: '§04',   action: () => location.hash = '#skills' },
    { kind: 'nav', label: 'go to · contact',     hint: '§05',   action: () => location.hash = '#contact' },

    { kind: 'nav', label: 'read · CV',           hint: 'page',  action: () => { location.href = '../CV/cv.html'; } },
    { kind: 'nav', label: 'read · CV as a PDF',  hint: 'two pages', action: () => { location.href = '../CV/Cristian-Tcaci-CV.pdf'; } },

    // ── Projects ──
    { kind: 'open', label: 'open · wealthlens repo',      hint: 'github', action: () => { window.PortfolioPulse?.project('wealthlens', 'repo'); window.open('https://github.com/Chris0Jeky/wealthlens-hq', '_blank'); } },
    { kind: 'open', label: 'open · wealthlens live site',  hint: 'pages',  action: () => { window.PortfolioPulse?.project('wealthlens', 'site'); window.open('https://chris0jeky.github.io/wealthlens-hq/', '_blank'); } },
    { kind: 'open', label: 'open · taskdeck download',     hint: 'windows', action: () => { window.PortfolioPulse?.project('taskdeck', 'site'); window.open('https://github.com/Chris0Jeky/Taskdeck-Releases/releases/latest', '_blank'); } },
    { kind: 'open', label: 'open · NPDL repo',             hint: 'github', action: () => { window.PortfolioPulse?.project('npdl', 'repo'); window.open('https://github.com/Chris0Jeky/N-person-prisoners-dilemma-simulation', '_blank'); } },
    { kind: 'open', label: 'open · heedline repo',         hint: 'github', action: () => { window.PortfolioPulse?.project('navsentinel', 'repo'); window.open('https://github.com/Chris0Jeky/NavSentinel', '_blank'); } },
    { kind: 'open', label: 'open · github profile',        hint: 'github', action: () => { window.PortfolioPulse?.contact('github'); window.open('https://github.com/Chris0Jeky', '_blank'); } },

    // ── Shell Commands ──
    { kind: 'cmd', label: 'whoami',                      hint: '$ identity',      action: () => location.hash = '#about' },
    { kind: 'cmd', label: 'cat hills.md',                hint: 'opinions',        action: () => location.hash = '#about' },
    { kind: 'cmd', label: 'tail -f architecture.notes',  hint: 'engineering log', action: () => location.hash = '#projects' },
    { kind: 'cmd', label: 'cite metricalgo',              hint: 'project',         action: () => location.hash = '#projects' },
    { kind: 'cmd', label: 'cite wealthlens',             hint: 'project',         action: () => location.hash = '#projects' },
    { kind: 'cmd', label: 'reach-out --form',            hint: 'contact',         action: () => location.hash = '#contact' },

    // ── Mini-games ──
    { kind: 'egg', label: 'play doom',              hint: 'iddqd', game: '__launchDoom' },
    { kind: 'egg', label: 'play yokai survivors',   hint: '妖怪', game: '__launchSurvivors' },

    // ── Retro Arcade — type these anywhere ──
    { kind: 'egg', label: 'type: konami',     hint: '↑↑↓↓←→←→BA',    action: () => fireCode('konami') },
    { kind: 'egg', label: 'type: sega',       hint: 'console boot',   action: () => fireCode('sega') },
    { kind: 'egg', label: 'type: pacman',     hint: 'waka waka',      action: () => fireCode('pacman') },
    { kind: 'egg', label: 'type: sonic',      hint: 'gotta go fast',  action: () => fireCode('sonic') },
    { kind: 'egg', label: 'type: mario',      hint: '+1UP',           action: () => fireCode('mario') },
    { kind: 'egg', label: 'type: hadouken',   hint: 'street fighter', action: () => fireCode('hadouken') },
    { kind: 'egg', label: 'type: shoryuken',  hint: 'dragon punch',  action: () => fireCode('shoryuken') },
    { kind: 'egg', label: 'type: fatality',   hint: 'mortal kombat',  action: () => fireCode('fatality') },
    { kind: 'egg', label: 'type: capcom',     hint: 'FIGHT!',        action: () => fireCode('capcom') },
    { kind: 'egg', label: 'type: tatsu',      hint: 'tatsumaki',     action: () => fireCode('tatsu') },

    // ── D&D / Dice ──
    { kind: 'egg', label: 'type: d20',         hint: 'roll a d20',        action: () => fireCode('d20') },
    { kind: 'egg', label: 'type: nat20',       hint: 'critical hit!',     action: () => fireCode('nat20') },
    { kind: 'egg', label: 'type: initiative',  hint: 'roll initiative',   action: () => fireCode('initiative') },
    { kind: 'egg', label: 'type: criticalrole',hint: 'how do you want…',  action: () => fireCode('criticalrole') },
    { kind: 'egg', label: 'type: dnd',         hint: 'alias for d20',     action: () => fireCode('dnd') },

    // ── Baldur's Gate 3 — companion codes ──
    { kind: 'egg', label: 'type: bg3',          hint: 'mind flayer',       action: () => fireCode('bg3') },
    { kind: 'egg', label: 'type: karlach',      hint: 'fire AOE',         action: () => fireCode('karlach') },
    { kind: 'egg', label: 'type: astarion',     hint: 'vampire fangs',    action: () => fireCode('astarion') },
    { kind: 'egg', label: 'type: shadowheart',  hint: 'shar damage zone', action: () => fireCode('shadowheart') },
    { kind: 'egg', label: 'type: laezel',       hint: 'silver sword',     action: () => fireCode('laezel') },
    { kind: 'egg', label: 'type: gale',         hint: 'magic missiles',   action: () => fireCode('gale') },
    { kind: 'egg', label: 'type: withers',      hint: '3 skeleton allies', action: () => fireCode('withers') },
    { kind: 'egg', label: 'type: wyll',         hint: 'blade of frontiers',action: () => fireCode('wyll') },
    { kind: 'egg', label: 'type: halsin',       hint: 'wild shape bear',  action: () => fireCode('halsin') },
    { kind: 'egg', label: 'type: jaheira',      hint: 'harper veteran',   action: () => fireCode('jaheira') },
    { kind: 'egg', label: 'type: minsc',        hint: 'go for the eyes!', action: () => fireCode('minsc') },
    { kind: 'egg', label: 'type: tav',          hint: 'hero of BG',       action: () => fireCode('tav') },
    { kind: 'egg', label: 'type: darkurge',     hint: 'bhaal blood AOE',  action: () => fireCode('darkurge') },
    { kind: 'egg', label: 'type: mindflayer',   hint: 'psychic blast',    action: () => fireCode('mindflayer') },

    // ── D&D Spells ──
    { kind: 'egg', label: 'type: fireball',       hint: '8d6 fire dmg AOE',   action: () => fireCode('fireball') },
    { kind: 'egg', label: 'type: eldritch',       hint: 'eldritch blast ×3',  action: () => fireCode('eldritch') },
    { kind: 'egg', label: 'type: eldritchblast',  hint: 'alias for eldritch', action: () => fireCode('eldritchblast') },

    // ── Pokémon — summon allies ──
    { kind: 'egg', label: 'type: pikachu',     hint: 'I choose you!',   action: () => fireCode('pikachu') },
    { kind: 'egg', label: 'type: charizard',   hint: 'fire/flying',     action: () => fireCode('charizard') },
    { kind: 'egg', label: 'type: bulbasaur',   hint: 'grass/poison',    action: () => fireCode('bulbasaur') },
    { kind: 'egg', label: 'type: squirtle',    hint: 'water',           action: () => fireCode('squirtle') },
    { kind: 'egg', label: 'type: gengar',      hint: 'ghost/poison',    action: () => fireCode('gengar') },
    { kind: 'egg', label: 'type: mewtwo',      hint: 'psychic legend',  action: () => fireCode('mewtwo') },
    { kind: 'egg', label: 'type: eevee',       hint: 'evolution fan',   action: () => fireCode('eevee') },
    { kind: 'egg', label: 'type: snorlax',     hint: 'tank HP',         action: () => fireCode('snorlax') },
    { kind: 'egg', label: 'type: jigglypuff',  hint: 'fairy/normal',    action: () => fireCode('jigglypuff') },
    { kind: 'egg', label: 'type: gyarados',    hint: 'water/flying',    action: () => fireCode('gyarados') },
    { kind: 'egg', label: 'type: dragonite',   hint: 'dragon/flying',   action: () => fireCode('dragonite') },
    { kind: 'egg', label: 'type: lucario',     hint: 'fighting/steel',  action: () => fireCode('lucario') },
    { kind: 'egg', label: 'type: pokemon',     hint: 'random summon',   action: () => fireCode('pokemon') },

    // ── Meta / Utility ──
    { kind: 'egg', label: 'type: dark',      hint: 'toggle dark mode',  action: () => fireCode('dark') },
    { kind: 'egg', label: 'type: press',     hint: 'screen shake',      action: () => fireCode('press') },
    { kind: 'egg', label: 'type: boring',    hint: 'reload the press',  action: () => fireCode('boring') },
    { kind: 'egg', label: 'type: audit',     hint: 'highlight audit',   action: () => fireCode('audit') },
    { kind: 'egg', label: 'type: lychee',    hint: 'rhymes with…',      action: () => fireCode('lychee') },
    { kind: 'egg', label: 'sudo make me a sandwich', hint: 'xkcd #149', action: () => alert('xkcd #149 — but actually: you have to ask politely.') },
  ], []);

  // The first command is chosen again, so the list has to show it.
  function restart(query) {
    setQ(query); setIdx(0);
    if (listRef.current) listRef.current.scrollTop = 0;
  }

  // showModal() makes the page behind inert, and close() returns focus to whatever opened the palette.
  function show() {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    restart('');
    inputRef.current?.focus();
  }
  function hide() { dialogRef.current?.close(); }

  useEffect(() => {
    function onKey(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (dialogRef.current?.open) hide(); else show();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const filtered = useMemo(() => {
    if (!q.trim()) return COMMANDS;
    const lc = q.toLowerCase();
    return COMMANDS.filter(c => c.label.toLowerCase().includes(lc) || c.hint.toLowerCase().includes(lc));
  }, [q, COMMANDS]);

  function runCommand(c) {
    hide();
    if (!c.game) { c.action(); return; }
    const launch = window[c.game];
    if (!launch) return; // Nothing starts, so focus stays where the palette was opened from.
    launch(); // Its window takes the keyboard, and gives it back here when it closes.
  }

  function moveTo(i) {
    const next = Math.max(0, Math.min(i, filtered.length - 1));
    setIdx(next);
    document.getElementById(`cp-option-${next}`)?.scrollIntoView({ block: 'nearest' });
  }

  function onInputKey(e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); moveTo(idx + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); moveTo(idx - 1); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      const c = filtered[idx];
      if (c) runCommand(c);
    }
  }

  return (
    <>
      {/* Floating prompt-hint (subtle, above music player) */}
      <button type="button" className="cp-launcher" onClick={show}
        aria-haspopup="dialog" aria-controls="command-palette" aria-keyshortcuts="Control+K Meta+K">
        <span aria-hidden="true" style={{ color: 'var(--rouge)' }}>⌘K</span> command palette
      </button>

      <dialog ref={dialogRef} id="command-palette" className="cp-dialog" aria-labelledby="cp-title"
        onClick={e => { if (e.target === e.currentTarget) hide(); }}>
        <div className="cp-panel">
          {/* Header */}
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '10px 16px', borderBottom: '1px solid var(--rule)',
            background: 'var(--paper-3)',
            fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-dim)',
            letterSpacing: '0.12em', textTransform: 'uppercase',
          }}>
            <span><span aria-hidden="true" style={{ color: 'var(--rouge)' }}>●</span> <span id="cp-title">command palette</span> · ⌘K</span>
            <button type="button" className="cp-close" aria-label="Close command palette" onClick={hide}>esc to close</button>
          </div>

          {/* Input */}
          <div className="cp-search" style={{ padding: '14px 16px', borderBottom: '1px solid var(--rule)',
            display: 'flex', alignItems: 'center', gap: 12 }}>
            <span aria-hidden="true" style={{ fontFamily: 'var(--mono)', fontSize: 14, color: 'var(--rouge)' }}>$</span>
            <input
              ref={inputRef}
              type="text"
              role="combobox"
              aria-label="Search commands"
              aria-expanded="true"
              aria-autocomplete="list"
              aria-controls="cp-list"
              aria-activedescendant={filtered[idx] ? `cp-option-${idx}` : undefined}
              autoComplete="off"
              value={q}
              onChange={e => restart(e.target.value)}
              onKeyDown={onInputKey}
              placeholder="type a section, command, or repo name…"
              style={{
                width: '100%', border: 'none', outline: 'none', background: 'transparent',
                fontFamily: 'var(--mono)', fontSize: 14, color: 'var(--ink)',
              }}
            />
          </div>

          {filtered.length === 0 && (
            <div style={{ padding: 24, fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--ink-mute)' }}>
              no results. <span style={{ color: 'var(--ink-dim)' }}>// the editor regrets the inconvenience.</span>
            </div>
          )}

          {/* List */}
          <div ref={listRef} id="cp-list" role="listbox" aria-label="Commands" tabIndex={-1} style={{ maxHeight: '52vh', overflow: 'auto' }}>
            {(() => {
              let lastKind = null;
              const GROUP_LABELS = {
                nav: '— Navigation —', open: '— Projects —', cmd: '— Shell —', egg: '— Easter Eggs —',
              };
              return filtered.map((c, i) => {
                const active = i === idx;
                const kindColor = {
                  nav: 'var(--rouge)', open: 'var(--teal)', cmd: 'var(--forest)', egg: 'var(--gold)',
                }[c.kind];
                const showHeader = !q.trim() && c.kind !== lastKind;
                lastKind = c.kind;
                return React.createElement(React.Fragment, { key: i },
                  showHeader && React.createElement('div', {
                    role: 'presentation',
                    style: {
                      padding: '6px 16px 4px', fontFamily: 'var(--mono)', fontSize: 9,
                      letterSpacing: '0.2em', textTransform: 'uppercase',
                      color: 'var(--ink-mute)', borderTop: i > 0 ? '1px solid var(--rule)' : 'none',
                      marginTop: i > 0 ? 2 : 0,
                    }
                  }, GROUP_LABELS[c.kind] || ''),
                  React.createElement('div', {
                    id: `cp-option-${i}`,
                    role: 'option',
                    'aria-selected': active,
                    onMouseEnter: () => setIdx(i),
                    onClick: () => runCommand(c),
                    style: {
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      padding: '8px 16px', cursor: 'pointer',
                      background: active ? 'var(--paper-2)' : 'transparent',
                      borderLeft: `3px solid ${active ? kindColor : 'transparent'}`,
                      fontFamily: 'var(--mono)', fontSize: 12,
                    },
                  },
                    React.createElement('span', null,
                      React.createElement('span', {
                        'aria-hidden': true,
                        style: { color: kindColor, fontSize: 9, letterSpacing: '0.1em',
                          textTransform: 'uppercase', marginRight: 10 }
                      }, c.kind === 'nav' ? '▸' : c.kind === 'open' ? '↗' : c.kind === 'cmd' ? '$' : '✦'),
                      React.createElement('span', { style: { color: 'var(--ink)' } }, c.label),
                    ),
                    React.createElement('span', {
                      style: { fontSize: 9, color: 'var(--ink-mute)', letterSpacing: '0.05em' }
                    }, c.hint),
                  ),
                );
              });
            })()}
          </div>

          {/* Footer */}
          <div style={{
            padding: '8px 16px', borderTop: '1px solid var(--rule)',
            background: 'var(--paper-3)',
            display: 'flex', justifyContent: 'space-between',
            fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-mute)',
            letterSpacing: '0.08em',
          }}>
            <span>↑↓ navigate · ↩ select · esc close</span>
            <span role="status">{filtered.length} command{filtered.length === 1 ? '' : 's'}</span>
          </div>
        </div>
      </dialog>
    </>
  );
};
