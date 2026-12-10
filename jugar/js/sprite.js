/* Personaje animado de la consola. Cada <canvas data-hero="modo">
   visible se pinta con el modo de su pantalla:
     idle  respira y parpadea
     type  teclea en el portátil y suelta símbolos de código
     wave  guarda el portátil y saluda */
import { PAL, BASE, BLINK, TYPE_B, WAVE_TORSO, ARM, HAND_A, HAND_B } from './sprite-data.js';

const SW = 32, SH = BASE.length;
const PAD_TOP = 14;           // espacio para las partículas de código
const CW = SW + 8, CH = SH + PAD_TOP + 2;
const BODY_END = 31;          // filas 0..31 respiran; las piernas quedan fijas

function compose(patches = [], extra = []) {
  const rows = BASE.map(r => r.split(''));
  for (const p of patches) for (const [y, r] of Object.entries(p)) rows[+y] = r.split('');
  for (const [x, y, c] of extra) rows[y][x] = c;
  return rows;
}

const FRAMES = {
  base: compose(),
  blink: compose([BLINK]),
  typeB: compose([TYPE_B]),
  typeBblink: compose([TYPE_B, BLINK]),
  waveA: compose([WAVE_TORSO], [...ARM, ...HAND_A]),
  waveB: compose([WAVE_TORSO], [...ARM, ...HAND_B]),
  waveAblink: compose([WAVE_TORSO, BLINK], [...ARM, ...HAND_A]),
  waveBblink: compose([WAVE_TORSO, BLINK], [...ARM, ...HAND_B]),
};

function drawRows(ctx, rows, ox, oy, breathe) {
  for (let y = 0; y < rows.length; y++) {
    const dy = y <= BODY_END ? breathe : 0;
    const r = rows[y];
    for (let x = 0; x < SW; x++) {
      const c = r[x];
      if (c === '.') continue;
      ctx.fillStyle = PAL[c];
      ctx.fillRect(ox + x, oy + y + dy, 1, 1);
    }
  }
}

const GLYPHS = [
  [[0, 1], [1, 0], [1, 2]],                 // <
  [[0, 0], [0, 2], [1, 1]],                 // >
  [[0, 2], [1, 1], [2, 0]],                 // /
  [[0, 0], [0, 1], [0, 2], [1, 0], [1, 2]], // [
];
const PCOL = ['#39d98a', '#4a9eff', '#f5a524'];

function makeState(canvas) {
  return { canvas, ctx: canvas.getContext('2d'), particles: [], nextBlink: 1500 + Math.random() * 2500, blinkUntil: 0, lastSpawn: 0 };
}

function render(st, mode, t) {
  const { canvas, ctx } = st;
  if (canvas.width !== CW) { canvas.width = CW; canvas.height = CH; }
  ctx.clearRect(0, 0, CW, CH);

  // sombra en el piso
  ctx.fillStyle = 'rgba(0,0,0,.45)';
  ctx.fillRect(10, CH - 3, 20, 2);
  ctx.fillRect(12, CH - 2, 16, 1);

  if (t > st.nextBlink) { st.blinkUntil = t + 140; st.nextBlink = t + 2600 + Math.random() * 3000; }
  const blink = t < st.blinkUntil;
  const breathe = Math.floor(t / 700) % 2;
  let rows;

  if (mode === 'wave') {
    const b = Math.floor(t / 260) % 2 === 0;
    rows = FRAMES[(b ? 'waveA' : 'waveB') + (blink ? 'blink' : '')];
  } else if (mode === 'type') {
    const burst = t % 2600 < 1700;
    const key = burst && Math.floor(t / 150) % 2 === 0;
    rows = FRAMES[(key ? 'typeB' : 'base') + (blink ? 'blink' : '')] || FRAMES.base;
    if (burst && t - st.lastSpawn > 260) {
      st.lastSpawn = t;
      st.particles.push({ x: 10 + Math.random() * 18, y: PAD_TOP + 22, g: GLYPHS[Math.floor(Math.random() * GLYPHS.length)], c: PCOL[Math.floor(Math.random() * PCOL.length)], born: t });
    }
  } else {
    rows = blink ? FRAMES.blink : FRAMES.base;
  }

  drawRows(ctx, rows, 4, PAD_TOP, breathe);

  // partículas de código que suben y se desvanecen
  st.particles = st.particles.filter(p => t - p.born < 1400);
  for (const p of st.particles) {
    const life = (t - p.born) / 1400;
    ctx.globalAlpha = 1 - life;
    ctx.fillStyle = p.c;
    const py = Math.round(p.y - life * 28);
    for (const [gx, gy] of p.g) ctx.fillRect(Math.round(p.x) + gx, py + gy, 1, 1);
  }
  ctx.globalAlpha = 1;
}

export function startHeroes({ reduced }) {
  const states = new Map();
  const get = c => states.get(c) || states.set(c, makeState(c)).get(c);
  const visible = () => [...document.querySelectorAll('canvas[data-hero]')].filter(c => c.offsetParent !== null);

  if (reduced) {
    const still = () => visible().forEach(c => {
      const st = get(c);
      if (c.width !== CW) { c.width = CW; c.height = CH; }
      st.ctx.clearRect(0, 0, CW, CH);
      drawRows(st.ctx, c.dataset.hero === 'wave' ? FRAMES.waveA : FRAMES.base, 4, PAD_TOP, 0);
    });
    still();
    return { refresh: still };
  }

  let raf = 0;
  const loop = now => {
    visible().forEach(c => render(get(c), c.dataset.hero, now));
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(raf);
    if (!document.hidden) raf = requestAnimationFrame(loop);
  });
  return { refresh() {} };
}
