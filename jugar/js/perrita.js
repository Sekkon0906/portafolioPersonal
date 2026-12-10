/* La perrita del menú, pixelada a partir de sus ilustraciones
   (img/perrita.png). Grupos de cuadros:
     stand · walk · bark · eat (con su plato) · sleep · front (3/4 de frente)
   Rutina: camina, se detiene, ladra, come, duerme un rato y te mira.
   Con el mouse encima te mira de frente; con clic ladra (con sonido). */
import { sound } from './audio.js';

const ATLAS = {};   // se llena con img/perrita.json
const CW = 180, CH = 72, FLOOR = CH - 3;

export async function startPerrita({ reduced }) {
  const canvas = document.querySelector('canvas[data-perrita]');
  if (!canvas) return;
  const [sheet, meta] = await Promise.all([
    new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = 'img/perrita.png'; }),
    fetch('img/perrita.json').then(r => r.json()),
  ]).catch(() => [null, null]);
  if (!sheet) return;
  Object.assign(ATLAS, meta);

  canvas.width = CW; canvas.height = CH;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const st = {
    x: CW - 80, dir: -1, mode: 'stand', until: performance.now() + 2000, target: 0, born: 0,
    hover: false, barkAt: -1e9, last: performance.now(), lastWoof: -1e9,
  };

  const draw = (group, i, flip, lift) => {
    const [sx, sy, w, h] = ATLAS[group][i % ATLAS[group].length];
    ctx.clearRect(0, 0, CW, CH);
    const x = Math.round(st.x), y = FLOOR - h - lift;
    ctx.fillStyle = 'rgba(0,0,0,.4)';
    ctx.fillRect(x + 8, FLOOR - 1, w - 16, 2);
    ctx.save();
    if (flip) { ctx.translate(x + w, y); ctx.scale(-1, 1); ctx.drawImage(sheet, sx, sy, w, h, 0, 0, w, h); }
    else ctx.drawImage(sheet, sx, sy, w, h, x, y, w, h);
    ctx.restore();
  };

  if (reduced) { st.x = CW / 2 - 35; draw('front', 0, false, 0); return; }

  const woof = t => { st.barkAt = t; if (t - st.lastWoof > 400) { st.lastWoof = t; sound.bark(); } };

  canvas.addEventListener('pointerenter', () => { st.hover = true; });
  canvas.addEventListener('pointerleave', () => { st.hover = false; st.until = performance.now() + 1200; });
  canvas.addEventListener('pointerdown', () => { const t = performance.now(); st.mode = 'bark'; st.born = t; st.until = t + 1100; woof(t); });

  const set = (mode, t, ms) => { st.mode = mode; st.born = t; st.until = t + ms; };
  const pick = t => {
    const r = Math.random();
    if (r < .38) { st.mode = 'walk'; st.target = 6 + Math.random() * (CW - 84); }
    else if (r < .55) set('stand', t, 1800 + Math.random() * 2000);
    else if (r < .7) set('front', t, 2500 + Math.random() * 2500);
    else if (r < .8) { set('bark', t, 1100); woof(t + 250); }
    else if (r < .9) set('eat', t, 3000 + Math.random() * 2000);
    else set('sleep', t, 5000 + Math.random() * 4000);
  };

  const loop = t => {
    const dt = Math.min(60, t - st.last) / 1000; st.last = t;
    if (canvas.offsetParent !== null) {
      if (st.hover && st.mode !== 'bark') { if (st.mode !== 'front') set('front', t, Infinity); }
      else if (st.mode !== 'walk' && t > st.until) pick(t);

      let group = st.mode, i = 0, lift = 0;
      const k = t - st.born;
      if (st.mode === 'walk') {
        const d = st.target - st.x;
        st.dir = Math.sign(d) || st.dir;
        st.x += Math.sign(d) * Math.min(Math.abs(d), 24 * dt);
        i = Math.floor(Math.abs(st.x) / 4) % 4;
        if (Math.abs(d) < .5) pick(t);
      } else if (st.mode === 'stand') {
        // quieta: parpadea de vez en cuando (cuadro 2) y respira
        i = Math.floor(t / 2600) % 4 === 3 && t % 2600 < 180 ? 2 : (Math.floor(t / 900) % 2 ? 1 : 0);
      } else if (st.mode === 'bark') {
        i = Math.min(3, Math.floor(k / 260)); if (k > 260 && k < 780) lift = 1;
      } else if (st.mode === 'eat') {
        i = Math.floor(k / 380) % 3 + (k % 4000 > 3400 ? 3 : 0);
        if (i > 3) i = 3;
      } else if (st.mode === 'sleep') {
        i = Math.floor(t / 1400) % 2 + (Math.floor(t / 5000) % 3 === 2 && t % 5000 < 600 ? 2 : 0);
      } else if (st.mode === 'front') {
        i = Math.floor(k / 450) % ATLAS.front.length;
      }
      draw(group, i, st.dir < 0, lift);
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
