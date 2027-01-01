// Clayarch Gimhae Museum, 275-51 Jillye-ro, Jillye-myeon, Gimhae: the round Dome House.
// Published (knnews.co.kr idxno=595350): a cylinder clad with more than 5,500 hand painted fired tiles, 48 cm
// square on aluminium rails, a ring shaped hall inside and a transparent glass dome over its middle; plaza and
// paths of old stone slabs. Plan: the round OpenStreetMap outline (ODbL), about 43 m across.
// Estimated: wall height (tile count against the outline length gives about 9 m), tile colours, glass dome height,
// entrance side and canopy, roof plant. The tower on the hill behind is not modelled, its place is not published.
// Roof opening, dome plan and the east terrace follow the aerial view (looked at only, nothing copied).
// y = 0 at the plaza; x east, z south.
import { createLeveled, addBox, addPolyFrustum, lathe, ribbon, slab, surface, mulberry32, GLASS, GLOW } from '../leveled-kit.mjs';
import { tone, noise } from './timber.mjs';

export const R = 21.4;
const STONE = 0xa9a59b, METAL = 0xb4b7b6, WHITE = 0xd3d1ca;
const Y0 = .95, ROW = .98, ROWS = 9, N = 132, TOP = Y0 + ROW * ROWS;
const DOOR = 7, FRONT = -Math.PI / 2;                              // entrance on the north side, estimated
const PAL = [0xc9c2b0, 0xb9b09a, 0x9f9a8e, 0xd0c7b4, 0x3f5f86, 0x5f86a3, 0xa8473a, 0xc06a45, 0xd0a347, 0x5a7a5c, 0x454348, 0x7f5d49, 0x86a0a0];

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .55, metal: .04 }, emissive: [1, .86, .62], seed: 3 }), { b, d } = L;
  const rng = mulberry32(17), n1 = noise(5), n2 = noise(11), n3 = noise(23);
  const P = (a, y, r) => [Math.cos(a) * r, y, Math.sin(a) * r];
  const ang = i => FRONT + (i + .5 - N / 2) / N * Math.PI * 2 + Math.PI;
  const face = (k, i, y0, y1, r, hex, bucket = 0, f0 = 0, f1 = 1) => { const a0 = ang(i - .5 + f0), a1 = ang(i - .5 + f1), m = (a0 + a1) / 2; k.pushQuad(bucket, P(a0, y0, r), P(a0, y1, r), P(a1, y1, r), P(a1, y0, r), hex, [Math.cos(m), 0, Math.sin(m)]); };
  // Broad painted fields that run over many tiles, each tile a little different.
  const paint = (i, r) => {
    const a = i / N * Math.PI * 2, x = Math.cos(a) * 5, z = Math.sin(a) * 5, y = r * .42;
    const f = n1(x * .8, y, z * .8) + .55 * n2(x * 2.1, y * 1.8, z * 2.1), g = n3(x * 1.7, y * 1.4, z * 1.7) + (rng() - .5) * .7;
    let c = f > .42 ? (g > .15 ? 0xa8473a : g > -.25 ? 0xc06a45 : 0xd0a347) : f < -.45 ? (g > 0 ? 0x3f5f86 : 0x5f86a3) : g > .5 ? 0x454348 : g < -.52 ? 0x5a7a5c : PAL[Math.floor(rng() * 4)];
    if (rng() < .1) c = PAL[Math.floor(rng() * PAL.length)];
    const k = .86 + rng() * .2, g0 = [16, 8, 0].map(s => c >> s & 255), m = (g0[0] + g0[1] + g0[2]) / 3;
    return g0.reduce((v, q) => v << 8 | Math.min(255, Math.round((q * .82 + m * .18) * k)), 0);
  };
  const mid = N / 2, door = i => Math.abs(i + .5 - 0) < DOOR || Math.abs(i + .5 - N) < DOOR;
  for (let i = 0; i < N; i++) {
    const open = door(i);
    for (let r = 0; r < ROWS; r++) {
      if (open && r < 5) continue;
      const y = Y0 + r * ROW, c = paint(i, r); face(b, i, y, y + ROW, R, c);
      // Two by two tiles in each field: one or two differ, and the open joints show between them.
      if (rng() < .75) { const q = Math.floor(rng() * 4); face(d, i, y + (q > 1 ? .5 : .02) * ROW, y + (q > 1 ? .98 : .48) * ROW, R + .02, paint(i + 40, r), 0, q % 2 ? .52 : .03, q % 2 ? .97 : .48); }
    }
    if (i % 2) face(d, i, open ? Y0 + 5 * ROW : Y0, TOP, R + .03, 0x6b6c6a, 0, -.02, .02);
  }
  for (let r = 1; r < ROWS; r += 1) for (let i = 0; i < N; i += 2) { if (door(i) && r < 5) continue; const y = Y0 + r * ROW, a = [ang(i - .5), ang(i + 1.5)]; ribbon(d, a.map(t => P(t, y, R + .035)), .035, 0x6b6c6a); }
  // Stone foot, cap and flat roof.
  lathe(b, 0, 0, [[R + .5, -3], [R + .5, .12], [R + .12, .12], [R + .12, Y0]], STONE, { sides: 48, hard: false });
  lathe(b, 0, 0, [[R + .1, TOP - .04], [R + .22, TOP], [R + .22, TOP + .55], [R - .35, TOP + .55], [R - .35, TOP + .1]], METAL, { sides: 66 });
  // Pale roof with a wide oval opening, off centre to the west as seen from above.
  const CX = -1.2, CZ = 1.6, rd = 11.9, D0 = TOP - .5, hd = 3.4, seg2 = 40, rings = 6;
  const oval = (a, k = 0) => [-.8 + Math.cos(a) * (12.7 + k), -1.2 + Math.sin(a) * (14.95 + k)];
  const loop = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * Math.PI * 2));
  slab(b, loop(66, a => [Math.cos(a) * (R - .3), Math.sin(a) * (R - .3)]), TOP + .12, 0xc2bbac, { holes: [loop(48, a => oval(a))] });
  for (let i = 0; i < 48; i++) { const [p, q] = [i, i + 1].map(k => k / 48 * Math.PI * 2), o = [Math.cos(p), 0, Math.sin(p)], Q = (a, k, y) => { const [x, z] = oval(a, k); return [x, y, z]; };
    b.pushQuad(0, Q(p, .3, TOP + .12), Q(p, .3, TOP + .5), Q(q, .3, TOP + .5), Q(q, .3, TOP + .12), WHITE, o); b.pushQuad(0, Q(p, .3, TOP + .5), Q(p, 0, TOP + .5), Q(q, 0, TOP + .5), Q(q, .3, TOP + .5), WHITE, [0, 1, 0]); }
  // Blue glass between the edge of the opening and the ring of the dome, widest on the north side.
  const edgeAt = a => { let lo = 8, hi = 22; for (let k = 0; k < 20; k++) { const m = (lo + hi) / 2, x = CX + Math.cos(a) * m + .8, z = CZ + Math.sin(a) * m + 1.2; if ((x / 12.7) ** 2 + (z / 14.95) ** 2 < 1) lo = m; else hi = m; } return Math.max(lo, rd + .05); };
  const at = (a, r, y) => [CX + Math.cos(a) * r, y, CZ + Math.sin(a) * r];
  surface(b, (u, v) => { const a = -u * Math.PI * 2; return at(a, rd + (edgeAt(a) - rd) * v, D0 + (TOP + .4 - D0) * v); }, 48, 1, (u, v) => tone(0x2c5a70, .85 + .2 * v + .06 * Math.sin(u * 151)), GLASS);
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; if (Math.sin(a) < .3) ribbon(b, [at(a, rd, D0 + .06), at(a, edgeAt(a), TOP + .46)], .12, 0x9fb0b4, { across: [-Math.sin(a), 0, Math.cos(a)] }); }
  // Low dome: glass on a woven steel lattice.
  const cap = (i, k) => { const t = k / rings * Math.PI / 2 * .999; return at((i + (k % 2) / 2) / seg2 * Math.PI * 2, Math.cos(t) * rd, D0 + .1 + Math.sin(t) * hd); };
  surface(b, (u, v) => { const t = v * Math.PI / 2; return at(-u * Math.PI * 2, Math.cos(t) * rd, D0 + Math.sin(t) * hd); }, seg2, rings, (u, v) => tone(0x4f7f86, .9 + .12 * Math.sin(u * 37 + v * 19) + .1 * v), GLASS);
  for (let k = 0; k < rings - 1; k++) for (let i = 0; i < seg2; i++) for (const s of [0, 1]) {
    if (k > 3 && i % 2) continue;
    ribbon(k > 2 ? d : b, [cap(i, k), cap(i + (k % 2 ? s : s - 1), k + 1)], .13, 0xc3d2d2, { across: [Math.sin(i / seg2 * 6.283), 0, -Math.cos(i / seg2 * 6.283)] });
  }
  lathe(b, CX, CZ, [[rd + .25, D0 - .2], [rd + .25, D0 + .22], [rd - .1, D0 + .22]], WHITE, { sides: 48 });
  // Paved terrace that widens round the east side.
  for (let i = 0; i < 8; i++) { const [p, q] = [i, i + 1].map(k => (-6 + 40 * k / 8) * Math.PI / 180), w = a => R + .5 + 6.4 * Math.sin(Math.min(1, (a * 180 / Math.PI + 6) / 16) * Math.PI / 2), c = tone(0x9c8d79, .95 + .1 * (i % 2)), n = [Math.cos(p), 0, Math.sin(p)];
    b.pushQuad(0, P(p, .16, R + .4), P(p, .16, w(p)), P(q, .16, w(q)), P(q, .16, R + .4), c, [0, 1, 0]); b.pushQuad(0, P(p, -2.5, w(p)), P(p, .16, w(p)), P(q, .16, w(q)), P(q, -2.5, w(q)), STONE, n); }
  // Entrance: set back glass hall, steel portal and stone steps.
  const a0 = FRONT - DOOR / N * Math.PI * 2, a1 = FRONT + DOOR / N * Math.PI * 2, H = Y0 + 5 * ROW, X = Math.sin(DOOR / N * Math.PI * 2) * R, zf = -R * Math.cos(DOOR / N * Math.PI * 2), zi = zf + 1.1;
  for (const s of [-1, 1]) b.pushQuad(0, [s * X, .1, zf], [s * X, H, zf], [s * X, H, zi], [s * X, .1, zi], STONE, [-s, 0, 0]);
  b.pushQuad(0, [-X, H, zf], [X, H, zf], [X, H, zi], [-X, H, zi], WHITE, [0, -1, 0]); { const m = 8; for (let i = 0; i < m; i++) { const [p, q] = [i, i + 1].map(k => a0 + (a1 - a0) * k / m); b.pushTri(0, P(p, H, R), P(q, H, R), [0, H, zf], WHITE, [0, -1, 0]); } }
  b.pushQuad(GLASS, [-X, .95, zi], [X, .95, zi], [X, H, zi], [-X, H, zi], 0x567079, [0, 0, -1]);
  for (let k = 0; k <= 10; k++) { const x = -X + X * k / 5; addBox(k % 2 ? d : b, x - .05, x + .05, .95, H, zi - .12, zi, 0xc4c6c4); }
  for (const y of [.95, 3.25]) addBox(b, -X, X, y, y + .12, zi - .13, zi, 0xc4c6c4);
  for (const i of [-4, -3, -1, 0, 2, 3]) b.pushQuad(GLOW, [X * i / 5 + .1, 3.45, zi - .02], [X * (i + 1) / 5 - .1, 3.45, zi - .02], [X * (i + 1) / 5 - .1, H - .15, zi - .02], [X * i / 5 + .1, H - .15, zi - .02], 0x66757a, [0, 0, -1]);
  for (let i = 0; i < 24; i++) { const [p, q] = [i, i + 1].map(k => k / 24 * Math.PI * 2); b.pushQuad(GLOW, at(p, rd + .27, D0 - .05), at(p, rd + .27, D0 + .08), at(q, rd + .27, D0 + .08), at(q, rd + .27, D0 - .05), 0xb9ad92, [Math.cos(p), 0, Math.sin(p)]); }
  for (const x of [-1.1, 1.1]) { addBox(b, x - .95, x + .95, .97, 3.2, zi - .2, zi - .1, 0x7d8384); b.pushQuad(GLASS, [x - .85, 1.05, zi - .21], [x + .85, 1.05, zi - .21], [x + .85, 3.1, zi - .21], [x - .85, 3.1, zi - .21], 0x6f8890, [0, 0, -1]); for (const s of [-1, 1]) addBox(d, x + s * .12 - .02, x + s * .12 + .02, 1.7, 2.5, zi - .28, zi - .24, 0xd6d8d6); }
  const zo = -R - 2.2; addBox(b, -X - .4, X + .4, 4.35, 4.72, zo, zf + .3, METAL, 0, { bottom: true });
  for (const x of [-X + .3, X - .3]) { addPolyFrustum(b, { cx: x, cz: zo + .5, y0: .1, y1: 4.4, r0: .16, r1: .16, sides: 8, hex: 0x8f9596 }); }
  for (let k = 0; k < 4; k++) b.pushQuad(GLOW, [-5 + k * 3 + .3, 4.34, zo + 1.4], [-5 + k * 3 + .7, 4.34, zo + 1.4], [-5 + k * 3 + .7, 4.34, zo + 1.8], [-5 + k * 3 + .3, 4.34, zo + 1.8], 0xe8d9b0, [0, -1, 0]);
  addBox(b, -X - .6, X + .6, -2.5, .95, zf - 2.6, zi, 0xb0aca2); for (let i = 0; i < 5; i++) addBox(b, -X - .6 + i * .12, X + .6 - i * .12, -.6, .95 - .16 * (i + 1), zf - 2.6 - .36 * (i + 1), zf - 2.6 - .36 * i, tone(0xb0aca2, i % 2 ? .95 : 1.02));
  for (const s of [-1, 1]) for (const h of [.5, .95]) ribbon(d, [[s * X, .95 + h, zf - 2.5], [s * X, .05 + h, zf - 4.4]], .05, 0x9da3a4);
  // Side doors and roof plant.
  for (const [a, w] of [[.35, 1.1], [2.75, 1.1], [Math.PI / 2 + .2, 1.5]]) { const c = Math.cos(a), s = Math.sin(a), q = (u, y, o) => [c * (R + o) - s * u, y, s * (R + o) + c * u]; b.pushQuad(0, q(-w, .1, .16), q(w, .1, .16), q(w, 2.6, .16), q(-w, 2.6, .16), 0x73787a, [c, 0, s]); d.pushQuad(0, q(-.02, .1, .18), q(.02, .1, .18), q(.02, 2.5, .18), q(-.02, 2.5, .18), 0x4d5254, [c, 0, s]); b.pushQuad(0, q(-w - .3, 2.75, .1), q(w + .3, 2.75, .1), q(w + .3, 2.75, 1.2), q(-w - .3, 2.75, 1.2), METAL, [0, 1, 0]); }
  for (const [x, z, w, l] of [[-14.6, -11.6, 1.5, 1.1], [-12.2, -13.6, 1.3, .9]]) { addBox(b, x - w / 2, x + w / 2, TOP + .1, TOP + 1.5, z - l / 2, z + l / 2, 0xa7aaa8); }
  return L;
}
