/* Ficha de jugador: nivel = años construyendo productos (desde 2023),
   pestañas y barras de atributos que se llenan por bloques. */
const START = new Date('2023-01-01T00:00:00');
const SEGMENTS = 10;

const dict = () => {
  const lang = document.documentElement.getAttribute('lang') === 'en' ? 'en' : 'es';
  return (window.I18N && window.I18N[lang]) || {};
};

function paintLevel() {
  const years = (Date.now() - START) / (365.25 * 24 * 3600 * 1000);
  const level = Math.floor(years);
  const pct = Math.round((years - level) * 100);
  document.getElementById('lvl').textContent = level;
  document.getElementById('xpFill').style.width = pct + '%';
  const d = dict();
  document.getElementById('xpText').textContent =
    `XP ${pct}% · ${d['jugar.p.next'] || 'hacia el nivel'} ${level + 1}`;
}

function buildBars(root) {
  root.querySelectorAll('.bar').forEach(bar => {
    if (bar.childElementCount) return;
    const v = +bar.dataset.v;
    bar.setAttribute('role', 'meter');
    bar.setAttribute('aria-valuemin', '0');
    bar.setAttribute('aria-valuemax', String(SEGMENTS));
    bar.setAttribute('aria-valuenow', String(v));
    for (let i = 0; i < SEGMENTS; i++) {
      const s = document.createElement('i');
      if (i < v) s.className = 'f';
      s.style.transitionDelay = (i * 55) + 'ms';
      bar.appendChild(s);
    }
  });
}

function fill(panel) {
  panel.querySelectorAll('.bar').forEach(b => {
    b.classList.remove('on');
    void b.offsetWidth;
    b.classList.add('on');
  });
}

export function initJugador({ onMove }) {
  const screen = document.getElementById('jugador');
  const tabs = [...screen.querySelectorAll('.tab')];
  const panels = [...screen.querySelectorAll('.tabpanel')];
  buildBars(screen);

  function activate(tab) {
    tabs.forEach(t => t.setAttribute('aria-selected', String(t === tab)));
    panels.forEach(p => {
      const on = p.dataset.panel === tab.dataset.tab;
      p.classList.toggle('active', on);
      p.hidden = !on;
      if (on) fill(p);
    });
  }

  tabs.forEach(t => {
    t.addEventListener('click', () => activate(t));
    t.addEventListener('focus', () => { if (t.getAttribute('aria-selected') !== 'true') activate(t); });
  });

  // ← → cambian de pestaña cuando el foco está en una
  screen.addEventListener('keydown', e => {
    const i = tabs.indexOf(document.activeElement);
    if (i < 0 || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault();
    e.stopPropagation();
    const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
    next.focus();
    onMove(next);
  });

  document.querySelectorAll('[data-lang-toggle]').forEach(b => b.addEventListener('click', paintLevel));
  paintLevel();

  return {
    enter() {
      paintLevel();
      const active = panels.find(p => p.classList.contains('active'));
      if (active) fill(active);
    },
  };
}
