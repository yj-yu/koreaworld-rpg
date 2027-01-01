// Gangwon provincial office of the Joseon dynasty, Wonju. Plan measured on satellite pictures, bays and finishes from photographs; heights estimated.
// Origin is the centre of Seonhwadang, front +Z.
import { Kit, C, hall, roof, podium } from './regional-landmarks/gangwon/wonju-hanok.mjs';
import { RED, OCH, shed, rail, wall } from './regional-landmarks/gangwon/wonju-light.mjs';

const k = new Kit({ seed: 1395, emissive: [0.72, 0.5, 0.24] });
const GRN = C.green, LAT = '#8ea389', E = Math.PI / 2;
const letters = (f, xs, y, z, col, s = 1) => { for (const [i, x] of xs.entries()) for (const [dx, dy, w, h] of [[-0.17, 0.02 + i * 0.03, 0.34, 0.06], [-0.13, 0.2, 0.28, 0.05], [-0.18, 0.37 - i * 0.02, 0.36, 0.05], [-0.03, 0, 0.06, 0.46]]) f.poly([[x + dx * s, y + dy * s, z], [x + (dx + w) * s, y + dy * s, z], [x + (dx + w) * s, y + (dy + h) * s, z], [x + dx * s, y + (dy + h) * s, z]], col); };

// Seonhwadang, 7 x 4 bays: open front veranda, pale lattice doors all round, three flights of steps
hall(k, { bx: [2.6, 2.9, 2.9, 3.1, 2.9, 2.9, 2.6], bz: [2.1, 3, 3, 2.1], base: 0.8, colH: 3.35, over: 1.65, rise: 4.0, lod: 2, bracket: 'ik', painted: true, r: 0.2, sides: 4, rows: 2, pitch: 1.35, rafters: 1.5, lift: 0.55, porch: true,
  colCol: RED, beamCol: GRN, wood: LAT, panel: '#a5574a', faces: { s: ['door', 'door', 'open', 'open', 'open', 'door', 'door'], n: 'wall', e: ['wall', 'wall', 'door', 'door'], w: ['door', 'door', 'wall', 'wall'] },
  glow: ['s1', 's5'], steps: [{ side: 's', at: 0, w: 2.8, rise: 0.27 }, { side: 's', at: -6, w: 2.2, rise: 0.27 }, { side: 's', at: 6, w: 2.2, rise: 0.27 }] });
{ // boarded floor, dark rear wall of the hall, stone column bases on the veranda, name board
  const f = k.at(0, 0, 0, 0.8);
  f.box(-9.8, 9.8, 0.1, 0.5, 2.95, 4.95, C.board, { skip: 'bn', low: 0.55 }); f.box(-4.5, 4.5, 0.02, 0.5, -2, 2.95, C.timber, { skip: 'bnew' });
  f.box(-4.5, 4.5, 0.5, 3.2, -2.1, -2, C.redDark, { skip: 'bnewt' });
  f.box(-1.1, 1.1, 3.2, 3.95, 5.24, 5.34, '#1c1d1f', { skip: 'n' }); letters(f, [-0.65, 0, 0.65], 3.35, 5.35, '#d8c48a');
}

// Cheongundang wing touching the east end of the hall, L plan
{
  const m = k.at(21, -2); shed(m, 7, 2.7, 2.6, { kind: 'paljak', rise: 2.0, base: 0.55, over: 1, pitch: 1.6 });
  for (const n of [0]) { const g = m.at(0, 0, n * Math.PI); for (let i = -1; i < 2; i++) g.box(i * 3.5 - 0.13, i * 3.5 + 0.13, 0.55, 3.2, 2.6, 2.83, RED, { skip: 'bnt' }); for (let i = 0; i < 4; i++) { const a = -5.25 + i * 3.5, lit = !n && i === 1; if (n && i % 3 === 0) continue; g.box(a - 1.25, a + 1.25, n ? 1.5 : 0.75, 2.75, 2.7, 2.75, lit ? '#e8c88a' : LAT, { skip: 'nbew', bucket: lit ? 2 : 0 }); for (const x of [-0.42, 0.42]) g.box(a + x - 0.04, a + x + 0.04, n ? 1.5 : 0.75, 2.75, 2.75, 2.79, RED, { skip: 'nbtew' }); g.box(a - 1.25, a + 1.25, 1.45, 1.52, 2.75, 2.79, RED, { skip: 'nbew' }); } }
  const f = k.at(16.4, 4.8); shed(f, 2, 2.8, 2.5, { kind: 'paljak', rise: 1.6, base: 0.55, over: 1 }); f.box(1.99, 2.05, 0.7, 2.6, -1.7, 0.2, '#e8c88a', { skip: 'wb', bucket: 2 }); f.box(1.99, 2.04, 0.7, 2.6, 0.5, 2.3, LAT, { skip: 'wb' }); f.box(-1.5, 1.5, 1.2, 2.5, 2.79, 2.84, LAT, { skip: 'nb' });
}

// Pojeongnu, two storeys, 3 x 2 bays on tall stone feet, facing the street
{
  const f = k.at(51.1, 46.5, E, 1.15), bx = [3.0, 3.3, 3.0], bz = [2.5, 2.5], X = 4.65, F = 3.3, y = F + 0.22;
  podium(f, X + 0.9, 3.4, 0.2, { steps: [], plain: true });
  for (const x of [-X, -1.65, 1.65, X]) for (const z of [-2.5, 0, 2.5]) { f.cyl(x, z, 0.2, 1.35, 0.42, 0.36, 4, C.stoneHi, { low: 0.75, cap: true }); f.cyl(x, z, 1.35, F, 0.27, 0.25, z ? 4 : 3, RED, { low: 0.85 }); }
  for (const z of [-2.5, 0, 2.5]) f.beam([-X - 0.5, F - 0.2, z], [X + 0.5, F - 0.2, z], 0.28, 0.36, RED, { ends: 'both', endCol: C.ochre });
  f.box(-X - 0.8, X + 0.8, F + 0.02, y, -3.3, 3.3, RED, { skip: '' });
  for (let i = 0; i < 4; i++) f.beam([-X + i * X * 2 / 3, F - 0.08, -3.28], [-X + i * X * 2 / 3, F - 0.08, 3.28], 0.16, 0.16, C.red, { ends: 'both', top: false });
  for (const [a, c] of [[[-X - 0.7, y, 3.18], [X + 0.7, y, 3.18]], [[X + 0.7, y, 3.18], [X + 0.7, y, -3.18]], [[X + 0.7, y, -3.18], [-X + 0.7, y, -3.18]], [[-X - 0.7, y, -3.18], [-X - 0.7, y, 3.18]]]) rail(f, a, c, 0.95, RED);
  hall(f.at(0, 0, 0, y), { bx, bz, base: 0, colH: 2.65, over: 1.7, rise: 2.6, lod: 2, bracket: 'ik', painted: true, lift: 0.6, pitch: 1.15, rows: 2, rafters: 1.2, sides: 4, colCol: RED, beamCol: GRN, faces: { s: 'open', n: 'open', e: 'open', w: 'open' } });
  f.box(-1.25, 1.25, y + 1.95, y + 2.75, 2.74, 2.86, '#dfe3da'); letters(f, [-0.75, 0, 0.75], y + 2.08, 2.87, '#24324a', 1.15);
  for (const x of [-3.15, 0, 3.15]) if (x) f.box(x - 1.3, x + 1.3, 0.25, 2.7, -0.05, 0.05, RED, { skip: 'b' }); else for (const e of [1, -1]) f.box(e * 1.28 - 0.05, e * 1.28 + 0.05, 0.25, 2.6, -1.3, 0, C.redDark, { skip: 'b' });
  for (const x of [-3.15, 3.15]) { // three lobed roundels on the closed leaves
    for (const [j, h] of ['#a8332a', '#2b5794', '#d9a92f'].entries()) { const p = [[x, 1.5, 0.12]]; for (let i = 0; i <= 3; i++) { const a = (j + i / 3) * 2.0944; p.push([x + Math.cos(a) * 0.62, 1.5 + Math.sin(a) * 0.62, 0.12]); } f.poly(p, h); }
  }
  for (let i = 0; i < 8; i++) f.box(-X - 0.4, -X + 0.7, 0.2 + i * 0.4, 0.28 + i * 0.4, -3.35 - (8 - i) * 0.34, -3 - (8 - i) * 0.34, C.board, { skip: 'bew' }); for (const x of [-X - 0.45, -X + 0.75]) f.beam([x, 0.2, -6.3], [x, 3.4, -3.3], 0.1, 0.3, RED, { ends: '' });
}

// Jungsammun turned to the street, Naesammun turned to the hall: three open bays between closed end rooms
const gate = (x, z, r, ends, w, d, g, rooms) => {
  const f = k.at(x, z, r, g), h = 3.0, a = 1.5 * w, W = a + ends;
  shed(f, W, d / 2, h, { base: 0.22, over: 1.05, overEnd: 0.55, rise: 1.7, pitch: 1.5, rafters: 2.2, open: true, ends: !rooms });
  if (rooms) for (const x of [-W, W]) f.box(x - 0.06, x + 0.06, 0.22, h + 0.1, -d / 2, d / 2, C.stone, { skip: 'btns' });
  for (const x of [-a, -w / 2, w / 2, a]) for (const z of [-d / 2, d / 2]) f.box(x - 0.16, x + 0.16, 0.22, h + 0.1, z - 0.16, z + 0.16, RED, { skip: 'bt' });
  for (const s of [1, -1]) {
    if (rooms) for (const n of [0, 1]) { const q = f.at(s * (a + ends / 2), n ? -d / 2 + 0.05 : d / 2 - 0.05, n ? Math.PI : 0); q.box(-ends / 2, ends / 2, 0.22, 1.75, -0.1, 0, C.stone, { skip: 'newb' }); for (let i = 1; i < 5; i++) q.box(-ends / 2 + 0.1, ends / 2 - 0.1, 0.22 + i * 0.3 - 0.015, 0.22 + i * 0.3 + 0.015, 0, 0.012, C.mortar, { skip: 'newtb' }); q.box(-ends / 2, ends / 2, 1.75, h + 0.1, -0.1, -0.02, OCH, { skip: 'newb' }); q.box(-0.6, 0.6, 1.95, 2.8, -0.02, 0.03, GRN, { skip: 'n' }); }
    else f.box(Math.min(s * a, s * W), Math.max(s * a, s * W), 0.22, h + 0.1, -0.06, 0.06, OCH);
    f.box(s * a - 0.1, s * a + 0.1, 0.22, h, -d / 2, d / 2, rooms ? OCH : RED);
  }
  for (const i of [-1, 0, 1]) if (i && !rooms) f.box(i * w - w / 2, i * w + w / 2, 0.25, h - 0.15, -0.05, 0.05, C.redDark); else if (!i || rooms) for (const e of [1, -1]) f.box(i * w + e * w * 0.44 - 0.04, i * w + e * w * 0.44 + 0.04, 0.25, h - 0.4, -w * 0.42, 0, RED);
  f.box(-0.75, 0.75, h - 0.1, h + 0.35, d / 2 + 0.18, d / 2 + 0.26, '#26272a'); letters(f, [-0.45, 0, 0.45], h - 0.07, d / 2 + 0.27, '#d8c48a', 0.8);
};
gate(21, 46, E, 1.0, 3.0, 3.6, 0, false); gate(-2.9, 35.8, 0, 2.0, 2.1, 3.6, 0, true);

// east and west ranges: stone panelled backs, ochre plaster, green windows
const range = (x, z, ry, n, w, d) => {
  const f = k.at(x, z, ry), X = n * w / 2;
  shed(f, X, d / 2, 2.65, { rise: 1.7, pitch: 2.1 }); for (const z of [d / 2]) for (let i = 1; i < n; i++) f.box(-X + i * w - 0.13, -X + i * w + 0.13, 0.4, 3.05, z - 0.13, z + 0.13, RED, { skip: 'bt' + (z > 0 ? 'n' : 's') });
  for (const s of [0, 1]) { const g = f.at(0, 0, s * Math.PI); for (let i = 0; i < n; i++) { const a = -X + i * w, b = a + w, q = (p, r, y0, y1, z, c, u = 0) => g.poly([[p, y0, z], [r, y0, z], [r, y1, z], [p, y1, z]], c, u), door = i % 4 === 2;
    if (door) { q(a, b, 0.42, 3.05, d / 2 + 0.02, RED); q(a + 0.5, b - 0.5, 0.42, 2.7, d / 2 + 0.04, C.redDark); continue; }
    q(a, b, 0.4, 1.6, d / 2 + 0.02, k.v(C.stoneHi, 0.05)); q(a, b, 0.98, 1.02, d / 2 + 0.035, C.stoneDark);
    q(a, b, 1.6, 3.05, d / 2 + 0.02, k.v(OCH, 0.05)); q(a + 0.55, b - 0.55, 1.75, 2.85, d / 2 + 0.035, RED); q(a + 0.65, b - 0.65, 1.85, 2.75, d / 2 + 0.05, i % 3 === 1 ? '#e8c88a' : '#3f6d58', i % 3 === 1 ? 2 : 0); } }
};
range(36.1, 18.8, -E, 6, 4.67, 4.6); range(-28.6, 15.4, E, 5, 4.2, 5.0);

// rear garden: lotus pond, three islands
{
  const Y = 1.3, P = [[-20.4, -63], [11.3, -62.8], [11.8, -53], [13.7, -46.5], [10.1, -41], [7, -37.5], [14.4, -33], [13.3, -20.9], [3, -24.5], [-5, -21.8], [-10.7, -22.4], [-19.4, -21.1], [-19.3, -35.9], [-20.4, -38.3], [-17.6, -42.5], [-20.6, -47.2]], n = P.length;
  const cx = -4, cz = -42, out = (p, d) => { const x = p[0] - cx, z = p[1] - cz, l = Math.hypot(x, z); return [p[0] + x / l * d, p[1] + z / l * d]; };
  // water in two parts so that every fan stays inside the outline
  const w = (q, f) => k.poly(q.map(([x, z]) => [x, Y, z]), q.map((_, i) => [0.03 + 0.02 * (i % 3), 0.075 + 0.02 * (i % 2), 0.06 + 0.01 * (i % 3)]).map(c => c.map(v => v * f)));
  w([[-19.3, -37.5], [-20.4, -38.3], [-17.6, -42.5], [-20.6, -47.2], [-20.4, -63], [11.3, -62.8], [11.8, -53], [13.7, -46.5], [10.1, -41], [7, -37.5]], 1); w([[14.4, -33], [13.3, -20.9], [3, -24.5], [-5, -21.8], [-10.7, -22.4], [-19.4, -21.1], [-19.3, -37.5], [7, -37.5]], 1.1);
  for (let i = 0; i < n; i++) {
    const a = P[i], b = P[(i + 1) % n], a1 = out(a, 0.45), b1 = out(b, 0.45), low = Math.max(a[1], b[1]) > -34 ? -0.35 : 0.3, a2 = out(a, low < 0 ? 5 : 2.6), b2 = out(b, low < 0 ? 5 : 2.6), L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(L / 6)), at = (p, q, t, y) => [p[0] + (q[0] - p[0]) * t, y, p[1] + (q[1] - p[1]) * t];
    for (let j = 0; j < m; j++) { const s = j / m, t = (j + 1) / m - 0.01, c = k.v(C.stoneHi, 0.16), d = c.map(v => v * 0.6); k.poly([at(a, b, s, Y + 0.3), at(a, b, t, Y + 0.3), at(a1, b1, t, Y + 0.3), at(a1, b1, s, Y + 0.3)], c); k.poly([at(a, b, s, Y - 0.2), at(a, b, t, Y - 0.2), at(a, b, t, Y + 0.3), at(a, b, s, Y + 0.3)], [d, d, c, c]); }
    k.poly([at(a1, b1, 0, Y + 0.3), at(a1, b1, 1, Y + 0.3), at(a2, b2, 1, low), at(a2, b2, 0, low)], k.v('#a9977a', 0.06));
  }
  // lotus leaves in drifts, a few blossoms
  for (const [x, z, a, b] of [[-15.4, -31, 3.2, 5.6], [-14, -25.2, 4.4, 2.6], [8, -28.4, 4, 3], [-15.5, -57.5, 4, 4.6], [8, -50, 2.8, 6]]) { const q = [], c = []; for (let i = 0; i < 9; i++) { const t = -i * 0.698, u = 0.8 + 0.3 * k.rng(); q.push([x + Math.sin(t) * a * u, Y + 0.05, z + Math.cos(t) * b * u]); c.push(k.v(i % 2 ? '#3f6b33' : '#6d9a4e', 0.15)); } k.poly(q.reverse(), c); }
  for (let i = 0; i < 28; i++) { const g = [[-15, -32], [-14, -26], [8, -28], [-15, -58], [8, -50], [-14, -53]][i % 6], a = k.rng() * 6.3, r = Math.sqrt(k.rng()) * 4.6, x = g[0] + Math.cos(a) * r, z = g[1] + Math.sin(a) * r * 0.85, s = 0.32 + k.rng() * 0.32, y = Y + 0.08 + k.rng() * 0.4, t = (k.rng() - 0.5) * 0.3, q = []; for (let j = 0; j < 5; j++) q.push([x + Math.sin(-j * 1.257) * s, y + Math.sin(j * 1.257) * t, z + Math.cos(-j * 1.257) * s]); k.poly(q.reverse(), k.v(i % 9 ? '#5b8a45' : '#e3b6bd', 0.2)); }
  const isle = (x, z, X, Z) => { const f = k.at(x, z, 0, Y); f.box(-X, X, -1, 0.22, -Z, Z, C.stone, { low: 0.7, skip: 'bt' }); f.box(-X - 0.08, X + 0.08, 0.22, 0.4, -Z - 0.08, Z + 0.08, C.stoneHi); return f.at(0, 0, 0, 0.4); };
  const pav = (f, bx, bz, o) => { const X = bx.reduce((a, b) => a + b) / 2, Z = bz.reduce((a, b) => a + b) / 2; for (const x of [-X, X]) for (const z of [-Z, Z]) f.box(x - 0.22, x + 0.22, 0, 0.6, z - 0.22, z + 0.22, C.stoneHi, { skip: 'tb' });
    f.box(-X - 0.6, X + 0.6, 0.55, 0.75, -Z - 0.6, Z + 0.6, RED, { skip: '' }); const y = 0.75, a = X + 0.5, c = Z + 0.5; for (const [p, q] of [[[-a, y, c], [-1, y, c]], [[1, y, c], [a, y, c]], [[a, y, c], [a, y, -c]], [[a, y, -c], [-a, y, -c]], [[-a, y, -c], [-a, y, c]]]) rail(f, p, q, 0.6, RED);
    for (let i = 0, x = -X; i < bx.length - 1; i++) { x += bx[i]; for (const z of [-Z, Z]) f.box(x - 0.14, x + 0.14, y, y + 2.8, z - 0.14, z + 0.14, RED, { skip: 'bt' }); } for (const x of [-X, X]) { f.box(x - 0.14, x + 0.14, y, y + 2.8, -0.14, 0.14, RED, { skip: 'bt' }); f.beam([x, y + 2.7, -Z], [x, y + 2.7, Z], 0.3, 0.34, GRN, { ends: '' }); }
    const g = f.at(0, 0, 0, y); for (const x of [-X, X]) for (const z of [-Z, Z]) g.box(x - 0.14, x + 0.14, 0, 2.8, z - 0.14, z + 0.14, RED, { skip: 'bt' }); for (const z of [-Z, Z]) g.beam([-X - 0.4, 2.7, z], [X + 0.4, 2.7, z], 0.3, 0.34, GRN, { ends: 'both', endCol: C.ochre });
    roof(g, { lod: 2, EX: X + 1.4, EZ: Z + 1.4, eave: 3.05, rise: o.rise, split: o.split ?? 0.42, pitch: 1.15, rows: 1, rafters: 1.1, plate: 2.8, wallX: X, wallZ: Z, lift: 0.5, tip: C.greenHi }); };
  // Gwanpunggak with its closed middle room, Bongnaegak, thatched Chaeyago on the round islet
  const g = isle(-3.8, -34, 7.2, 5.6); pav(g, [2.3, 2.8, 2.3], [4.4], { rise: 2.9 });
  g.box(-1.3, 1.3, 0.75, 3.35, -1.2, 1.2, '#2f5a45', { skip: 'bt' }); for (const s of [1, -1]) for (let i = 0; i < 3; i++) g.box(-1.2 + i * 0.82, -0.44 + i * 0.82, 0.95, 3.1, Math.min(s * 1.2, s * 1.25), Math.max(s * 1.2, s * 1.25), LAT, { skip: s > 0 ? 'nb' : 'sb' });
  pav(isle(2.5, -57, 4.8, 4.8), [2.4, 2.4], [4.8], { rise: 2.4, split: 0.6 });
  { const f = k.at(-9.1, -47.5, 0, Y); f.cyl(0, 0, -1, 0.45, 3.1, 3, 10, C.stone, { cap: true, low: 0.7 }); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; f.cyl(Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0.45, 2.75, 0.09, 0.08, 4, C.timber); } f.cyl(0, 0, 2.5, 3.0, 2.4, 2.15, 10, '#8d7a55', { low: 0.7 }); f.cyl(0, 0, 3.0, 4.2, 2.15, 0.25, 10, '#a08c63', { cap: true }); f.cyl(0, 0, 0.45, 0.85, 1.2, 1.2, 6, C.timber, { cap: true }); }
  // red timber bridges
  const bridge = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), f = k.at(x0, z0, Math.atan2(-(z1 - z0), x1 - x0), Y + 0.32), N = 3, y = t => 0.75 * Math.sin(t * Math.PI); for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N; f.beam([a * L, y(a), 0], [b * L, y(b), 0], 1.5, 0.16, C.board, { ends: '' }); for (const s of [-0.72, 0.72]) { f.beam([a * L, y(a) + 0.85, s], [b * L, y(b) + 0.85, s], 0.09, 0.09, RED, { ends: '' }); f.poly([[a * L, y(a) + 0.35, s], [b * L, y(b) + 0.35, s], [b * L, y(b) + 0.43, s], [a * L, y(a) + 0.43, s]], RED); f.box(a * L - 0.06, a * L + 0.06, y(a), y(a) + 0.95, s - 0.06, s + 0.06, RED, { skip: 'b' }); } } };
  bridge(3.4, -33.6, 11.8, -34.6);
}
// back gate in the garden wall
{ const f = k.at(-0.9, -14.5); shed(f, 1.7, 1.3, 2.7, { base: 0.2, open: true, rise: 1.3, pitch: 1.5 }); for (const e of [1, -1]) f.box(e * 1.45 - 0.05, e * 1.45 + 0.05, 0.22, 2.5, -1.5, 0, C.redDark, { skip: 'b' }); }

// old zelkova by the garden wall
{
  const f = k.at(5.6, -18, 0, 0), B = '#5d5044'; f.cyl(0, 0, -0.5, 1, 1.25, 0.75, 7, B, { low: 0.7 }); f.cyl(0, 0, 1, 3.4, 0.75, 0.6, 5, B);
  for (const [x, y, z, r] of [[-3.2, 7.3, -1, 2.7], [2.9, 7.6, 1, 2.8], [0.3, 9.2, 0.4, 2.9], [-0.7, 6.9, 2.9, 2.3]]) {
    f.beam([0, 3.2, 0], [x * 0.7, y - 1.2, z * 0.7 + 0.01], 0.3, 0.3, B, { ends: '', top: false });
    const lv = [[-0.75, 0.62], [-0.05, 1], [0.6, 0.78]].map(([v, u], j) => Array.from({ length: 5 }, (_, i) => { const a = i * 1.2566 + j * 0.45, q = r * u * (0.82 + 0.36 * k.rng()); return [x + Math.sin(a) * q, y + v * r * 0.8, z + Math.cos(a) * q]; })), top = [x, y + r * 0.85, z], bot = [x, y - r * 0.6, z];
    for (let i = 0; i < 5; i++) { const m = (i + 1) % 5, c = t => k.v(t, 0.16); f.poly([lv[0][m], lv[0][i], bot], c('#2f4a26')); for (const j of [0, 1]) f.poly([lv[j][i], lv[j][m], lv[j + 1][m], lv[j + 1][i]], c(j ? '#5a7f3c' : '#456a33')); f.poly([lv[2][i], lv[2][m], top], c('#6b9146')); }
  }
}

// paved ways between the gates and the hall
const way = (x0, z0, x1, z1, g0 = 0, g1 = 0) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 4), f = k.at(x0, z0, Math.atan2(-(z1 - z0), x1 - x0)); for (let i = 0; i < n; i++) f.box(L * i / n, L * (i + 1) / n - 0.05, -0.3, 0.07 + g0 + (g1 - g0) * i / n, -1.1, 1.1, C.stone, { skip: 'bnew', amt: 0.16 }); };
way(-1, 8, -2.7, 33.2); way(-2.9, 38.6, -2.9, 47); way(-1.8, 46.6, 18.6, 46.3); way(23.4, 46.3, 46.5, 46.5, 0, 1.1);

// yard walls with openings at the gates
const W = p => wall(k, p);
W([[-34.6, 36.2, 0.4], [-8, 36.1, 0]]); W([[2.3, 36.1, 0], [21, 36.2, 0], [36.5, 36.6, 0.1]]); W([[21, 36.2], [21, 39.8]]); W([[21, 52.4, 0], [21, 57.5, 0.2]]);
W([[-39.3, -14.7, 0.1], [-2.6, -14.5]]); W([[0.8, -14.5], [27.4, -14.5, 0]]);
W([[52, 54.5, 1.4], [51, 55.8, 1.4], [21, 57.5, 0.2], [-10.1, 60, 0.1], [-35.8, 48, 0.7], [-40, -6.8, 0], [-40.3, -14.7, 0.1], [-41.6, -65, 1.8], [-39, -69.6, 1.8], [7.8, -71.8, 1.5], [13.4, -67.3, 1.3], [17.2, -52, 1], [27.3, -16.8, 0.2], [37.6, 3.6, 0]]); W([[38.4, 34, 0.1], [38.8, 38, 0.2], [51.5, 39.4, 1]]);
await k.save('wonju-gangwon-gamyeong');
