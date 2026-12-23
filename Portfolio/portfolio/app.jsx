/* global React, ReactDOM, Masthead, Hero, About, Experience, ByTheNumbers, Credentials, CommonThread, Projects, Skills, Contact, Colophon, CommandPalette, DoomEasterEgg, YokaiSurvivors */
const { useState, useEffect, useRef } = React;

function Nav() {
  function openMobileNav() {
    const menu = document.getElementById('mobile-nav');
    if (menu && !menu.open) menu.showModal();
  }
  return (
    <div className="navbar">
      <div className="nav-inner">
        <a href="#top" style={{ fontFamily: 'var(--serif)', fontSize: 16, fontWeight: 500,
          letterSpacing: '-0.01em', textTransform: 'none', textDecoration: 'none' }}>
          C. Tcaci <span style={{ color: 'var(--rouge)', fontStyle: 'italic' }}>— quarterly</span>
        </a>
        <nav className="nav-links" aria-label="Sections">
          <a href="#about">About</a>
          <a href="#experience">Experience</a>
          <a href="#projects">Projects</a>
          <a href="#skills">Skills</a>
          <a href="../CV/cv.html">CV</a>
          <a href="#contact">Contact</a>
        </nav>
        <span className="nav-status" style={{ color: 'var(--ink-dim)' }}>
          <span style={{ color: 'var(--forest)' }} className="pulse">●</span> open to work
        </span>
        <button type="button" className="mobile-menu-btn" onClick={openMobileNav}
          aria-label="Menu" aria-controls="mobile-nav" aria-haspopup="dialog">☰</button>
      </div>
    </div>
  );
}

// Konami easter egg — flashes "PRESS RUN" and inverts.
function useKonami(onTrigger) {
  useEffect(() => {
    const seq = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
    let i = 0;
    function onKey(e) {
      const k = e.key;
      if (k === seq[i] || k.toLowerCase() === seq[i]) {
        i++;
        if (i === seq.length) { onTrigger(); i = 0; }
      } else { i = 0; }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onTrigger]);
}

function App() {
  const [printMode, setPrintMode] = useState(false);
  useKonami(() => {
    setPrintMode(true);
    setTimeout(() => setPrintMode(false), 2400);
  });

  // The sections do not exist until React draws them, so a link such as #projects needs a second look.
  // Focus moves too, so that Tab carries on from there.
  useEffect(() => {
    const target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (!target) return;
    target.scrollIntoView();
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }, []);

  return (
    <div id="top" style={{
      filter: printMode ? 'invert(1) hue-rotate(180deg)' : 'none',
      transition: 'filter 0.4s',
    }}>
      {printMode && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 1000, pointerEvents: 'none',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'rgba(0,0,0,0.05)',
        }}>
          <div style={{
            fontFamily: 'var(--serif)', fontSize: 120, fontWeight: 400,
            color: 'var(--rouge)', letterSpacing: '-0.04em',
            animation: 'shake 0.15s linear infinite',
          }}>
            ★ PRESS RUN ★
          </div>
        </div>
      )}
      <Nav/>
      <CommandPalette/>
      <DoomEasterEgg/>
      <YokaiSurvivors/>
      <Masthead/>
      <main id="main">
        <Hero/>
        <About/>
        <Experience/>
        <ByTheNumbers/>
        <Credentials/>
        <CommonThread/>
        <Projects/>
        <Skills/>
        <Contact/>
      </main>
      <Colophon/>
    </div>
  );
}

// The first drawing keeps a phone busy for a second or two, and the browser asks for a font only once it has been
// drawn with. Asking now fills that time.
['400 1em Newsreader', 'italic 400 1em Newsreader', '400 1em "IBM Plex Sans"', '400 1em "IBM Plex Mono"', '700 1em "IBM Plex Mono"']
  .forEach(font => document.fonts?.load(font).catch(() => {}));

ReactDOM.createRoot(document.getElementById('root')).render(<App/>);
