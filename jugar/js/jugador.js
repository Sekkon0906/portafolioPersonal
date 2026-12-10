/* Ficha de jugador: nivel = años construyendo productos (desde 2023),
   pestañas, barras de atributos que se llenan por bloques y medallas. */
import { MEDALLAS } from './medallas.js';

const START = new Date('2023-01-01T00:00:00');
const RARITY_ORDER = ['legend', 'epic', 'rare', 'common'];

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function paintMedals() {
  const d = dict();
  const lang = document.documentElement.getAttribute('lang') === 'en' ? 'en' : 'es';
  const rarity = r => d['jugar.p.r.' + r] || r;
  const list = document.getElementById('medals');
  const count = r => MEDALLAS.filter(m => m.r === r).length;

  const cards = [...MEDALLAS]
    .sort((a, b) => RARITY_ORDER.indexOf(a.r) - RARITY_ORDER.indexOf(b.r))
    .map(m => {
      const meta = [m.d && m.d[lang], m.h].filter(Boolean).join(' · ');
      const body =
        `<span class="medal-art" aria-hidden="true"><i class="ribbon"></i><b class="coin">${esc(m.coin)}</b></span>` +
        `<span class="item-main"><b>${esc(m.t)}</b><small>${esc(m.by)}</small>${meta ? `<small>${esc(meta)}</small>` : ''}</span>` +
        `<span class="rarity">${esc(rarity(m.r))}</span>`;
      const inner = m.url
        ? `<a class="medal-link" data-item href="${esc(m.url)}" target="_blank" rel="noopener" aria-label="${esc(m.t)} — ${esc(d['jugar.p.verify'] || 'Verificar')}">${body}<span class="verify">${esc(d['jugar.p.verify'] || 'Verificar ↗')}</span></a>`
        : `<span class="medal-link" data-item tabindex="0">${body}</span>`;
      return `<li class="medal ${m.r}">${inner}</li>`;
    });

  // Ranura legendaria bloqueada: todavía no hay ninguna
  cards.unshift(
    `<li class="medal legend locked"><span class="medal-link" data-item tabindex="0">` +
    `<span class="medal-art" aria-hidden="true"><i class="ribbon"></i><b class="coin">?</b></span>` +
    `<span class="item-main"><b>???</b><small>${esc(d['jugar.p.locked'] || 'Bloqueada')}</small></span>` +
    `<span class="rarity">${esc(rarity('legend'))}</span></span></li>`);

  list.innerHTML = cards.join('');
  document.getElementById('medalSum').textContent =
    `${MEDALLAS.length} ${d['jugar.p.sum.total'] || 'medallas'} · ` +
    `${count('epic')} ${d['jugar.p.sum.epic'] || 'épicas'} · ` +
    `${count('rare')} ${d['jugar.p.sum.rare'] || 'raras'} · ` +
    `${count('common')} ${d['jugar.p.sum.common'] || 'comunes'} · ` +
    `0 ${d['jugar.p.sum.legend'] || 'legendarias'}`;
}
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

  document.querySelectorAll('[data-lang-toggle]').forEach(b => b.addEventListener('click', () => { paintLevel(); paintMedals(); }));
  paintLevel();
  paintMedals();

  return {
    enter() {
      paintLevel();
      const active = panels.find(p => p.classList.contains('active'));
      if (active) fill(active);
    },
  };
}
