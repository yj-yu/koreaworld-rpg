// Manhyujeong pavilion garden, Mukgye-ri, Gilan-myeon, Andong. Known form: a pavilion of three by two bays
// with a hipped and gabled tile roof, open floor in front with a carved rail, a room at each back
// corner, a low wall with a gate, and a narrow railless footbridge across a stream on bare granite.
// Place, facing, front wall, bridge at the south end of the yard and the line of the stream follow aerial
// views (Esri World Imagery, viewed only). Heights, bridge length and the rock bed are estimated. The Songam fall downstream is not modelled.
// World axes, x east, z south, y = 0 at 183.2 m, the frame turned by meta.ry -.436. The ground grid below is the public terrain model.
import { createLeveled, addBox, addPolyFrustum, addKoreanPine, edge, GLASS, ribbon } from '../leveled-kit.mjs';
import { C, place, giwaRoof, body, bay, balustrade, steps, terrace, tone, noise, rock, masonry, strip } from './hanok.mjs';

const GX = -40, GZ = -24, GS = 8, H = [
  [191.2, 188.8, 186.6, 184.6, 182.8, 181.7, 181.2, 181.3, 182.3, 183.9, 186],
  [191.7, 189.1, 186.7, 184.7, 183.3, 182.4, 182, 182.4, 183.7, 185.4, 187.5],
  [192.1, 189.2, 186.6, 184.9, 183.7, 183, 182.8, 183.5, 185, 186.9, 189.2],
  [192.3, 189.1, 186.5, 184.8, 184.1, 183.7, 183.8, 184.8, 186.4, 188.5, 191.2],
  [192.3, 188.8, 186.1, 184.6, 184.1, 184, 184.7, 186.1, 188, 190.5, 193.6],
  [192.2, 188.8, 186.2, 184.6, 183.8, 184, 185.1, 186.9, 189.2, 192.5, 196.2],
  [191.9, 188.8, 186.3, 184.5, 183.7, 184.2, 185.6, 187.6, 190.4, 194.3, 198.5],
  [191.2, 188.6, 186.3, 184.6, 183.9, 184.8, 186.5, 188.9, 192.1, 196.1, 200.5]];
export const ground = (x, z) => { const u = Math.max(0, Math.min(9.99, (x - GX) / GS)), v = Math.max(0, Math.min(6.99, (z - GZ) / GS)), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j; return (H[j][i] * (1 - f) + H[j][i + 1] * f) * (1 - g) + (H[j + 1][i] * (1 - f) + H[j + 1][i + 1] * f) * g - 183.2; };
const mid = z => z < -6 ? -4.2 + (-6 - z) * .12 : z < 5 ? -4.2 + (z + 6) * .4 : .2 + (z - 5) * .34; // stream line
export const Y = 3.1, PZ = 4.5, PB = 9.2; // yard level, pavilion line, bridge line
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .86, metal: 0 }, emissive: [.95, .72, .42], seed: 8 }), { b, d } = L, n = noise(4);
  const smooth = (a, c, t) => { t = Math.max(0, Math.min(1, (t - a) / (c - a))); return t * t * (3 - 2 * t); };
  // Granite bed: broad slabs between two banks, always a little above the terrain.
  const bed = (x, z) => { const o = x - mid(z), g = ground(x, z) + .3, r = Math.abs(n(x * .28 + 3, z * .2)) * .7 * smooth(1.2, 3.5, Math.abs(o));
    const ledge = 2.65 * smooth(6.2, 9.4, x) * smooth(-2, 4, z) * (1 - smooth(14, 19, z)); return Math.max(g + r, ledge + .12 * n(x, z)); };
  const S = 1.75, NX = 17, NZ = 22, X0 = -9.4, Z0 = -17, at = (i, j) => { const x = X0 + i * S + (i && i < NX ? .35 * n(i * 1.7, j * 2.3) : 0), z = Z0 + j * S + .35 * n(i * 2.1, j * 1.3, 5); return [x, bed(x, z), z]; };
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const p = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; for (const t of (i + j) % 2 ? [[0, 3, 1], [1, 3, 2]] : [[0, 3, 2], [0, 2, 1]]) { const q = t.map(k => p[k]), c = [0, 1, 2].map(k => (q[0][k] + q[1][k] + q[2][k]) / 3), wet = Math.abs(c[0] - mid(c[2])) < 2.6; b.pushTri(0, ...q, tone(wet ? 0x7f7a6d : c[0] > 13 ? 0x7d7c62 : 0x979083, 1 + .1 * n(c[0] * 1.3, c[2] * 1.1) + .07 * n(c[0] * 4, c[2] * 2))); } }
  for (const [i0, i1, j0, j1] of [[0, NX, 0, 0], [0, NX, NZ, NZ], [0, 0, 0, NZ], [NX, NX, 0, NZ]]) for (let k = 0; k < Math.max(i1 - i0, j1 - j0); k++) { const u = i1 > i0 ? [at(i0 + k, j0), at(i0 + k + 1, j0)] : [at(i0, j0 + k), at(i0, j0 + k + 1)]; b.pushQuad(0, u[0], u[1], [u[1][0], u[1][1] - 2.5, u[1][2]], [u[0][0], u[0][1] - 2.5, u[0][2]], 0x8d867a); }
  // Thin water over the slabs, widening into pools, with white water where it steps down.
  const line = []; for (let k = 0; k <= 26; k++) { const z = 19.5 - k * 1.42, pool = Math.max(0, Math.sin(k * .75 + 1)); line.push({ x: mid(z) + .5 * n(z * .4, 2), z, w: 1 + 1.9 * pool }); }
  line.forEach(p => { p.y = Math.max(...[-.9, 0, .9].map(o => bed(p.x + o * p.w, p.z))) + .06; }); for (let k = 1; k < line.length; k++) line[k].y = Math.min(line[k].y, line[k - 1].y);
  for (let k = 0; k < 26; k++) { const p = line[k], q = line[k + 1], fall = p.y - q.y; b.pushQuad(0, [p.x - p.w, p.y, p.z], [q.x - q.w, q.y, q.z], [q.x + q.w, q.y, q.z], [p.x + p.w, p.y, p.z], fall > .12 ? 0x93a5a0 : k % 3 ? 0x506b66 : 0x587570, [0, 1, 0]);
    for (let m = 0; m < (fall > .1 ? 7 : 3); m++) { const s = (fall > .1 ? (m - 3) * .26 : (m - 1) * .5) + .2 * n(k, m); d.pushQuad(0, [p.x + s * p.w - .06, p.y + .015, p.z], [q.x + s * q.w - .05, q.y + .015, q.z], [q.x + s * q.w + .05, q.y + .015, q.z], [p.x + s * p.w + .06, p.y + .015, p.z], fall > .1 ? 0xd3dad6 : 0x708a83, [0, 1, 0]); } }
  for (const [x, z, r, h, s] of [[6.2, 11.5, 1.7, 1.5, 2], [1.4, -6.5, 1.5, 1.3, 3], [9.6, -9.5, 2.2, 1.9, 4], [-6.6, 14.6, 1.6, 1.4, 5], [4.6, 1.2, 1, .8, 6]]) { const y = bed(x, z), k = noise(s + 20); rock(b, (a, t) => { const c = Math.cos(a), e = Math.sin(a), m = r * (1 - .55 * t * t) * (1 + .3 * k(c * 1.5, t * 2, e * 1.5)); return [x + c * m * 1.2, y - .6 + (h + .6) * t, z + e * m]; }, { nu: 9, nv: 3, hex: 0x918a7c, seed: s }); }
  // Footbridge: long planked deck on two rough piers, no rail.
  const x0 = -9.6, x1 = 10.2, by = Y - .3; for (const s of [-1, 1]) strip(b, [[x0, by - .34, PB + s * .42], [x1, by - .34, PB + s * .42]], .22, .26, 0x6d5a46); addBox(b, x0, x1, by - .08, by, PB - .62, PB + .62, 0x9a835f, 0, { bottom: true });
  for (let k = 1; k < 46; k++) { const x = x0 + (x1 - x0) * k / 46; d.pushQuad(0, [x - .02, by + .006, PB - .62], [x + .02, by + .006, PB - .62], [x + .02, by + .006, PB + .62], [x - .02, by + .006, PB + .62], 0x5f4e3b, [0, 1, 0]); }
  for (const x of [-3.4, 5.4]) { const g = bed(x, PB) - 1; addPolyFrustum(b, { cx: x, cz: PB, y0: g, y1: by - .34, r0: .68, r1: .5, sides: 7, hex: 0x8a8477 }); addBox(b, x - .16, x + .16, by - .5, by - .34, PB - .85, PB + .85, 0x6d5a46, 0, { bottom: true }); }
  // Walled yard on the bank: rough retaining wall, tiled parapet wall, small gate at the bridge.
  const wx = -9.5, bx = -20.5, za = -3.8, zb = 12.6, E = [edge([wx, zb], [wx, za], 1), edge([wx, za], [bx, za], 1), edge([bx, zb], [wx, zb], 1)];
  E.forEach((e, i) => { const mx = e.p(e.len / 2, 0, 1), c = e.p(e.len / 2, 0, 0), out = (mx[0] - c[0]) * (c[0] + 15) + (mx[2] - c[2]) * (c[2] - 4.4) > 0 ? 1 : -1, f = out > 0 ? e : { ...e, p: (s, y, o = 0) => e.p(s, y, -o), quad: (k, a, z, u, v, o, h, q) => e.quad(k, a, z, u, v, -o, h, q) };
    masonry(b, f, { y0: i ? .7 : -.7, y1: Y, course: .52, len: 1.05, seed: 21 + i, hex: 0xa1998a, vary: .16 }); f.quad(b, 0, e.len, -2.5, i ? .7 : -.7, -.02, 0x8d867a); });
  addBox(b, bx, wx - .05, 0, Y, za + .05, zb - .05, 0xb0a183);
  const wall = (a, c, h = 1.35) => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]); place(L, { x: a[0], y: Y, z: a[1], ry: Math.atan2(-(c[1] - a[1]), c[0] - a[0]) }, () => { for (const s of [-1, 1]) { const f = edge([0, s * .2], [l, s * .2], -s); f.quad(b, 0, l, 0, h, 0, 0xb6a27f); f.quad(b, 0, l, 0, .4, .03, 0x958d7f); for (let r = 0; r < 3; r++) for (let k = 0; k < l / .62 - .5; k++) f.quad(d, .1 + k * .62 + (r % 2) * .2, .45 + k * .62 + (r % 2) * .2, .5 + r * .27, .66 + r * .27, .012, 0x958d7f); b.pushQuad(0, [-.05, h - .06, s * .46], [l + .05, h - .06, s * .46], [l + .05, h + .26, 0], [-.05, h + .26, 0], C.tile, [0, .8, s]); for (let k = 0; k < l / .45; k++) ribbon(d, [[.2 + k * .45, h - .02, s * .46], [.2 + k * .45, h + .29, 0]], .1, C.rib, { across: [1, 0, 0] }); } b.pushQuad(0, [-.05, h - .06, -.46], [l + .05, h - .06, -.46], [l + .05, h - .06, .46], [-.05, h - .06, .46], C.tileDark, [0, -1, 0]); addBox(b, -.05, l + .05, h + .2, h + .36, -.09, .09, C.tileDark); for (const x of [0, l]) b.pushQuad(0, [x, 0, -.2], [x, 0, .2], [x, h, .2], [x, h, -.2], 0xa3906f); }); };
  wall([wx - .3, za + .1], [wx - .3, PB - 1.15]); wall([wx - .3, PB + 1.15], [wx - .3, zb - .1]); wall([bx, za + .3], [wx - .3, za + .3]); wall([bx, zb - .3], [wx - .3, zb - .3]);
  place(L, { x: wx - .35, y: Y, z: PB, ry: Math.PI / 2 }, () => { // one-bay gate, both leaves folded in
    for (const s of [-1, 1]) { addBox(b, s * .95 - .11, s * .95 + .11, -.3, 2.1, -.11, .11, C.wood); addBox(b, s * .84 - .035, s * .84 + .035, .06, 1.95, -.95, -.1, tone(C.wood, .88)); } addBox(b, -1.2, 1.2, 1.95, 2.15, -.13, .13, C.wood, 0, { bottom: true }); addBox(b, -.95, .95, -.02, .08, -.12, .12, C.woodDark);
    giwaRoof(L, { X: 1.6, Z: .95, y: 2.1, h: .75, kind: 'matbae', nu: 2, gap: .4, ribW: .09, flat: true, wx: 1.1, wz: .15, rafters: .5, rafterR: .04, ornament: .12, ridgeH: .2, ridgeW: .2, lift: .1, ridgeLift: .06 }); });
  // The pavilion faces the stream (east).
  place(L, { x: -15.2, y: Y, z: PZ, ry: Math.PI / 2 }, () => {
    const xs = [-4.05, -1.35, 1.35, 4.05], zs = [-2.6, 0, 2.6], y = 1.15, t = y + 2.55, W = C.wood;
    terrace(b, -4.9, 4.9, -3.4, .4, -1, .7, { course: .4, len: .9 }); terrace(b, -5, 5, .4, 3.5, -1, .28, { course: .4, len: 1 });
    addBox(b, -4.2, 4.2, y - .24, y, -2.75, 3.15, tone(W, .95), 0, { bottom: true }); for (let i = 1; i < 14; i++) d.pushQuad(0, [-4.2 + i * .6, y + .006, 0], [-4.17 + i * .6, y + .006, 0], [-4.17 + i * .6, y + .006, 3.15], [-4.2 + i * .6, y + .006, 3.15], tone(W, .6), [0, 1, 0]);
    for (const x of xs) { addPolyFrustum(b, { cx: x, cz: 2.6, y0: .2, y1: .62, r0: .26, r1: .2, sides: 6, hex: C.granite }); addPolyFrustum(b, { cx: x, cz: 2.6, y0: .62, y1: y - .2, r0: .16, r1: .16, sides: 6, hex: W, capTop: false }); }
    body(L, { xs, zs, y0: y, y1: t, r: .15, round: 6, inner: true, base: .02, head: .28, footing: W, sides: { front: 'open', back: ['window', 'plank', 'window'], left: ['open', 'plaster'], right: ['plaster', 'open'] }, opt: { bars: 6 } });
    const f = edge([-4.05, 0], [4.05, 0], -1); for (const [a, c, lit] of [[.13, 2.57, true], [5.53, 7.97, false]]) bay(L, f, a, c, y + .05, t - .28, 'door', { leaves: 2, bars: 7, lit }); f.bar(b, 0, f.len, t - .28, t, -.1, .1, W);
    for (const s of [-1, 1]) { const e = edge([s * 1.35, -2.6], [s * 1.35, 0], 1); e.quad(b, .1, 2.5, y, t - .1, 0, C.plaster); e.quad(d, .5, 2.1, y + .2, t - .5, s > 0 ? -.03 : .03, C.paper); for (let k = 1; k < 5; k++) for (const o of [-.045, .045]) e.quad(d, .5 + k * .32 - .015, .5 + k * .32 + .015, y + .2, t - .5, o, C.woodDark); }
    balustrade(L, [[-4.55, y, .1], [-4.55, y, 3.15], [4.55, y, 3.15], [4.55, y, .1]], { h: .7, gap: 1.35 }); for (const s of [-1, 1]) addBox(b, s < 0 ? -4.62 : 4.2, s < 0 ? -4.2 : 4.62, y - .16, y, .05, 3.15, tone(W, .9), 0, { bottom: true });
    giwaRoof(L, { X: 5.6, Z: 4.15, y: t + .05, h: 2.75, nu: 7, gap: .52, ribW: .085, wx: 4.1, wz: 2.65, rafters: .7, rafterR: .06, flat: true, ornament: .3, ridgeH: .4, lift: .5, ridgeLift: .16 });
    addBox(b, -.85, .85, t - .32, t + .22, 2.74, 2.82, 0x2f2d2a); addBox(d, -.93, .93, t - .4, t - .32, 2.72, 2.86, 0x6a4a36); addBox(d, -.93, .93, t + .22, t + .3, 2.72, 2.86, 0x6a4a36); for (let i = 0; i < 3; i++) for (const [a, c, u, v] of [[-.16, .16, .1, .13], [-.16, .16, -.14, -.11], [-.02, .02, -.2, .17], [-.14, .12, 0, .025]]) d.pushQuad(0, [i * .52 - .52 + a, t + u - .06, 2.826], [i * .52 - .52 + c, t + u - .06, 2.826], [i * .52 - .52 + c, t + v - .06, 2.826], [i * .52 - .52 + a, t + v - .06, 2.826], 0xcfc8b6, [0, 0, 1]);
    steps(b, -.6, .6, 3.5, 4.1, 0, .28, 1); steps(b, 4.95, 5.7, -.9, .1, 0, .7, 3);
  });
  addKoreanPine(b, { x: -18.6, z: -7.2, y: ground(-18.6, -7.2) - .2, scale: 1.5, leanX: .6, leanZ: .3, seed: 9, detail: 'low' });
  return L;
}
