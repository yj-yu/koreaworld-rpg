// Builds the inside of a shop from simple parts: bevelled boxes, turned shapes, tubes, printed goods. The lamps, the windows and
// the soft shade between the furniture are worked out once on entry and kept in the vertex colours, so a room is about eight
// draws of standard materials without shadow maps, light probes or shader patches. Metres, room space, the door is at +z.
const { PI, sin, cos, min, max, abs, floor, ceil, round, sqrt, hypot } = Math;
const N8 = 8;                                    // the picture sheet has 8 x 8 cells; the top two rows are surfaces
export const SURF = { plain: [0, 0, 1, 1], wood: [1, 0, 2, 1], cloth: [3, 0, 1, 1], metal: [4, 0, 1, 1], stone: [5, 0, 1, 1], leather: [6, 0, 1, 1], paper: [7, 0, 1, 1], wood2: [0, 1, 2, 1], tile: [2, 1, 1, 1], mesh: [3, 1, 1, 1], pave: [4, 1, 1, 1] };
// finish: which of the three materials draws it, and the piece of the sheet laid over it
const FINISH = { '': ['matte', 'plain'], matte: ['matte', 'plain'], wood: ['matte', 'wood'], lacquer: ['gloss', 'wood'], wood2: ['matte', 'wood2'], cloth: ['matte', 'cloth'], paper: ['matte', 'paper'], tile: ['gloss', 'tile'],
  gloss: ['gloss', 'plain'], plastic: ['gloss', 'plain'], stone: ['gloss', 'stone'], leather: ['gloss', 'leather'], metal: ['metal', 'metal'], chrome: ['metal', 'plain'], mesh: ['matte', 'mesh'], lit: ['print', 'plain'] };   // lit: shines by itself, for sheets and tubes
const SIZE = { wood: .6, wood2: .6, cloth: .3, metal: .5, stone: .5, leather: .35, paper: .6, tile: .4, mesh: .4 };   // metres one cell covers
export const F = 'Pretendard Variable, Pretendard, "Noto Sans CJK KR", "Noto Sans KR", sans-serif';
export const random = seed => { let s = (abs(round(seed)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const DAY = h => max(0, min(1, 6.25 - abs(h - 12.5)));

// A room is 0.1 to 0.35 s of work on a fast desktop: the light at every corner, some sixty painted pictures, floor, walls and ceiling. Done
// at a stretch it stopped the street each time the player came by a new kind of shop, and again at its door. So finish() works in steps:
// the furniture is only noted down while a room is laid out, and its loops ask due() now and then and hand the page back when their time is up.
let until = Infinity;
const due = () => until !== Infinity && performance.now() >= until;
// Works on for `ms`, without it to the end. true: finished
export function advance(steps, ms = Infinity) {
  const was = until; until = ms === Infinity ? ms : performance.now() + ms;
  try { return !!steps.next().done; } finally { until = was; }
}

let mats = null;                                 // the materials stay alive between rooms, otherwise every visit compiles again
function materials(THREE) {
  if (mats?.THREE === THREE) return mats;
  const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  return mats = { THREE, env: new Map(),
    matte: std({ roughness: .82 }), gloss: std({ roughness: .3 }), metal: std({ roughness: .36, metalness: .82 }),
    floor: std({ roughness: .4 }), wall: std({ roughness: .9 }), ceil: std({ roughness: .95 }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide }),
    print: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    pane: new THREE.MeshBasicMaterial({ color: '#cfe6f7', toneMapped: false }),
    glass: new THREE.MeshStandardMaterial({ color: '#dfeaf0', roughness: .06, metalness: 0, transparent: true, opacity: .13, depthWrite: false, side: THREE.DoubleSide }),
  };
}
export const keeps = m => !!mats && Object.values(mats).includes(m);
// a run of colours down a picture, or its first colour where the canvas has no gradients
export const ramp = (x, h, ...cols) => { const g = x.createLinearGradient?.(0, 0, 0, h); if (!g?.addColorStop) return cols[0]; cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), c)); return g; };
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

// ---- surfaces that repeat: [metres one picture covers, roughness, painter]
const speck = (x, s, n, rnd, cols, r0, r1) => { for (let i = 0; i < n; i++) { x.fillStyle = cols[floor(rnd() * cols.length)]; const r = r0 + rnd() * (r1 - r0), a = rnd() * s, b = rnd() * s; for (const u of [a, a - s]) for (const v of [b, b - s]) { x.beginPath(); x.ellipse(u, v, r, r * (.5 + rnd() * .5), 0, 0, 7); x.fill(); } } };
const grid = (x, s, nx, ny, line, w, shift = 0) => { x.strokeStyle = line; x.lineWidth = w; x.beginPath(); for (let j = 0; j <= ny; j++) { x.moveTo(0, j * s / ny); x.lineTo(s, j * s / ny); for (let i = 0; i <= nx; i++) { const a = (i + (j % 2) * shift) * s / nx; x.moveTo(a, j * s / ny); x.lineTo(a, (j + 1) * s / ny); } } x.stroke(); };
const shades = (x, s, nx, ny, rnd, k) => { for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const v = rnd(); x.fillStyle = v < .5 ? `rgba(0,0,0,${(.5 - v) * k})` : `rgba(255,255,255,${(v - .5) * k})`; x.fillRect(i * s / nx, j * s / ny, s / nx + 1, s / ny + 1); } };
export const SURFACES = {
  porcelain: [2.4, .24, (x, s, r) => { shades(x, s, 4, 4, r, .07); speck(x, s, 260, r, ['rgba(120,112,100,.05)', 'rgba(255,255,255,.10)'], 4, 26); grid(x, s, 4, 4, 'rgba(70,66,60,.55)', 2); }],
  vinyl: [1.8, .42, (x, s, r) => { shades(x, s, 4, 4, r, .06); speck(x, s, 2600, r, ['rgba(90,90,90,.16)', 'rgba(255,255,255,.3)', 'rgba(120,100,80,.12)'], .5, 1.8); grid(x, s, 4, 4, 'rgba(60,60,60,.28)', 1); }],
  terrazzo: [2, .26, (x, s, r) => { speck(x, s, 900, r, ['rgba(90,80,70,.5)', 'rgba(170,110,80,.4)', 'rgba(255,255,255,.7)', 'rgba(110,120,120,.45)'], 1.2, 6); grid(x, s, 2, 2, 'rgba(80,76,70,.4)', 1.5); }],
  planks: [2, .5, (x, s, r) => { const n = 12; for (let j = 0; j < n; j++) { const h = s / n, o = floor(r() * 4) * s / 4 + s / 7; for (let i = 0; i < 2; i++) { const a = o + i * s / 2, v = r(); for (const u of [a, a - s]) { x.fillStyle = v < .5 ? `rgba(40,20,5,${(.5 - v) * .5})` : `rgba(255,236,205,${(v - .5) * .4})`; x.fillRect(u, j * h, s / 2, h); } }
    for (let k = 0; k < 16; k++) { x.strokeStyle = `rgba(50,26,8,${.04 + r() * .09})`; x.lineWidth = .5 + r(); const y = (j + .08 + r() * .84) * h; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(s * .3, y + r() * 5 - 2.5, s * .7, y + r() * 5 - 2.5, s, y); x.stroke(); }
    x.fillStyle = 'rgba(30,16,8,.6)'; x.fillRect(0, j * h, s, 1.2); for (let i = 0; i < 2; i++) x.fillRect((o + i * s / 2) % s, j * h, 1.2, h); } }],
  rubber: [1.5, .8, (x, s, r) => { speck(x, s, 2400, r, ['rgba(150,160,170,.45)', 'rgba(0,0,0,.35)', 'rgba(90,130,170,.35)'], .6, 1.8); grid(x, s, 3, 3, 'rgba(0,0,0,.35)', 1.2); }],
  carpet: [1, .97, (x, s, r) => { speck(x, s, 7000, r, ['rgba(0,0,0,.14)', 'rgba(255,255,255,.10)'], .6, 1.6); shades(x, s, 2, 2, r, .09); }],
  concrete: [3, .6, (x, s, r) => { for (let k = 1; k <= 5; k++) speck(x, s, 150, r, ['rgba(60,60,60,.014)', 'rgba(255,255,255,.016)'], k * 6, k * 22); speck(x, s, 700, r, ['rgba(40,40,40,.18)'], .4, 1.1); }],
  paint: [3, .9, (x, s, r) => { speck(x, s, 130, r, ['rgba(80,70,60,.008)', 'rgba(255,255,255,.015)'], 14, 70); speck(x, s, 2200, r, ['rgba(0,0,0,.03)', 'rgba(255,255,255,.05)'], .6, 1.4); }],
  paper: [1.06, .92, (x, s, r) => { for (let i = 0; i < 130; i++) { x.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},${r() * .045})`; x.fillRect(r() * s, 0, 1 + r() * 2, s); } x.fillStyle = 'rgba(0,0,0,.10)'; x.fillRect(0, 0, 1, s); }],
  whitetile: [1.2, .2, (x, s, r) => { shades(x, s, 6, 12, r, .06); grid(x, s, 6, 12, 'rgba(90,90,86,.5)', 2.2, .5); }],
  brick: [1.2, .9, (x, s, r) => { shades(x, s, 5, 16, r, .5); grid(x, s, 5, 16, 'rgba(235,228,215,.75)', 5, .5); speck(x, s, 1500, r, ['rgba(0,0,0,.12)', 'rgba(255,255,255,.08)'], .6, 2); }],
  panel: [1.2, .6, (x, s, r) => { for (let k = 0; k < 90; k++) { x.strokeStyle = `rgba(50,26,8,${.03 + r() * .08})`; x.lineWidth = .6 + r() * 1.6; const a = r() * s; x.beginPath(); x.moveTo(a, 0); x.bezierCurveTo(a + r() * 14 - 7, s * .3, a + r() * 14 - 7, s * .7, a, s); x.stroke(); } x.fillStyle = 'rgba(25,14,6,.5)'; for (let i = 0; i < 3; i++) x.fillRect(i * s / 3, 0, 2, s); }],
  acoustic: [1.2, .95, (x, s, r) => { speck(x, s, 1700, r, ['rgba(70,66,60,.32)'], .5, 1.7); grid(x, s, 2, 4, 'rgba(90,88,84,.55)', 2); }],   // the pinhole ceiling board of Korean offices and shops
};
function surface(THREE, [kind, col], seed, low) {
  const s = low || kind === 'paint' ? 256 : 512, c = canvas(s, s), x = c.getContext('2d'), [size, rough, paint] = SURFACES[kind] || SURFACES.paint;
  x.fillStyle = '#e4e4e4'; x.fillRect(0, 0, s, s); x.save(); x.scale(s / 512, s / 512); paint(x, 512, random(seed)); x.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = low ? 4 : 8; t.repeat.set(1 / size, 1 / size);
  return { t, rough, col };
}

// ---- the picture sheet: surfaces above, the goods and signs of this kind of shop below (art paints them)
function* sheet(THREE, art, low, seed, px = 2048) {
  const s = low ? 1024 : px, c = canvas(s, s), x = c.getContext('2d'), q = s / N8, r = random(seed + 7);
  x.fillStyle = '#fff'; x.fillRect(0, 0, s, s);
  const cells = [], at = (...cell) => { cells.push(cell); }, paint = (cx, cy, w, h, f) => { x.save(); x.beginPath(); x.rect(cx * q, cy * q, w * q, h * q); x.clip(); x.translate(cx * q, cy * q); x.scale(q / 128, q / 128); f(x, w * 128, h * 128); x.restore(); };
  const grain = (dark, k) => (g, w, h) => { g.fillStyle = '#ebe6df'; g.fillRect(0, 0, w, h); for (let i = 0; i < k; i++) { g.strokeStyle = `rgba(${dark},${.05 + r() * .13})`; g.lineWidth = .4 + r() * 1.3; const y = r() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + r() * 9 - 4.5, w * .6, y + r() * 9 - 4.5, w, y + r() * 4 - 2); g.stroke(); } };
  at(1, 0, 2, 1, grain('70,34,8', 70)); at(0, 1, 2, 1, grain('40,30,24', 40));
  at(3, 0, 1, 1, (g, w) => { g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, w, w); for (let i = 0; i < w; i += 2) { g.fillStyle = `rgba(0,0,0,${.05 + r() * .09})`; g.fillRect(i, 0, 1, w); g.fillRect(0, i, w, 1); } });
  at(4, 0, 1, 1, (g, w) => { g.fillStyle = '#e2e4e6'; g.fillRect(0, 0, w, w); for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},${r() * .08})`; g.fillRect(0, r() * w, w, .8); } });
  at(5, 0, 1, 1, (g, w) => { g.fillStyle = '#efeeeb'; g.fillRect(0, 0, w, w); for (let i = 0; i < 900; i++) { g.fillStyle = ['rgba(90,86,80,.2)', 'rgba(255,255,255,.6)', 'rgba(150,130,110,.2)'][i % 3]; g.fillRect(r() * w, r() * w, .6 + r() * 1.4, .6 + r() * 1.4); } });
  at(6, 0, 1, 1, (g, w) => { g.fillStyle = '#e4e2e0'; g.fillRect(0, 0, w, w); for (let i = 0; i < 900; i++) { g.strokeStyle = `rgba(0,0,0,${r() * .1})`; g.lineWidth = .6; g.beginPath(); g.arc(r() * w, r() * w, 1 + r() * 3, r() * 6, r() * 6 + 2); g.stroke(); } });
  at(7, 0, 1, 1, (g, w) => { g.fillStyle = '#f3f1ec'; g.fillRect(0, 0, w, w); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(120,100,70,${r() * .07})`; g.fillRect(r() * w, r() * w, r() * 7, 1); } });
  at(2, 1, 1, 1, (g, w) => { g.fillStyle = '#eceeec'; g.fillRect(0, 0, w, w); grid(g, w, 4, 4, 'rgba(90,95,92,.6)', 2); });
  at(3, 1, 1, 1, (g, w) => { g.fillStyle = '#d9d9d9'; g.fillRect(0, 0, w, w); for (let i = 0; i < w; i += 6) for (let j = 0; j < w; j += 6) { g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.arc(i + (j / 6 % 2) * 3, j, 1.7, 0, 7); g.fill(); } });
  art?.(at, r);
  for (const cell of cells) { if (due()) yield; paint(...cell); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = low ? 2 : 8; return t;
}

// What shiny things mirror: a bright ceiling with lamp rows, pale walls, the window side, a darker floor. Two are kept.
function mirror(THREE, M, dark) {
  if (M.env.has(dark)) return M.env.get(dark);
  const c = canvas(256, 128), x = c.getContext('2d'), k = dark ? ['#23242b', '#34343c', '#1d1c20', '#0e0e10'] : ['#c9c7c2', '#b9b5ad', '#8f8a82', '#6b655e'];
  x.fillStyle = ramp(x, 128, ...k); x.fillRect(0, 0, 256, 128);
  x.filter = 'blur(2px)'; x.fillStyle = dark ? '#8d93b5' : '#ffffff'; for (let i = 0; i < 6; i++) x.fillRect(i * 43 + 8, 16, 15, 20);
  x.fillStyle = dark ? '#4a4f60' : '#eaf3fb'; x.fillRect(48, 46, 34, 22); x.filter = 'none';
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; M.env.set(dark, t); return t;
}

export function createKit(THREE, o) {
  const { W, D, H, low = false, seed = 1, hour = 13, dark = false, level = dark ? .5 : 1, light = dark ? 1.15 : LIGHT, bounce = .5 } = o, M = materials(THREE), C = new THREE.Color();
  const groups = {}, occ = [], big = [], lamps = [], windows = [], jobs = [], blocks = [], rnd = random(seed), linear = new Map();
  const G = name => groups[name] ||= { p: [], n: [], u: [], c: [], i: [], hard: [] };     // hard: vertices lit one by one
  const lin = col => { let v = linear.get(col); if (!v) { C.set(col); linear.set(col, v = [C.r, C.g, C.b]); } return v; };
  // A whole triangle at one UV can turn black with anisotropic filtering.
  // Use a few texels near the centre of the cell so a distant, thin
  // rail still won't pick up a neighbouring picture.
  const centre = ([x, y, w, h], u, v) => [(x + w / 2 + (u - .5) / 64) / N8, 1 - (y + h / 2 - (v - .5) / 64) / N8];
  // A bevel shares the corners of two faces. Mirrored grain can put both
  // ends of each face at one texel. Inset a different direction on each
  // axis so the strip still has a texture footprint, without extra vertices.
  const cellUV = (art, a, b, axis) => art === SURF.plain ? centre(art, a, b)
    : inCell(art, axis === 1 ? .002 + .996 * a : a, axis === 2 ? .002 + .996 * b : b);
  const inCell = ([cx, cy, w, h], a, b) => [(cx + .012 + a * (w - .024)) / N8, 1 - (cy + .012 + (1 - b) * (h - .024)) / N8];
  const look = tag => FINISH[tag] || FINISH[''];
  const shadow = (x0, y0, z0, x1, y1, z1) => occ.push(min(x0, x1), min(y0, y1), min(z0, z1), max(x0, x1), max(y0, y1), max(z0, z1));

  // A box whose edges are cut by 4 to 12 mm, so that they catch the light. ry turns it. cell: a picture on the faces named in `on`.
  function box(x, y, z, sx, sy, sz, col, tag = '', { ry = 0, rx = 0, cell, on = 'z', bevel, open = '', cast = true } = {}) {
    const [name, surf] = look(tag), g = G(name), c = lin(col), h = [sx / 2, sy / 2, sz / 2], small = min(sx, sy, sz);
    const b = bevel ?? (small < .025 ? 0 : min(.012, small * .16)), cs = cos(ry), sn = sin(ry), cx = cos(rx), sxr = sin(rx), flat = SURF[surf];
    const put = (vx, vy, vz, nx, ny, nz, u, v, hard) => {
      let Y = vy * cx - vz * sxr, Z = vy * sxr + vz * cx, NY = ny * cx - nz * sxr, NZ = ny * sxr + nz * cx;
      g.p.push(x + vx * cs + Z * sn, y + Y, z - vx * sn + Z * cs); g.n.push(nx * cs + NZ * sn, NY, -nx * sn + NZ * cs); g.u.push(u, v); g.c.push(c[0], c[1], c[2]); if (hard) g.hard.push(g.p.length / 3 - 1); return g.p.length / 3 - 1;
    };
    const corner = {}, F6 = [[0, 1, 'x'], [0, -1, 'X'], [1, 1, 'y'], [1, -1, 'Y'], [2, 1, 'z'], [2, -1, 'Z']];
    for (const [ax, sg, nm] of F6) {
      if (open.includes(nm) || !rx && ax === 1 && (sg < 0 && y - h[1] < .012 || sg > 0 && y + h[1] > H - .012)) continue;
      const u = ax === 0 ? 2 : 0, v = ax === 1 ? 2 : 1, du = h[u] - b, dv = h[v] - b, big = max(du, dv) > .3;
      const art = cell && on.includes(nm) ? cell : flat, turn = !cell && dv > du, size = SIZE[surf], times = (len, wide) => art === flat && size ? max(1, round(len * 2 / (size * wide))) : 1;   // a grain repeats, mirrored, on long faces
      const ru = times(du, turn ? 1 : flat[2]), rv = times(dv, turn ? flat[2] : 1), nu = ru * (big ? max(1, ceil(du * 2 / .55 / ru)) : 1), nv = rv * (big ? max(1, ceil(dv * 2 / .55 / rv)) : 1);
      const base = [], n = [0, 0, 0]; n[ax] = sg;
      const flip = (ax === 0 ? -sg : ax === 1 ? -sg : sg) > 0;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const q = [0, 0, 0], a = i / nu, e = j / nv; q[ax] = h[ax] * sg; q[u] = (a * 2 - 1) * du; q[v] = (e * 2 - 1) * dv;
        const wave = (t, n) => n < 2 ? t : 1 - abs((t * n) % 2 - 1), au = wave(a, ru), ev = wave(e, rv), a2 = (ax === 0 ? -sg : ax === 1 ? 1 : sg) > 0 ? au : 1 - au;
        const [U, V] = cellUV(art, turn ? ev : a2, turn ? a2 : ax === 1 ? 1 - ev : ev, b && ax);
        base.push(put(q[0], q[1], q[2], n[0], n[1], n[2], U, V, big));
        if ((i === 0 || i === nu) && (j === 0 || j === nv)) { const s = [0, 0, 0]; s[ax] = sg; s[u] = i ? 1 : -1; s[v] = j ? 1 : -1; corner[nm.toLowerCase() + s.join()] = base[base.length - 1]; }
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base[j * (nu + 1) + i], q = base[j * (nu + 1) + i + 1], d = base[(j + 1) * (nu + 1) + i], e = base[(j + 1) * (nu + 1) + i + 1]; flip ? g.i.push(a, q, e, a, e, d) : g.i.push(a, e, q, a, d, e); }
    }
    if (b) {   // strips along the twelve edges and the eight corners
      const at = (n, s) => corner[n + s.join()], tri = (a, b2, c2, out) => { if (a == null || b2 == null || c2 == null) return; const P = g.p, A = a * 3, B = b2 * 3, K = c2 * 3, e = [0, 1, 2].map(k => P[B + k] - P[A + k]), f = [0, 1, 2].map(k => P[K + k] - P[A + k]), nr = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], d = [0, 1, 2].reduce((t, k) => t + nr[k] * (g.n[A + k] + g.n[B + k] + g.n[K + k]), 0); d > 0 ? g.i.push(a, b2, c2) : g.i.push(a, c2, b2); };
      const nm = 'xyz';
      for (let ax = 0; ax < 3; ax++) { const p = (ax + 1) % 3, q = (ax + 2) % 3; for (const sp of [-1, 1]) for (const sq of [-1, 1]) { const s0 = [0, 0, 0], s1 = [0, 0, 0]; s0[ax] = -1; s1[ax] = 1; s0[p] = s1[p] = sp; s0[q] = s1[q] = sq; const a = at(nm[p], s0), b2 = at(nm[p], s1), c2 = at(nm[q], s0), d = at(nm[q], s1); tri(a, b2, d); tri(a, d, c2); } }
      if (small > .06 || b > .012) for (const a of [-1, 1]) for (const e of [-1, 1]) for (const f of [-1, 1]) tri(at('x', [a, e, f]), at('y', [a, e, f]), at('z', [a, e, f]));
    }
    if (o.reflect && !rx && !open && name !== 'glass' && name !== 'glow' && abs(sin(ry * 2)) < 1e-6 && (sx > .4) + (sy > .4) + (sz > .4) > 1) { const e = b + .001, ex = abs(cs) * h[0] + abs(sn) * h[2] - e, ez = abs(sn) * h[0] + abs(cs) * h[2] - e; if (ex > 0 && ez > 0 && h[1] > e) big.push([x - ex, y - h[1] + e, z - ez, x + ex, y + h[1] - e, z + ez]); }
    if (cast && !rx && (sx > .15) + (sy > .15) + (sz > .15) > 1 && max(sx, sy, sz) > .3) { const ex = abs(cs) * h[0] + abs(sn) * h[2], ez = abs(sn) * h[0] + abs(cs) * h[2]; shadow(x - ex, y - h[1], z - ez, x + ex, y + h[1], z + ez); }
  }
  // Turned shapes: profile [[radius, height], ...] from bottom to top. dir: 'y' upright, 'x' or 'z' lying. sq: squash across.
  function lathe(x, y, z, profile, col, tag = '', { seg = low ? 10 : 14, dir = 'y', cell, ry = 0, sq = 1, cap = true } = {}) {
    const [name, surf] = look(tag), g = G(name), c = lin(col), art = cell || SURF[surf], cs = cos(ry), sn = sin(ry), n = profile.length, y0 = profile[0][1], end = profile[n - 1][1];
    // A bowl or an umbrella stand can turn back down on the inside.
    // Fit the entire rim in the same patch, even if it ends near the base.
    let lo = y0, hi = y0;
    for (let k = 1; k < n; k++) { const at = profile[k][1]; lo = min(lo, at); hi = max(hi, at); }
    const from = end < y0 ? hi : lo, span = (end < y0 ? lo - hi : hi - lo) || 1;
    const put = (vx, vy, vz, nx, ny, nz, u, v) => { if (dir === 'x') [vx, vy, nx, ny] = [vy, -vx, ny, -nx]; else if (dir === 'z') [vz, vy, nz, ny] = [vy, -vz, ny, -nz]; const [U, V] = cellUV(art, u, v); g.p.push(x + vx * cs + vz * sn, y + vy, z - vx * sn + vz * cs); g.n.push(nx * cs + nz * sn, ny, -nx * sn + nz * cs); g.u.push(U, V); g.c.push(...c); return g.p.length / 3 - 1; };
    for (let k = 0; k < n - 1; k++) {
      const [r0, a0] = profile[k], [r1, a1] = profile[k + 1], dr = r1 - r0, dh = a1 - a0, l = hypot(dr, dh) || 1, nr = dh / l, ny = -dr / l, first = g.p.length / 3;
      for (let i = 0; i <= seg; i++) { const t = i / seg * PI * 2, s = sin(t), q = cos(t); put(s * r0, a0, q * r0 * sq, s * nr, ny, q * nr, i / seg, (a0 - from) / span); put(s * r1, a1, q * r1 * sq, s * nr, ny, q * nr, i / seg, (a1 - from) / span); }
      for (let i = 0; i < seg; i++) { const a = first + i * 2; if (r0 > 1e-4) g.i.push(a, a + 2, a + 1); if (r1 > 1e-4) g.i.push(a + 1, a + 2, a + 3); }
    }
    const [rt, at] = profile[n - 1]; if (cap && rt > .004) { const first = g.p.length / 3; put(0, at, 0, 0, 1, 0, .5, .5); for (let i = 0; i <= seg; i++) { const t = i / seg * PI * 2; put(sin(t) * rt, at, cos(t) * rt * sq, 0, 1, 0, .5 + sin(t) * .3, .5 + cos(t) * .3); } for (let i = 0; i < seg; i++) g.i.push(first, first + 1 + i, first + 2 + i); }
    const R = max(...profile.map(v => v[0])), top = profile[n - 1][1]; if (dir === 'y' && R > .14 && top - y0 > .3) shadow(x - R * .85, y + y0, z - R * .85, x + R * .85, y + top, z + R * .85);
  }
  const cyl = (x, y, z, r, h, col, tag, opt) => lathe(x, y, z, [[r, -h / 2], [r, h / 2]], col, tag, opt);           // centre at x, y, z like the old lists
  // A bent pipe through points.
  function tube(pts, r, col, tag = 'metal', seg = low ? 6 : 8) {
    const [name, surf] = look(tag), g = G(name), c = lin(col), art = SURF[surf], uv = r < .03 ? centre : cellUV; let prev = -1, side = [1, 0, 0];
    pts.forEach((p, k) => {
      const a = pts[max(0, k - 1)], b = pts[min(pts.length - 1, k + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...d) || 1, t = d.map(v => v / l);
      let s = side; const f = s[0] * t[0] + s[1] * t[1] + s[2] * t[2]; s = [s[0] - t[0] * f, s[1] - t[1] * f, s[2] - t[2] * f]; if (hypot(...s) < .1) s = abs(t[1]) < .9 ? [-t[2], 0, t[0]] : [0, -t[2], t[1]]; const m = hypot(...s); s = s.map(v => v / m); side = s;
      const u = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]], first = g.p.length / 3;
      for (let i = 0; i <= seg; i++) { const q = i / seg * PI * 2, nx = [0, 1, 2].map(j => s[j] * cos(q) + u[j] * sin(q)); g.p.push(p[0] + nx[0] * r, p[1] + nx[1] * r, p[2] + nx[2] * r); g.n.push(...nx); g.u.push(...uv(art, i / seg, k / (pts.length - 1))); g.c.push(...c); }
      if (prev >= 0) for (let i = 0; i < seg; i++) g.i.push(prev + i, prev + i + 1, first + i + 1, prev + i, first + i + 1, first + i);
      prev = first;
    });
  }
  // Free surface: f(u, v) gives [x, y, z] for u, v in 0..1. For cloth, hoods, curtains, bodies. both: seen from behind too. uv(u, v): where on the picture.
  function sheetOf(f, nu, nv, col, tag = 'cloth', { cell, both = false, uv } = {}) {
    const [name, surf] = look(tag), art = cell || SURF[surf], c = lin(col);
    const e = 1e-3, normal = (u, v) => { const a = f(min(1, u + e), v), a0 = f(max(0, u - e), v), b = f(u, min(1, v + e)), b0 = f(u, max(0, v - e)), d = [0, 1, 2].map(k => a[k] - a0[k]), q = [0, 1, 2].map(k => b[k] - b0[k]); return [d[1] * q[2] - d[2] * q[1], d[2] * q[0] - d[0] * q[2], d[0] * q[1] - d[1] * q[0]]; };
    for (const s of both ? [1, -1] : [1]) {
      const g = G(name), first = g.p.length / 3;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const u = i / nu, v = j / nv; let n = normal(u, v), l = hypot(...n); if (l < 1e-13) { n = normal(u, v > .5 ? v - .02 : v + .02); l = hypot(...n) || 1; }   // where a sheet closes to a point the slope comes from just beside it
        g.p.push(...f(u, v)); g.n.push(...n.map(q => q / l * s)); g.u.push(...(uv ? cellUV(art, ...uv(u, v)) : cellUV(art, u, v))); g.c.push(...c);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = first + j * (nu + 1) + i, b = a + 1, d = a + nu + 1, q = d + 1; s > 0 ? g.i.push(a, b, q, a, q, d) : g.i.push(a, q, b, a, d, q); }
    }
  }
  // A ready-made shape: { p, n, u, i } positions, slopes, places on its picture (v downwards) and corners. size: one number or one for each axis.
  function mesh(m, x, y, z, { ry = 0, size = 1, col = '#ffffff', tag = '', cell } = {}) {
    const [name, surf] = look(tag), g = G(name), c = lin(col), art = cell || SURF[surf], cs = cos(ry), sn = sin(ry), [sx, sy, sz] = Array.isArray(size) ? size : [size, size, size], first = g.p.length / 3;
    for (let k = 0, v = 0; k < m.p.length; k += 3, v += 2) {
      const vx = m.p[k] * sx, vz = m.p[k + 2] * sz; let a = m.n[k] / sx, b = m.n[k + 1] / sy, d = m.n[k + 2] / sz; const l = hypot(a, b, d) || 1; a /= l; b /= l; d /= l;
      g.p.push(x + vx * cs + vz * sn, y + m.p[k + 1] * sy, z - vx * sn + vz * cs); g.n.push(a * cs + d * sn, b, -a * sn + d * cs); g.u.push(...inCell(art, m.u[v], 1 - m.u[v + 1])); g.c.push(...c);
    }
    for (const k of m.i) g.i.push(first + k);
  }
  // A flat picture: poster, label, screen. yaw 0 faces the door. lit: shines by itself (screens, light boxes).
  function print(x, y, z, w, h, yaw, cell, { col = '#ffffff', tag = '', lit = false, rx = 0 } = {}) {
    const g = G(lit ? 'print' : look(tag)[0]), c = lin(col), first = g.p.length / 3, cs = cos(yaw), sn = sin(yaw), cy = cos(rx), sy = sin(rx);
    for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const vx = (a - .5) * w, vy = (b - .5) * h * cy, vz = (b - .5) * h * sy; g.p.push(x + vx * cs + vz * sn, y + vy, z - vx * sn + vz * cs); g.n.push(cy * sn, -sy, cy * cs); g.u.push(...cellUV(cell, a, b)); g.c.push(...c); }
    g.i.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }
  // Something that shines. power 0: it only looks bright (a small lamp on a machine); else it lights the room by its size.
  function glow(x, y, z, sx, sy, sz, col, power = 1, { round: rd = false } = {}) {
    const g = G('glow'), c = lin(col), h = [sx / 2, sy / 2, sz / 2];
    if (rd) { const n = 14, first = g.p.length / 3; for (const e of [-1, 1]) for (let i = 0; i < n; i++) { const t = i / n * PI * 2; g.p.push(x + sin(t) * h[0], y + e * h[1], z + cos(t) * h[2]); g.c.push(...c); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; g.i.push(first + i, first + j, first + n + j, first + i, first + n + j, first + n + i); if (i > 1) g.i.push(first, first + i, first + i - 1, first + n, first + n + i - 1, first + n + i); } }
    else { const first = g.p.length / 3; for (let i = 0; i < 8; i++) { g.p.push(x + (i & 1 ? h[0] : -h[0]), y + (i & 2 ? h[1] : -h[1]), z + (i & 4 ? h[2] : -h[2])); g.c.push(...c); } for (const [a, b, e, d] of [[1, 5, 7, 3], [4, 0, 2, 6], [2, 3, 7, 6], [4, 5, 1, 0], [5, 4, 6, 7], [0, 1, 3, 2]]) g.i.push(first + a, first + e, first + b, first + a, first + d, first + e); }
    if (!power) return;
    const area = max(.004, sx * sz + (sx + sz) * sy * .5), n = low ? 2 : 3, long = max(sx, sz), k = max(1, min(n, round(long / 1.6))), cx = sx >= sz ? 1 : 0;
    for (let i = 0; i < k; i++) { const t = (i + .5) / k - .5; lamps.push([x + (cx ? t * sx : 0), y - sy / 2 - .03, z + (cx ? 0 : t * sz), c[0], c[1], c[2], area * power / k, y > H * .62 ? 1 : 0]); }
  }
  function glass(x, y, z, w, h, yaw = 0, rx = 0) { const g = G('glass'), first = g.p.length / 3, cs = cos(yaw), sn = sin(yaw); for (const [a, b] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) { const vx = a * w, vy = b * h * cos(rx), vz = b * h * sin(rx); g.p.push(x + vx * cs + vz * sn, y + vy, z - vx * sn + vz * cs); g.n.push(sn, 0, cs); g.u.push(0, 0); g.c.push(1, 1, 1); } g.i.push(first, first + 1, first + 2, first, first + 2, first + 3); }

  // ---- the shell. walls leave the front open where the glass is
  const plane = (name, f, nu, nv, n, col, uv) => { const g = G(name), first = g.p.length / 3, c = lin(col); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = f(i / nu, j / nv); g.p.push(...p); g.n.push(...n); g.u.push(...uv(p)); g.c.push(...c); g.hard.push(g.p.length / 3 - 1); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = first + j * (nu + 1) + i; g.i.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1); } };
  const step = o.wide || (low ? .5 : .36), U = v => max(1, ceil(v / step));
  function wall(x0, x1, y0, y1, z, yaw, kind = 'wall', col = o.wall[1]) { const cs = cos(yaw), sn = sin(yaw), L = x1 - x0; plane(kind, (u, v) => { const a = x0 + u * L; return [a * cs + z * sn, y0 + v * (y1 - y0), -a * sn + z * cs]; }, U(L), U(y1 - y0), [sn, 0, cs], col, ([x, y, w]) => [x * cs - w * sn, y]); }
  plane('floor', (u, v) => [-W / 2 + u * W, 0, D / 2 - v * D], U(W), U(D), [0, 1, 0], o.floor[1], p => [p[0], -p[2]]);
  plane('ceil', (u, v) => [-W / 2 + u * W, H, -D / 2 + v * D], U(W), U(D), [0, -1, 0], o.ceil[1], p => [p[0], p[2]]);
  // reflect: mirrors on one wall. The wall stays open there and finish() puts the room behind it a second time, turned round. side: back, left or right.
  // holes: [[from, to, y0, y1, arch], ...] along x (back) or z, arch: a round head. off: how far the glass stands before the wall.
  const R = o.reflect && { side: 'back', off: 0, holes: o.reflect.holes || [[o.reflect.x0, o.reflect.x1, o.reflect.y0, o.reflect.y1]], ...o.reflect };
  if (R) { R.axis = R.side === 'back' ? 2 : 0; R.at = R.side === 'back' ? R.off - D / 2 : R.side === 'left' ? R.off - W / 2 : W / 2 - R.off; }
  function pierced(half, back, yaw, side) {
    if (R?.side !== side) return wall(-half, half, 0, H, back, yaw); const flip = side === 'left', n = [sin(yaw), 0, cos(yaw)]; let from = -half;
    for (const [a, b, y0, y1, arch] of R.holes.map(h => (flip ? [-h[1], -h[0], ...h.slice(2)] : h)).sort((p, q) => p[0] - q[0])) {
      if (a > from) wall(from, a, 0, H, back, yaw); wall(a, b, 0, y0, back, yaw); wall(a, b, y1, H, back, yaw); from = b; const r = (b - a) / 2;
      if (arch) plane('wall', (u, v) => { const t = -cos(u * PI) * r, y = y1 - r + sqrt(max(0, r * r - t * t)), c = (a + b) / 2 + t; return [c * n[2] + back * n[0], y + (y1 - y) * v, -c * n[0] + back * n[2]]; }, 20, 1, n, o.wall[1], ([x, y, w]) => [x * n[2] - w * n[0], y]);
    }
    if (from < half) wall(from, half, 0, H, back, yaw);
  }
  pierced(W / 2, -D / 2, 0, 'back'); pierced(D / 2, -W / 2, PI / 2, 'left'); pierced(D / 2, -W / 2, -PI / 2, 'right');
  let pane = null;
  // The street side. glass: windows [[x0, x1, y0, y1], ...] beside a glass door of width dw. Without glass: a plain door to a hallway.
  function front({ dw = 1.8, dh = 2.3, sill = .5, head = 2.55, frame = '#3a3f44', tag = 'metal', side = .25, sliding = false, plain = dark, door = '#5a4a3c' } = {}) {
    const z = D / 2, w2 = W / 2, d = dw / 2, back = (a, b, c, e) => wall(-b, -a, c, e, -z, PI);   // seen from inside
    const post = (x, y, sx, sy, sz = .09) => box(x, y, z, sx, sy, sz, frame, tag, { cast: false });
    if (plain) {
      back(-w2, -d, 0, H); back(d, w2, 0, H); back(-d, d, dh, H);
      box(0, dh / 2, z + .02, dw, dh, .05, door, 'wood', { cast: false }); post(-d, dh / 2, .07, dh); post(d, dh / 2, .07, dh); post(0, dh, dw + .07, .07); cyl(d - .16, 1.05, z - .05, .02, .3, '#b9bec4', 'chrome'); return;
    }
    back(-w2, -w2 + side, 0, H); back(w2 - side, w2, 0, H); back(-w2 + side, w2 - side, head, H);
    for (const s of [-1, 1]) {
      const a = min(s * d, s * (w2 - side)), b = max(s * d, s * (w2 - side)); if (sill > .02) back(a, b, 0, sill);
      const wide = b - a, n = max(1, round(wide / 1.5)), ym = (sill + head) / 2; for (let i = 0; i <= n; i++) post(a + wide * i / n, ym, i && i < n ? .045 : .07, head - sill); post((a + b) / 2, sill + .025, wide, .05, .14); post((a + b) / 2, head - .025, wide, .05);
      glass((a + b) / 2, ym, z, wide, head - sill, PI); windows.push([(a + b) / 2, ym, wide * (head - sill)]);
    }
    post(0, dh + .03, dw, .06); if (head > dh + .1) glass(0, (dh + head) / 2, z, dw, head - dh, PI);
    const leaves = dw > 1.2 ? 2 : 1, lw = dw / leaves;
    for (let i = 0; i < leaves; i++) { const cx = -d + lw * (i + .5), hx = leaves === 2 ? (i ? -lw / 2 + .1 : lw / 2 - .1) : lw / 2 - .1; for (const s of [-1, 1]) box(cx + s * (lw / 2 - .03), dh / 2, z, .05, dh, .045, frame, tag, { cast: false }); box(cx, .06, z, lw - .06, .12, .045, frame, tag, { cast: false }); box(cx, dh - .04, z, lw - .06, .07, .045, frame, tag, { cast: false }); glass(cx, dh / 2, z, lw - .1, dh - .2, PI); if (!sliding) tube([[cx + hx, .8, z - .035], [cx + hx, .8, z - .08], [cx + hx, 1.35, z - .08], [cx + hx, 1.35, z - .035]], .014, '#c9ced3', 'chrome'); }
    windows.push([0, dh / 2, dw * dh]);
    box(0, .008, z - .8, min(2, dw + .2), .016, 1.1, '#4b4d50', 'cloth', { cast: false, bevel: 0 });                                                   // door mat
    pane = new THREE.Mesh(new THREE.PlaneGeometry(W - side * 2, head), M.pane); pane.rotation.y = PI; pane.position.set(0, head / 2, z + .06);
  }

  // ---- light: openness of every spot plus the lamps that reach it
  const DIR = []; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) for (const c of [-1, 0, 1]) { const n = abs(a) + abs(b) + abs(c); if (n === 1 || n === 3) { const l = sqrt(n); DIR.push([a / l, b / l, c / l]); } }
  function* bake() {
    const O = Float64Array.from(occ), nO = O.length / 6, day = DAY(hour), src = lamps.slice();
    for (const [x, y, a] of windows) if (day > .02) src.push([x, y, D / 2 - .05, .86, .94, 1, a * .30 * day, 2]);
    // t where a ray first meets a box, or `far`
    const near = [], ray = (x, y, z, dx, dy, dz, far, list) => {
      const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9);
      for (const k of list) { let a = (O[k] - x) * ix, b = (O[k + 3] - x) * ix, lo = a < b ? a : b, hi = a < b ? b : a; a = (O[k + 1] - y) * iy; b = (O[k + 4] - y) * iy; if (a > b) { const t = a; a = b; b = t; } if (a > lo) lo = a; if (b < hi) hi = b; if (lo >= hi) continue; a = (O[k + 2] - z) * iz; b = (O[k + 5] - z) * iz; if (a > b) { const t = a; a = b; b = t; } if (a > lo) lo = a; if (b < hi) hi = b; if (lo < hi && hi > .001 && lo < far) { if (lo <= .001) return 0; far = lo; } }
      return far;
    };
    const all = [], big = []; for (let k = 0; k < nO * 6; k += 6) { all.push(k); if ((O[k + 3] - O[k]) * (O[k + 4] - O[k + 1]) * (O[k + 5] - O[k + 2]) > .06) big.push(k); }   // only large things keep a lamp off
    const faint = src.reduce((t, L) => t + L[6], 0) * .0012;
    const REACH = .9, around = (x, y, z) => { near.length = 0; for (const k of all) if (O[k] - REACH < x && O[k + 3] + REACH > x && O[k + 1] - REACH < y && O[k + 4] + REACH > y && O[k + 2] - REACH < z && O[k + 5] + REACH > z) near.push(k); return near; };
    const inside = (x, y, z, list) => { for (const k of list) if (x > O[k] && x < O[k + 3] && y > O[k + 1] && y < O[k + 4] && z > O[k + 2] && z < O[k + 5]) return true; return false; };
    // light of all lamps at a spot, handed on by direction
    const beams = (x, y, z, each) => { for (const L of src) { let dx = L[0] - x, dy = L[1] - y, dz = L[2] - z; const d2 = dx * dx + dy * dy + dz * dz, d = sqrt(d2) || 1e-3; dx /= d; dy /= d; dz /= d; const leave = L[7] === 1 ? max(0, dy) * .85 + .15 : L[7] === 2 ? max(0, dz) : .6; if (leave < .01) continue; const p = L[6] * leave / (d2 + .25); if (p < faint || ray(x, y, z, dx, dy, dz, d - .06, big) < d - .06) continue; each(dx, dy, dz, p, L); } };
    const openness = (x, y, z, list, k) => { const [a, b, c] = DIR[k]; let far = REACH; if (b < 0) far = min(far, y / -b); if (a) far = min(far, (W / 2 - x * Math.sign(a)) / abs(a)); if (c) far = min(far, (D / 2 - z * Math.sign(c)) / abs(c)); far = max(.02, far); return min(1, .36 + .64 * ray(x, y, z, a, b, c, far, list) / REACH); };
    // spots in the air, six directions each: V the lamps, A how open it is
    const s = o.grid || (low ? .5 : .4), nx = ceil(W / s) + 1, ny = ceil(H / s) + 1, nz = ceil(D / s) + 1, V = new Float32Array(nx * ny * nz * 18), A = new Float32Array(nx * ny * nz * 6), ok = new Uint8Array(nx * ny * nz), kx = (nx - 1) / W, ky = (ny - 1) / H, kz = (nz - 1) / D;
    const e6 = [0, 0, 0, 0, 0, 0], w6 = [0, 0, 0, 0, 0, 0], soft = level * bounce; let sum = 0, count = 0;
    for (const d of DIR) for (let f = 0; f < 6; f++) w6[f] += max(0, d[f >> 1] * (f & 1 ? -1 : 1));
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) {
      if (!(k & 3) && due()) yield;
      const x = max(-W / 2 + .04, min(W / 2 - .04, i / kx - W / 2)), y = max(.05, min(H - .05, j / ky)), z = max(-D / 2 + .04, min(D / 2 - .04, k / kz - D / 2)), at = (i * ny + j) * nz + k, list = around(x, y, z), b = at * 18;
      if (inside(x, y, z, list)) continue; ok[at] = 1; e6.fill(0);
      for (let q = 0; q < DIR.length; q++) { const v = openness(x, y, z, list, q); for (let f = 0; f < 6; f++) { const c = DIR[q][f >> 1] * (f & 1 ? -1 : 1); if (c > 0) e6[f] += v * c; } }
      for (let f = 0; f < 6; f++) A[at * 6 + f] = e6[f] / w6[f];
      beams(x, y, z, (dx, dy, dz, p, L) => { for (let f = 0; f < 6; f++) { const c = (f < 2 ? dx : f < 4 ? dy : dz) * (f & 1 ? -1 : 1); if (c > 0) for (let q = 0; q < 3; q++) V[b + f * 3 + q] += p * c * L[3 + q]; } });
      if (y > .5 && y < 1.4) { sum += (V[b + 6] + V[b + 7] + V[b + 8]) / 3; count++; }
    }
    const k = level * .72 / max(1e-4, sum / max(1, count)), tint = lin(o.bounceTint || (dark ? '#e8e6f4' : '#fff6ea')), E = [0, 0, 0];
    for (const [name, g] of Object.entries(groups)) {
      if (name === 'glow' || name === 'print' || name === 'glass') continue;
      const hard = new Set(g.hard), P = g.p, N = g.n, K = g.c;
      for (let v = 0, n = P.length / 3; v < n; v++) {
        if (!(v & 31) && due()) yield;
        const a = v * 3, X = N[a], Y = N[a + 1], Z = N[a + 2]; E[0] = E[1] = E[2] = 0; let open = 0;
        if (hard.has(v)) {
          const x = max(-W / 2 + .02, min(W / 2 - .02, P[a] + X * .03)), y = max(.02, min(H - .02, P[a + 1] + Y * .03)), z = max(-D / 2 + .02, min(D / 2 - .02, P[a + 2] + Z * .03)), list = around(x, y, z);
          if (inside(x, y, z, list)) open = .12;
          else { let w = 0; for (let q = 0; q < DIR.length; q++) { const c = DIR[q][0] * X + DIR[q][1] * Y + DIR[q][2] * Z; if (c > .05) { open += c * openness(x, y, z, list, q); w += c; } } open /= w || 1; beams(x, y, z, (dx, dy, dz, p, L) => { const c = dx * X + dy * Y + dz * Z; if (c > 0) for (let q = 0; q < 3; q++) E[q] += p * c * L[3 + q]; }); }
        } else {
          const fx = max(0, min(nx - 1.001, (P[a] + X * .12 + W / 2) * kx)), fy = max(0, min(ny - 1.001, (P[a + 1] + Y * .12) * ky)), fz = max(0, min(nz - 1.001, (P[a + 2] + Z * .12 + D / 2) * kz)), ix = floor(fx), iy = floor(fy), iz = floor(fz); let w = 0;
          for (let c = 0; c < 8; c++) {
            const at = ((ix + (c & 1)) * ny + iy + (c >> 1 & 1)) * nz + iz + (c >> 2); if (!ok[at]) continue;
            const t = (c & 1 ? fx - ix : 1 - fx + ix) * (c & 2 ? fy - iy : 1 - fy + iy) * (c & 4 ? fz - iz : 1 - fz + iz); w += t;
            for (let ax = 0; ax < 3; ax++) { const m = ax ? ax > 1 ? Z : Y : X; if (!m) continue; const f = ax * 2 + (m < 0 ? 1 : 0), q = t * m * m, b = at * 18 + f * 3; open += q * A[at * 6 + f]; E[0] += q * V[b]; E[1] += q * V[b + 1]; E[2] += q * V[b + 2]; }
          }
          if (w > .02) { open /= w; for (let q = 0; q < 3; q++) E[q] /= w; } else open = .25;
        }
        for (let q = 0; q < 3; q++) K[a + q] *= open * soft * (1 + max(0, -Y) * 1.1) * tint[q] + min(2.6 * level, E[q] * k);
      }
    }
  }
  // ---- done: the meshes. art(at, random) paints the goods of this kind of shop on the sheet
  // Round pictures that turn, such as the drum of a running washer. way 1: always the same way round. 0: a while each way, with a rest.
  const wheels = []; function wheel(x, y, z, size, yaw, cell, way = 1, speed = 4.6) { wheels.push([x, y, z, size / 2, cos(yaw), sin(yaw), cell, way, speed]); }
  function wheelMesh() {
    const geo = new THREE.BufferGeometry(), p = new Float32Array(wheels.length * 12), u = [], ix = [], at = new THREE.BufferAttribute(p, 3), C4 = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    wheels.forEach((w, i) => { for (const [a, b] of C4) u.push(...cellUV(w[6], (a + 1) / 2, (b + 1) / 2)); ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
    const turn = t => {
      for (let i = 0, k = 0; i < wheels.length; i++) { const [x, y, z, h, cs, sn, , way, speed] = wheels[i], q = (t + i * 5.3) % 24, on = q < 10 ? q : q < 12 ? 10 : q < 22 ? 22 - q : 0, a = way ? (t + i) * speed : on * speed, c = cos(a) * h, s = sin(a) * h;
        for (let j = 0; j < 4; j++) { const e = C4[j][0], f = C4[j][1], r = e * c - f * s; p[k++] = x + r * cs; p[k++] = y + e * s + f * c; p[k++] = z - r * sn; } }
      at.needsUpdate = true;
    };
    at.setUsage(THREE.DynamicDrawUsage); turn(0); geo.setAttribute('position', at); geo.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(wheels.length * 12).fill(.42), 3)); geo.setIndex(ix);
    const mesh = new THREE.Mesh(geo, M.print); mesh.name = 'room-wheels'; mesh.frustumCulled = false; return { mesh, turn };
  }
  // Can the glass show the front of this triangle at all? Whoever looks into the mirror looks through a hole, so a triangle that
  // turns its back to every corner of every hole is never seen there. That leaves out about half without changing the picture.
  const rims = R ? R.holes.flatMap(([a, b, y0, y1]) => [a, b].flatMap(u => [y0, y1].map(y => (R.axis ? [u, y, R.at] : [R.at, y, u])))) : [];
  function shows(p, a, b, c) {
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    return rims.some(h => x * (h[0] - p[a]) + y * (h[1] - p[a + 1]) + z * (h[2] - p[a + 2]) > 0);
  }
  // Nor what one solid thing (a partition, a cabinet) hides from every corner of a hole: both are convex, so then all of the triangle is hidden from all of the hole.
  function cut(w, p, a, h) { // does the line from this corner to that point of the hole pass through the box?
    let t0 = 0, t1 = 1; for (let q = 0; q < 3; q++) { const f = p[a + q], d = h[q] - f; if (abs(d) < 1e-9) { if (f <= w[q] || f >= w[q + 3]) return false; continue; } const u = (w[q] - f) / d, v = (w[q + 3] - f) / d; t0 = max(t0, min(u, v)); t1 = min(t1, max(u, v)); if (t0 >= t1) return false; } return true;
  }
  function hidden(p, a, b, c) {
    for (let k = 0; k < rims.length; k += 4) if (!big.some(w => { for (let j = 0; j < 4; j++) { const h = rims[k + j]; if (!cut(w, p, a, h) || !cut(w, p, b, h) || !cut(w, p, c, h)) return false; } return true; })) return false; return true;
  }
  // Directions as bytes, four a corner: 8 bytes less each on the graphics card, which counts on phones
  const bytes = n => { const out = new Int8Array(n.length / 3 * 4); for (let i = 0, k = 0; i < n.length; i += 3, k += 4) { out[k] = round(n[i] * 127); out[k + 1] = round(n[i + 1] * 127); out[k + 2] = round(n[i + 2] * 127); } return out; };
  // later: the room is handed over empty and its `steps` fill it, a little at a time with advance(). `dress` gives the shared materials the
  // pictures of this room; whoever let it wait calls that when the player goes in, since another room may have used them meanwhile.
  function finish(layer, art, later = false) {
    const group = new THREE.Group(), maps = [], steps = work(); let turn, skin, floors;
    function dress() {
      const env = mirror(THREE, M, dark);
      for (const n of ['matte', 'gloss', 'metal']) { M[n].map = skin; M[n].envMap = env; } M.print.map = skin; M.glass.envMap = env;
      M.gloss.envMapIntensity = dark ? .7 : .8; M.metal.envMapIntensity = 1; M.matte.envMapIntensity = .35;
      for (const [n, f] of floors) { M[n].map = f.t; M[n].roughness = f.rough; M[n].envMap = env; M[n].envMapIntensity = n === 'floor' ? .75 : .25; }
      for (const n of ['matte', 'gloss', 'metal', 'floor', 'wall', 'ceil']) M[n].color.setScalar((o.gain || GAIN) / light);
      M.matte.envMapIntensity *= light; for (const n of ['floor', 'wall', 'ceil']) M[n].envMapIntensity *= light;
      if (pane) M.pane.color.set('#26313f').lerp(new THREE.Color('#d3e6f5'), DAY(hour));
    }
    function* work() {
      for (const [f, a] of jobs) { if (due()) yield; f(...a); }
      jobs.length = 0; for (const s of blocks) tall(s);
      yield* bake();
      if (R) for (const g of Object.values(groups)) {
        // what is behind the glass is left out, what reaches through it ends there
        const m = g.i.length, ax = R.axis, way = R.side === 'right' ? -1 : 1, before = k => way * (g.p[k * 3 + ax] - R.at) > 1e-4, copy = new Map();
        const again = k => { // a corner, turned round; only corners that are used come along
          if (!copy.has(k)) { copy.set(k, g.p.length / 3); for (let q = 0; q < 3; q++) { const p = g.p[k * 3 + q], n = g.n[k * 3 + q]; g.p.push(q === ax ? 2 * R.at - way * max(way * p, way * R.at) : p); g.n.push(q === ax ? -n : n); g.c.push(g.c[k * 3 + q]); } g.u.push(g.u[k * 2], g.u[k * 2 + 1]); }
          return copy.get(k);
        };
        for (let k = 0; k < m; k += 3) { if (!(k & 127) && due()) yield; const [a, b, c] = [g.i[k], g.i[k + 1], g.i[k + 2]]; if ((before(a) || before(b) || before(c)) && (g === groups.glow || g === groups.glass || shows(g.p, a * 3, b * 3, c * 3) && !hidden(g.p, a * 3, b * 3, c * 3))) g.i.push(again(a), again(c), again(b)); }
      }
      if (due()) yield;
      skin = yield* sheet(THREE, art, low, seed, o.px); maps.push(skin); floors = [];
      for (const [n, spec] of [['floor', o.floor], ['wall', o.wall], ['ceil', o.ceil]]) { if (due()) yield; const f = surface(THREE, spec, seed, low); maps.push(f.t); floors.push([n, f]); }
      let tris = 0;
      for (const [name, g] of Object.entries(groups)) {
        if (!g.i.length) continue; if (due()) yield; const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); if (g.n.length) geo.setAttribute('normal', new THREE.BufferAttribute(bytes(g.n), 4, true)); if (g.u.length) geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.u, 2));
        geo.setAttribute('color', new THREE.Float32BufferAttribute(g.c, 3)); geo.setIndex(g.i); tris += g.i.length / 3;
        const mesh = new THREE.Mesh(geo, M[name]); mesh.name = 'room-' + name; mesh.frustumCulled = false; mesh.layers.set(layer); if (name === 'glass') mesh.renderOrder = 3; group.add(mesh); delete groups[name];
      }
      if (pane) { pane.layers.set(layer); group.add(pane); if (R) { const b = new THREE.Mesh(pane.geometry, M.pane); b.position.copy(pane.position); b.rotation.y = R.axis ? 0 : PI; b.position.setComponent(R.axis, 2 * R.at - pane.position.getComponent(R.axis)); b.layers.set(layer); group.add(b); } }
      if (wheels.length) { const w = wheelMesh(); w.mesh.layers.set(layer); group.add(w.mesh); turn = w.turn; tris += wheels.length * 2; }
      group.userData.triangles = tris;
    }
    if (!later) { advance(steps); dress(); }
    return { group, light, steps, dress, get turn() { return turn; }, get openFront() { return pane ? open => { pane.visible = !open; } : undefined; }, release() { steps.return(); maps.forEach(t => t.dispose()); } };
  }
  // How high the things on each blocked patch of floor stand, for the camera: written as its fifth number.
  function tall(s) { let top = s[4] || 0; for (let k = 0; k < occ.length; k += 6) { const x = (occ[k] + occ[k + 3]) / 2, z = (occ[k + 2] + occ[k + 5]) / 2; if (occ[k + 1] < 1.9 && x > s[0] - .1 && x < s[2] + .1 && z > s[1] - .1 && z < s[3] + .1) top = max(top, occ[k + 4]); } s[4] = round(top * 100) / 100; }
  const tops = solid => { blocks.push(...solid); return solid; };
  // Furniture is only noted down here. work() makes it, piece by piece.
  const noted = f => (...a) => { jobs.push([f, a]); };
  const shapes = { box, lathe, cyl, tube, sheet: sheetOf, mesh, print, wheel, glow, glass, wall, front, shadow };
  for (const k in shapes) shapes[k] = noted(shapes[k]);
  return { ...shapes, tops, rnd, finish, W, D, H, low, mirror: R && { axis: R.axis, at: R.at, holes: R.holes } };
}
const GAIN = 2.9, LIGHT = 1.7;   // LIGHT: people stand in stronger lamps than the baked room, whose own colours are taken back by as much
