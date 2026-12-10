/* Personaje animado de la consola. Cada <canvas data-hero="modo"> visible
   se pinta con un comportamiento que reacciona al entorno:
     idle   respira, parpadea y sigue el cursor con la mirada
     type   teclea por ráfagas y entre ráfagas mira al cursor
     greet  teclea, cierra el portátil y saluda con la otra mano (ciclo)
   En cualquier modo: pasar el mouse o tocarlo lo hace saludar, y si nadie
   se mueve mira alrededor. */
import { W, H, CH, PAL, BASE, BLINK, TYPE_B, GAZE_L2, GAZE_L1, GAZE_R1, GAZE_UP, WAVE_A, WAVE_B } from './sprite-data.js';

const PAD_TOP = 22;
const CW = W + 4, CHH = H + PAD_TOP + 4;
const OX = 2, OY = PAD_TOP;
const BODY_END = 88;          // filas 0..88 respiran; las piernas quedan fijas
const HEAD = { x: OX + 33, y: OY + 40 };   // centro de la cara en el canvas

const POSE = { base: null, type: TYPE_B, waveA: WAVE_A, waveB: WAVE_B };
const GAZE = { c: null, l2: GAZE_L2, l1: GAZE_L1, r1: GAZE_R1, up: GAZE_UP };
const RGB = PAL.map(h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);

/* Cuadro = base + pose + mirada + parpadeo; se hornea una vez y se guarda */
const cache = new Map();
function frame(pose, gaze, blink) {
  const key = pose + '|' + gaze + '|' + (blink ? 1 : 0);
  if (cache.has(key)) return cache.get(key);
  const rows = BASE.map(r => r.split(''));
  for (const d of [POSE[pose], GAZE[gaze], blink ? BLINK : null]) {
    if (d) for (const [x, y, c] of d) rows[y][x] = c;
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
  cache.set(key, cv);
  return cv;
}

function blit(ctx, img, breathe, lift) {
  ctx.drawImage(img, 0, BODY_END + 1, W, H - BODY_END - 1, OX, OY + BODY_END + 1 - lift, W, H - BODY_END - 1);
  ctx.drawImage(img, 0, 0, W, BODY_END + 1, OX, OY + breathe - lift, W, BODY_END + 1);
}

/* ---------- Entorno: dónde está la atención del usuario ---------- */
const focus = { x: 0, y: 0, t: -1e9, kind: 'none' };
addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  focus.x = e.clientX; focus.y = e.clientY; focus.t = performance.now(); focus.kind = 'mouse';
}, { passive: true });
document.addEventListener('focusin', e => {
  const r = e.target.getBoundingClientRect && e.target.getBoundingClientRect();
  if (!r || !r.width) return;
  focus.x = r.left + r.width / 2; focus.y = r.top + r.height / 2; focus.t = performance.now(); focus.kind = 'focus';
});

function gazeFor(st, canvas, t) {
  // sin actividad reciente: mira alrededor por su cuenta
  if (t - focus.t > 4000) {
    if (t > st.nextLook) {
      st.look = ['c', 'c', 'l1', 'r1', 'l2', 'up'][Math.floor(Math.random() * 6)];
      st.nextLook = t + 1600 + Math.random() * 2400;
    }
    return st.look;
  }
  const r = canvas.getBoundingClientRect();
  const hx = r.left + r.width * HEAD.x / CW, hy = r.top + r.height * HEAD.y / CHH;
  const dx = focus.x - hx, dy = focus.y - hy;
  if (dy < -r.height * .35 && Math.abs(dx) < r.width * 1.5) return 'up';
  if (dx < -r.width * 1.6) return 'l2';
  if (dx < -r.width * .35) return 'l1';
  if (dx > r.width * .35) return 'r1';
  return 'c';
}

/* ---------- Partículas de código al teclear ---------- */
const GLYPHS = [
  [[0, 1], [1, 0], [1, 2]], [[0, 0], [0, 2], [1, 1]], [[0, 2], [1, 1], [2, 0]],
  [[0, 0], [0, 1], [0, 2], [1, 0], [1, 2]], [[0, 0], [1, 0], [2, 0]],
];
const PCOL = ['#39d98a', '#a970ff', '#4a9eff', '#f5a524'];

function makeState(canvas) {
  const st = {
    ctx: canvas.getContext('2d'), particles: [], lastSpawn: 0,
    nextBlink: 1200 + Math.random() * 2500, blinkUntil: 0,
    look: 'c', nextLook: 0, waveUntil: 0, born: performance.now(),
  };
  // tocarlo o pasar por encima: saluda
  const greet = () => { st.waveUntil = performance.now() + 1700; };
  canvas.addEventListener('pointerenter', greet);
  canvas.addEventListener('pointerdown', greet);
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

  if (t > st.nextBlink) { st.blinkUntil = t + 130; st.nextBlink = t + 2400 + Math.random() * 3200; }
  const blink = t < st.blinkUntil;
  const breathe = Math.floor(t / 750) % 2;
  const local = t - st.born;
  let pose = 'base', lift = 0, typing = false, waving = false;

  if (t < st.waveUntil) {
    waving = true;
  } else if (mode === 'greet') {
    // ciclo de 5 s: teclea 1.4 s, cierra el portátil y saluda 3.6 s
    const k = local % 5000;
    if (k < 1400) typing = true; else waving = true;
    if (k >= 1400 && k < 1760) lift = Math.round(Math.sin(((k - 1400) / 360) * Math.PI) * 5);
  } else if (mode === 'type') {
    typing = local % 2600 < 1700;
  }

  if (waving) pose = Math.floor(t / 240) % 2 ? 'waveB' : 'waveA';
  else if (typing && Math.floor(t / 140) % 2 === 0) pose = 'type';

  // mientras teclea mira la pantalla del portátil; si no, al entorno
  const gaze = typing ? 'r1' : (waving ? 'c' : gazeFor(st, canvas, t));
  blit(ctx, frame(pose, gaze, blink), lift ? 0 : breathe, lift);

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

export function startHeroes({ reduced }) {
  const states = new Map();
  const get = c => states.get(c) || states.set(c, makeState(c)).get(c);
  const visible = () => [...document.querySelectorAll('canvas[data-hero]')].filter(c => c.offsetParent !== null);

  if (reduced) {
    const still = () => visible().forEach(c => {
      size(c);
      const ctx = get(c).ctx;
      ctx.clearRect(0, 0, CW, CHH);
      blit(ctx, frame(c.dataset.hero === 'greet' ? 'waveA' : 'base', 'c', false), 0, 0);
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
    // al entrar a una pantalla, su personaje arranca el ciclo desde el principio
    refresh() { const now = performance.now(); visible().forEach(c => { get(c).born = now; }); },
  };
}
