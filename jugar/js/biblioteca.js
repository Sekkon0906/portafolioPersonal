/* Biblioteca: cada proyecto es un juego.
   Datos: ../data/proyectos.json (fuente única) + textos ES/EN de js/i18n-data.js.
   Rejilla con carátulas y filtros por género; ficha con sinopsis, mapa del
   nivel (arquitectura en SVG animado), requisitos, logros y captura. */
import { drawCover, theme } from './covers.js';

// id del JSON -> prefijo de sus textos en el diccionario
const KEY = {
  gestek: 'gestek', 'consultorio-estetico': 'consultorio', 'new-blood-premium-barf': 'barf',
  sorteosccm: 'sorteos', sekkon: 'sekkon', medinero: 'medinero', devup: 'devup', wallnut: 'wallnut',
  ablaze: 'ablaze', 'ardy-ia': 'ardy', coffeeops: 'coffeeops', viba: 'viba', 'gestek-mail': 'mail',
  'piel-canela-store': 'piel',
  "atenea": 'atenea', "trackit": 'trackit', "k-crunch-pos": 'kcrunch', "andruss-pos": 'andruss', "mesarol": 'mesarol', "hytrex-landing": 'hytrex', "regalo-flor": 'flor', "taller-arquitectura": 'taller', "microservices-app": 'micro',
};
const SHOTS = { gestek: '../assets/previews/gestek.jpg' };
const FILTERS = ['all', 'prod', 'ia', 'web', 'movil', 'back'];
const SVGNS = 'http://www.w3.org/2000/svg';

const lang = () => (document.documentElement.getAttribute('lang') === 'en' ? 'en' : 'es');
const dict = () => (window.I18N && window.I18N[lang()]) || {};
const tx = (k, fb) => dict()[k] || fb;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const strip = html => { const d = document.createElement('div'); d.innerHTML = html || ''; return d.textContent.replace(/\s+/g, ' ').trim(); };

const title = p => tx(`projects.${KEY[p.id]}.title`, p.titulo);
const shortTitle = p => title(p).split(' — ')[0];
const status = p => tx(`projects.${KEY[p.id]}.status`, p.estado);
const synopsisHtml = p => dict()[`projects.${KEY[p.id]}.desc`] || esc(p.sinopsis);
const achievements = p => (lang() === 'en' && p.logros_en ? p.logros_en : p.logros) || [];

function cats(p) {
  const g = p.genero || [];
  const out = new Set(['all']);
  if (g.includes('Producción')) out.add('prod');
  if (g.some(x => ['IA', 'Agentes', 'RAG', 'Automatización'].includes(x))) out.add('ia');
  if (g.some(x => ['Web', 'PWA'].includes(x))) out.add('web');
  if (g.includes('Móvil')) out.add('movil');
  if (g.some(x => ['Backend', 'API'].includes(x))) out.add('back');
  return out;
}

/* Mapa del nivel: la primera frase de la arquitectura, partida por "→" */
function parseArch(p) {
  const raw = strip(dict()[`projects.${KEY[p.id]}.arch`] || (p.arquitectura && p.arquitectura.resumen) || '');
  if (!raw.includes('→')) return null;
  const text = raw.replace(/^(Arquitectura|Architecture):\s*/i, '');
  const cut = text.search(/\.\s/);
  const flow = cut > 0 ? text.slice(0, cut) : text;
  const rest = cut > 0 ? text.slice(cut + 1).trim() : '';
  return { nodes: flow.split('→').map(s => s.trim()).filter(Boolean), notes: rest };
}

function wrap(label, max = 17, lines = 3) {
  const words = label.split(/\s+/);
  const out = [];
  let line = '';
  for (const w of words) {
    if ((line + ' ' + w).trim().length > max && line) { out.push(line); line = w; } else line = (line + ' ' + w).trim();
  }
  if (line) out.push(line);
  if (out.length > lines) { out.length = lines; out[lines - 1] = out[lines - 1].slice(0, max - 1) + '…'; }
  return out;
}

function buildMap(svg, arch, { reduced, onPick }) {
  svg.innerHTML = '';
  const nodes = [tx('arch.user', 'Usuario'), ...arch.nodes];
  const vertical = svg.parentElement.clientWidth < 620;
  const NW = vertical ? 260 : 150, NH = vertical ? 58 : 76, GAP = vertical ? 34 : 40;
  const W = vertical ? NW + 20 : nodes.length * NW + (nodes.length - 1) * GAP + 20;
  const H = vertical ? nodes.length * NH + (nodes.length - 1) * GAP + 20 : NH + 20;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const pos = i => (vertical ? [10, 10 + i * (NH + GAP)] : [10 + i * (NW + GAP), 10]);

  nodes.forEach((_, i) => {
    if (!i) return;
    const [x0, y0] = pos(i - 1), [x1, y1] = pos(i);
    const a = vertical ? [x0 + NW / 2, y0 + NH] : [x0 + NW, y0 + NH / 2];
    const b = vertical ? [x1 + NW / 2, y1] : [x1, y1 + NH / 2];
    const path = document.createElementNS(SVGNS, 'path');
    path.setAttribute('d', `M${a[0]} ${a[1]} L${b[0]} ${b[1]}`);
    path.setAttribute('class', 'map-link');
    svg.appendChild(path);
    if (!reduced) {
      const dot = document.createElementNS(SVGNS, 'rect');
      dot.setAttribute('width', 6); dot.setAttribute('height', 6);
      dot.setAttribute('x', -3); dot.setAttribute('y', -3);
      dot.setAttribute('class', 'map-packet');
      const anim = document.createElementNS(SVGNS, 'animateMotion');
      anim.setAttribute('dur', '1.4s');
      anim.setAttribute('repeatCount', 'indefinite');
      anim.setAttribute('begin', `${(i - 1) * 0.35}s`);
      anim.setAttribute('path', `M${a[0]} ${a[1]} L${b[0]} ${b[1]}`);
      dot.appendChild(anim);
      svg.appendChild(dot);
    }
  });

  nodes.forEach((label, i) => {
    const [x, y] = pos(i);
    const g = document.createElementNS(SVGNS, 'g');
    g.setAttribute('class', 'map-node' + (i ? '' : ' user'));
    g.setAttribute('tabindex', '0');
    g.setAttribute('role', 'button');
    g.setAttribute('aria-label', label);
    g.setAttribute('data-item', '');
    const r = document.createElementNS(SVGNS, 'rect');
    r.setAttribute('x', x); r.setAttribute('y', y); r.setAttribute('width', NW); r.setAttribute('height', NH);
    g.appendChild(r);
    const lines = wrap(label, vertical ? 28 : 17, vertical ? 2 : 3);
    const t = document.createElementNS(SVGNS, 'text');
    t.setAttribute('x', x + NW / 2);
    t.setAttribute('y', y + NH / 2 - (lines.length - 1) * 7.5 + 4);
    lines.forEach((ln, k) => {
      const s = document.createElementNS(SVGNS, 'tspan');
      s.setAttribute('x', x + NW / 2);
      if (k) s.setAttribute('dy', 15);
      s.textContent = ln;
      t.appendChild(s);
    });
    g.appendChild(t);
    const pick = () => {
      svg.querySelectorAll('.map-node.lit').forEach(n => n.classList.remove('lit'));
      g.classList.add('lit');
      onPick(label, i);
    };
    g.addEventListener('mouseenter', pick);
    g.addEventListener('focus', pick);
    g.addEventListener('click', pick);
    svg.appendChild(g);
  });
}

export function initBiblioteca({ reduced, open, onMove }) {
  const screen = document.getElementById('biblioteca');
  const gridView = screen.querySelector('.lib-grid-view');
  const detail = screen.querySelector('.lib-detail');
  const grid = screen.querySelector('.games');
  const filterBar = screen.querySelector('.lib-filters');
  let projects = [];
  let filter = 'all';
  let currentId = null;

  function paintFilters() {
    filterBar.innerHTML = FILTERS.map(f => {
      const n = projects.filter(p => cats(p).has(f)).length;
      return `<button type="button" class="chip${f === filter ? ' on' : ''}" data-item data-filter="${f}" aria-pressed="${f === filter}">${esc(tx('jugar.lib.f.' + f, f))} <small>${n}</small></button>`;
    }).join('');
  }

  function paintGrid() {
    const list = projects.filter(p => cats(p).has(filter));
    grid.innerHTML = list.map(p => `
      <li class="game t-${theme(p)}">
        <button type="button" class="game-btn" data-item data-game="${esc(p.id)}">
          <canvas class="cover" aria-hidden="true"></canvas>
          <span class="game-title">${esc(shortTitle(p))}</span>
          <span class="game-meta">${esc(status(p).split(' · ')[0])} · ${esc(p.anio)}</span>
        </button>
      </li>`).join('');
    grid.querySelectorAll('.game-btn').forEach(b => drawCover(b.querySelector('canvas'), projects.find(p => p.id === b.dataset.game)));
    screen.querySelector('.lib-count').textContent = `${list.length} ${tx('jugar.lib.games', 'juegos')}`;
  }

  function paintDetail(p) {
    const arch = parseArch(p);
    const ach = achievements(p);
    const shot = SHOTS[p.id] || (p.demo ? 'https://image.thum.io/get/width/680/crop/382/' + p.demo : null);
    detail.innerHTML = `
      <div class="gd-side">
        <canvas class="cover big" aria-hidden="true"></canvas>
        <div class="gd-actions">
          ${p.demo ? `<a class="pix-btn" data-item href="${esc(p.demo)}" target="_blank" rel="noopener">${esc(tx('jugar.lib.play', 'Jugar ↗'))}</a>` : ''}
          ${p.codigo ? `<a class="pix-btn ghost" data-item href="${esc(p.codigo)}" target="_blank" rel="noopener">${esc(tx('jugar.lib.code', 'Código ↗'))}</a>` : `<span class="gd-private">${esc(tx('jugar.lib.private', 'Repositorio privado'))}</span>`}
          <button type="button" class="pix-btn ghost" data-item data-back>${esc(tx('jugar.lib.back', 'Volver a la biblioteca'))}</button>
        </div>
      </div>
      <div class="gd-main">
        <h2 class="gd-title">${esc(title(p))}</h2>
        <p class="gd-tags"><span class="gd-status">${esc(status(p))}</span>${(p.genero || []).map(g => `<span>${esc(g)}</span>`).join('')}<span>${esc(p.anio)}</span></p>
        <h3 class="gd-h">${esc(tx('jugar.lib.synopsis', 'Sinopsis'))}</h3>
        <p class="gd-text">${synopsisHtml(p)}</p>
        <h3 class="gd-h">${esc(tx('jugar.lib.map', 'Mapa del nivel'))}</h3>
        ${arch ? `<div class="map"><svg class="map-svg" role="group" aria-label="${esc(tx('jugar.lib.map', 'Mapa del nivel'))}"></svg></div>
                  <p class="map-detail" aria-live="polite">${esc(tx('jugar.lib.hint', 'Toca una pieza del mapa para ver qué hace.'))}</p>
                  ${arch.notes ? `<p class="map-notes">${esc(arch.notes)}</p>` : ''}`
               : `<p class="map-detail">${esc(tx('jugar.lib.nomap', 'El mapa de este nivel todavía no está trazado.'))}</p>`}
        <h3 class="gd-h">${esc(tx('jugar.lib.req', 'Requisitos del sistema'))}</h3>
        <ul class="req">${(p.stack || []).map(s => `<li>${esc(s)}</li>`).join('')}</ul>
        ${ach.length ? `<h3 class="gd-h">${esc(tx('jugar.lib.ach', 'Logros'))}</h3>
          <ul class="ach">${ach.map(a => `<li><span class="trophy" aria-hidden="true"></span>${esc(a)}</li>`).join('')}</ul>` : ''}
        ${shot ? `<h3 class="gd-h">${esc(tx('jugar.lib.shot', 'Captura'))}</h3>
          <div class="shot" data-url="${esc(p.demo ? new URL(p.demo).hostname : '')}"><img src="${esc(shot)}" alt="${esc(shortTitle(p))}" loading="lazy"></div>` : ''}
      </div>`;
    drawCover(detail.querySelector('canvas.cover'), p);
    const img = detail.querySelector('.shot img');
    if (img) img.addEventListener('error', () => {
      // sin captura: se quitan el título y el marco
      const box = img.closest('.shot');
      box.previousElementSibling.remove();
      box.remove();
    });
    if (arch) {
      const svg = detail.querySelector('.map-svg');
      const out = detail.querySelector('.map-detail');
      buildMap(svg, arch, {
        reduced,
        onPick: (label, i) => {
          out.innerHTML = i === 0
            ? `<b>${esc(label)}</b> — ${esc(tx('arch.n.user', ''))}`
            : `<b>${esc(tx('jugar.lib.piece', 'Pieza'))} ${i}</b> — ${esc(label)}`;
          out.classList.add('on');
        },
      });
    }
  }

  function route(id) {
    const p = id && projects.find(x => x.id === id);
    currentId = p ? p.id : null;
    gridView.hidden = !!p;
    detail.hidden = !p;
    if (p) { paintDetail(p); screen.scrollTop = 0; }
  }

  screen.addEventListener('click', e => {
    const f = e.target.closest('[data-filter]');
    if (f) {
      filter = f.dataset.filter;
      paintFilters(); paintGrid();
      const again = filterBar.querySelector(`[data-filter="${filter}"]`);
      if (again) onMove(again);
      return;
    }
    const g = e.target.closest('[data-game]');
    if (g) open(g.dataset.game);
  });

  document.querySelectorAll('[data-lang-toggle]').forEach(b => b.addEventListener('click', () => {
    if (!projects.length) return;
    paintFilters(); paintGrid();
    if (currentId) paintDetail(projects.find(p => p.id === currentId));
  }));

  const ready = fetch('../data/proyectos.json')
    .then(r => r.json())
    .then(d => { projects = d.proyectos || []; paintFilters(); paintGrid(); })
    .catch(() => { grid.innerHTML = `<li class="lib-error">${esc(tx('jugar.lib.error', 'No se pudo cargar la biblioteca.'))}</li>`; });

  return {
    ready,
    route,
    focusCard(id, sel) {
      const el = grid.querySelector(`[data-game="${CSS.escape(id)}"]`);
      if (el) sel(el);
    },
  };
}
