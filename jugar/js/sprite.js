/* Personaje animado de la consola. Cada <canvas data-hero="modo"> visible
   se pinta con un comportamiento que reacciona al entorno:
     idle   respira, parpadea y te sigue con la mirada y la cara
     type   teclea por ráfagas concentrado y entre ráfagas te mira
     greet  teclea, cierra el portátil y saluda hablando (ciclo)
   Reacciones en cualquier modo: mouse encima = sonríe y saluda; clic sobre él
   = ojos felices; elegir algo en la consola = asiente; cursor que llega rápido
   = cejas arriba y "¡oh!"; sin actividad = mira alrededor, guiña, se aburre. */
import * as D from './sprite-data.js';
import { sound } from './audio.js';

const { W, H, CH, PAL, BASE, FACE } = D;
const PAD_TOP = 22;
const CW = W + 4, CHH = H + PAD_TOP + 4;
const OX = 2, OY = PAD_TOP;
const BODY_END = 88;
const HEAD = { x: OX + 33, y: OY + 40 };

const L = {
  pose:  { base: null, typeB: D.TYPE_B, typeC: D.TYPE_C, waveA: D.WAVE_A, waveB: D.WAVE_B, waveC: D.WAVE_C },
  gaze:  { c: null, l2: D.GAZE_L2, l1: D.GAZE_L1, r1: D.GAZE_R1, r2: D.GAZE_R2, up: D.GAZE_UP, ul: D.GAZE_UL, ur: D.GAZE_UR, dn: D.GAZE_DN },
  eyes:  { none: null, blink: D.BLINK, happy: D.EYES_HAPPY, wink: D.EYES_WINK, half: D.EYES_HALF },
  brow:  { none: null, up: D.BROW_UP, focus: D.BROW_FOCUS, sad: D.BROW_SAD },
  mouth: { none: null, smile: D.MOUTH_SMILE, talk1: D.MOUTH_TALK1, talk2: D.MOUTH_TALK2, ooh: D.MOUTH_OOH, smirk: D.MOUTH_SMIRK },
};
/* El hoodie original es morado: todo tono frío (morado/azul/gris) pasa a
   rojo oscuro conservando su luz; la piel y los blancos no se tocan. */
function toRed(h) {
  let [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  let hue = 0;
  if (d) hue = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  hue = (hue * 60 + 360) % 360;
  const skin = hue >= 10 && hue <= 50 && l > .45;
  if (skin || l > .82 || l < .015) return [r, g, b].map(v => Math.round(v * 255));
  const sat = Math.min(.85, .45 + (d / (1 - Math.abs(2 * l - 1) || 1)) * .6);
  const L = Math.min(.6, l * 1.08), H = 356 / 60;
  const C = (1 - Math.abs(2 * L - 1)) * sat, X = C * (1 - Math.abs(H % 2 - 1)), m = L - C / 2;
  const [R, G, B] = H >= 5 ? [C, 0, X] : [C, X, 0];
  return [R + m, G + m, B + m].map(v => Math.round(v * 255));
}
const RGB = PAL.map(toRed);

/* Cuadro = base + pose + mirada + ojos + cejas + boca, luego giro de cara y
   cabeceo como transformaciones. Cada combinación se hornea una sola vez. */
const cache = new Map();
function frame(f) {
  const key = `${f.pose}|${f.gaze}|${f.eyes}|${f.brow}|${f.mouth}|${f.turn}|${f.nod}`;
  if (cache.has(key)) return cache.get(key);
  const rows = BASE.map(r => r.split(''));
  const layers = [L.pose[f.pose], f.eyes === 'none' || f.eyes === 'blink' ? L.gaze[f.gaze] : null,
    L.eyes[f.eyes], L.brow[f.brow], L.mouth[f.mouth]];
  for (const d of layers) if (d) for (const [x, y, c] of d) rows[y][x] = c;

  if (f.turn) {                       // la cara se corre dentro de la capucha
    for (const [y, x0, x1] of FACE) {
      const seg = rows[y].slice(x0, x1 + 1);
      const fill = f.turn > 0 ? rows[y][x0 - 1] : rows[y][x1 + 1];
      for (let x = x0; x <= x1; x++) rows[y][x] = fill;
      seg.forEach((c, i) => { const nx = x0 + i + f.turn; if (nx >= x0 && nx <= x1) rows[y][nx] = c; });
    }
  }
  if (f.nod) {                        // cabeceo: la cabeza baja 1 px
    for (let y = 52; y > 0; y--) rows[y] = rows[y - 1].slice();
    rows[0] = rows[0].map(() => '.');
  }

  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const ch = rows[y][x];
    if (ch === '.') continue;
    const [r, g, b] = RGB[CH.indexOf(ch)];
    const i = (y * W + x) * 4;
    img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  if (cache.size > 400) cache.clear();
  cache.set(key, cv);
  return cv;
}

function blit(ctx, img, breathe, lift) {
  ctx.drawImage(img, 0, BODY_END + 1, W, H - BODY_END - 1, OX, OY + BODY_END + 1 - lift, W, H - BODY_END - 1);
  ctx.drawImage(img, 0, 0, W, BODY_END + 1, OX, OY + breathe - lift, W, BODY_END + 1);
}

/* ---------- Entorno ---------- */
const focus = { x: 0, y: 0, t: -1e9, speed: 0, lastAct: -1e9 };
addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  const now = performance.now();
  const dt = Math.max(16, now - focus.t);
  focus.speed = Math.hypot(e.clientX - focus.x, e.clientY - focus.y) / dt;   // px/ms
  focus.x = e.clientX; focus.y = e.clientY; focus.t = now;
}, { passive: true });
document.addEventListener('focusin', e => {
  const r = e.target.getBoundingClientRect && e.target.getBoundingClientRect();
  if (!r || !r.width) return;
  focus.x = r.left + r.width / 2; focus.y = r.top + r.height / 2; focus.t = performance.now(); focus.speed = 0;
});
// elegir algo en la consola: todos los personajes asienten
document.addEventListener('click', e => {
  if (e.target.closest('[data-item], [data-go], [data-game], [data-filter]')) focus.lastAct = performance.now();
});

function look(st, canvas, t) {
  const idle = t - focus.t > 4000;
  if (idle) {
    if (t > st.nextLook) {
      st.look = ['c', 'c', 'l1', 'r1', 'l2', 'r2', 'up', 'ul', 'ur', 'dn'][Math.floor(Math.random() * 10)];
      st.idleTurn = Math.random() < .3 ? (Math.random() < .5 ? -1 : 1) : 0;
      st.nextLook = t + 1500 + Math.random() * 2500;
    }
    return { gaze: st.look, turn: st.idleTurn };
  }
  const r = canvas.getBoundingClientRect();
  const hx = r.left + r.width * HEAD.x / CW, hy = r.top + r.height * HEAD.y / CHH;
  const dx = (focus.x - hx) / r.width, dy = (focus.y - hy) / r.height;
  const turn = dx < -2.2 ? -1 : dx > 2.2 ? 1 : 0;
  if (dy < -.3) return { gaze: dx < -.5 ? 'ul' : dx > .5 ? 'ur' : 'up', turn };
  if (dy > .55 && Math.abs(dx) < 1.2) return { gaze: 'dn', turn };
  const gaze = dx < -1.6 ? 'l2' : dx < -.35 ? 'l1' : dx > 1.6 ? 'r2' : dx > .35 ? 'r1' : 'c';
  return { gaze, turn };
}

/* ---------- Partículas de código ---------- */
const GLYPHS = [
  [[0, 1], [1, 0], [1, 2]], [[0, 0], [0, 2], [1, 1]], [[0, 2], [1, 1], [2, 0]],
  [[0, 0], [0, 1], [0, 2], [1, 0], [1, 2]], [[0, 0], [1, 0], [2, 0]],
];
const PCOL = ['#39d98a', '#a970ff', '#4a9eff', '#f5a524'];

function makeState(canvas) {
  const st = {
    ctx: canvas.getContext('2d'), particles: [], lastSpawn: 0,
    nextBlink: 1200 + Math.random() * 2500, blinkUntil: 0,
    look: 'c', idleTurn: 0, nextLook: 0, born: performance.now(),
    hover: false, waveUntil: 0, happyUntil: 0, surpriseUntil: 0,
    nextQuirk: performance.now() + 6000 + Math.random() * 6000, quirk: null, quirkUntil: 0,
  };
  canvas.addEventListener('pointerenter', () => { st.hover = true; st.waveUntil = performance.now() + 1800; });
  canvas.addEventListener('pointerleave', () => { st.hover = false; });
  canvas.addEventListener('pointerdown', () => {
    const now = performance.now();
    st.happyUntil = now + 900; st.waveUntil = now + 1800;
  });
  return st;
}

function size(c) { if (c.width !== CW) { c.width = CW; c.height = CHH; } }

function render(canvas, st, mode, t) {
  const { ctx } = st;
  size(canvas);
  ctx.clearRect(0, 0, CW, CHH);
  ctx.fillStyle = 'rgba(0,0,0,.5)';
  ctx.fillRect(OX + 8, CHH - 4, W - 16, 2);
  ctx.fillRect(OX + 12, CHH - 2, W - 24, 1);

  const local = t - st.born;
  if (t > st.nextBlink) { st.blinkUntil = t + 130; st.nextBlink = t + 2400 + Math.random() * 3200; }

  // cursor que llega rápido cerca de él: sorpresa
  const r = canvas.getBoundingClientRect();
  if (t - focus.t < 120 && focus.speed > 2.2 &&
      Math.abs(focus.x - (r.left + r.width / 2)) < r.width * 1.6 && Math.abs(focus.y - (r.top + r.height / 2)) < r.height) {
    st.surpriseUntil = t + 650;
  }
  // gestos sueltos cuando no pasa nada
  if (t > st.nextQuirk && t - focus.t > 3000) {
    st.quirk = ['wink', 'smirk', 'smile', 'sad'][Math.floor(Math.random() * 4)];
    st.quirkUntil = t + 900;
    st.nextQuirk = t + 7000 + Math.random() * 7000;
  }

  const f = { pose: 'base', gaze: 'c', eyes: 'none', brow: 'none', mouth: 'none', turn: 0, nod: 0 };
  let lift = 0, typing = false, waving = false, talking = false;

  if (t < st.waveUntil || st.hover) {
    waving = t < st.waveUntil; talking = waving;
    f.mouth = 'smile';
  } else if (mode === 'greet') {
    const k = local % 5200;
    if (k < 1400) typing = true; else { waving = true; talking = k < 4200; }
    if (k >= 1400 && k < 1760) lift = Math.round(Math.sin(((k - 1400) / 360) * Math.PI) * 5);
  } else if (mode === 'type') {
    typing = local % 2600 < 1700;
  }

  if (waving) {
    f.pose = ['waveA', 'waveC', 'waveB', 'waveC'][Math.floor(t / 150) % 4];
  } else if (typing) {
    f.pose = ['base', 'typeB', 'typeC', 'typeB'][Math.floor(t / 110) % 4];
    const beat = Math.floor(t / 110);                 // un clic de tecla por golpe, con pausas
    if (beat !== st.lastBeat) { st.lastBeat = beat; if (Math.random() < .45) sound.key(); }
    f.gaze = 'r1'; f.brow = 'focus';
  }
  if (!typing && !waving) Object.assign(f, look(st, canvas, t));
  if (waving) f.gaze = 'c';

  if (talking) f.mouth = ['talk1', 'talk2', 'smile', 'talk1', 'none'][Math.floor(t / 120) % 5];

  // reacciones con prioridad
  if (t - focus.lastAct < 520) { f.nod = Math.floor((t - focus.lastAct) / 130) % 2; if (f.mouth === 'none') f.mouth = 'smile'; }
  if (t < st.surpriseUntil && !waving) { f.brow = 'up'; f.mouth = 'ooh'; }
  if (t < st.happyUntil) { f.eyes = 'happy'; f.mouth = 'smile'; }
  else if (t < st.quirkUntil && !typing && !waving) {
    if (st.quirk === 'wink') { f.eyes = 'wink'; f.mouth = 'smile'; }
    else if (st.quirk === 'smirk') f.mouth = 'smirk';
    else if (st.quirk === 'smile') f.mouth = 'smile';
    else { f.brow = 'sad'; f.gaze = 'dn'; }
  }
  if (f.eyes === 'none' && t - focus.t > 12000 && !typing && !waving && mode !== 'greet') f.eyes = 'half';  // se aburre
  if (t < st.blinkUntil && f.eyes !== 'happy' && f.eyes !== 'wink') f.eyes = 'blink';

  const breathe = Math.floor(t / 750) % 2;
  blit(ctx, frame(f), lift ? 0 : breathe, lift);

  const wrap = canvas.closest('.hero-wrap');
  if (wrap) wrap.classList.toggle('waving', waving);

  if (typing && t - st.lastSpawn > 240) {
    st.lastSpawn = t;
    st.particles.push({
      x: OX + 36 + Math.random() * 20, y: OY + 50,
      g: GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
      c: PCOL[Math.floor(Math.random() * PCOL.length)], born: t,
    });
  }
  st.particles = st.particles.filter(p => t - p.born < 1500);
  for (const p of st.particles) {
    const life = (t - p.born) / 1500;
    ctx.globalAlpha = 1 - life;
    ctx.fillStyle = p.c;
    const py = Math.round(p.y - life * 44);
    const px = Math.round(p.x + Math.sin(life * 6 + p.born) * 2);
    for (const [gx, gy] of p.g) ctx.fillRect(px + gx, py + gy, 1, 1);
  }
  ctx.globalAlpha = 1;
}

const STILL = { pose: 'base', gaze: 'c', eyes: 'none', brow: 'none', mouth: 'smile', turn: 0, nod: 0 };

export function startHeroes({ reduced }) {
  const states = new Map();
  const get = c => states.get(c) || states.set(c, makeState(c)).get(c);
  const visible = () => [...document.querySelectorAll('canvas[data-hero]')].filter(c => c.offsetParent !== null);

  if (reduced) {
    const still = () => visible().forEach(c => {
      size(c);
      const ctx = get(c).ctx;
      ctx.clearRect(0, 0, CW, CHH);
      blit(ctx, frame({ ...STILL, pose: c.dataset.hero === 'greet' ? 'waveA' : 'base' }), 0, 0);
    });
    still();
    return { refresh: still };
  }

  let raf = 0;
  const loop = now => {
    visible().forEach(c => render(c, get(c), c.dataset.hero, now));
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(raf);
    if (!document.hidden) raf = requestAnimationFrame(loop);
  });
  return {
    refresh() { const now = performance.now(); visible().forEach(c => { get(c).born = now; }); },
  };
}
