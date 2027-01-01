// Goseong Dinosaur Museum: a pale metal vault on the hill crest. Its garden front to the north east is a tall pointed glass arch under three
// stepped hoods; the south west end is open over a low metal prow on a round court. The 24 m long necked dinosaur tower lies beside the path.
// Plan, vault, ribs, prow, court, pergola and tower place from an aerial view, front and tower from public tourism photographs (all viewed only).
// Three storeys, 24 m tower of steel truss and mosaic tile: https://encykorea.aks.ac.kr/Article/E0069246 .
// Estimated: heights of the vault, depth of the hoods, tile pattern, doors, colours.
import { createLeveled, addBox, addStrut, tube, lathe, walls, mulberry32, placedL, lamp, lampPost, slab, GLASS, GLOW } from '../r7-a0/kit.mjs';

const TAU = Math.PI * 2, U = [-.524, .852], V = [.852, .524], END = [13, -29], LEN = 48.7;
export const TOWER = { x: 77, z: -108, y: -.4 };

/** Lofted animal body in flat mosaic patches. rings = [[x, y, z, ry, rz]] along the spine. */
function loft(b, spine, sides, rng, pick) {
  const n = spine.length, ring = spine.map((p, i) => { const q = spine[Math.max(0, i - 1)], r = spine[Math.min(n - 1, i + 1)], t = [r[0] - q[0], r[1] - q[1]], l = Math.hypot(...t), up = [-t[1] / l, t[0] / l]; // the spine stays in the x, y plane
    return Array.from({ length: sides }, (_, k) => { const a = k / sides * TAU, u = Math.cos(a) * p[3], w = Math.sin(a) * p[4]; return [p[0] + up[0] * u, p[1] + up[1] * u, p[2] + w]; }); });
  for (let i = 0; i + 1 < n; i++) for (let k = 0; k < sides; k++) { const m = (k + 1) % sides; b.pushQuad(0, ring[i][k], ring[i][m], ring[i + 1][m], ring[i + 1][k], pick(i / n, k, rng)); }
  for (const [e, f] of [[0, 1], [n - 1, 0]]) for (let k = 1; k + 1 < sides; k++) b.pushTri(0, ring[e][0], ring[e][f ? k + 1 : k], ring[e][f ? k : k + 1], pick(e / n, k, rng));
}
const BLUE = [0x223f74, 0x2f5a96, 0x274a85, 0x4d83b8, 0x86aecb], PALE = [0xd3d7d8, 0xc9cfd1, 0xdde0df, 0xc3cbce];
/** Long necked dinosaur lying on its belly: +x is where it faces, the neck stands on the origin, head top near 23 m. */
function brachiosaurus(L) {
  const { b, d } = L, rng = mulberry32(44);
  const cr = (key, m) => { const o = []; for (let i = 0; i + 1 < key.length; i++) for (let k = 0; k < m; k++) { const t = k / m, p = key[Math.max(0, i - 1)], q = key[i], r = key[i + 1], w = key[Math.min(key.length - 1, i + 2)], c = j => .5 * (2 * q[j] + (r[j] - p[j]) * t + (2 * p[j] - 5 * q[j] + 4 * r[j] - w[j]) * t * t + (3 * q[j] - p[j] - 3 * r[j] + w[j]) * t ** 3); o.push([c(0), c(1), 0, Math.max(.1, c(2)), Math.max(.1, c(3))]); } const z = key.at(-1); o.push([z[0], z[1], 0, z[2], z[3]]); return o; };
  const pale = r => PALE[r() * 4 | 0], blue = r => BLUE[r() * 5 | 0];
  // Body: blue mosaic low on the flanks, thinning to pale tile over the back.
  loft(b, cr([[-15.6, .1, .3, .9], [-13.6, .5, 1.1, 3.2], [-11.4, 1.1, 2, 4.9], [-8.8, 1.9, 2.7, 5.4], [-6, 3.1, 2.7, 4.5], [-3.2, 4.7, 2.2, 3], [-1, 6.8, 1.75, 2]], 3), 14, rng, (t, k, r) => { const side = Math.abs(Math.cos((k + .5) / 14 * TAU)), v = r(), up = k < 3 || k > 10; return t > .8 ? pale(r) : up ? (v < t * 1.9 - side * .55 ? pale(r) : v < .55 ? BLUE[4] : BLUE[r() * 4 | 0]) : blue(r); });
  const neck = [[-1.6, 6, 1.75, 2.2], [-.2, 8.2, 1.6, 1.8], [.35, 10.6, 1.45, 1.5], [.15, 13, 1.3, 1.35], [-.8, 15.4, 1.15, 1.2], [-1.9, 17.6, 1, 1.1], [-2.45, 19.6, .92, 1.02], [-2.1, 21.4, .88, 1], [-1, 22.5, .82, .98], [.4, 22.6, .74, .92], [1.3, 21.9, .62, .8], [1.55, 21.3, .3, .5]];
  loft(b, cr(neck, 2), 10, rng, (t, k, r) => pale(r));
  // Overlapping plates that step out around the neck.
  for (const [i, j, o] of [[1, 3, .38], [4, 6, .3]]) loft(b, cr(neck.slice(i, j + 1).map(([x, y, u, w]) => [x, y, u + o, w + o]), 2), 10, rng, (t, k, r) => PALE[(r() * 2 | 0) * 2]);
  addStrut(b, [-.7, 23.2, 0], [-.7, 24.1, 0], .05, 0x7d878b);
  for (const s of [1, -1]) tube(d, [[.55, 22.8, s * .8], [.55, 22.8, s * .96]], .16, 0x26292a, { sides: 7 });
  // Tail end that comes out of the ground again, and the four blue feet.
  loft(b, cr([[-23, .1, .15, .3], [-21.6, .9, .5, 1.1], [-19.6, 1.2, .55, 1.5], [-18, .5, .4, 1.3], [-17.2, .1, .2, .8]], 2), 8, rng, (t, k, r) => k < 2 || k > 5 ? pale(r) : blue(r));
  const foot = (x, z, h, w) => { for (let i = 0; i < 5; i++) { const y = h * i / 5, lean = .22 * y, g = w * (1 - .05 * i); addBox(b, x - lean - g * .55, x - lean + g * .55, y, y + h / 5, z - g * .5, z + g * .5, BLUE[(i * 3 + Math.round(x)) % 4]); if (i < 4) for (const s of [-1, 1]) { addBox(d, x - lean - g * .5, x - lean, y + .06, y + h / 5 - .06, z + s * g * .5 - .02, z + s * g * .5 + .03, BLUE[(i + 3 + s) % 5]); } } addBox(b, x - .2 * w, x + 1.05 * w, 0, h * .2, z - w * .55, z + w * .55, BLUE[2]); for (let k = -1; k <= 1; k++) addBox(d, x + 1.02 * w, x + 1.18 * w, 0, h * .12, z + k * w * .34 - .16, z + k * w * .34 + .16, PALE[0]); };
  foot(7.2, -3, 4.6, 2.1); foot(3, 3, 4.6, 2.1); foot(-6, 5.4, 2.6, 2); foot(-7.4, -5.4, 2.6, 2);
  // Timber stair and landing under the neck.
  for (let i = 0; i < 6; i++) addBox(b, 3.6 - i * .75, 4.4 - i * .75, 0, .35 + i * .38, -1.6, 1, 0x7d5a43); addBox(b, -2.4, .1, 2.1, 2.3, -1.6, 1, 0x7d5a43); addBox(b, -2.6, -.5, 2.3, 4.7, -.8, .8, 0x2b3338); for (const z of [-1.6, 1]) addStrut(d, [4.2, 1.2, z], [0, 3.3, z], .05, 0x6b4e3b);
}

const curve = t => s => { let i = 0; while (i < t.length - 2 && s > t[i + 1][0]) i++; const [a, u] = t[i], [c, v] = t[i + 1], k = Math.min(1, Math.max(0, (s - a) / (c - a))), g = k * k * (3 - 2 * k) * .35 + k * .65; return u + (v - u) * g; };
const HALF = curve([[0, 8.9], [.06, 9.9], [.16, 11.3], [.32, 13], [.6, 14.9], [.85, 15.6], [1.05, 15.6]]), RISE = curve([[0, 13], [.06, 13.9], [.16, 15.2], [.32, 17], [.6, 19.1], [.85, 20.4], [1.05, 20.8]]), LOW = -4.5;
/** Point of the vault: v along (0 north east, 1 at the open end), a = 0..PI from the south east foot over the top, o outward. */
const HOOD = [0, .055, .14, .25, .4], sill = v => { for (let i = 0; i < 4; i++) if (v >= HOOD[i] - 1e-9 && v < HOOD[i + 1] - 1e-9) return .75 * (1 - (v - HOOD[i]) / (HOOD[i + 1] - HOOD[i])) * (i ? 1 : .5); return 0; }, peak = v => .3 * Math.max(0, 1 - v / .5), lean = v => 4.6 * Math.max(0, 1 - v / .3) ** 1.3;
/** Section of the vault in its own plane: [across, height]. A pointed arch at the garden front that eases into a round one. */
const prof = (v, a, o = 0) => { const w = HALF(v) + o, h = RISE(v) - LOW + o, c = Math.cos(a), s = Math.sin(a), k = peak(v); return [Math.sign(c) * Math.abs(c) ** .82 * w, LOW + h * (s ** .74 * (1 - k) + k * (1 - Math.abs(c) ** 1.05) ** .85)]; };
const shell = (v, a, o = 0) => { const [x, y] = prof(v, a, o), t = v * LEN - lean(v) * Math.max(0, y / RISE(v)) ** 1.6; return [END[0] + U[0] * t + V[0] * x, y, END[1] + U[1] * t + V[1] * x]; };
export const outline = () => { const S = [0, .05, .15, .32, .6, .85, 1.02], r = v => [shell(v, 0), shell(v, Math.PI)].map(p => [+p[0].toFixed(2), +p[2].toFixed(2)]), q = S.map(r); return [...q.map(p => p[0]), ...q.reverse().map(p => p[1])]; };

export function dinosaurMuseum() {
  const R = createLeveled({ seed: 6, emissive: [1, .84, .56] }), { b, d } = R, WHITE = 0xd6d7d4, SEAM = 0xaab0b1, RIB = 0x5a6266, STEEL = 0xc3c8c9, PANE = 0x40606b;
  const NV = 15, NA = 20, vAt = i => [0, .055, .055, .14, .14, .25, .25, .32, .4, .5, .6, .7, .78, .86, .96, 1.05][i], off = i => i === 1 || i === 3 || i === 5 ? 0 : sill(vAt(i)), aAt = k => Math.PI * k / NA;
  const nrm = (v, a) => { const e = .01, p = shell(v, a), q = shell(Math.min(1.05, v + e), a), r = shell(v, Math.min(Math.PI, a + e)), m = shell(v, Math.max(0, a - e)), A = q.map((x, i) => x - p[i]), B = r.map((x, i) => x - m[i]), n = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]], l = Math.hypot(...n) || 1, o = [p[0] - END[0] - U[0] * v * LEN, p[1] - 3, p[2] - END[1] - U[1] * v * LEN], s = Math.sign(n[0] * o[0] + n[1] * o[1] + n[2] * o[2]) || 1; return n.map(x => x / l * s); };
  // White metal skin with fine seams, a plain lining at the open end.
  { const pos = [], nor = [], col = [], idx = [], c = [.66, .67, .65]; for (let i = 0; i <= NV; i++) for (let k = 0; k <= NA; k++) { pos.push(shell(vAt(i), aAt(k), off(i))); nor.push(nrm(Math.max(.004, vAt(i)), Math.min(Math.PI - .02, Math.max(.02, aAt(k))))); col.push(c); if (i < NV && k < NA && !(i < 6 && i % 2)) { const m = i * (NA + 1) + k; idx.push(m, m + 1, m + NA + 2, m, m + NA + 2, m + NA + 1); } } b.pushIndexedMesh(0, pos, nor, col, idx); }
  for (let k = 2; k <= NA - 2; k++) tube(d, Array.from({ length: 6 }, (_, i) => shell(.4 + i * .125, aAt(k), .03)), .035, SEAM, { sides: 3 }); for (let i = 7; i < 14; i++) tube(d, Array.from({ length: 11 }, (_, k) => shell(vAt(i), Math.PI * (.04 + .092 * k), .03)), .04, SEAM, { sides: 3 });
  // Hood edges of the garden front: bright rim, dark recess behind it, standing seams on each hood.
  for (const i of [0, 1, 2, 3]) { const v = HOOD[i], o = sill(v), F = [-U[0], 0, -U[1]]; for (let k = 0; k < NA; k++) { const a = aAt(k), c = aAt(k + 1), Q = (x, y, hex, dv = 0) => b.pushQuad(0, shell(v + dv, a, x), shell(v + dv, a, y), shell(v + dv, c, y), shell(v + dv, c, x), hex, F); Q(o - .38, o + .05, 0xc6cacb); Q(i ? -.15 : -.95, o - .36, RIB, .004); }
    for (let k = 1; k < 26; k++) { const a = Math.PI * k / 26; addStrut(d, shell(v, a, o + .02), shell(HOOD[i + 1], a, .03), .05, SEAM); } }
  // Dark ribs that stand out near the open end, and the deep lip.
  const hoop = (v0, v1, o, hex, m = 18) => { for (let k = 0; k < m; k++) { const a = Math.PI * k / m, c = Math.PI * (k + 1) / m, n = nrm(v0, (a + c) / 2); b.pushQuad(0, shell(v0, a, o), shell(v1, a, o), shell(v1, c, o), shell(v0, c, o), hex, n); for (const [v, s] of [[v0, -1], [v1, 1]]) b.pushQuad(0, shell(v, a, -.02), shell(v, a, o), shell(v, c, o), shell(v, c, -.02), hex, [U[0] * s, 0, U[1] * s]); } };
  hoop(.7, .717, .4, RIB); hoop(.86, .877, .4, RIB); hoop(1.03, 1.055, .25, STEEL);
  for (let k = 0; k < 18; k++) { const a = Math.PI * k / 18, c = Math.PI * (k + 1) / 18; b.pushQuad(0, shell(1.055, a, -1), shell(1.055, a, .25), shell(1.055, c, .25), shell(1.055, c, -1), STEEL, [U[0], 0, U[1]]); b.pushQuad(0, shell(.93, a, -1), shell(1.055, a, -1), shell(1.055, c, -1), shell(.93, c, -1), 0xb9b6ac, nrm(.95, (a + c) / 2).map(x => -x)); }
  // Portholes along both sides, frames up close.
  for (const s of [0, 1]) for (let k = 0; k < 12; k++) { const v = .16 + k * .056 + (k > 8 ? .02 : 0), a = s ? Math.PI - .3 : .3, q = [[v - .011, -.028], [v + .011, -.028], [v + .011, .028], [v - .011, .028]], lit = k % 5 === 2; if (Math.abs(v - .708) < .025) continue; b.pushQuad(lit ? GLOW : GLASS, ...q.map(([x, y]) => shell(x, a + y, .06)), lit ? 0xf0dcb0 : 0x33474f, nrm(v, a)); q.forEach((p, i) => { const r = q[(i + 1) % 4]; addStrut(d, shell(p[0], a + p[1], .08), shell(r[0], a + r[1], .08), .07, RIB); }); }
  // North east end: glazed gable with doors under a small canopy.
  const gable = (v, o, hex, lit, cols, rows, dir) => { const f = a => shell(v, a, o), C = f(0), D = f(Math.PI), n = [U[0] * dir, 0, U[1] * dir], M = 16; for (let k = 0; k < M; k++) { const a = Math.PI * k / M / 1, c = Math.PI * (k + 1) / M, p = f(a), q = f(c); b.pushQuad(GLASS, [p[0], LOW, p[2]], p, q, [q[0], LOW, q[2]], hex, n); }
    const W = HALF(v) + o; for (let k = 1; k < cols; k++) { const x = -W + 2 * W * k / cols, t = Math.abs(x / W) ** (1 / .82), top = LOW + (RISE(v) - LOW + o) * Math.sqrt(1 - t * t) ** .74, P = [END[0] + U[0] * v * LEN + V[0] * x + n[0] * .06, END[1] + U[1] * v * LEN + V[1] * x + n[2] * .06]; tube(k % 2 ? d : b, [[P[0], 0, P[1]], [P[0], top, P[1]]], k % 2 ? .06 : .12, STEEL, { sides: 4 }); }
    for (let r = 1; r < rows; r++) { const y = 1 + r * 3.7, k = ((y - LOW) / (RISE(v) - LOW + o)) ** (1 / .74); if (k >= .98) break; const x = Math.sqrt(1 - k * k) ** .82 * W, g = s => [END[0] + U[0] * v * LEN + V[0] * x * s + n[0] * .08, y, END[1] + U[1] * v * LEN + V[1] * x * s + n[2] * .08]; addStrut(b, g(-1), g(1), .16, STEEL); } };
  gable(.93, -1, 0x35505a, 0, 12, 6, 1);
  const N = placedL(R, { x: END[0], z: END[1], y: -1, ry: Math.atan2(-U[0], -U[1]) });
  // Garden front: glass set back under the hoods, mullion grid, white dinosaur figures, entrance canopy and two rows of steel poles.
  { const zg = -1.6, Y = 1, f = a => { const [x, y] = prof(.045, a, -.3); return [-x, y + Y]; }, M = 20, top = x => { let a = 0, c = Math.PI / 2; for (let i = 0; i < 20; i++) { const m = (a + c) / 2; if (Math.abs(f(m)[0]) > Math.abs(x)) a = m; else c = m; } return f(a)[1]; }, wide = y => { let a = 0, c = Math.PI / 2; for (let i = 0; i < 20; i++) { const m = (a + c) / 2; if (f(m)[1] < y) a = m; else c = m; } return Math.abs(f(c)[0]); };
    for (let k = 0; k < M; k++) { const p = f(Math.PI * k / M), q = f(Math.PI * (k + 1) / M); N.b.pushQuad(GLASS, [p[0], -3, zg], [p[0], p[1], zg], [q[0], q[1], zg], [q[0], -3, zg], PANE, [0, 0, 1]); }
    for (let i = -4; i <= 4; i++) { const x = i * 1.9, y = top(x); addBox(i % 2 ? N.d : N.b, x - .05, x + .05, 0, y, zg, zg + .16, STEEL); } for (let y = 5.9; y < 15; y += 1.75) { const w = wide(y); addBox(N.b, -w, w, y - .05, y + .05, zg, zg + .14, STEEL); }
    const Z = zg + .34, W = 0xe4e7e6, fig = (P, X, T, k) => { for (let i = 0; i + 1 < P.length; i++) { const [x0, y0, a0, w0] = P[i], [x1, y1, a1, w1] = P[i + 1], g = (x, y, a, w, s) => [X + k * (x + Math.cos(a) * w * s), T + Math.abs(k) * (y + Math.sin(a) * w * s), Z]; N.b.pushQuad(0, g(x0, y0, a0, w0, -1), g(x0, y0, a0, w0, 1), g(x1, y1, a1, w1, 1), g(x1, y1, a1, w1, -1), W, [0, 0, 1]); } }, H = Math.PI / 2;
    // The long necked one: tail, back, neck, head; then its legs.
    fig([[-4.6, 1.5, H, .03], [-3.4, 1.75, H, .16], [-2.2, 2.4, H, .5], [-1, 2.75, H, .95], [.2, 2.75, H, 1], [1.2, 3, 2.3, .85], [2, 3.8, 2.7, .55], [2.5, 5, 2.95, .4], [2.65, 6.3, 3.14, .33], [2.35, 7.3, 3.6, .3], [1.75, 7.85, 4.2, .28], [1.1, 7.8, 4.7, .26], [.5, 7.55, 4.9, .1]], .3, 6.05, 1);
    for (const [x, w] of [[-1.7, .3], [-.7, .26], [.6, .26], [1.3, .28]]) fig([[x, 2.3, 0, w * 1.4], [x + .05, 1.2, 0, w], [x, .15, 0, w * 1.1]], .3, 6.05, 1);
    fig([[-1.9, .9, H, .03], [-.9, 1.2, H, .16], [0, 1.6, 2, .42], [.5, 2.2, 2.4, .36], [.75, 2.7, 2, .22], [1.3, 2.85, H, .24], [1.7, 2.75, H, .08]], -2.9, 9.5, -1); fig([[.1, 1.4, 0, .2], [.2, .7, 0, .12], [.05, 0, 0, .16]], -2.9, 9.5, -1);
    fig([[-1, .5, H, .04], [-.3, .25, H, .22], [.1, .1, H, .3], [.5, .5, H, .2], [1, 1.2, H, .04]], -.4, 13.2, .9);
    addBox(N.b, -4.9, 4.9, 4.1, 5.5, zg, 2.6, 0xd3d6d5, 0, { bottom: true }); addBox(N.b, -8.6, 8.6, 3.3, 3.75, zg, .9, 0x8c9698, 0, { bottom: true }); for (const x of [-4.4, 4.4]) addBox(N.b, x - .18, x + .18, -1, 4.1, 2, 2.36, STEEL);
    addBox(N.b, -4.4, 4.4, .06, 3.2, zg, zg + .12, 0x2b3438); addBox(N.b, -1.9, 1.9, .08, 2.6, zg + .1, zg + .2, 0xe6d2a6, GLOW); for (let i = -4; i <= 4; i++) addBox(N.d, i * .95 - .05, i * .95 + .05, .06, 3.2, zg + .14, zg + .28, STEEL);
    addBox(N.b, -9.5, 9.5, -3, .06, zg, 15, 0xb4ae9f); for (const [z, y] of [[15, -.1], [15.4, -.26]]) addBox(N.b, -9.5, 9.5, -3, y, z, z + .4, 0x9f988a); for (let z = 1; z < 15; z += 2) addBox(N.d, -9.5, 9.5, .06, .068, z - .03, z + .03, 0x958f82);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = s * 5.4, z = 3.6 + i * 2.1, h = i % 2 ? 7.4 : 8.6; tube(N.b, [[x, .06, z], [x, h, z]], .11, 0xc9cfd1, { sides: 6 }); addStrut(N.b, [x, h * .74, z], [x - s * .9, h * .74 + .25, z], .05, 0xb3babd); addBox(N.d, x - s * .9 - .17, x - s * .9 + .17, h * .74 - .05, h * .74 + .3, z - .17, z + .17, 0x3d4447); tube(N.d, [[x, .06, z], [x, .5, z]], .17, 0x4a6d96, { sides: 6 }); }
    const A = shell(0, Math.PI / 2, .4); addStrut(b, A, [A[0], A[1] + 2.4, A[2]], .06, 0x7d878b); }
  // Prow: low faceted entrance hall in grey metal, glass sides.
  const y0 = .75, prow = [[-24.2, 10.5], [-21, 29], [-9.4, 27.6], [-.5, 20.2]], hi = [12.2, 6.2, 6.8, 12.6]; walls(prow, (e, i) => { if (i === 3) return; const j = (i + 1) % 4; b.pushQuad(0, e.p(0, -2, 0), e.p(0, y0 + .5, 0), e.p(e.len, y0 + .5, 0), e.p(e.len, -2, 0), 0x8f8a80); b.pushQuad(GLASS, e.p(0, y0 + .5, 0), e.p(0, hi[i] - 1.1, 0), e.p(e.len, hi[j] - 1.1, 0), e.p(e.len, y0 + .5, 0), PANE); b.pushQuad(0, e.p(0, hi[i] - 1.1, .12), e.p(0, hi[i], .12), e.p(e.len, hi[j], .12), e.p(e.len, hi[j] - 1.1, .12), 0xa9b0b2);
    const n = Math.round(e.len / 1.8); for (let k = 0; k <= n; k++) { const t = k / n, s = Math.min(e.len - .06, Math.max(.06, e.len * t)), h = hi[i] + (hi[j] - hi[i]) * t - 1.1; e.bar(k % 2 ? d : b, s - .06, s + .06, y0 + .5, h, 0, .12, STEEL); } e.bar(b, 0, e.len, y0 + 3.1, y0 + 3.35, 0, .1, STEEL); if (i === 1) { e.quad(b, 3.2, 8.2, y0, y0 + 2.9, .1, 0xe6d2a6, GLOW); for (const s of [3.2, 4.45, 5.7, 6.95, 8.2]) e.bar(d, s - .05, s + .05, y0, y0 + 2.9, .1, .2, STEEL); e.bar(b, 2.2, 9.2, y0 + 3.1, y0 + 3.5, 0, 2.6, 0xa9b0b2); } });
  { const P = prow.map(([x, z], i) => [x, hi[i], z]), c = [-15, 12, 19]; for (let i = 0; i < 4; i++) { const p = P[i], q = P[(i + 1) % 4]; b.pushTri(0, p, q, c, [0x8d979b, 0x99a3a6, 0x848e93, 0x848e93][i], [0, 1, 0]); addStrut(d, [p[0], p[1] + .05, p[2]], [c[0], c[1] + .05, c[2]], .08, 0x6f797d); } }
  // Round court with a low curved wall.
  const C = [-19, 21], K = (a, r, y) => [C[0] + Math.cos(a) * r, y, C[1] + Math.sin(a) * r]; lathe(b, ...C, [[16.4, -3], [16.4, y0], [0, y0]], 0xaea99d, { sides: 36 }); for (const r of [12.5, 14.6]) lathe(d, ...C, [[r + .07, y0 + .012], [r, y0 + .012]], 0x8d877b, { sides: 36 });
  for (let k = 0; k < 20; k++) { const a = 1.75 + k * .125, c = a + .125, w = 0xa8745c; b.pushQuad(0, K(a, 16.4, -3), K(c, 16.4, -3), K(c, 16.4, y0 + .95), K(a, 16.4, y0 + .95), w, [Math.cos(a), 0, Math.sin(a)]); b.pushQuad(0, K(a, 16, y0), K(c, 16, y0), K(c, 16, y0 + .95), K(a, 16, y0 + .95), w, [-Math.cos(a), 0, -Math.sin(a)]); b.pushQuad(0, K(a, 16, y0 + .95), K(c, 16, y0 + .95), K(c, 16.4, y0 + .95), K(a, 16.4, y0 + .95), 0xc3b8a6, [0, 1, 0]); }
  // Red brick terrace with a timber pergola on the south.
  const G = placedL(R, { x: -2.5, z: 34, y: -.4, ry: .1 }); addBox(G.b, -7.6, 7.6, -5, .05, -9, 9, 0xa56a55); for (let k = 1; k < 9; k++) addBox(G.d, -7.6, 7.6, .05, .06, -9 + k * 2 - .04, -9 + k * 2 + .04, 0x8b5644); for (let i = 0; i < 4; i++) { const x = -6.6 + i * 4.4; for (let k = 0; k < 4; k++) addBox(G.b, x - .14, x + .14, 0, 3, -8 + k * 5.33 - .14, -8 + k * 5.33 + .14, 0x9c5a45); addBox(G.b, x - .1, x + .1, 3, 3.26, -9, 9, 0xa8624b, 0, { bottom: true }); } for (let k = 0; k < 13; k++) addBox(G.b, -7.6, 7.6, 3.26, 3.44, -8.8 + k * 1.46 - .06, -8.8 + k * 1.46 + .06, 0xb06a52, 0, { bottom: true });
  for (const [x, z] of [[-4.4, -4], [0, 1.4], [4.4, 5]]) { addBox(G.b, x - .9, x + .9, .4, .48, z - .25, z + .25, 0x9a7555, 0, { bottom: true }); for (const o of [-.7, .7]) addBox(G.d, x + o - .06, x + o + .06, 0, .4, z - .2, z + .2, STEEL); }
  for (const p of [[-34, 26], [-24, 36.5], [22, -36]]) lampPost(R, p[0], p[1], 4.2, p[1] < 0 ? -1.4 : y0);
  // Tower: dark kerb and pale gravel bed in the shape of the animal's shadow.
  const K0 = [[8, -22.5], [10.5, -18.8], [8.6, -6.8], [2.2, .8], [.8, 12], [-.8, 14.2], [-12, 7.5], [-9.8, 3], [-7.6, -4.6], [-4.4, -12], [2.2, -14.2]], ring = K0.map(([x, z]) => [TOWER.x + x, TOWER.z + z]), g = s => K0.map(([x, z]) => [TOWER.x + 1 + (x - 1) * s, TOWER.z - 4 + (z + 4) * s]);
  walls(ring, e => e.quad(b, 0, e.len, -4, .3, 0, 0x5b5f78)); slab(b, ring, .3, 0x5b5f78); slab(b, g(.93), .36, 0xb9b8b4);
  brachiosaurus(placedL(R, { x: TOWER.x - 3, y: .34, z: TOWER.z + .75, ry: Math.atan2(-U[1], U[0]) }));
  for (const [x, z] of [[7, -19], [-6.5, 0], [6.8, -7.5], [-1.6, 11.5], [-9, 6], [.6, 4]]) addBox(b, TOWER.x + x - .22, TOWER.x + x + .22, .36, .6, TOWER.z + z - .22, TOWER.z + z + .22, 0xffe6b8, GLOW);
  return R;
}
