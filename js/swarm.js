/* ==========================================================
   SWARM BUILD — la página "se arma sola" en cada carga.
   Un enjambre de cursores entra desde fuera de la pantalla,
   se posa en la esquina de cada bloque visible y arrastra un
   recuadro hasta su tamaño real; al soltar, el bloque aparece.
   Bloques a construir: selector en <body data-swarm="…">
   (por defecto "nav, .reveal"). Solo se anima lo que está
   en pantalla al cargar; lo demás sigue con su reveal normal.
   ========================================================== */
(function () {
  const KEY = 'jfd_skipBuildAnim';
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let disabled = false;
  try { disabled = localStorage.getItem(KEY) === '1'; } catch (e) {}

  const lang = root.getAttribute('lang') === 'en' ? 'en' : 'es';
  const dict = (window.I18N && window.I18N[lang]) || {};
  const t = (k, fb) => dict[k] || fb;

  const style = document.createElement('style');
  style.textContent = `
    .swarm-pending { opacity: 0 !important; }
    .swarm-built { animation: swarmIn .5s cubic-bezier(.2,.8,.2,1) both; }
    @keyframes swarmIn {
      from { opacity: 0; translate: 0 8px; scale: .985; clip-path: inset(0 0 100% 0); }
      to   { opacity: 1; translate: 0 0; scale: 1; clip-path: inset(0 0 0 0); }
    }
    .swarm-cursor {
      position: fixed; left: 0; top: 0; z-index: 9990; pointer-events: none;
      will-change: transform; transition: opacity .35s;
    }
    .swarm-cursor svg { display: block; filter: drop-shadow(0 0 6px var(--c)); }
    .swarm-cursor .swarm-tag {
      position: absolute; left: 16px; top: 18px;
      font: 700 9px/1 'Space Mono', monospace; letter-spacing: .08em; text-transform: uppercase;
      color: #0b0b0b; background: var(--c); padding: 3px 5px; border-radius: 3px; white-space: nowrap;
    }
    .swarm-box {
      position: fixed; left: 0; top: 0; width: 0; height: 0; z-index: 9980; pointer-events: none;
      border: 1.5px dashed var(--c); border-radius: 3px;
      background: color-mix(in srgb, var(--c) 7%, transparent);
      opacity: 0; transition: opacity .25s;
    }
    .swarm-controls {
      position: fixed; left: 1.2rem; bottom: 1.2rem; z-index: 9995;
      display: flex; align-items: center; gap: .7rem;
      font: .56rem 'Space Mono', monospace; letter-spacing: .1em; text-transform: uppercase;
      color: var(--label, var(--gray));
    }
    .swarm-controls label { display: flex; align-items: center; gap: .4rem; }
    .swarm-controls input { accent-color: #E10600; }
    .swarm-controls button {
      font: inherit; letter-spacing: inherit; text-transform: inherit; color: inherit;
      background: var(--bg, #090909); border: 1px solid var(--border, rgba(237,233,224,.1));
      padding: .4rem .75rem; cursor: pointer;
    }
    .swarm-controls button:hover { color: var(--white); border-color: var(--border2); }
  `;
  document.head.appendChild(style);

  /* ---- Controles: los del index si existen, si no se inyectan ---- */
  let toggle = document.getElementById('noAnimToggle');
  let skipBtn = document.getElementById('skipBuild');
  if (!toggle) {
    const box = document.createElement('div');
    box.className = 'swarm-controls';
    box.innerHTML =
      `<label><input type="checkbox" id="noAnimToggle"> <span>${t('index.noAnim', 'Sin animación')}</span></label>` +
      `<button type="button" id="skipBuild">${t('index.skip', 'Saltar ⏎')}</button>`;
    document.body.appendChild(box);
    toggle = box.querySelector('#noAnimToggle');
    skipBtn = box.querySelector('#skipBuild');
  }
  toggle.checked = disabled;
  toggle.addEventListener('change', () => {
    try {
      if (toggle.checked) localStorage.setItem(KEY, '1');
      else localStorage.removeItem(KEY);
    } catch (e) {}
  });

  const done = () => { if (skipBtn) skipBtn.style.display = 'none'; };

  if (reduce || disabled) { root.classList.remove('swarm-boot'); done(); return; }

  const selector = document.body.getAttribute('data-swarm') || 'nav, .reveal';
  const vw = () => window.innerWidth, vh = () => window.innerHeight;
  const byPosition = (a, b) => {
    const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    return (ra.top - rb.top) || (ra.left - rb.left);
  };
  const inView = r => r.bottom > 0 && r.top < vh() && r.right > 0 && r.left < vw();

  const all = Array.from(document.querySelectorAll(selector)).filter(el => {
    const r = el.getBoundingClientRect();
    return r.width > 4 && r.height > 4;
  });
  const first = all.filter(el => inView(el.getBoundingClientRect())).sort(byPosition);
  const later = all.filter(el => !first.includes(el));

  all.forEach(el => el.classList.add('swarm-pending'));
  root.classList.remove('swarm-boot');
  if (!all.length) { done(); return; }

  const COLORS = ['#E10600', '#4a9eff', '#39d98a', '#f5a524'];
  const TAGS = ['layout', 'style', 'content', 'deploy'];
  const live = new Set();
  let aborted = false, squad = 0;

  function reveal(el) {
    el.style.transitionDelay = '0s';
    el.classList.remove('swarm-pending');
    el.classList.add('swarm-built');
    el.addEventListener('animationend', () => el.classList.remove('swarm-built'), { once: true });
  }

  const ease = p => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const clampX = x => Math.max(6, Math.min(vw() - 6, x));
  const clampY = y => Math.max(6, Math.min(vh() - 6, y));

  function makeAgent(i) {
    const c = COLORS[i % COLORS.length];
    const el = document.createElement('div');
    el.className = 'swarm-cursor';
    el.style.setProperty('--c', c);
    el.innerHTML =
      `<svg width="22" height="22" viewBox="0 0 22 22"><path d="M2 2l6.8 18 2.6-7.6 7.6-2.6z" fill="${c}" stroke="#0b0b0b" stroke-width="1.2" stroke-linejoin="round"/></svg>` +
      `<span class="swarm-tag">${TAGS[i % TAGS.length]}</span>`;
    const box = document.createElement('div');
    box.className = 'swarm-box';
    box.style.setProperty('--c', c);
    document.body.append(box, el);

    const W = vw(), H = vh();
    const edges = [[-40, H * .3], [W + 40, H * .2], [W * .3, H + 40], [W * .8, -40], [-40, H * .8], [W + 40, H * .75]];
    const [x, y] = edges[i % edges.length];
    const agent = { el, box, x, y, s: 1 };
    place(agent);
    live.add(agent);
    return agent;
  }

  function place(a) {
    a.el.style.transform = `translate3d(${a.x - 2}px, ${a.y - 2}px, 0) scale(${a.s})`;
  }

  // Vuelo curvo (bezier cuadrática) con easing; onStep permite que la caja siga al cursor
  function fly(a, x, y, minDur, onStep) {
    return new Promise(resolve => {
      const sx = a.x, sy = a.y, dx = x - sx, dy = y - sy;
      const dist = Math.hypot(dx, dy) || 1;
      const dur = Math.max(minDur, Math.min(720, 220 + dist * .5));
      const bend = (Math.random() * .36 - .18) * dist;
      const cx = sx + dx / 2 + (-dy / dist) * bend;
      const cy = sy + dy / 2 + (dx / dist) * bend;
      const t0 = performance.now();
      function step(now) {
        if (aborted) return resolve();
        const p = Math.min(1, (now - t0) / dur), e = ease(p), u = 1 - e;
        a.x = u * u * sx + 2 * u * e * cx + e * e * x;
        a.y = u * u * sy + 2 * u * e * cy + e * e * y;
        place(a);
        if (onStep) onStep(a.x, a.y);
        p < 1 ? requestAnimationFrame(step) : resolve();
      }
      requestAnimationFrame(step);
    });
  }

  const wait = ms => new Promise(r => setTimeout(r, ms));

  async function click(a) {
    a.s = .82; place(a); await wait(70);
    a.s = 1; place(a);
  }

  async function build(a, target, fast) {
    if (!target.classList.contains('swarm-pending')) return;
    const r = target.getBoundingClientRect();
    if (!inView(r)) { reveal(target); return; }
    const x0 = clampX(r.left), y0 = clampY(r.top);
    const x1 = clampX(r.right), y1 = clampY(r.bottom);

    await fly(a, x0, y0, fast ? 180 : 260);
    if (aborted) return;
    await click(a);

    a.box.style.left = x0 + 'px';
    a.box.style.top = y0 + 'px';
    a.box.style.width = '0px';
    a.box.style.height = '0px';
    a.box.style.opacity = '1';

    const area = (x1 - x0) * (y1 - y0);
    await fly(a, x1, y1, (fast ? 180 : 240) + Math.min(240, Math.sqrt(area) * .3), (cx, cy) => {
      a.box.style.width = Math.max(0, cx - x0) + 'px';
      a.box.style.height = Math.max(0, cy - y0) + 'px';
    });
    if (aborted) return;

    reveal(target);
    a.box.style.opacity = '0';
    await wait(60);
  }

  async function exit(a) {
    const out = a.x < vw() / 2 ? -60 : vw() + 60;
    await fly(a, out, a.y + (Math.random() * 120 - 60), 300);
    a.el.remove();
    a.box.remove();
    live.delete(a);
  }

  // Un escuadrón construye una tanda de bloques en paralelo y se retira
  function dispatch(batch, fast) {
    const n = Math.min(4, Math.max(fast ? 1 : 2, Math.ceil(batch.length / (fast ? 2 : 3))));
    const base = squad;
    squad += n;
    const agents = Array.from({ length: n }, (_, i) => makeAgent(base + i));
    const lanes = agents.map(() => []);
    batch.forEach((el, i) => lanes[i % n].push(el));
    return Promise.all(agents.map(async (a, i) => {
      await wait(i * 80);
      for (const el of lanes[i]) {
        if (aborted) break;
        await build(a, el, fast);
      }
      if (!aborted) await exit(a);
    }));
  }

  // Zonas nuevas: lo que entra en pantalla al hacer scroll se construye al llegar
  let queue = [], timer = null;
  const io = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      queue.push(e.target);
    });
    if (queue.length && !timer) {
      timer = setTimeout(() => {
        const batch = queue.sort(byPosition);
        queue = []; timer = null;
        if (!aborted) dispatch(batch, true);
      }, 120);
    }
  }, { threshold: .18 });

  dispatch(first, false).then(() => {
    done();
    if (io) later.forEach(el => io.observe(el));
    else later.forEach(reveal);
  });

  function skip() {
    if (aborted) return;
    aborted = true;
    if (io) io.disconnect();
    all.forEach(el => { if (el.classList.contains('swarm-pending')) reveal(el); });
    live.forEach(a => { a.el.remove(); a.box.remove(); });
    live.clear();
    done();
  }
  if (skipBtn) skipBtn.addEventListener('click', skip);
  window.addEventListener('keydown', e => { if (e.key === 'Escape') skip(); });
})();
