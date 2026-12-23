// Changnyeong ice store, 1742. Published (encykorea.aks.ac.kr E0055358): long axis north to
// south, at right angles to the stream, south door, inside 11 m long, 3.6 m wide and 3.7 m
// high, vents through the turf; the 1742 stele stands right of the door (dh.aks.ac.kr).
// Mound outline, its turn of 19 degrees, front wall and the fence line follow aerial views (viewed
// only). Front after a tourism photograph (korean.visitkorea.or.kr, viewed only): a low stepped wall of big
// brown field stones set into the turf, square iron-barred door under one long lintel, grassy stone path
// between clipped hedges, rough kerb wall and steps, two steles on the right.
// Estimated: mound height, three vents, exact stone sizes, hedge line behind the mound.
import { addBox, addBlob, surface, ribbon } from '../leveled-kit.mjs';
import { kit, place, block, shades, terrain, turf } from './parts.mjs';

// Ground heights every 5 m from x -20, z -30 (terrain model).
const G = [[75,74.8,74.8,74.8,75.3,75.9,76.4,76.8,76.9],[75,74.8,74.8,74.9,75.3,76,76.7,77.2,77.5],[75,74.9,75,75.1,75.5,76.1,76.7,77.4,77.8],[75,75,75.2,75.4,75.8,76.3,76.8,77.4,78],[75,75.1,75.4,75.7,76,76.4,76.8,77.5,78.2],[75.1,75.3,75.6,75.9,76.3,76.6,77,77.6,78.3],[75.4,75.5,75.7,76,76.3,76.8,77.3,77.8,78.4],[75.7,75.7,75.8,75.9,76.3,77,77.6,78.2,78.6],[76,76,76,76.1,76.5,77.1,77.8,78.2,78.6],[76.4,76.4,76.3,76.4,76.7,77.2,77.8,78.3,78.6],[76.7,76.8,76.7,76.7,76.9,77.3,77.8,78.2,78.5],[77,77.1,77.1,77.1,77.3,77.6,78,78.4,78.7],[77.3,77.4,77.4,77.5,77.6,77.9,78.3,78.7,79]];
export const DEM = 76.35;
const ground = terrain(G, -20, -30, 5, DEM);
/** Frame of the mound: long axis from north north west to the door in the south south east. */
export const FRAME = { x: 5.6, z: 2.5, ry: 19.5 * Math.PI / 180 };
const world = (x, z) => [FRAME.x + x * Math.cos(FRAME.ry) + z * Math.sin(FRAME.ry), FRAME.z - x * Math.sin(FRAME.ry) + z * Math.cos(FRAME.ry)], at = (x, z) => ground(...world(x, z));

export function build() {
  const L = kit({ matte: { rough: .95, metal: 0 }, seed: 5 }), { b, d } = L, S = shades(1742);
  place(L, FRAME, () => {
  const A = 8.2, C0 = -25.3, F = 7.2, H = 5.1; // half width, north foot, front wall, top
  // Turf: a long whale back that dips to the north, cut off by the south wall.
  const prof = z => { const t = (z - C0) / (F - C0); return Math.pow(Math.sin(Math.min(1, t / .3) * Math.PI / 2), .8); };
  const top = z => H * (.97 + .03 * Math.cos(z * .5)) * prof(z), wid = z => A * Math.pow(prof(z), .4) * (1 - .12 * Math.max(0, (z + 12) / 19));
  // The south end is rounded and closes round the front wall.
  const SR = 6.6, end = z => Math.sqrt(Math.max(0, 1 - Math.max(0, (z - F + 5) / SR) ** 2)), wd = z => wid(z) * end(z);
  const hill = (x, z) => { const k = Math.min(1, Math.abs(x) / Math.max(.01, wd(z))); return top(z) * Math.pow(end(z), .8) * Math.pow(Math.max(0, 1 - Math.pow(k, 2.1)), .8); };
  const y0 = .28, WT = 2.62, green = turf(0x68763f, 0x86905a);
  // Turf in front follows the stepped outline of the wall and rises behind it.
  const LINE = [[0, WT + .1], [2.7, WT], [3.2, 1.75], [4, 1.35], [4.5, .62], [9, .2]], lid = (x, z) => { const a = Math.abs(x), i = Math.max(1, LINE.findIndex(p => p[0] >= a)), [p, q] = [LINE[i - 1], LINE[i]]; return y0 + p[1] + (q[1] - p[1]) * (a - p[0]) / (q[0] - p[0]) + (F - z) * 1.05; };
  surface(b, (u, v) => { const z = C0 + .02 + (F - .05 - C0) * Math.pow(v, .85), q = Math.sin((.5 - u) * Math.PI), x = q * wd(z), g = at(x, z) - .1, k = Math.abs(q), y = Math.max(hill(x, z), 0) + g * k * k + (1 - prof(z)) * g; return [x, Math.min(y, lid(x, z)), z]; }, 28, 26, green);
  surface(b, (u, v) => { const x = (u - .5) * 2 * wd(F), g = at(x, F) - .1, y = Math.min(Math.max(hill(x, F - .05), 0) + g * (x / wd(F)) ** 2, lid(x, F)); return [x, -.6 + (y + .6) * v, F - .05]; }, 28, 1, 0x5d5a40);
  surface(b, (u, v) => { const z = C0 + .02 + (F - .05 - C0) * (1 - Math.abs(u * 2 - 1)) ** 1.2, s = u < .5 ? -1 : 1, x = s * wd(z); return [x + s * (1 - v) * .5, at(x, z) - .08 - (1 - v) * 2.5, z + (1 - v) * (z > F - 4 ? .2 : -.4)]; }, 36, 1, 0x66724c);
  // Front wall: three courses of big rough field stones, stepped in toward the top.
  const D = .74, dh = 1.95, BROWN = [0x96795c, 0x836d55, 0xa68e70, 0x8e7657, 0x74645a, 0x99866c], field = () => S.vary(S.pick(BROWN), .07);
  const boulder = (x0, x1, a, h, z, dep = .5, hex = field()) => { // faceted block with a bulged, slightly turned face
    const j = () => (S.r() - .5) * .09, m = .07, P = [[x0 + m, a + m], [x1 - m, a + m], [x1 - m, a + h - m], [x0 + m, a + h - m]].map(([x, y]) => [x + j(), y + j(), z + .12 + S.r() * .08]), Q = [[x0, a], [x1, a], [x1, a + h], [x0, a + h]].map(([x, y]) => [x, y, z - .02]);
    b.pushQuad(0, ...P, hex, [0, 0, 1]); for (let i = 0; i < 4; i++) { const n = (i + 1) % 4, o = [[0, -1], [1, 0], [0, 1], [-1, 0]][i]; b.pushQuad(0, Q[i], Q[n], P[n], P[i], hex, [o[0] * .8, o[1] * .8, .6]); if (dep) b.pushQuad(0, [Q[i][0], Q[i][1], z - dep], [Q[n][0], Q[n][1], z - dep], Q[n], Q[i], hex, [...o, 0]); } };
  addBox(b, -3.9, 3.9, -.6, y0 + 1.4, F - .5, F - .03, 0x4c4539); addBox(b, -2.6, 2.6, y0 + 1.4, y0 + WT - .1, F - .5, F - .03, 0x4c4539);
  const rows = [[-.25, .95, 4.45, [1.25, 1, 1.2]], [.7, .74, 4.02, [1, .8, .85, .7]], [1.42, .56, 3.05, [.75, 1.15, .5]]];
  for (const s of [-1, 1]) rows.forEach(([a, h, hw, w], i) => { const t = w.reduce((p, c) => p + c, 0); let x = D + .02; w.forEach(k => { const n = x + (hw - D) * k / t; boulder(Math.min(s * x, s * n) + .012, Math.max(s * x, s * n) - .012, y0 + a + .012 + (S.r() - .5) * .05, h - .02 + (S.r() - .5) * .06, F + S.r() * .06); x = n; }); if (!i) { boulder(s > 0 ? 4.45 : -5.3, s > 0 ? 5.3 : -4.45, y0 - .4, .72, F + .06); boulder(s > 0 ? 5.2 : -6, s > 0 ? 6 : -5.2, y0 - .5, .6, F - .35); }; });
  boulder(-1.32, 1.3, y0 + dh + .02, .56, F + .06, .5, S.vary(0x8c7a63, .03)); for (const [x0, x1] of [[-2.95, -2.15], [-2.13, -1.35], [1.33, 2.2], [2.22, 2.95]]) boulder(x0, x1, y0 + dh + .04, .5 + S.r() * .08, F + S.r() * .05);
  for (let i = 0; i < 5; i++) boulder(-1.5 + i * .62, -.9 + i * .62, y0 + dh + .58, .18 + S.r() * .06, F - .04, .4);
  // Dark inside, iron bars.
  addBox(b, -D, D, y0 - .1, y0 + dh + .02, F - .03, F - .02, 0x1d1b18);
  for (let i = 0; i <= 8; i++) ribbon(b, [[-D + .02 + i * .18, y0 + .02, F + .1], [-D + .02 + i * .18, y0 + dh, F + .1]], .035, 0x2d2e2b, { across: [1, 0, 0] });
  for (const h of [.12, 1, 1.8]) ribbon(b, [[-D, y0 + h, F + .11], [D, y0 + h, F + .11]], .05, 0x2d2e2b);
  // Path: grass with worn flat stones.
  surface(b, (u, v) => { const x = (u - .5) * 2.7, z = F + .1 + v * 7.4; return [x, Math.max(at(x, z) + .1, y0 - .16 * v), z]; }, 2, 6, (u, v) => (Math.round(v * 6) + Math.round(u * 2)) % 2 ? 0x80845a : 0x747a50);
  for (let i = 0; i < 20; i++) { const z = F + .55 + (i >> 1) * .72 + S.r() * .2, x = (i % 2 ? .55 : -.5) + (S.r() - .5) * .5, w = .24 + S.r() * .16, g = Math.max(at(x, z) + .1, y0 - .16 * (z - F) / 7.4); block(i % 3 ? b : d, x, g - .1, z, w * 2, .135, .4 + S.r() * .16, field()); }
  // Vents: stone box frames with a cap on the back of the mound.
  for (const z of [-10, -6.6, -3.2]) { const v = hill(0, z) + at(0, z) * (1 - prof(z)) - .25;
    for (const s of [-1, 1]) { block(b, s * .42, v, z, .24, .62, 1.08, S.stone()); block(b, 0, v, z + s * .42, .6, .62, .24, S.stone()); }
    addBox(b, -.3, .3, v + .3, v + .32, z - .3, z + .3, 0x1f1d19);
    for (const s of [-1, 1]) block(b, s * .42, v + .62, z, .2, .16, .7, S.stone());
    block(b, 0, v + .78, z, 1.35, .2, 1.3, S.stone(), { bottom: true }); block(d, 0, v + .98, z, 1.1, .06, 1.05, S.stone()); }
  // Steles right of the door: the 1742 one broad and pale on a flat base, a small one beside it.
  { const [sx, sz] = [6.3, F + 2.6], sy = at(sx, sz); block(b, sx, sy - .5, sz, 1.5, .68, .85, 0x8d7f6b); block(b, sx, sy + .18, sz, .95, 1.85, .24, 0xa8987e); block(b, sx, sy + 2.03, sz, .8, .07, .22, 0xa8987e);
    const [tx, tz] = [8, F + 2], ty = at(tx, tz); block(b, tx, ty - .4, tz, .5, 1.42, .2, 0xb3aa98); block(b, tx, ty + 1.02, tz, .38, .07, .18, 0xb3aa98); }
  // Small slanted notice stands on the lawn, blank.
  for (const [x, z] of [[-3.7, F + 1.9], [-2.1, F + 2.2], [3.1, F + 2.1]]) { const g = at(x, z); block(b, x, g - .4, z, .55, 1, .18, 0x6f7476); b.pushQuad(0, [x - .33, g + .58, z + .16], [x + .33, g + .58, z + .16], [x + .33, g + .94, z - .1], [x - .33, g + .94, z - .1], 0xb7b9b6, [0, .6, .8]); }
  // Loose stones at the mound foot.
  for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, z = -20 + i * 2.1, x = s * (wid(z) + .2); addBlob(i < 7 ? b : d, { x, y: at(x, z) + .05, z, rx: .4 + S.r() * .2, ry: .25, rz: .35, hex: S.stone(), jit: .2, sub: 0, flattenBottom: 1, seed: i + 1 }); }
  // Clipped hedge either side of the path, round the lawn in front of the mound.
  const hedge = (pts, ht = .72, w = .95) => { for (let i = 0; i + 1 < pts.length; i++) { const [p, q] = [pts[i], pts[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / 1.5)), nx = -(q[1] - p[1]) / l * w / 2, nz = (q[0] - p[0]) / l * w / 2;
    const P = (k, m, up) => { const t = k / n, x = p[0] + (q[0] - p[0]) * t + nx * m, z = p[1] + (q[1] - p[1]) * t + nz * m; return [x, at(x, z) + (up ? ht * (1 + .06 * Math.sin(x * 5 + z * 3)) : -.5), z]; };
    for (let k = 0; k < n; k++) { const c = [0x55643a, 0x4c5b35, 0x5d6b40][(k + i) % 3]; b.pushQuad(0, P(k, -.86, 1), P(k + 1, -.86, 1), P(k + 1, .86, 1), P(k, .86, 1), 0x6b7a47, [0, 1, 0]); for (const m of [-1, 1]) b.pushQuad(0, P(k, m, 0), P(k + 1, m, 0), P(k + 1, m * .86, 1), P(k, m * .86, 1), c, [nx * m, .1, nz * m]); }
    for (const [k, t] of [[0, -1], [n, 1]]) b.pushQuad(0, P(k, -1, 0), P(k, 1, 0), P(k, .86, 1), P(k, -.86, 1), 0x4c5b35, [nz * t, 0, -nx * t]); } };
  for (const s of [-1, 1]) hedge([[1.75, 2.4], [2, 4.6], [3.1, 5.6], [5.6, 5.9], [9.4, 5.2]].map(([x, z]) => [s * x, F + z]));
  // Kerb wall of field stones along the street side, two rough steps at the path.
  for (const s of [-1, 1]) { let x = 1.5; while (x < 11.4) { const w = .55 + S.r() * .55, z = F + 7.3 - Math.max(0, x - 5) * .1, g = at(s * (x + w / 2), z); block(b, s * (x + w / 2), g - .9, z, w - .03, 1.02 + S.r() * .05, .5, field()); if (x < 10) block(b, s * (x + w / 2 + .1), g + .1, z - .06, w - .05, .3 + S.r() * .06, .44, field()); x += w; } }
  for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) { const x = -1 + k, z = F + 7.35 + i * .42, g = at(x, z); block(b, x, g - .8, z, .97, 1.1 - i * .17, .42, field()); }
  });
  return L;
}
