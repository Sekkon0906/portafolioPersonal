/* La perrita del menú: pitbull blanca con manchas canela y pañoleta negra de
   puntos de colores. Se dibuja por formas sobre una rejilla de 48×36 y se
   anima en el navegador: camina de un lado a otro, se detiene a mover la
   cola, se sienta, mira hacia el cursor, jadea si el mouse está encima y da
   un saltito con un "¡guau!" al hacerle clic. */
const DW = 48, DH = 36, CW = 150, CH = 44, FLOOR = CH - 6;
const PAL = {
  o: '#2a1d17', w: '#f3ead9', s: '#d8c8ae', f: '#b9a78c', t: '#c48b55', d: '#8d5a34',
  k: '#1b1a20', e: '#7fb04a', K: '#0d0c10', n: '#4b2f2b', p: '#e07a86',
  r: '#e2463f', g: '#4cc46e', y: '#f0b43c', v: '#a970ff', b: '#4a9eff',
};
const DOTS = ['r', 'g', 'y', 'v', 'b'];

function grid() { return Array.from({ length: DH }, () => Array(DW).fill(null)); }
const inEll = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;

/* f = { pose: 'stand'|'sit', phase, tail, head: -1|0|1, blink, pant, ear } */
function build(f) {
  const G = grid();
  const set = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < DW && y >= 0 && y < DH) G[y][x] = c; };
  const ell = (cx, cy, rx, ry, c, only) => {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
      if (y >= 0 && y < DH && x >= 0 && x < DW && inEll(x, y, cx, cy, rx, ry) && (!only || G[y][x] === only)) G[y][x] = c;
  };
  const sit = f.pose === 'sit';
  const hy = (sit ? -3 : 0) + f.head, hx = sit ? -2 : 0;

  // cola
  const tb = sit ? { x: 9, y: 28, a: Math.PI + .15 } : { x: 10, y: 13, a: -2.3 };
  const a = tb.a + f.tail;
  for (let i = 0; i <= 10; i++) {
    const s = i / 10, bend = s * s * (sit ? -2 : 3);
    const x = tb.x + Math.cos(a) * s * 9, y = tb.y + Math.sin(a) * s * 9 + bend;
    set(x, y, 'w'); if (s < .6) set(x, y + 1, 'w');
  }

  // patas: [x, desfase, color]
  const leg = (x0, top, ph, c) => {
    const sn = Math.sin(ph * Math.PI * 2);
    const dx = f.pose === 'walk' ? Math.round(sn * 2) : 0;
    const lift = f.pose === 'walk' && sn > 0 ? Math.round(sn * 1.5) : 0;
    const bot = 31 - lift;
    for (let y = top; y <= bot; y++) {
      const ox = Math.round(dx * (y - top) / (bot - top));
      for (let k = 0; k < 3; k++) set(x0 + ox + k, y, c);
    }
    for (let k = 0; k < 4; k++) set(x0 + dx + k, bot, c);
  };

  if (sit) {
    leg(28, 20, 0, 'f');                 // pata delantera lejana
    ell(19, 21, 9, 7.5, 'w');           // cuerpo inclinado
    ell(15, 26, 7, 5, 'w');             // muslo
    for (let x = 14; x <= 23; x++) { set(x, 30, 'w'); set(x, 31, 'w'); }
    ell(27, 17, 5, 7, 'w');             // pecho
    ell(31, 11, 4, 5, 'w');             // cuello
    ell(17, 17, 5, 3, 't', 'w');        // mancha del lomo
    ell(13, 24, 3, 2.5, 't', 'w');      // mancha de la cadera
    leg(31, 21, 0, 'w');
  } else {
    leg(15, 21, f.phase + .5, 'f'); leg(32, 21, f.phase, 'f');
    ell(22, 17, 12, 6, 'w');            // cuerpo
    ell(13, 18, 5, 6, 'w');             // muslo
    ell(31, 18, 5, 6, 'w');             // pecho
    ell(34, 13, 4, 5, 'w');             // cuello
    ell(19, 12, 7, 3.5, 't', 'w');      // mancha del lomo
    ell(11, 15, 3, 3, 't', 'w');        // mancha de la cadera
    for (let y = 21; y < 24; y++) for (let x = 12; x < 34; x++) if (G[y][x] === 'w') G[y][x] = 's';
    leg(12, 21, f.phase, 'w'); leg(29, 21, f.phase + .5, 'w');
  }

  // pañoleta: banda inclinada en el cuello y un triángulo que cuelga
  const nx = sit ? -3 : 0, ny = sit ? -2 : 0;
  for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) {
    if (!G[y][x]) continue;
    const bx = x - nx, by = y - ny;
    const band = bx >= 29 && bx <= 38 && Math.abs(by - (10 + (38 - bx) * .55)) <= 1.6;
    if (band) G[y][x] = 'k';
  }
  for (let y = 0; y <= 7; y++) for (let x = -3 + Math.round(y * .4); x <= 3 - Math.round(y * .4); x++) set(32 + nx + x, 15 + ny + y, 'k');
  for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++)
    if (G[y][x] === 'k' && (x * 7 + y * 13) % 6 === 0) G[y][x] = DOTS[(x + y * 3) % DOTS.length];

  // cabeza
  const X = hx, Y = hy;
  ell(38 + X, 8 + Y, 6, 5.5, 'w');
  ell(43 + X, 11 + Y, 4, 2.6, 'w');
  ell(42 + X, 13 + Y, 3.5, 1.5, 's');
  ell(36 + X, 6 + Y, 4.5, 3.6, 't', 'w');
  for (let y = 3; y <= 9; y++) { if (G[y + Y]?.[40 + X] === 't') G[y + Y][40 + X] = 'w'; }
  // oreja doblada (rosa) hacia atrás
  const ey = f.ear ? -1 : 0;
  [[33, 4], [34, 3], [35, 3], [36, 2], [37, 3], [34, 4], [35, 4], [36, 4], [37, 4], [35, 5], [36, 5]]
    .forEach(([x, y]) => set(x + X, y + Y + ey, 'd'));
  set(36 + X, 3 + Y + ey, 'p');
  // ojo, nariz y boca
  if (f.blink) { set(40 + X, 8 + Y, 'o'); set(41 + X, 8 + Y, 'o'); }
  else { set(40 + X, 8 + Y, 'e'); set(41 + X, 8 + Y, 'K'); set(40 + X, 7 + Y, 'o'); }
  set(46 + X, 10 + Y, 'n'); set(47 + X, 10 + Y, 'n'); set(46 + X, 11 + Y, 'n');
  for (let x = 43; x <= 45; x++) set(x + X, 13 + Y, 'd');
  if (f.pant) { set(43 + X, 14 + Y, 'p'); set(44 + X, 14 + Y, 'p'); set(43 + X, 15 + Y, 'p'); }

  // contorno
  const out = G.map(r => r.slice());
  for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) {
    if (G[y][x]) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => G[y + dy]?.[x + dx] && G[y + dy][x + dx] !== 'o')) out[y][x] = 'o';
  }
  return out;
}

const cache = new Map();
function frame(f) {
  const key = JSON.stringify(f);
  if (cache.has(key)) return cache.get(key);
  const G = build(f);
  const cv = document.createElement('canvas'); cv.width = DW; cv.height = DH;
  const ctx = cv.getContext('2d');
  for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) if (G[y][x]) { ctx.fillStyle = PAL[G[y][x]]; ctx.fillRect(x, y, 1, 1); }
  if (cache.size > 300) cache.clear();
  cache.set(key, cv);
  return cv;
}

/* ---------- Comportamiento ---------- */
const mouse = { x: -1, t: -1e9 };
addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.t = performance.now(); }, { passive: true });

export function startPerrita({ reduced }) {
  const canvas = document.querySelector('canvas[data-perrita]');
  if (!canvas) return;
  canvas.width = CW; canvas.height = CH;
  const ctx = canvas.getContext('2d');
  const st = {
    x: CW - DW - 10, dir: -1, mode: 'sit', until: performance.now() + 2500, target: 0,
    hover: false, hopAt: -1e9, nextBlink: 0, blinkUntil: 0, earUntil: 0, last: performance.now(),
  };
  canvas.addEventListener('pointerenter', () => { st.hover = true; });
  canvas.addEventListener('pointerleave', () => { st.hover = false; });
  canvas.addEventListener('pointerdown', () => { st.hopAt = performance.now(); st.earUntil = st.hopAt + 500; });

  const draw = (img, flip, lift, bark) => {
    ctx.clearRect(0, 0, CW, CH);
    ctx.fillStyle = 'rgba(0,0,0,.45)';
    ctx.fillRect(Math.round(st.x) + 8, FLOOR, DW - 14, 2);
    ctx.save();
    const top = FLOOR - 32 - lift;
    if (flip) { ctx.translate(Math.round(st.x) + DW, top); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0); }
    else ctx.drawImage(img, Math.round(st.x), top);
    ctx.restore();
    if (bark) {
      ctx.fillStyle = '#f0b43c';
      ctx.font = '7px monospace';
      ctx.fillText('¡guau!', Math.round(st.x) + (st.dir > 0 ? DW - 14 : -4), top + 2);
    }
  };

  if (reduced) { draw(frame({ pose: 'sit', phase: 0, tail: 0, head: 0, blink: 0, pant: 1, ear: 0 }), true, 0, false); return; }

  const pick = t => {
    const r = Math.random();
    if (r < .45) { st.mode = 'walk'; st.target = 4 + Math.random() * (CW - DW - 8); }
    else if (r < .75) { st.mode = 'stand'; st.until = t + 1500 + Math.random() * 2000; }
    else { st.mode = 'sit'; st.until = t + 3000 + Math.random() * 3000; }
  };

  const loop = t => {
    const dt = Math.min(60, t - st.last) / 1000; st.last = t;
    if (canvas.offsetParent !== null) {
      const r = canvas.getBoundingClientRect();
      const dogX = r.left + (st.x + DW / 2) * r.width / CW;
      const recent = t - mouse.t < 3000;

      if (st.hover) st.mode = 'sit';
      else if (st.mode === 'walk') {
        const d = st.target - st.x;
        st.dir = Math.sign(d) || st.dir;
        st.x += Math.sign(d) * Math.min(Math.abs(d), 20 * dt);
        if (Math.abs(d) < .5) pick(t);
      } else if (t > st.until) pick(t);
      if (st.mode !== 'walk' && recent) st.dir = mouse.x > dogX ? 1 : -1;   // mira hacia el cursor

      if (t > st.nextBlink) { st.blinkUntil = t + 140; st.nextBlink = t + 2500 + Math.random() * 3500; }
      const walking = st.mode === 'walk';
      const happy = st.hover || t - st.hopAt < 900;
      const wagSpeed = happy ? 70 : walking ? 160 : 260;
      const hopK = (t - st.hopAt) / 420;
      const lift = hopK >= 0 && hopK < 1 ? Math.round(Math.sin(hopK * Math.PI) * 6) : 0;
      const f = {
        pose: walking ? 'walk' : st.mode,
        phase: walking ? Math.round((st.x / 12 % 1 + 1) % 1 * 8) / 8 : 0,
        tail: st.mode === 'sit' && !happy ? Math.round(Math.sin(t / 600)) * .15 : Math.round(Math.sin(t / wagSpeed) * 2) * .25,
        head: walking ? Math.round(Math.sin(st.x / 6)) * 0 : (recent && Math.abs(mouse.x - dogX) < 80 ? -1 : 0),
        blink: t < st.blinkUntil ? 1 : 0, pant: happy || st.mode === 'sit' ? 1 : 0, ear: t < st.earUntil ? 1 : 0,
      };
      const bob = walking && Math.round(st.x / 6) % 2 ? 1 : 0;
      draw(frame(f), st.dir < 0, lift - bob, t - st.hopAt < 900);
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
