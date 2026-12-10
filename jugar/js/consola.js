import { sound } from './audio.js';
import { runBoot } from './boot.js';
import { startBackground } from './background.js';
import { startHeroes } from './sprite.js';
import { initJugador } from './jugador.js';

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

/* ---------- CV según idioma (rutas relativas a /jugar/) ---------- */
function paintCv() {
  const en = document.documentElement.getAttribute('lang') === 'en';
  $('#cvSlot').href = en ? '../assets/cv/CV_Juan_Felipe_Medina_EN.pdf' : '../assets/cv/CV_Juan_Felipe_Medina_ES.pdf';
}
paintCv();
document.querySelectorAll('[data-lang-toggle]').forEach(b => b.addEventListener('click', paintCv));

/* ---------- Navegación entre pantallas ---------- */
let current = 'boot';

function items(name = current) {
  // solo lo visible: las pestañas ocultas de la ficha no cuentan
  return [...screens[name].querySelectorAll('[data-item]')].filter(el => el.offsetParent !== null);
}

function select(el, { silent } = {}) {
  const list = items();
  list.forEach(i => i.classList.toggle('is-sel', i === el));
  if (el && document.activeElement !== el) el.focus({ preventScroll: true });
  if (!silent) sound.move();
}

function show(name, { fromHash } = {}) {
  if (!screens[name]) name = 'menu';
  Object.entries(screens).forEach(([k, el]) => {
    el.classList.toggle('active', k === name);
    el.toggleAttribute('hidden', k !== name);
  });
  screens[name].classList.remove('entering');
  void screens[name].offsetWidth;
  screens[name].classList.add('entering');
  current = name;

  const first = items(name)[0];
  if (first) select(first, { silent: true });

  const title = screens[name].querySelector('h1, h2');
  if (title && live) live.textContent = title.textContent;

  if (!fromHash && name !== 'boot') {
    const hash = name === 'menu' ? '' : '#' + name;
    if (location.hash !== hash) history.pushState(null, '', hash || location.pathname);
  }
  document.body.dataset.screen = name;
  if (name === 'jugador') jugador.enter();
  heroes.refresh();
}

function back() {
  if (current === 'menu' || current === 'boot') return;
  sound.back();
  show('menu');
}

/* Ratón y toque: pasar por encima selecciona; clic/tap activa */
// Delegado: también vale para lo que se genera después (medallas, juegos)
document.addEventListener('pointerover', e => {
  const el = e.target.closest('[data-item]');
  if (el && e.pointerType === 'mouse' && !el.classList.contains('is-sel')) select(el);
});
document.addEventListener('focusin', e => {
  const el = e.target.closest('[data-item]');
  if (el) items().forEach(i => i.classList.toggle('is-sel', i === el));
});
document.querySelectorAll('[data-go]').forEach(el => {
  el.addEventListener('click', () => { sound.select(); show(el.dataset.go); });
});
document.querySelectorAll('[data-back]').forEach(el => el.addEventListener('click', back));
document.querySelectorAll('a[data-item]').forEach(el => el.addEventListener('click', () => sound.select()));

/* Teclado */
addEventListener('keydown', e => {
  if (current === 'boot') return;
  const list = items();
  const idx = list.indexOf(document.activeElement);
  const k = e.key;
  if (['ArrowDown', 's', 'S'].includes(k) || (k === 'ArrowRight' && current === 'contacto')) {
    e.preventDefault();
    select(list[(idx + 1 + list.length) % list.length]);
  } else if (['ArrowUp', 'w', 'W'].includes(k) || (k === 'ArrowLeft' && current === 'contacto')) {
    e.preventDefault();
    select(list[(idx - 1 + list.length) % list.length]);
  } else if (k === 'Escape' || k === 'Backspace') {
    if (current !== 'menu') { e.preventDefault(); back(); }
  }
});

addEventListener('popstate', () => {
  const name = location.hash.slice(1) || 'menu';
  show(screens[name] ? name : 'menu', { fromHash: true });
});

/* ---------- Arranque ---------- */
const heroes = startHeroes({ reduced });
const jugador = initJugador({ onMove: el => select(el) });
startBackground($('#bg'), { reduced });

const target = location.hash.slice(1);
let booted = false;
try { booted = sessionStorage.getItem('jmo_booted') === '1'; } catch (e) {}

async function start() {
  if (booted || screens[target]) {
    show(screens[target] ? target : 'menu', { fromHash: true });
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
