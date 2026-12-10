/* Carátulas en pixel art generadas por código (48 x 64).
   Emblema 12x12 por proyecto: '#' color del género, '+' claro, '.' vacío. */
const ICONS = {
  ticket: ['............', '.##########.', '.#++++++++#.', '##+######+##', '#.+#....#+.#', '..+#.##.#+..',
           '..+#.##.#+..', '#.+#....#+.#', '##+######+##', '.#++++++++#.', '.##########.', '............'],
  sparkle: ['.....##.....', '.....##.....', '....####....', '..########..', '############', '..########..',
            '....####....', '.....##.....', '.....##.....', '..........+.', '.........+++', '..........+.'],
  paw: ['...##..##...', '..####.####.', '..####.####.', '...##..##...', '##........##', '##..####..##',
        '...######...', '..########..', '..########..', '..########..', '...######...', '............'],
  dice: ['############', '#++++++++++#', '#+##....##+#', '#+##....##+#', '#+........+#', '#+...##...+#',
         '#+...##...+#', '#+........+#', '#+##....##+#', '#+##....##+#', '#++++++++++#', '############'],
  chip: ['..#.#.#.#...', '.#########..', '##+++++++##.', '.#+#####+#..', '##+#...#+##.', '.#+#...#+#..',
         '##+#####+##.', '.#+++++++#..', '.#########..', '..#.#.#.#...', '............', '............'],
  coin: ['...######...', '..#++++++#..', '.#+++##+++#.', '#+++####+++#', '#++##++++++#', '#+++###++++#',
         '#+++++##+++#', '#++####++++#', '.#+++##+++#.', '..#++++++#..', '...######...', '............'],
  window: ['############', '#+#+#++++++#', '############', '#..........#', '#.####.....#', '#..........#',
           '#.######...#', '#..........#', '#.###......#', '#..........#', '############', '............'],
  phone: ['...######...', '...#++++#...', '...######...', '...#....#...', '...#.##.#...', '...#....#...',
          '...#.##.#...', '...#....#...', '...######...', '...#.++.#...', '...######...', '............'],
  flame: ['.....#......', '....##......', '....###.....', '...####..#..', '..#####.##..', '..########..',
          '.####++####.', '.###++++###.', '.###++++###.', '..##++++##..', '...######...', '............'],
  bubble: ['............', '.##########.', '#++++++++++#', '#+#+#+#+#++#', '#++++++++++#', '#+######+++#',
           '#++++++++++#', '.##########.', '...##.......', '..##........', '..#.........', '............'],
  cup: ['....#..#....', '...#..#.....', '....#..#....', '............', '#########...', '#+++++++####',
        '#+++++++#..#', '#+++++++#..#', '#+++++++####', '.#+++++#....', '..#####.....', '############'],
  pad: ['............', '............', '.##########.', '#++++++++++#', '#+#+++++#++#', '###++++#+#+#',
        '#+#+++++#++#', '#++++++++++#', '.####..####.', '............', '............', '............'],
  mail: ['............', '############', '##++++++++##', '#+#++++++#+#', '#++#++++#++#', '#+++####+++#',
         '#++++++++++#', '#++++++++++#', '############', '............', '............', '............'],
  tag: ['.....######.', '....#++++++#', '...#+++++#+#', '..#++++++++#', '.#+++++++++#', '#+++++++++#.',
        '#++++++++#..', '.#++++++#...', '..#++++#....', '...#++#.....', '....##......', '............'],
};

const EMBLEM = {
  gestek: 'ticket', 'consultorio-estetico': 'sparkle', 'new-blood-premium-barf': 'paw', sorteosccm: 'dice',
  sekkon: 'chip', medinero: 'coin', devup: 'window', wallnut: 'phone', ablaze: 'flame', 'ardy-ia': 'bubble',
  coffeeops: 'cup', viba: 'pad', 'gestek-mail': 'mail', 'piel-canela-store': 'tag',
  "atenea": 'bubble', "trackit": 'window', "k-crunch-pos": 'coin', "andruss-pos": 'ticket', "mesarol": 'dice', "hytrex-landing": 'sparkle', "regalo-flor": 'flame', "taller-arquitectura": 'pad', "microservices-app": 'window',
};

// Paleta por género principal: [fondo oscuro, fondo medio, acento]
const THEMES = {
  prod: ['#1a0507', '#3a0d10', '#E10600'],
  ia:   ['#120a24', '#2a1a4a', '#a970ff'],
  web:  ['#06101f', '#0f2340', '#4a9eff'],
  movil:['#05160f', '#0f2e22', '#39d98a'],
  back: ['#1a1205', '#33240a', '#f5a524'],
};

export function theme(p) {
  const g = p.genero || [];
  if (g.includes('Producción')) return 'prod';
  if (g.some(x => ['IA', 'Agentes', 'RAG', 'Automatización'].includes(x))) return 'ia';
  if (g.includes('Móvil')) return 'movil';
  if (g.some(x => ['Backend', 'API'].includes(x))) return 'back';
  return 'web';
}

function rng(seed) {
  let s = 0;
  for (const ch of seed) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function drawCover(canvas, p) {
  const W = 48, H = 64;
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const [dark, mid, accent] = THEMES[theme(p)];
  const rnd = rng(p.id);

  // cielo en bandas
  const bands = [dark, dark, mid, mid];
  bands.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, i * 11, W, 11); });
  // tramado entre bandas (dither)
  ctx.fillStyle = mid;
  for (let x = 0; x < W; x += 2) ctx.fillRect(x + (x % 4 ? 1 : 0), 21, 1, 1);

  // estrellas
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = rnd() < .2 ? accent : '#ede9e0';
    ctx.globalAlpha = .4 + rnd() * .6;
    ctx.fillRect(Math.floor(rnd() * W), 6 + Math.floor(rnd() * 34), 1, 1);
  }
  ctx.globalAlpha = 1;

  // piso en perspectiva
  const hz = 44;
  ctx.fillStyle = dark; ctx.fillRect(0, hz, W, H - hz);
  ctx.fillStyle = accent; ctx.fillRect(0, hz, W, 1);
  ctx.globalAlpha = .45;
  for (let i = -6; i <= 6; i++) {
    for (let y = hz + 1; y < H; y++) {
      const k = (y - hz) / (H - hz);
      const x = Math.round(W / 2 + i * 7 * k * 1.8);
      if (x >= 0 && x < W) ctx.fillRect(x, y, 1, 1);
    }
  }
  [48, 53, 60].forEach(y => ctx.fillRect(0, y, W, 1));
  ctx.globalAlpha = 1;

  // halo + emblema 12x12 a escala 2
  ctx.fillStyle = mid;
  ctx.globalAlpha = .9;
  ctx.fillRect(10, 13, 28, 28);
  ctx.globalAlpha = 1;
  const icon = ICONS[EMBLEM[p.id] || 'window'];
  icon.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === '.') return;
    ctx.fillStyle = c === '#' ? accent : '#ede9e0';
    ctx.fillRect(12 + x * 2, 15 + y * 2, 2, 2);
  }));

  // franja superior tipo cartucho
  ctx.fillStyle = '#07070d'; ctx.fillRect(0, 0, W, 6);
  ctx.fillStyle = accent; ctx.fillRect(2, 2, 10, 2);
  ctx.fillStyle = '#ede9e0'; ctx.fillRect(14, 2, 2, 2); ctx.fillRect(18, 2, 2, 2);
}
