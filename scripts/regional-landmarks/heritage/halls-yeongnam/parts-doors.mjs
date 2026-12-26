// Door leaves and wall fillings for one bay. Every maker returns (f, w, y0, y1) => void, drawn around x 0 of a wall frame.
const { min, max, hypot, floor, round, cos, sin, PI } = Math;

/** Flat strip from a to b ([x, y]) of width w at depth z. */
export function strip(f, a, b, w, z, c) {
  const l = hypot(b[0] - a[0], b[1] - a[1]); if (l < .01) return;
  const px = -(b[1] - a[1]) / l * w / 2, py = (b[0] - a[0]) / l * w / 2;
  f.poly([[a[0] - px, a[1] - py, z], [b[0] - px, b[1] - py, z], [b[0] + px, b[1] + py, z], [a[0] + px, a[1] + py, z]], c);
}
export const disc = (f, x, y, r, z, c, n = 6, ry = r, turn = 0) => f.poly(Array.from({ length: n }, (_, i) => { const a = turn + i / n * 2 * PI; return [x + cos(a) * r, y + sin(a) * ry, z]; }), c);
const rectAt = (f, x0, x1, y0, y1, z, c, bucket = 0) => f.poly([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], c, bucket);

// Parallel lines across a rectangle at an angle, clipped to it.
function hatch([x0, x1, y0, y1], ang, gap, put) {
  const dx = cos(ang), dy = sin(ang), nx = -dy, ny = dx, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = hypot(x1 - x0, y1 - y0) / 2;
  for (let i = -floor(R / gap); i <= R / gap; i++) {
    const ox = cx + nx * gap * i, oy = cy + ny * gap * i; let a = -R, b = R;
    for (const [o, d, lo, hi] of [[ox, dx, x0, x1], [oy, dy, y0, y1]]) {
      if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) b = -9; continue; }
      const p = (lo - o) / d, q = (hi - o) / d; a = max(a, min(p, q)); b = min(b, max(p, q));
    }
    if (b - a > .03) put([ox + dx * a, oy + dy * a], [ox + dx * b, oy + dy * b]);
  }
}

/** Lattice patterns on a rectangle r = [x0, x1, y0, y1]. c = colour of the bars. */
export const LATTICE = {
  // Close uprights with three groups of cross bars.
  comb(f, r, c, { n = 6 } = {}) {
    const [x0, x1, y0, y1] = r, H = y1 - y0;
    for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n; strip(f, [x, y0], [x, y1], .02, .036, c); }
    for (const t of [.07, .13, .19, .46, .52, .58, .85, .91]) strip(f, [x0, y0 + H * t], [x1, y0 + H * t], .02, .042, c);
  },
  grid(f, r, c, { gap = .13 } = {}) {
    hatch(r, PI / 2, gap, (a, b) => strip(f, a, b, .024, .036, c)); hatch(r, 0, gap, (a, b) => strip(f, a, b, .024, .042, c));
  },
  bias(f, r, c, { gap = .13 } = {}) {
    hatch(r, PI / 4, gap, (a, b) => strip(f, a, b, .024, .036, c)); hatch(r, -PI / 4, gap, (a, b) => strip(f, a, b, .024, .042, c));
  },
  // Diagonals with uprights through their crossings.
  star(f, r, c, { gap = .15, w = .024 } = {}) {
    hatch(r, PI / 6, gap, (a, b) => strip(f, a, b, w, .034, c)); hatch(r, -PI / 6, gap, (a, b) => strip(f, a, b, w, .04, c)); hatch(r, PI / 2, gap, (a, b) => strip(f, a, b, w, .046, c));
  },
  // The same net with a carved blossom on every second crossing.
  blossom(f, r, c, { gap = .17, petals = c, core = c, size = .062 } = {}) {
    LATTICE.star(f, r, c, { gap, w: .03 });
    const [x0, x1, y0, y1] = r, dy = gap / cos(PI / 6), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    for (let i = -floor((x1 - cx) / gap); i <= (x1 - cx) / gap; i++) for (let j = -20; j <= 20; j++) {
      const x = cx + i * gap, y = cy + (j + (i % 2 ? .5 : 0)) * dy * 1; if (x < x0 + .05 || x > x1 - .05 || y < y0 + .05 || y > y1 - .05) continue;
      disc(f, x, y, size, .054, f.v(petals, .12), 6); disc(f, x, y, size * .4, .06, core, 4);
    }
  },
};

/**
 * Folding lattice doors in a frame. leaves, lattice (name of LATTICE or a function (f, rect, colour, leaf)), opt for it,
 * foot = share of solid panels at the bottom, frame = colour round the opening, wood = stiles, bars = lattice, jamb = width of the frame at each side,
 * head = height left above the lintel, tile = panel motif (f, x0, x1, y0, y1), glow = leaves lit at night, open = leaves that stand open (dark).
 */
export const doors = ({ leaves = 4, lattice = 'comb', opt, foot = .26, frame = '#5d4130', wood = '#75523a', bars = wood, paper = '#ddd2b6', panel = wood, jamb = .16, sill = .2, head = .3, tile = null, glow = [], open = [], lintel = frame } = {}) => (f, w, y0, y1) => {
  const X = w / 2, a = y0 + sill, b = y1 - head, x0 = -X + jamb, x1 = X - jamb, lw = (x1 - x0) / leaves, s = .055;
  f.box(-X, X, y0, a, -.08, .1, frame, { skip: 'newb' }); f.box(-X, X, b, b + .12, -.05, .1, lintel, { skip: 'new' });
  rectAt(f, -X, X, b + .12, y1, 0, f.v(lintel === frame ? wood : lintel));
  for (const [p, q, side] of [[-X, x0, 'w'], [x1, X, 'e']]) f.box(p, q, a, b, -.05, .08, frame, { skip: 'ntb' + side });
  for (let i = 0; i < leaves; i++) {
    const p = x0 + lw * i, q = p + lw, m = a + (b - a) * foot, c = f.v(wood, .06);
    if (open.includes(i)) { rectAt(f, p, q, a, b, -.03, '#17120e'); continue; }
    rectAt(f, p, q, m, b, .012, glow.includes(i) ? paper : f.v(paper, .05), glow.includes(i) ? 2 : 0);
    for (const x of [p + .008, q - s - .004]) rectAt(f, x, x + s - .004, a, b, .066, c);
    for (const [y, h] of [[a, s], [b - s, s], ...(foot ? [[m - s, s * 1.2]] : [])]) rectAt(f, p + s, q - s, y, y + h, .064, c);
    if (foot) { rectAt(f, p, q, a, m, .03, f.v(panel, .08)); tile?.(f, p + s, q - s, a + s, m - s); }
    const r = [p + s, q - s, m, b - s];
    if (typeof lattice === 'function') lattice(f, r, bars, i); else LATTICE[lattice](f, r, bars, opt);
  }
};

/** Plaster in a timber grid: posts at shares of the width, rails at shares of the height, tones = [[lower], [upper]] colours a field. */
export const plaster = ({ posts = [.5], rails = [.4], wood = '#5f4231', tone = '#d8cfba', low = tone, w: t = .13 } = {}) => (f, w, y0, y1) => {
  const X = w / 2, U = [0, ...posts, 1].map(u => -X + w * u), V = [0, ...rails, 1].map(v => y0 + (y1 - y0) * v);
  for (let i = 0; i + 1 < U.length; i++) for (let j = 0; j + 1 < V.length; j++) rectAt(f, U[i], U[i + 1], V[j], V[j + 1], 0, f.v(j ? tone : low, .05));
  for (const x of U.slice(1, -1)) f.box(x - t / 2, x + t / 2, y0, y1, 0, .06, wood, { skip: 'ntb' });
  for (const y of V.slice(1, -1)) f.box(-X, X, y - t / 2, y + t / 2, 0, .075, wood, { skip: 'new' });
  f.box(-X, X, y0, y0 + .16, 0, .09, wood, { skip: 'newb' });
};

/** One boarded or papered door in a plastered bay. at = centre as a share of the width. */
export const sideDoor = ({ dw = .95, at = 0, dh = 1.9, lattice = null, wood = '#75523a', bars = wood, paper = '#ddd2b6', panel = wood, sill = .3, ...rest } = {}) => (f, w, y0, y1) => {
  plaster({ posts: [], rails: [], wood, ...rest })(f, w, y0, y1);
  const g = f.at(at * w, .02), a = y0 + sill, b = min(y1 - .1, a + dh), X = dw / 2;
  for (const s of [-1, 1]) g.box(s * (X + .06) - .06, s * (X + .06) + .06, y0 + .16, y1, 0, .07, wood, { skip: 'ntb' });
  g.box(-X - .12, X + .12, b, b + .12, 0, .09, wood, { skip: 'n' }); g.box(-X - .12, X + .12, a - .12, a, 0, .09, wood, { skip: 'n' });
  if (lattice) { rectAt(g, -X, X, a, b, .01, f.v(paper, .04)); LATTICE[lattice](g, [-X, X, a, b], bars); return; }
  const n = max(2, round(dw / .3)); for (let i = 0; i < n; i++) rectAt(g, -X + dw * i / n, -X + dw * (i + 1) / n - .012, a, b, .02, f.v(panel, .14));
  for (const t of [.2, .8]) strip(g, [-X, a + (b - a) * t], [X, a + (b - a) * t], .09, .04, wood);
};

/** Upright boards with cross rails. */
export const boards = ({ wood = '#5f4231', panel = '#6b4a33', board = .32, rails = [.5] } = {}) => (f, w, y0, y1) => {
  const X = w / 2, n = max(3, round(w / board)); rectAt(f, -X, X, y0, y1, -.015, '#2a1f17');
  for (let i = 0; i < n; i++) rectAt(f, -X + w * i / n, -X + w * (i + 1) / n - .012, y0, y1, 0, f.v(panel, .16));
  for (const v of [.04, ...rails, .97]) f.box(-X, X, y0 + (y1 - y0) * v - .07, y0 + (y1 - y0) * v + .07, 0, .07, wood, { skip: 'new' });
};
