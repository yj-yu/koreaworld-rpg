// Film set of the blue tiled office. x east, z south, front faces south. Origin in front of the entrance hall.
import { addBox, ribbon, edge, slab } from '../leveled-kit.mjs';
import { paljak, place } from './giwa.mjs';

const STONE = 0xc4c1b8, PALE = 0xd6d4cc, GLASS = 0x37444c, TILE = [0x23669f, 0x2f7ab2, 0x1f5d93, 0x2a72ab], TIP = 0x245f96;

/** Wall face with columns between bays of recessed windows. */
function bays({ b, d }, p, q, n, y0, y1, { col = .7, sill = .9, head = .75, tone, doors = [] } = {}) {
  const e = edge(p, q, 1), w = e.len / n, dep = .35;
  e.quad(b, 0, e.len, y1 - head, y1, -dep + .2, PALE);
  for (let i = 0; i < n; i++) {
    const s = i * w + col / 2, t = (i + 1) * w - col / 2, lo = doors.includes(i) ? .05 : sill;
    e.quad(b, s, t, y0, y0 + lo, -dep + .15, STONE);
    e.quad(b, s, t, y0 + lo, y1 - head, -dep, tone(GLASS));
    const T = y1 - head - (y1 - head - y0 - lo) * .26;
    e.quad(d, s, t, T - .07, T + .07, -dep + .06, PALE);
    for (const k of [.33, .67]) e.quad(d, s + (t - s) * k - .04, s + (t - s) * k + .04, y0 + lo, y1 - head, -dep + .05, 0xc2c0b9);
    e.quad(d, s, s + .1, y0 + lo, y1 - head, -dep + .05, 0xc2c0b9); e.quad(d, t - .1, t, y0 + lo, y1 - head, -dep + .05, 0xc2c0b9);
  }
  for (let i = 0; i <= n; i++) {
    const s = Math.max(col / 2, Math.min(e.len - col / 2, i * w));
    e.quad(b, s - col / 2, s + col / 2, y0, y1, .1, STONE);
    for (const [k, o] of [[-1, -1], [1, 1]]) d.pushQuad(0, e.p(s + k * col / 2, y0, .1), e.p(s + k * col / 2, y1, .1), e.p(s + k * col / 2, y1, -dep), e.p(s + k * col / 2, y0, -dep), 0xaeaba2, [e.dx * o, 0, e.dz * o]);
    e.bar(d, s - col / 2 - .08, s + col / 2 + .08, y0, y0 + .3, .1, .18, 0xb5b2a9);
    e.bar(d, s - col / 2 - .1, s + col / 2 + .1, y1 - .5, y1 - .15, .1, .3, PALE);
  }
}

function balustrade({ b, d }, p, q) {
  const e = edge(p.slice(0, 2), q.slice(0, 2), 1), y = p[2], n = Math.max(1, Math.round(e.len / 2.6));
  e.bar(b, 0, e.len, y + .92, y + 1.12, -.25, .05, PALE); e.quad(b, 0, e.len, y, y + .18, .02, PALE);
  for (let i = 0; i <= n; i++) { const s = Math.min(e.len - .15, Math.max(.15, i / n * e.len)); e.bar(b, s - .15, s + .15, y, y + 1.3, -.28, .08, PALE); }
  for (let i = 0; i < n * 5; i++) { const s = (i + .5) / (n * 5) * e.len; ribbon(d, [e.p(s, y + .18, -.05), e.p(s, y + .92, -.05)], .14, 0xc9c7bf, { across: [e.dx, 0, e.dz] }); }
}

export function bluehouse(L) {
  const { b, d } = L, rnd = b.rng;
  const tone = (h, a = .1) => { const k = 1 - a + rnd() * a * 2; return [16, 8, 0].reduce((s, n) => s | Math.round((h >> n & 255) * k) << n, 0); };
  const box = (x0, x1, y0, y1, z0, z1, h, top = true) => addBox(b, x0, x1, y0, y1, z0, z1, h, 0, { top });
  const TY = 5.2, MZ = -15.7, wx = 15.6, wz = 8.9;
  // Main hall: only the upper floor shows over the entrance storey in front.
  const ring = [[-wx, MZ - wz], [wx, MZ - wz], [wx, MZ + wz], [-wx, MZ + wz]];
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % 4], e = edge(p, q, 1);
    if (i !== 2) e.quad(b, 0, e.len, -7, TY, 0, tone(STONE, .03));
    bays(L, p, q, i % 2 ? 5 : i ? 9 : 4, TY, 9.9, { tone, doors: i === 2 ? [4] : [] });
    e.bar(b, 0, e.len, 9.6, 10.15, 0, .55, PALE);
    if (i !== 2) e.bar(b, 0, e.len, TY - .35, TY, 0, .25, PALE);
  });
  paljak(L, place([0, 0, MZ]), { W: 19.8, D: 12.6, L: 13.3, g: 6.7, ye: 10.1, yr: 17.9, lift: .95, w: .95, tile: TILE, wallW: wx + .4, wallD: wz + .4, rw: .62, rafters: 1.8, tip: { h: 1.5, hex: TIP }, thick: .38 });
  // Wings with the gable end to the front.
  for (const s of [-1, 1]) {
    const cx = s * 27.1, hx = 5.6, z0 = 2, z1 = 18, r = [[cx - hx, z0], [cx + hx, z0], [cx + hx, z1], [cx - hx, z1]];
    r.forEach((p, i) => { bays(L, p, r[(i + 1) % 4], i % 2 ? 6 : i ? 4 : 2, .5, 5.2, { tone, col: .55 }); const e = edge(p, r[(i + 1) % 4], 1); e.bar(b, 0, e.len, 4.95, 5.4, 0, .4, PALE); });
    box(cx - hx - .9, cx + hx + .9, -8.5, .5, z0 - .9, z1 + .9, 0xb3afa5);
    for (let k = 0; k < 2; k++) addBox(d, cx - 1.6, cx + 1.6, -.4, .25 - k * .25, z1 + .9, z1 + 1.25 + k * .35, 0xbdb9af);
    paljak(L, place([cx, 0, 10], true), { W: 10.8, D: 8.4, L: 6.8, g: 5, ye: 5.35, yr: 10.9, lift: .8, w: 1.2, seg: 2, tile: TILE, wallW: 8.3, wallD: hx + .3, rw: .55, rafters: 1.8, tip: { h: 1.2, hex: TIP }, thick: .32 });
    // Flat roofed links beside the main hall.
    const a = s * wx, c = s * 32.4, x0 = Math.min(a, c), x1 = Math.max(a, c);
    box(x0, x1, -7, 4.3, -10.6, -1, tone(STONE, .02)); slab(b, [[x0 + .3, -10.3], [x1 - .3, -10.3], [x1 - .3, -1.3], [x0 + .3, -1.3]], 4.33, 0x9b988f);
  }
  // Entrance storey with its roof terrace.
  const f = MZ + wz, z = 2.5, X = 18.2;
  for (const s of [-1, 1]) bays(L, s < 0 ? [-5.4, z] : [X, z], s < 0 ? [-X, z] : [5.4, z], 4, .15, 4.6, { tone });
  // Outward side of those two walls is the south, set by the edge direction above.
  for (const s of [-1, 1]) { const e = s < 0 ? edge([-X, f], [-X, z], -1) : edge([X, f], [X, z], 1); e.quad(b, 0, e.len, -7, TY, 0, STONE); }
  { const e = edge([5.4, z], [-5.4, z], 1); e.quad(b, 0, e.len, 3.6, 4.7, -.2, PALE); for (let i = 0; i < 6; i++) { e.quad(b, i * 1.8 + .08, i * 1.8 + 1.72, .3, 3.6, -.3, tone(0x2f3a40)); e.quad(b, i * 1.8 - .08, i * 1.8 + .08, .15, 3.6, -.22, 0x8f7a55); } }
  slab(b, [[-X, f], [X, f], [X, z], [-X, z]], TY - .02, 0xaaa69c);
  { const e = edge([X + .2, z + .3], [-X - .2, z + .3], 1); e.quad(b, 0, e.len, 4.6, TY, 0, PALE); b.pushQuad(0, e.p(0, 4.6, 0), e.p(e.len, 4.6, 0), e.p(e.len, 4.6, -.4), e.p(0, 4.6, -.4), 0xaeaba2, [0, -1, 0]); }
  for (const s of [-1, 1]) balustrade(L, s < 0 ? [-3, z + .1, TY] : [X, z + .1, TY], s < 0 ? [-X, z + .1, TY] : [3, z + .1, TY]);
  // Carriage porch: pairs of square columns and a deep flat roof with a carved band.
  const P = 5.4, Z = 12;
  box(-P, P, 3.9, TY, z + .3, Z, PALE); slab(b, [[-P, z + .3], [P, z + .3], [P, Z], [-P, Z]], 3.9, 0xa9a59b, { down: true });
  slab(b, [[-P + .5, z + .3], [P - .5, z + .3], [P - .5, Z - .5], [-P + .5, Z - .5]], TY + .02, 0xb7aa99);
  for (const x of [-4.7, 4.7]) for (const v of [5.6, 11.3]) box(x - .42, x + .42, 0, 3.9, v - .42, v + .42, STONE, false);
  { const e = edge([P, Z], [-P, Z], 1); for (let i = 0; i < 7; i++) e.quad(b, .5 + i * 1.42, 1.5 + i * 1.42, 4.45, 4.85, .02, 0xa39f94); }
  for (const x of [-3.6, 0, 3.6]) { box(x - .12, x + .12, TY, TY + .9, Z - .6, Z - .36, 0x7e8a8a); addBox(b, x - .24, x + .24, TY + .9, TY + 1.35, Z - .72, Z - .24, 0xf2ead2, 2); }
  // Forecourt on a low retaining wall, with the stair to the lawn.
  const pl = [[-17.2, z], [17.2, z], [16, 10.4], [11, 15.6], [-11, 15.6], [-16, 10.4]];
  slab(b, pl, .14, 0xb9ab9b);
  pl.forEach((p, i) => { if (i) edge(p, pl[(i + 1) % 6], 1).quad(b, 0, edge(p, pl[(i + 1) % 6], 1).len, -6.5, .14, 0, 0xa8a396); });
  for (let k = 0; k < 6; k++) box(-2.2, 2.2, -6, -.02 - k * .16, 15.6 + k * .34, 15.6 + (k + 1) * .34, tone(0xbab6ac, .03));
  for (const s of [-1, 1]) box(s * 2.2 - .2 * (s < 0) * 2, s * 2.2 + .2 * (s > 0) * 2, -4, .4, 15.6, 17.7, 0xaeaaa0);
}
