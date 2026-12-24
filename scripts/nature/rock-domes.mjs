// The granite domes of Seoul's skyline -> public/data/nature/rock-domes.json (drawn by public/nature/rock-domes.js)
//   Input: peaks of data/places/overture-peaks.json (Overture base land class peak = OpenStreetMap contributors, ODbL), the game's own 10 m height
//   tiles and its paths. Each dome is a rounded hull of cutting planes (as weathering leaves granite between its joints), with deep vertical
//   joints and shells of flaked off rock, joined to one skin, cut off 9 m under the game ground and simplified in two levels of detail.
//   Known: the place and the metres of each peak. ESTIMATED from the general look in public photographs (none stored): the planes, joints, shells
//   and pines. Width and place of Insubong (about 260 by 170 m, long side east to west) read off satellite pictures by eye.
//   The game ground is lower than the real tops (Baegundae 812 for 836 m, Jaunbong 710 for 740 m) and the summit things stand on
//   it, so a dome keeps its true height DIFFERENCE to that neighbour (Insubong 25 m under Baegundae), not its true height: drop = metres taken off.
// Run: node scripts/nature/rock-domes.mjs [--check]
import fs from 'node:fs';
import { decodeTerrainTile, decodeChunk } from '../../src/chunk-decode.js';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import { hash } from '../../public/nature/kit.js';
const { hypot, sin, cos, PI, max, min, abs, floor, round } = Math, RAD = PI / 180;
const J = f => JSON.parse(fs.readFileSync(f, 'utf8')), O = J('public/chunks/manifest.json').origin, src = J('data/places/overture-peaks.json');
const bin = f => { const u = fs.readFileSync(f); return u.buffer.slice(u.byteOffset, u.byteOffset + u.length); };

// planes: [direction it looks at (degrees, 0 north, 90 east), slope of the face (90 upright, 0 flat top), metres from the middle].
// p: sharpness of the edges. round: how far the upper edges are worn off (1 not at all). joints: [direction of the crack plane's normal, offset from the middle, half width, depth]. at: offset from the mapped peak
// (the height tiles put the tops up to 40 m off the mapped points; the shift sets the dome on the hump of the game ground).
const GROUPS = [
  { k: 'insubong', step: 2, fine: 5200, far: 1500, pines: 34, domes: [
    { peak: ['인수봉', 37.6602], at: [-28, 13], drop: 20, mid: 700, p: 9, round: .78, planes: [[100, 62, 90], [55, 58, 92], [150, 70, 74], [195, 80, 58], [250, 82, 46], [300, 76, 50], [345, 60, 70], [20, 50, 86], [80, 26, 99]], joints: [[10, -20, 1.6, 5], [14, 12, 1.4, 4], [5, 33, 1.5, 4], [100, 14, 1.7, 6], [96, -20, 1.4, 4], [20, 48, 1.4, 4], [100, 46, 1.4, 4]] },
    { peak: ['인수봉', 37.6602], at: [-2, -28], top: 742, mid: 690, p: 8, round: .8, planes: [[80, 58, 50], [20, 60, 52], [330, 66, 44], [140, 68, 44], [200, 80, 40], [260, 78, 44]], joints: [[330, 6, 1.4, 4]] },
    { peak: ['인수봉', 37.6602], at: [-44, 44], top: 768, mid: 722, p: 8, round: .84, planes: [[180, 80, 22], [240, 80, 20], [300, 78, 24], [110, 78, 24], [30, 70, 30]], joints: [] }] },
  { k: 'dobongsan', step: 2, fine: 6200, far: 2200, pines: 46, domes: [
    { peak: ['도봉산자운봉', 37.6988], at: [42, -12], drop: 14, mid: 700, p: 10, round: .86, planes: [[90, 80, 25], [180, 82, 22], [270, 82, 22], [0, 80, 24], [45, 66, 27], [225, 66, 27], [135, 62, 26]], joints: [[80, 5, 1.2, 5], [350, -5, 1.2, 5]] },
    { peak: ['만장봉', 37.698], at: [24, -28], drop: 16, mid: 636, p: 9, round: .8, planes: [[95, 74, 42], [60, 70, 46], [140, 72, 40], [185, 76, 36], [260, 74, 32], [320, 68, 38], [15, 64, 50]], joints: [[20, -8, 1.5, 6], [15, 14, 1.4, 5], [110, 4, 1.4, 5]] },
    { peak: ['만장봉', 37.698], at: [54, -58], top: 662, mid: 610, p: 9, round: .82, planes: [[95, 76, 30], [30, 70, 32], [330, 72, 30], [180, 78, 28], [260, 78, 28]], joints: [[10, 4, 1.4, 5]] },
    { peak: ['선인봉', 37.6977], at: [30, 14], drop: 20, mid: 574, p: 10, round: .8, planes: [[92, 78, 48], [118, 76, 54], [150, 74, 70], [180, 74, 72], [70, 76, 56], [35, 74, 66], [262, 76, 36], [350, 76, 70]], joints: [[8, -38, 1.6, 6], [4, -16, 1.8, 7], [10, 8, 1.6, 6], [2, 30, 1.6, 6], [6, 50, 1.5, 5]] },
    { peak: ['선인봉', 37.6977], at: [26, 82], top: 644, mid: 566, p: 9, round: .8, planes: [[95, 74, 42], [140, 72, 46], [185, 72, 42], [250, 76, 34], [0, 80, 40], [50, 74, 44]], joints: [[4, -6, 1.6, 6], [96, 6, 1.4, 5]] }] },
  { k: 'inwangsan', step: 1.5, fine: 3400, far: 1000, pines: 24, domes: [
    { peak: ['인왕산', 37.585], at: [47, 36], top: 314, mid: 283, p: 9, round: .97, planes: [[95, 16, 22], [95, 68, 33], [65, 66, 42], [30, 60, 66], [130, 66, 48], [160, 58, 74], [270, 76, 30], [200, 66, 82], [345, 66, 76]], joints: [[2, -52, 1, 3], [2, -34, 1, 3], [4, -18, 1.1, 3.5], [0, -3, 1, 3], [3, 13, 1.1, 3.5], [1, 28, 1, 3], [4, 44, 1, 3], [2, 60, 1, 3]] },
    { peak: ['인왕산', 37.585], at: [66, 140], top: 288, mid: 254, p: 9, round: .97, planes: [[125, 22, 22], [120, 64, 33], [90, 64, 33], [160, 62, 40], [200, 64, 44], [300, 70, 36], [30, 64, 42]], joints: [[40, -22, 1, 3], [40, -8, 1, 3], [36, 8, 1, 3], [38, 22, 1, 3]] }] },
];

const C = new Map(), tile = (a, b) => { const k = a + '_' + b; if (!C.has(k)) { const f = `public/chunks/height_${k}.bin`; C.set(k, fs.existsSync(f) ? decodeTerrainTile(bin(f)) : null); } return C.get(k); };
const H = (x, z) => { const t = tile(floor(x / 1000), floor(z / 1000)); if (!t) return NaN; const u = (x - t.x0) / t.cell, v = (z - t.z0) / t.cell, i = floor(u), j = floor(v), n = t.n, h = t.heights, a = u - i, b = v - j; return (h[j * n + i] * (1 - a) + h[j * n + i + 1] * a) * (1 - b) + (h[(j + 1) * n + i] * (1 - a) + h[(j + 1) * n + i + 1] * a) * b; };
const sm = t => t * t * (3 - 2 * t), vn = (x, y, z, s) => { const i = floor(x), j = floor(y), k = floor(z), a = sm(x - i), b = sm(y - j), c = sm(z - k), h = (p, q, r) => hash(i + p, (j + q) * 7919 + k + r, s), m = (p, q, t) => p + (q - p) * t; return m(m(m(h(0, 0, 0), h(1, 0, 0), a), m(h(0, 1, 0), h(1, 1, 0), a), b), m(m(h(0, 0, 1), h(1, 0, 1), a), m(h(0, 1, 1), h(1, 1, 1), a), b), c); };

function dome(d) {
  const [n, la] = d.peak, r = src.rows.filter(r => r[0] === n && abs(r[1] - la) < .0015)[0]; if (!r) throw new Error('[rock-domes] no peak ' + n);
  const x = (r[2] - O.lon) * O.kx + d.at[0], z = -(r[1] - O.lat) * O.kz + d.at[1], top = d.top ?? r[3] - d.drop, t = top - d.mid, near = (k, s) => d.planes.filter(p => p[1] > 55).map(([a, q, l]) => [a, s, k * (l * sin((s + 90 - q) * RAD) + t * cos(s * RAD))]), P = [...d.planes, ...near(d.round, 42), ...near((1 + d.round) / 2, 20), [0, 0, t]].map(([a, s, l]) => [sin(a * RAD) * sin(s * RAD) / l, cos(s * RAD) / l, -cos(a * RAD) * sin(s * RAD) / l]);
  return { x, z, y: d.mid, top, P, p: d.p, joints: d.joints.map(([a, o, w, h]) => [sin(a * RAD), -cos(a * RAD), o, w, h]) };
}
// metres outside the rock (below 0 inside)
function depth(D, x, y, z) {
  const dx = x - D.x, dy = y - D.y, dz = z - D.z, R = hypot(dx, dy, dz) || 1e-6; let s = 0;
  for (const [a, b, c] of D.P) { const q = a * dx + b * dy + c * dz; if (q > 0) s += q ** D.p; }
  const g = s ** (1 / D.p); let f = g < .02 ? -R : (R - R / g) * .9;
  if (f > 14 || f < -14) return f;
  const w = vn(x / 30, y / 24, z / 30, 5) * 14 - 7;
  for (const [a, c, o, hw, h] of D.joints) { const t = abs(a * dx + c * dz - o - w * .7 - (vn(x / 9, y / 9, z / 9, 8) - .5) * 3) / (hw * 1.6); if (t < 1) f += h * .75 * (1 - t) ** 1.2; }
  return f;
}
function field(DD, x, y, z) {
  let f = 1e9; for (const d of DD) f = min(f, depth(d, x, y, z)); if (abs(f) > 12) return f;
  // shells: sheets of rock 1 to 2 m thick that have come off in places, and a slow swelling of the faces
  const q = vn(x / 26, y / 34, z / 26, 1) + .35 * vn(x / 11, y / 12, z / 11, 2), sh = t => max(0, min(1, (q - t) * 14));
  return f + 1.7 * sh(.5) + 1.5 * sh(.8) + (vn(x / 13, y / 17, z / 13, 3) - .5) * 1.8 + (vn(x / 5, y / 5, z / 5, 4) - .5) * .7;
}
const BURY = 9;
function skin(DD, st) { // surface nets on a grid of st metres
  let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const d of DD) { const r = 125; lo = [min(lo[0], d.x - r), 0, min(lo[2], d.z - r)]; hi = [max(hi[0], d.x + r), max(hi[1], d.top + 6), max(hi[2], d.z + r)]; }
  const nx = floor((hi[0] - lo[0]) / st), nz = floor((hi[2] - lo[2]) / st), G = new Float32Array(nx * nz); let g0 = 1e9; for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { const g = G[k * nx + i] = H(lo[0] + i * st, lo[2] + k * st) - BURY; if (DD.some(d => hypot(lo[0] + i * st - d.x, lo[2] + k * st - d.z) < 115)) g0 = min(g0, g); }
  lo[1] = g0; const ny = floor((hi[1] - lo[1]) / st), F = new Float32Array(nx * ny * nz).fill(9), id = (i, j, k) => (k * ny + j) * nx + i;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const y = lo[1] + j * st; F[id(i, j, k)] = y > G[k * nx + i] - st * 2 ? field(DD, lo[0] + i * st, y, lo[2] + k * st) : 9; }
  const V = [], I = [], at = new Int32Array(nx * ny * nz).fill(-1), c8 = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = id(i, j, k), s = c8.map(c => F[o + c]); let m = 0; for (const v of s) m += v < 0; if (!m || m === 8) continue;
    let p = [0, 0, 0], n = 0; for (const [a, b] of E) if (s[a] < 0 !== s[b] < 0) { const t = s[a] / (s[a] - s[b]); [1, 2, 4].forEach((bit, e) => { p[e] += (a & bit ? 1 : 0) * (1 - t) + (b & bit ? 1 : 0) * t; }); n++; }
    at[o] = V.length; V.push([lo[0] + (i + p[0] / n) * st, lo[1] + (j + p[1] / n) * st, lo[2] + (k + p[2] / n) * st]);
  }
  const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if ([a, b, c, d].every(v => V[v][1] < H(V[v][0], V[v][2]) - BURY + 3)) return; f ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = id(i, j, k), s = F[o] < 0; const X = nx * ny; if (s !== F[o + 1] < 0) quad(at[o - nx - X], at[o - X], at[o], at[o - nx], s); if (s !== F[o + nx] < 0) quad(at[o - 1 - X], at[o - 1], at[o], at[o - X], s); if (s !== F[o + X] < 0) quad(at[o - 1 - nx], at[o - nx], at[o], at[o - 1], s); }
  return { V, I };
}
await MeshoptSimplifier.ready;
const cut = d => { // height of the paths against the rock: none may be covered
  let worst = -1e9; const seen = new Set();
  for (const e of d.DD) for (let tx = floor((e.x - 130) / 500); tx <= floor((e.x + 130) / 500); tx++) for (let tz = floor((e.z - 130) / 500); tz <= floor((e.z + 130) / 500); tz++) {
    const k = tx + '_' + tz, f = `public/chunks/c_${k}.bin`; if (seen.has(k) || !fs.existsSync(f)) continue; seen.add(k);
    for (const { pts: p, w } of decodeChunk(bin(f)).roads) for (let i = 2; i < p.length; i += 2) { const L = hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); for (let s = 0; s <= L; s += 1.5) for (const o of [-w / 2 - .4, w / 2 + .4]) { const t = L ? s / L : 0, x = p[i - 2] + (p[i] - p[i - 2]) * t - (p[i + 1] - p[i - 1]) / (L || 1) * o, z = p[i - 1] + (p[i + 1] - p[i - 1]) * t + (p[i] - p[i - 2]) / (L || 1) * o, g = H(x, z); for (let y = g; y < g + 5; y += 1) if (field(d.DD, x, y, z) < 0) { worst = max(worst, -field(d.DD, x, y, z)); if (process.env.V) console.log(d.k, 'path covered', x | 0, z | 0, 'rock', field(d.DD, x, g, z).toFixed(1)); break; } } }
  }
  if (worst > 0 && !process.env.V) throw new Error(`[rock-domes] ${d.k}: rock covers a path by ${worst.toFixed(1)} m`);
};
const hull = P => { P.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const h = Q => { const o = []; for (const p of Q) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (p[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (p[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(p); } o.pop(); return o; }; return [...h(P), ...h([...P].reverse())]; };

const out = [];
for (const g of GROUPS) {
  const DD = g.domes.map(dome), o = [round(DD[0].x), round(DD[0].y), round(DD[0].z)]; cut({ k: g.k, DD });
  const { V, I } = skin(DD, g.step), n = V.length, P = new Float32Array(n * 3), N = new Float32Array(n * 3), A = new Float32Array(n * 4); let idx = Uint32Array.from(I);
  V.forEach(([x, y, z], i) => {
    P.set([x - o[0], y - o[1], z - o[2]], i * 3); const e = g.step * .8, nn = [field(DD, x + e, y, z) - field(DD, x - e, y, z), field(DD, x, y + e, z) - field(DD, x, y - e, z), field(DD, x, y, z + e) - field(DD, x, y, z - e)], l = hypot(...nn) || 1; nn.forEach((v, j) => { N[i * 3 + j] = v / l; A[i * 4 + j] = v / l; });
    let ao = 0; for (const s of [2, 5, 11]) ao += max(0, min(1, (s - field(DD, x + nn[0] / l * s, y + nn[1] / l * s, z + nn[2] / l * s)) / s)); A[i * 4 + 3] = 1 - ao / 3 * .75;
  });
  const lod = tris => { const [q, err] = MeshoptSimplifier.simplifyWithAttributes(idx, P, 3, A, 4, [.35, .35, .35, .5], null, tris * 3, 1, ['Prune']); const m = new Map(), T = []; for (const v of q) { if (!m.has(v)) m.set(v, m.size); T.push(m.get(v)); } const L = [...m.keys()], u = new Int16Array(L.length * 3), r = new Int8Array(L.length * 4); L.forEach((v, i) => { for (let j = 0; j < 3; j++) { u[i * 3 + j] = round(P[v * 3 + j] * 50); r[i * 4 + j] = round(N[v * 3 + j] * 127); } r[i * 4 + 3] = round(A[v * 4 + 3] * 127); }); console.log(g.k, 'faces', q.length / 3, 'points', L.length, 'error', (err * 100).toFixed(2) + ' %'); const b = a => Buffer.from(a.buffer).toString('base64'); return { n: L.length, p: b(u), a: b(r), i: b(Uint16Array.from(T)) }; };
  const fine = lod(g.fine), far = lod(g.far);
  // pines root on ledges and in joints: flat spots of a face with rock above them, and the shoulders
  const pines = []; for (let q = 0; q < 6000 && pines.length < g.pines; q++) { const i = floor(hash(q, 5, 11) * n), [x, y, z] = V[i], h = y - H(x, z); if (N[i * 3 + 1] < .45 || h < 2 || A[i * 4 + 3] > .93 + .06 * hash(q, 2) || pines.some(p => hypot(p[0] - x, p[1] - y, p[2] - z) < 4 + 7 * hash(q, 3))) continue; pines.push([+x.toFixed(1), +(y - .7).toFixed(1), +z.toFixed(1), +(3.2 + 4.6 * hash(q, 7) ** 2).toFixed(1)]); }
  // what stops a walker: outlines of the rock, one on the other, that can be stood on (someone who comes down from the sky)
  const solid = []; for (const d of DD) { let last = null; for (let y = d.top + 1; y > d.y - 130; y -= 1) { const Q = []; for (let a = 0; a < 20; a++) { const t = a / 20 * 2 * PI; let r = 0; for (; r < 125 && depth(d, d.x + sin(t) * (r + 1), y, d.z + cos(t) * (r + 1)) < 0; r++); if (r) Q.push([round((d.x + sin(t) * r) * 10) / 10, round((d.z + cos(t) * r) * 10) / 10]); } if (Q.length < 8) continue; const w = Q.reduce((s, p) => s + hypot(p[0] - d.x, p[1] - d.z), 0) / Q.length; if (!Q.some(p => H(...p) < y + 3)) break; if (last && w - last < 2.5 && (y - d.y) % 25) continue; last = w; solid.push([round(y * 10) / 10, hull(Q).flat()]); } }
  out.push({ k: g.k, o, r: round(max(...V.map(v => hypot(v[0] - o[0], v[2] - o[2])))), fine, far, pines, solid });
  console.log(g.k, 'grid faces', I.length / 3, 'pines', pines.length, 'solids', solid.length, 'tops', DD.map(d => d.top + ' on ' + H(d.x, d.z).toFixed(0)).join(', '));
}
const text = JSON.stringify({ source: `Peaks: Overture Maps base land class peak ${src.release} (OpenStreetMap contributors, ODbL 1.0). Shapes are estimates`, note: 'o: middle x, y, z. fine, far: points (Int16, 2 cm), a (Int8 normal and shade), i (Uint16). pines: x, y, z, height. solid: top, outline', groups: out });
const file = 'public/data/nature/rock-domes.json';
if (process.argv.includes('--check')) { if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) { console.error('rock-domes.json is stale: run node scripts/nature/rock-domes.mjs'); process.exit(1); } } else fs.writeFileSync(file, text);
console.log('rock-domes.json', text.length, 'B;', out.length, 'groups');
