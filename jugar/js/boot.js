/* Arranque de la consola JMO (~4 s): los bloques del logo caen y se
   encajan, se llena la barra de carga y aparece "SISTEMA LISTO".
   Devuelve una promesa que se resuelve al terminar o al saltar. */

const GLYPHS = {
  J: ['..###', '...#.', '...#.', '...#.', '#..#.', '#..#.', '.##..'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
};
const COLORS = { J: '#E10600', M: '#ede9e0', O: '#4a9eff' };
const DURATION = 4000;

function blocks() {
  const out = [];
  ['J', 'M', 'O'].forEach((ch, li) => {
    GLYPHS[ch].forEach((row, y) => {
      [...row].forEach((c, x) => {
        if (c === '#') out.push({ x: li * 6 + x, y, color: COLORS[ch] });
      });
    });
  });
  // Orden de caída: por columna y de abajo hacia arriba, con algo de azar
  out.forEach(b => { b.delay = b.x * 55 + (6 - b.y) * 25 + Math.random() * 90; });
  return out;
}

const easeOutBack = t => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);

export function runBoot(canvas, { reduced, lines }) {
  const ctx = canvas.getContext('2d');
  const pieces = blocks();
  let raf = 0, resolveFn, finished = false;
  const done = new Promise(r => { resolveFn = r; });

  function size() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
    canvas.style.width = innerWidth + 'px';
    canvas.style.height = innerHeight + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
  }
  size();
  addEventListener('resize', size);

  function draw(t) {
    const W = innerWidth, H = innerHeight;
    ctx.fillStyle = '#07070d';
    ctx.fillRect(0, 0, W, H);

    const px = Math.floor(Math.min(W * 0.6 / 17, H * 0.32 / 7));
    const ox = Math.round((W - px * 17) / 2);
    const oy = Math.round(H * 0.38 - px * 3.5);

    // Logo: cada bloque cae desde arriba y rebota al encajar
    for (const b of pieces) {
      const p = Math.min(1, Math.max(0, (t - b.delay) / 520));
      if (p <= 0) continue;
      const y = oy + b.y * px - (1 - easeOutBack(p)) * (oy + px * 8);
      ctx.fillStyle = b.color;
      ctx.fillRect(ox + b.x * px, Math.round(y), px - 1, px - 1);
      ctx.fillStyle = 'rgba(255,255,255,.18)';
      ctx.fillRect(ox + b.x * px, Math.round(y), px - 1, Math.max(1, px / 5));
    }

    // Barra de carga en bloques
    const barY = oy + px * 9;
    const cells = 17;
    const fill = Math.min(cells, Math.max(0, Math.floor((t - 1500) / 70)));
    for (let i = 0; i < cells; i++) {
      ctx.fillStyle = i < fill ? '#39d98a' : 'rgba(237,233,224,.08)';
      ctx.fillRect(ox + i * px, barY, px - 2, Math.max(4, px / 3));
    }

    // Texto
    const fs = Math.max(10, Math.round(px * 0.55));
    ctx.font = `${fs}px "Press Start 2P", monospace`;
    ctx.textAlign = 'center';
    if (t > 900) {
      ctx.fillStyle = `rgba(237,233,224,${Math.min(1, (t - 900) / 400)})`;
      ctx.fillText(lines.title, W / 2, barY + px * 2.2);
    }
    if (t > 2900 && Math.floor(t / 260) % 2 === 0) {
      ctx.fillStyle = '#f5a524';
      ctx.fillText(lines.ready, W / 2, barY + px * 3.6);
    }
  }

  function finish() {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(raf);
    removeEventListener('resize', size);
    resolveFn();
  }

  if (reduced) {
    // Sin movimiento: logo armado, barra llena y "listo", luego sigue
    draw(DURATION);
    setTimeout(finish, 900);
  } else {
    const t0 = performance.now();
    const loop = now => {
      const t = now - t0;
      draw(t);
      if (t >= DURATION) return finish();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  }

  return { done, skip: finish };
}
