// Shared by the scripts that bake bare rock (rock-domes.mjs, maisan.mjs): one skin round a field of distances, its light, two levels of detail.
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import { hash } from '../../public/nature/kit.js';
const { hypot, max, min, floor, round } = Math;
export const BURY = 9; // metres the skin goes on under the ground
/** Surface nets: field(x, y, z) metres outside the rock, box [x0, z0, x1, z1, highest y], step, H(x, z) height of the ground, near(x, z) where its lowest point counts, bury: metres it goes on under the ground */
export function skin(field, box, st, H, near = () => true, bury = BURY) {
  const lo = [box[0], 0, box[1]], hi = [box[2], box[4], box[3]];
  const nx = floor((hi[0] - lo[0]) / st), nz = floor((hi[2] - lo[2]) / st), G = new Float32Array(nx * nz); let g0 = 1e9; for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { const g = G[k * nx + i] = H(lo[0] + i * st, lo[2] + k * st) - bury; if (near(lo[0] + i * st, lo[2] + k * st)) g0 = min(g0, g); }
  lo[1] = g0; const ny = floor((hi[1] - lo[1]) / st), F = new Float32Array(nx * ny * nz).fill(9), id = (i, j, k) => (k * ny + j) * nx + i;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const y = lo[1] + j * st; F[id(i, j, k)] = y > G[k * nx + i] - st * 2 ? field(lo[0] + i * st, y, lo[2] + k * st) : 9; }
  const V = [], I = [], at = new Int32Array(nx * ny * nz).fill(-1), c8 = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = id(i, j, k), s = c8.map(c => F[o + c]); let m = 0; for (const v of s) m += v < 0; if (!m || m === 8) continue;
    let p = [0, 0, 0], n = 0; for (const [a, b] of E) if (s[a] < 0 !== s[b] < 0) { const t = s[a] / (s[a] - s[b]); [1, 2, 4].forEach((bit, e) => { p[e] += (a & bit ? 1 : 0) * (1 - t) + (b & bit ? 1 : 0) * t; }); n++; }
    at[o] = V.length; V.push([lo[0] + (i + p[0] / n) * st, lo[1] + (j + p[1] / n) * st, lo[2] + (k + p[2] / n) * st]);
  }
  const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if ([a, b, c, d].every(v => V[v][1] < H(V[v][0], V[v][2]) - bury + 3)) return; f ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = id(i, j, k), s = F[o] < 0; const X = nx * ny; if (s !== F[o + 1] < 0) quad(at[o - nx - X], at[o - X], at[o], at[o - nx], s); if (s !== F[o + nx] < 0) quad(at[o - 1 - X], at[o - 1], at[o], at[o - X], s); if (s !== F[o + X] < 0) quad(at[o - 1 - nx], at[o - nx], at[o], at[o - 1], s); }
  return { V, I };
}
await MeshoptSimplifier.ready;
/** Points, normals and shade of a skin round the middle o, with wood(x, z, y, how level) also where green hides it (0 to 1) and dye(x, y, z) for another stone; lod() gives a level of detail with so many triangles, those where first(x, z) holds in front (wall: how many indices) */
export function levels({ V, I }, field, o, step, name, wood, dye) {
  const n = V.length, P = new Float32Array(n * 3), N = new Float32Array(n * 3), A = new Float32Array(n * 4), idx = Uint32Array.from(I);
  V.forEach(([x, y, z], i) => {
    P.set([x - o[0], y - o[1], z - o[2]], i * 3); const e = step * .8, nn = [field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)], l = hypot(...nn) || 1; nn.forEach((v, j) => { N[i * 3 + j] = v / l; A[i * 4 + j] = v / l; });
    let ao = 0; for (const s of [2, 5, 11]) ao += max(0, min(1, (s - field(x + nn[0] / l * s, y + nn[1] / l * s, z + nn[2] / l * s)) / s)); A[i * 4 + 3] = 1 - ao / 3 * .75;
  });
  return { N, A, lod: (tris, first) => { let [q, err] = MeshoptSimplifier.simplifyWithAttributes(idx, P, 3, A, 4, [.35, .35, .35, .5], null, tris * 3, 1, ['Prune']), wall; if (first) { const a = [], b = []; for (let i = 0; i < q.length; i += 3) { const c = [0, 1, 2].map(k => V[q[i + k]]); (first((c[0][0] + c[1][0] + c[2][0]) / 3, (c[0][2] + c[1][2] + c[2][2]) / 3) ? a : b).push(q[i], q[i + 1], q[i + 2]); } wall = a.length; q = [...a, ...b]; } const m = new Map(), T = []; for (const v of q) { if (!m.has(v)) m.set(v, m.size); T.push(m.get(v)); } const L = [...m.keys()], u = new Int16Array(L.length * 3), r = new Int8Array(L.length * 4); L.forEach((v, i) => { for (let j = 0; j < 3; j++) { u[i * 3 + j] = round(P[v * 3 + j] * 50); r[i * 4 + j] = round(N[v * 3 + j] * 127); } r[i * 4 + 3] = round(A[v * 4 + 3] * 127); }); console.log(name, 'faces', q.length / 3, 'points', L.length, 'error', (err * 100).toFixed(2) + ' %'); const b = a => Buffer.from(a.buffer).toString('base64'); return { n: L.length, p: b(u), a: b(r), i: b(Uint16Array.from(T)), ...first && { wall }, ...wood && { w: b(Uint8Array.from(L, v => round(255 * wood(V[v][0], V[v][2], V[v][1], N[v * 3 + 1])))) }, ...dye && { d: b(Uint8Array.from(L, v => round(255 * dye(...V[v])))) } }; } };
}
/** Convex outline of points */
export const hull = P => { P.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const h = Q => { const o = []; for (const p of Q) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (p[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (p[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(p); } o.pop(); return o; }; return [...h(P), ...h([...P].reverse())]; };
const sm = t => t * t * (3 - 2 * t);
/** Smooth noise in space, 0 to 1 */
export const vn = (x, y, z, s) => { const i = floor(x), j = floor(y), k = floor(z), a = sm(x - i), b = sm(y - j), c = sm(z - k), h = (p, q, r) => hash(i + p, (j + q) * 7919 + k + r, s), m = (p, q, t) => p + (q - p) * t; return m(m(m(h(0, 0, 0), h(1, 0, 0), a), m(h(0, 1, 0), h(1, 1, 0), a), b), m(m(h(0, 0, 1), h(1, 0, 1), a), m(h(0, 1, 1), h(1, 1, 1), a), b), c); };
/** Pines on ledges and shoulders: [x, y, z, height] */
export function trees(V, M, A, H, count) {
  const pines = [], n = V.length; for (let q = 0; q < 9000 && pines.length < count; q++) { const i = floor(hash(q, 5, 11) * n), [x, y, z] = V[i], h = y - H(x, z); if (M[i * 3 + 1] < .5 || h < 1.5 || A[i * 4 + 3] > .93 + .05 * hash(q, 2) || pines.some(p => hypot(p[0] - x, p[1] - y, p[2] - z) < 5 + 9 * hash(q, 3))) continue; pines.push([x, y - .7, z, 2.6 + 4.4 * hash(q, 7) ** 2]); }
  return pines;
}
/** What stops a walker and carries whoever lands on it: every few metres of height the rock as strips 36 m wide, each a convex outline in world metres */
export function strips(rock, box, from, to, at) {
  const solid = [], S = 6; for (let y = from; y > to; y -= y > from - 12 ? 4 : 11) for (let a = box[0]; a < box[2]; a += 36) {
    const runs = []; let run = null; for (let z = box[1]; z <= box[3]; z += S) { const q = []; for (let x = a; x <= a + 36; x += S) if (rock(x, z) > y + 1.2) q.push(x); if (q.length) { run ||= runs[runs.push([]) - 1]; run.push([q[0], z], [q.at(-1), z]); } else run = null; }
    for (const r of runs) { const L = hull(r); if (L.length > 2) solid.push([y, L.map(([x, z]) => [round((x + at.x) * 10) / 10, round((z + at.z) * 10) / 10]).flat()]); } }
  return solid;
}
/** The ground of the game on its 10 m points round a middle; beside the rock it is taken for level with the foot, which is all that counts for a bake */
export function gridOf(paint, at, foot, R = 700) {
  const N = R / 5 + 1, X0 = floor((at.x - R) / 10) * 10, Z0 = floor((at.z - R) / 10) * 10, G = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) G[j * N + i] = foot(X0 + i * 10 - at.x, Z0 + j * 10 - at.z)[1];
  paint(X0, Z0, N, 10, G, new Uint8Array(N * N));
  return (x, z) => { const u = (x + at.x - X0) / 10, v = (z + at.z - Z0) / 10, i = floor(u), j = floor(v), a = u - i, b = v - j; return (G[j * N + i] * (1 - a) + G[j * N + i + 1] * a) * (1 - b) + (G[(j + 1) * N + i] * (1 - a) + G[(j + 1) * N + i + 1] * a) * b; };
}
