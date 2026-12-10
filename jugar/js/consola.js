import { sound } from './audio.js';
import { runBoot } from './boot.js';
import { startBackground } from './background.js';
import { startHeroes } from './sprite.js';
import { startPerrita } from './perrita.js';
import { initJugador } from './jugador.js';
import { initBiblioteca } from './biblioteca.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = s => document.querySelector(s);
const screens = {
  boot: $('#boot'),
  menu: $('#menu'),
  jugador: $('#jugador'),
  biblioteca: $('#biblioteca'),
  contacto: $('#contacto'),
};
const live = $('#announce');

const dict = () => {
  const lang = document.documentElement.getAttribute('lang') === 'en' ? 'en' : 'es';
  return (window.I18N && window.I18N[lang]) || {};
};
const t = (k, fb) => dict()[k] || fb;

/* ---------- Sonido ---------- */
const soundBtn = $('#soundBtn');
function paintSound() {
  soundBtn.setAttribute('aria-pressed', String(sound.on));
  $('#soundState').textContent = sound.on ? 'ON' : 'OFF';
}
soundBtn.addEventListener('click', () => {
  sound.set(!sound.on);
  paintSound();
  sound.select();
});
paintSound();

/* ---------- CRT (encendido por defecto, se recuerda) ---------- */
const crtBtn = $('#crtBtn');
let crtOn = true;
try { crtOn = localStorage.getItem('jmo_crt') !== '0'; } catch (e) {}
function paintCrt() {
  document.body.classList.toggle('crt-off', !crtOn);
  crtBtn.setAttribute('aria-pressed', String(crtOn));
  $('#crtState').textContent = crtOn ? 'ON' : 'OFF';
}
crtBtn.addEventListener('click', () => {
  crtOn = !crtOn;
  try { crtOn ? localStorage.removeItem('jmo_crt') : localStorage.setItem('jmo_crt', '0'); } catch (e) {}
  paintCrt();
  sound.tab();
});
paintCrt();

/* ---------- CV según idioma (rutas relativas a /jugar/) ---------- */
function paintCv() {
  const en = document.documentElement.getAttribute('lang') === 'en';
  $('#cvSlot').href = en ? '../assets/cv/CV_Juan_Felipe_Medina_EN.pdf' : '../assets/cv/CV_Juan_Felipe_Medina_ES.pdf';
}
paintCv();
document.querySelectorAll('[data-lang-toggle]').forEach(b => b.addEventListener('click', paintCv));

/* ---------- Navegación ----------
   Rutas: #jugador, #contacto, #biblioteca y #biblioteca/<id> (un juego). */
let current = 'boot';
let param = null;

const visible = el => el.getClientRects().length > 0;   // también sirve para nodos SVG

function items(name = current) {
  return [...screens[name].querySelectorAll('[data-item]')].filter(visible);
}

function select(el, { silent } = {}) {
  if (!el) return;
  items().forEach(i => i.classList.toggle('is-sel', i === el));
  if (document.activeElement !== el) el.focus({ preventScroll: false });
  if (!silent) sound.move();
}

function parse(route) {
  const [name, p] = (route || 'menu').split('/');
  return { name: screens[name] ? name : 'menu', p: p || null };
}

function show(route, { fromHash } = {}) {
  const { name, p } = parse(route);
  const changed = name !== current;
  Object.entries(screens).forEach(([k, el]) => {
    el.classList.toggle('active', k === name);
    el.toggleAttribute('hidden', k !== name);
  });
  if (changed) {
    screens[name].classList.remove('entering');
    void screens[name].offsetWidth;
    screens[name].classList.add('entering');
  }
  current = name;
  param = p;

  if (name === 'jugador') jugador.enter();
  if (name === 'biblioteca') biblioteca.route(p);

  const first = items(name)[0];
  if (first) select(first, { silent: true });

  const title = [...screens[name].querySelectorAll('h1, h2')].find(visible);
  if (title && live) live.textContent = title.textContent;

  if (!fromHash && name !== 'boot') {
    const hash = name === 'menu' ? '' : '#' + name + (p ? '/' + p : '');
    if (location.hash !== hash) history.pushState(null, '', hash || location.pathname);
  }
  document.body.dataset.screen = name;
  heroes.refresh();
}

document.getElementById('hudBack').addEventListener('click', () => back());

function back() {
  if (current === 'menu' || current === 'boot') return;
  sound.back();
  if (current === 'biblioteca' && param) {
    const id = param;
    show('biblioteca');
    biblioteca.focusCard(id, el => select(el, { silent: true }));
    return;
  }
  show('menu');
}

/* Ratón y toque: pasar por encima selecciona; clic/tap activa.
   Delegado: también vale para lo que se genera después (medallas, juegos). */
document.addEventListener('pointerover', e => {
  const el = e.target.closest('[data-item]');
  if (el && e.pointerType === 'mouse' && !el.classList.contains('is-sel')) select(el);
});
document.addEventListener('focusin', e => {
  const el = e.target.closest('[data-item]');
  if (el) items().forEach(i => i.classList.toggle('is-sel', i === el));
});
document.addEventListener('click', e => {
  const go = e.target.closest('[data-go]');
  if (go) { sound.select(); show(go.dataset.go); return; }
  if (e.target.closest('[data-back]')) { back(); return; }
  if (e.target.closest('[data-filter], .tab')) { sound.tab(); return; }
  if (e.target.closest('a[data-item]')) sound.select();
});

/* Teclado: ↑↓ siempre; ←→ en las rejillas (contacto y biblioteca) */
addEventListener('keydown', e => {
  if (current === 'boot') return;
  const grid = current === 'contacto' || current === 'biblioteca';
  const list = items();
  const idx = list.indexOf(document.activeElement);
  const k = e.key;
  if (['ArrowDown', 's', 'S'].includes(k) || (k === 'ArrowRight' && grid)) {
    e.preventDefault();
    select(list[(idx + 1 + list.length) % list.length]);
  } else if (['ArrowUp', 'w', 'W'].includes(k) || (k === 'ArrowLeft' && grid)) {
    e.preventDefault();
    select(list[(idx - 1 + list.length) % list.length]);
  } else if (k === 'Escape' || k === 'Backspace') {
    if (current !== 'menu') { e.preventDefault(); back(); }
  } else if ((k === 'Enter' || k === ' ') && document.activeElement && document.activeElement.matches('g[data-item]')) {
    e.preventDefault();
    document.activeElement.dispatchEvent(new Event('click', { bubbles: true }));
  }
});

addEventListener('popstate', () => show(location.hash.slice(1) || 'menu', { fromHash: true }));

/* ---------- Arranque ---------- */
const heroes = startHeroes({ reduced });
startPerrita({ reduced });
const jugador = initJugador({ onMove: el => select(el) });
const biblioteca = initBiblioteca({
  reduced,
  open: id => { sound.open(); show('biblioteca/' + id); },
  onMove: el => select(el),
});
startBackground($('#bg'), { reduced });

const target = location.hash.slice(1);
let booted = false;
try { booted = sessionStorage.getItem('jmo_booted') === '1'; } catch (e) {}

async function start() {
  await biblioteca.ready;
  if (booted || screens[parse(target).name] && target) {
    show(target || 'menu', { fromHash: true });
    return;
  }
  show('boot', { fromHash: true });
  if (document.fonts) {
    await Promise.race([document.fonts.load('16px "Press Start 2P"'), new Promise(r => setTimeout(r, 1200))]);
  }
  const boot = runBoot($('#bootCanvas'), {
    reduced,
    lines: { title: t('jugar.boot.title', 'CONSOLA JMO'), ready: t('jugar.boot.ready', 'SISTEMA LISTO') },
  });
  let ended = false;
  const skip = () => { ended = true; boot.skip(); };
  addEventListener('keydown', skip, { once: true });
  screens.boot.addEventListener('pointerdown', skip, { once: true });
  setTimeout(() => { if (!ended) sound.chime(); }, 1500);

  await boot.done;
  ended = true;
  removeEventListener('keydown', skip);
  try { sessionStorage.setItem('jmo_booted', '1'); } catch (e) {}
  show('menu', { fromHash: true });
}
start();
