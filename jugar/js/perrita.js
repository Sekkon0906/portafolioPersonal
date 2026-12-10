/* La perrita del menú: pitbull blanca con manchas canela, ojos verdes y
   pañoleta negra de puntos de colores. Usa los cuadros de perrita-data.js
   (vista lateral, 3/4, frente y espalda) y los encadena:
     camina de un lado a otro · se detiene y mueve la cola · se sienta ·
     gira hacia ti (lado → 3/4 → frente) · se da la vuelta y te muestra la cola
   Con el mouse encima te mira de frente y jadea; con clic salta y ladra. */
import { DW, DH, PAL, F } from './perrita-data.js';

const CW = 170, CH = DH + 6, FLOOR = CH - 3;
const cache = new Map();
function img(name) {
  if (cache.has(name)) return cache.get(name);
  const rows = F[name];
  const cv = document.createElement('canvas'); cv.width = DW; cv.height = DH;
  const ctx = cv.getContext('2d');
  rows.forEach((r, y) => { for (let x = 0; x < DW; x++) { const c = r[x]; if (c !== '.') { ctx.fillStyle = PAL[c]; ctx.fillRect(x, y, 1, 1); } } });
  cache.set(name, cv);
  return cv;
}

const mouse = { x: -1, t: -1e9 };
addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.t = performance.now(); }, { passive: true });

export function startPerrita({ reduced }) {
  const canvas = document.querySelector('canvas[data-perrita]');
  if (!canvas) return;
  canvas.width = CW; canvas.height = CH;
  const ctx = canvas.getContext('2d');

  const st = {
    x: CW - DW - 6, dir: -1, mode: 'sit', until: performance.now() + 2500, target: 0,
    seq: [], seqAt: 0, hover: false, hopAt: -1e9, nextBlink: 0, blinkUntil: 0, last: performance.now(),
  };

  const draw = (name, flip, lift, bark) => {
    ctx.clearRect(0, 0, CW, CH);
    ctx.fillStyle = 'rgba(0,0,0,.45)';
    ctx.fillRect(Math.round(st.x) + 12, FLOOR - 1, DW - 24, 2);
    const top = FLOOR - DH - lift;
    ctx.save();
    if (flip) { ctx.translate(Math.round(st.x) + DW, top); ctx.scale(-1, 1); ctx.drawImage(img(name), 0, 0); }
    else ctx.drawImage(img(name), Math.round(st.x), top);
    ctx.restore();
    if (bark) {
      ctx.fillStyle = '#f0b43c';
      ctx.font = 'bold 9px monospace';
      ctx.fillText('¡guau!', Math.round(st.x) + DW / 2 - 14, top + 6);
    }
  };

  if (reduced) { draw('front_sit', false, 0, false); return; }

  // secuencias de giro: [cuadro, ms]
  const TURN_FRONT = [['q_front', 140]];
  const TURN_BACK = [['q_back', 140]];
  const play = (frames, then) => { st.seq = frames.map(f => f.slice()); st.seqAt = performance.now(); st.after = then; };

  canvas.addEventListener('pointerenter', () => {
    st.hover = true;
    if (st.mode !== 'front') play(TURN_FRONT, () => { st.mode = 'front'; st.until = Infinity; });
  });
  canvas.addEventListener('pointerleave', () => { st.hover = false; st.until = performance.now() + 1500; });
  canvas.addEventListener('pointerdown', () => { st.hopAt = performance.now(); });

  const pick = t => {
    const r = Math.random();
    const from = st.mode;
    const leaveFront = (next) => from === 'front' ? play(TURN_FRONT, next) : from === 'back' ? play(TURN_BACK, next) : next();
    if (r < .4) leaveFront(() => { st.mode = 'walk'; st.target = 4 + Math.random() * (CW - DW - 8); });
    else if (r < .55) leaveFront(() => { st.mode = 'stand'; st.until = t + 1800 + Math.random() * 1800; });
    else if (r < .7) leaveFront(() => { st.mode = 'sit'; st.until = t + 3000 + Math.random() * 2500; });
    else if (r < .88) { if (from !== 'front') play(TURN_FRONT, () => { st.mode = 'front'; st.until = performance.now() + 2500 + Math.random() * 2500; }); else st.until = t + 2000; }
    else { (from === 'front' ? play([['q_front', 140], ['wag1', 120], ['q_back', 140]], null) : play(TURN_BACK, null));
      st.after = () => { st.mode = 'back'; st.until = performance.now() + 1800 + Math.random() * 1200; }; }
  };

  const loop = t => {
    const dt = Math.min(60, t - st.last) / 1000; st.last = t;
    if (canvas.offsetParent !== null) {
      const r = canvas.getBoundingClientRect();
      const dogX = r.left + (st.x + DW / 2) * r.width / CW;
      if (t > st.nextBlink) { st.blinkUntil = t + 150; st.nextBlink = t + 2600 + Math.random() * 3200; }
      const blink = t < st.blinkUntil;
      const barking = t - st.hopAt < 900;
      const hopK = (t - st.hopAt) / 420;
      const lift = hopK >= 0 && hopK < 1 ? Math.round(Math.sin(hopK * Math.PI) * 7) : 0;

      let frame;
      if (st.seq.length) {
        const [name, ms] = st.seq[0];
        frame = name;
        if (t - st.seqAt > ms) { st.seq.shift(); st.seqAt = t; if (!st.seq.length && st.after) { const a = st.after; st.after = null; a(); } }
      } else {
        if (!st.hover && t > st.until && st.mode !== 'walk') pick(t);
        // de lado mira hacia el cursor si se mueve cerca
        if ((st.mode === 'stand' || st.mode === 'sit') && t - mouse.t < 2500) st.dir = mouse.x > dogX ? 1 : -1;
        if (st.mode === 'walk') {
          const d = st.target - st.x;
          st.dir = Math.sign(d) || st.dir;
          st.x += Math.sign(d) * Math.min(Math.abs(d), 22 * dt);
          frame = 'walk' + (Math.floor(Math.abs(st.x) / 2.2) % 8);
          if (Math.abs(d) < .5) pick(t);
        } else if (st.mode === 'stand') {
          frame = blink ? 'stand_blink' : (Math.floor(t / 2500) % 3 === 2 ? 'stand_pant' : 'wag' + (Math.floor(t / 130) % 4));
        } else if (st.mode === 'sit') {
          frame = blink ? 'sit_blink' : 'sit' + (Math.floor(t / 260) % 4);
        } else if (st.mode === 'front') {
          const near = t - mouse.t < 2000 && Math.abs(mouse.x - dogX) < 120;
          frame = blink ? 'front_blink' : barking || st.hover ? 'front_tilt' : near ? 'front_pant' : (Math.floor(t / 3000) % 2 ? 'front_sit' : 'front');
        } else if (st.mode === 'back') {
          frame = 'back' + (Math.floor(t / 120) % 4);
        }
      }
      const facingCam = /^(front|back)/.test(frame);
      draw(frame, !facingCam && st.dir < 0, lift, barking);
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
