/* Fondo del menú: estrellas pixeladas que titilan y un piso en
   perspectiva que avanza hacia el jugador. Se pausa con la pestaña
   oculta y queda estático con prefers-reduced-motion. */
export function startBackground(canvas, { reduced }) {
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, raf = 0, stars = [];

  function size() {
    // Baja resolución a propósito: el escalado sin suavizado da el pixelado
    const scale = 3;
    W = Math.ceil(innerWidth / scale);
    H = Math.ceil(innerHeight / scale);
    canvas.width = W;
    canvas.height = H;
    stars = Array.from({ length: Math.round(W * H / 900) }, () => ({
      x: Math.floor(Math.random() * W),
      y: Math.floor(Math.random() * H * 0.6),
      p: Math.random() * Math.PI * 2,
      c: Math.random() < 0.15 ? '#4a9eff' : '#ede9e0',
    }));
  }

  function draw(t) {
    ctx.fillStyle = '#07070d';
    ctx.fillRect(0, 0, W, H);

    for (const s of stars) {
      const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t / 600 + s.p));
      ctx.globalAlpha = a;
      ctx.fillStyle = s.c;
      ctx.fillRect(s.x, s.y, 1, 1);
    }
    ctx.globalAlpha = 1;

    // Piso en perspectiva
    const horizon = Math.round(H * 0.7);
    const grad = ctx.createLinearGradient(0, horizon, 0, H);
    grad.addColorStop(0, 'rgba(225,6,0,0)');
    grad.addColorStop(1, 'rgba(225,6,0,.12)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, horizon, W, H - horizon);

    ctx.fillStyle = 'rgba(225,6,0,.55)';
    ctx.fillRect(0, horizon, W, 1);

    const cx = W / 2;
    ctx.fillStyle = 'rgba(225,6,0,.22)';
    for (let i = -10; i <= 10; i++) {
      // líneas que convergen al punto de fuga, dibujadas por filas
      for (let y = horizon + 1; y < H; y++) {
        const k = (y - horizon) / (H - horizon);
        const x = Math.round(cx + i * 30 * k * (W / 320));
        if (x >= 0 && x < W) ctx.fillRect(x, y, 1, 1);
      }
    }
    const speed = (t / 1600) % 1;
    for (let j = 0; j < 9; j++) {
      const z = (j + speed) / 9;
      const y = Math.round(horizon + Math.pow(z, 2.2) * (H - horizon));
      ctx.globalAlpha = 0.15 + z * 0.5;
      ctx.fillRect(0, y, W, 1);
    }
    ctx.globalAlpha = 1;
  }

  // ~30 fps: la escena es lenta y así gasta la mitad en celulares.
  // Durante el arranque no se dibuja (la pantalla de boot la tapa).
  let last = 0;
  function loop(now) {
    if (now - last >= 33 && document.body.dataset.screen !== 'boot') {
      last = now;
      draw(now);
    }
    raf = requestAnimationFrame(loop);
  }

  size();
  addEventListener('resize', () => { size(); if (reduced) draw(0); });
  if (reduced) { draw(0); return; }
  raf = requestAnimationFrame(loop);
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(raf);
    if (!document.hidden) raf = requestAnimationFrame(loop);
  });
}
