/* Personaje animado de la consola. Cada <canvas data-hero="modo">
   visible se pinta con el modo de su pantalla:
     idle   respira y parpadea
     type   teclea en el portátil y suelta símbolos de código
     greet  saluda con un salto (el globo "¡Hola!" va en el HTML) */
import { W, H, CH, PAL, BASE, BLINK, TYPE_B, TYPE_B_BLINK } from './sprite-data.js';

const PAD_TOP = 22;          // aire arriba para partículas y saltos
const CW = W + 4, CHH = H + PAD_TOP + 4;
const OX = 2, OY = PAD_TOP;
const BODY_END = 88;         // filas 0..88 respiran; las piernas quedan fijas

/* Pre-render: cada cuadro se pinta una vez en un canvas aparte */
function bake(diff) {
  const rows = BASE.map(r => r.split(''));
  if (diff) for (const [x, y, c] of diff) rows[y][x] = c;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(W, H);
  const rgb = PAL.map(h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const ch = rows[y][x];
      if (ch === '.') continue;
      const [r, g, b] = rgb[CH.indexOf(ch)];
      const i = (y * W + x) * 4;
      img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

let FR = null;
const frames = () => FR || (FR = {
  base: bake(), blink: bake(BLINK), typeB: bake(TYPE_B), typeBblink: bake(TYPE_B_BLINK),
});

function blit(ctx, img, breathe, lift) {
  // piernas fijas; torso y cabeza bajan 1 px al respirar
  ctx.drawImage(img, 0, BODY_END + 1, W, H - BODY_END - 1, OX, OY + BODY_END + 1 - lift, W, H - BODY_END - 1);
  ctx.drawImage(img, 0, 0, W, BODY_END + 1, OX, OY + breathe - lift, W, BODY_END + 1);
}

const GLYPHS = [
  [[0, 1], [1, 0], [1, 2]],                 // <
  [[0, 0], [0, 2], [1, 1]],                 // >
  [[0, 2], [1, 1], [2, 0]],                 // /
  [[0, 0], [0, 1], [0, 2], [1, 0], [1, 2]], // [
  [[0, 0], [1, 0], [2, 0]],                 // _
];
const PCOL = ['#39d98a', '#a970ff', '#4a9eff', '#f5a524'];

function makeState(canvas) {
  const ctx = canvas.getContext('2d');
  return { canvas, ctx, particles: [], nextBlink: 1200 + Math.random() * 2500, blinkUntil: 0, lastSpawn: 0 };
}

function size(c) {
  if (c.width !== CW) { c.width = CW; c.height = CHH; }
}

function render(st, mode, t) {
  const { canvas, ctx } = st;
  size(canvas);
  ctx.clearRect(0, 0, CW, CHH);
  const f = frames();

  // sombra en el piso
  ctx.fillStyle = 'rgba(0,0,0,.5)';
  ctx.fillRect(OX + 8, CHH - 4, W - 16, 2);
  ctx.fillRect(OX + 12, CHH - 2, W - 24, 1);

  if (t > st.nextBlink) { st.blinkUntil = t + 130; st.nextBlink = t + 2400 + Math.random() * 3200; }
  const blink = t < st.blinkUntil;
  const breathe = Math.floor(t / 750) % 2;
  let img = blink ? f.blink : f.base;
  let lift = 0;

  if (mode === 'type') {
    const burst = t % 2600 < 1700;
    const key = burst && Math.floor(t / 140) % 2 === 0;
    if (key) img = blink ? f.typeBblink : f.typeB;
    if (burst && t - st.lastSpawn > 240) {
      st.lastSpawn = t;
      st.particles.push({
        x: OX + 36 + Math.random() * 20, y: OY + 50,
        g: GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
        c: PCOL[Math.floor(Math.random() * PCOL.length)], born: t,
      });
    }
  } else if (mode === 'greet') {
    // salto corto cada 2.4 s
    const k = t % 2400;
    if (k < 360) lift = Math.round(Math.sin((k / 360) * Math.PI) * 6);
  }

  blit(ctx, img, lift ? 0 : breathe, lift);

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
      const st = get(c);
      size(c);
      st.ctx.clearRect(0, 0, CW, CHH);
      blit(st.ctx, frames().base, 0, 0);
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
