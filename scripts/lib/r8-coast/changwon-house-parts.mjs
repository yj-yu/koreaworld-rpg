// Front gate and long hall of Changwon House after visitor photos of the site (looked at only, see changwon-house.mjs).
import { addBox, addPolyFrustum } from '../leveled-kit.mjs';
import { C, place, outEdges, tone } from '../r6-changwon/timber.mjs';
import { lightRoof } from './light-roof.mjs';
import { wing } from '../r6-changwon/parts.mjs';
import { write } from './letters.mjs';

const WOOD = 0x4d3427, WHITE = 0xd9d6cd, BRICK = 0x80594a, STONE = 0xa9a49a;

/** Lattice window in a frame: k = level for the bars. */
function lattice({ b, d }, e, s0, s1, y0, y1, leaves, bars, o = .03) {
  e.quad(b, s0, s1, y0, y1, o, 0x9c9486); const w = (s1 - s0) / leaves;
  for (let i = 0; i <= leaves; i++) e.quad(b, Math.max(s0, s0 + i * w - .045), Math.min(s1, s0 + i * w + .045), y0, y1, o + .03, WOOD);
  for (let i = 0; i < leaves; i++) for (let k = 1; k <= bars; k++) { const s = s0 + (i + k / (bars + 1)) * w; e.quad(d, s - .014, s + .014, y0, y1, o + .012, tone(WOOD, .9)); }
  for (const t of [.12, .88]) e.quad(d, s0, s1, y0 + (y1 - y0) * t - .03, y0 + (y1 - y0) * t + .012, o + .016, tone(WOOD, .9));
}

/** Raised middle bay on posts 3.5 m apart with an open rod screen over the door, one lower bay on each side. */
export function frontGate(L, { y = 0, deep = -3, dep = 2.7 }) {
  const { b, d } = L, H = 1.75, X = 4.65, T = 4.12, S = 2.95, z1 = dep / 2;
  for (const e of outEdges(-X - .4, X + .4, -z1 - .5, z1 + .5)) e.quad(b, 0, e.len, y + deep, y, 0, 0x9a958b);
  b.pushQuad(0, [-X - .4, y, -z1 - .5], [-X - .4, y, z1 + .5], [X + .4, y, z1 + .5], [X + .4, y, -z1 - .5], 0xaaa69b, [0, 1, 0]);
  for (const s of [-1, 1]) for (const z of [-z1, z1]) for (const [x, h] of [[H, T], [X, S]]) { addPolyFrustum(b, { cx: s * x, cz: z, y0: y + .1, y1: y + h, r0: .155, r1: .145, sides: 6, hex: WOOD, capTop: false }); addPolyFrustum(d, { cx: s * x, cz: z, y0: y, y1: y + .17, r0: .3, r1: .24, sides: 6, hex: 0xb5b0a4 }); }
  // Low bays: white panels in dark timber, a window between two small panels above.
  for (const s of [-1, 1]) {
    for (const e of outEdges(Math.min(s * H, s * X), Math.max(s * H, s * X), -z1, z1)) {
      const long = e.len > dep + .1, n = e.len; e.quad(b, 0, n, y, y + .24, 0, 0x6f6a63); e.quad(b, 0, n, y + .24, y + S, 0, WOOD);
      const a = .3, c = n - .3; e.quad(b, a, c, y + .4, y + 1.68, .015, WHITE);
      if (!long) { e.quad(b, a, c, y + 1.86, y + 2.4, .015, WHITE); continue; }
      const u = .62; e.quad(b, a, a + u, y + 1.86, y + 2.4, .015, WHITE); e.quad(b, c - u, c, y + 1.86, y + 2.4, .015, WHITE);
      for (const v of [0, 1]) { const s0 = a + u + .16 + v * (n - 2 * a - 2 * u - .2) / 2, s1 = s0 + (n - 2 * a - 2 * u - .44) / 2; e.quad(b, s0, s1, y + 1.93, y + 2.33, .02, 0xb7b0a0); for (let k = 1; k < 5; k++) e.quad(d, s0 + (s1 - s0) * k / 5 - .016, s0 + (s1 - s0) * k / 5 + .016, y + 1.93, y + 2.33, .03, tone(WOOD, .8)); for (const t of [.33, .67]) e.quad(d, s0, s1, y + 1.93 + .4 * t - .01, y + 1.93 + .4 * t + .01, .03, tone(WOOD, .8)); }
      e.bar(b, -.1, n + .1, y + 2.62, y + S, 0, .1, tone(WOOD, .86)); e.bar(d, 0, n, y + 1.7, y + 1.84, 0, .05, tone(WOOD, 1.1)); e.quad(d, 0, n, y + .1, y + .125, .012, 0x4f4b46);
    }
    place(L, { x: s * 3.72 }, () => lightRoof(L, { X: 1.9, Z: z1 + .95, y: y + S - .06, h: 1.42, wx: X - 3.72, wz: z1, gap: .55, lift: .12, gable: WHITE }));
    for (const x of [H, X]) for (const [y0, hex] of [[2.17, 0x355a96], [1.92, 0x9c4038]]) addBox(b, s * x - .1, s * x + .1, y + y0, y + y0 + .25, z1 + .15, z1 + .3, hex, 0, { bottom: true });
  }
  // Middle bay: lintel, rods with the garden seen through them, board and beams.
  for (const z of [-z1, z1]) { addBox(b, -H, H, y + 3.12, y + T, z - .11, z + .11, WOOD, 0, { bottom: true }); if (z > 0) addBox(d, -H, H, y + 3.12, y + 3.26, z + .1, z + .17, tone(WOOD, 1.15)); }
  addBox(b, -H, H, y + 2.5, y + 2.68, -.1, .1, WOOD, 0, { bottom: true }); addBox(b, -H, H, y, y + .12, -.1, .1, tone(WOOD, .9)); addBox(b, -H, H, y + 3.12, y + 3.28, -.09, .09, WOOD, 0, { bottom: true });
  for (let i = 1; i < 13; i++) { const x = -H + i * 2 * H / 13; b.pushQuad(0, [x - .022, y + 2.66, 0], [x + .022, y + 2.66, 0], [x + .022, y + 3.14, 0], [x - .022, y + 3.14, 0], tone(WOOD, .8), [0, 0, 1]); }
  for (const s of [-1, 1]) { b.pushQuad(0, [s * H, y, -z1], [s * H, y, z1], [s * H, y + T, z1], [s * H, y + T, -z1], WOOD, [-s, 0, 0]); addBox(b, s * (H - .2) - .035, s * (H - .2) + .035, y + .14, y + 2.5, -z1 + .1, -.1, tone(WOOD, 1.12), 0, { bottom: true }); for (const u of [.7, 1.8]) addBox(d, s * (H - .26) - .03, s * (H - .26) + .03, y + u, y + u + .1, -z1 + .14, -.14, 0x34291f); addBox(d, s * (H - .11) - .11, s * (H - .11) + .11, y + .1, y + 2.5, -.06, .06, WOOD); }
  { const z = z1 + .13; addBox(b, -1, 1, y + 3.26, y + 3.78, z, z + .07, 0x3a2019, 0, { bottom: true }); b.pushQuad(0, [-.92, y + 3.31, z + .078], [.92, y + 3.31, z + .078], [.92, y + 3.73, z + .078], [-.92, y + 3.73, z + .078], 0x171513, [0, 0, 1]);
    write(d, (x, v) => [x, y + 3.35 + v, z + .086], [['창', -.8, 0, .34], ['원', -.35, 0, .34], ['의', .06, .02, .3], ['집', .47, 0, .34]], 0xe0d3ae, [0, 0, 1], .11); }
  lightRoof(L, { X: 2.8, Z: z1 + 1.05, y: y + T - .05, h: 1.68, wx: H + .1, wz: z1, gap: .47, lift: .24, gable: WOOD });
}

/** Seven bays under a hip and gable roof: doors between white panels at the ends, lattice windows over brick in the middle. */
export function longHall(L, { y = 0, w = 24.8, z = 5.6, deep = -3.5, h = 2.75 }) {
  const { b, d } = L, top = y + h, n = 7, q = w / n, g = y - .32;
  for (const e of outEdges(-w / 2 - .6, w / 2 + .6, -z / 2 - .5, z / 2 + .75)) e.quad(b, 0, e.len, deep, g, 0, tone(STONE, .94));
  b.pushQuad(0, [-w / 2 - .6, g, -z / 2 - .5], [-w / 2 - .6, g, z / 2 + .75], [w / 2 + .6, g, z / 2 + .75], [w / 2 + .6, g, -z / 2 - .5], 0xb4afa4, [0, 1, 0]);
  outEdges(-w / 2, w / 2, -z / 2, z / 2).forEach((e, i) => {
    e.quad(b, 0, e.len, g, top, 0, i === 0 ? WOOD : WHITE); e.quad(b, 0, e.len, top - .42, top, .06, WOOD); const m = i % 2 ? 2 : n, r = e.len / m;
    if (i) { e.quad(b, 0, e.len, g, y + .3, .012, BRICK); e.quad(b, 0, e.len, y + .3, y + .44, .03, WOOD); }
    for (let k = 0; k <= m; k++) e.quad(b, Math.max(-.12, k * r - .14), Math.min(e.len + .12, k * r + .14), g, top, .1, WOOD);
    if (i) { if (i === 2) for (const k of [1, 3, 5]) lattice(L, e, (k + .3) * r, (k + .7) * r, y + 1.1, y + 1.95, 2, 2); return; }
    for (let k = 0; k < n; k++) { const s0 = k * r + .2, s1 = (k + 1) * r - .2, door = k < 2, wide = k > 1 && k < 5, y0 = door ? y - .1 : y + .42, y1 = top - .5;
      if (!door) { e.quad(b, s0, s1, g, y0 - .14, .015, BRICK); for (const v of [.16, .32]) e.quad(d, s0, s1, g + v, g + v + .018, .022, 0xa08a7c); if (k > 2) e.quad(d, (s0 + s1) / 2 - .12, (s0 + s1) / 2 + .12, g + .2, g + .36, .026, 0x2c2622); }
      if (wide) { lattice(L, e, s0, s1, y0, y1, 4, 3); continue; }
      const p = (s1 - s0) * .2; lattice(L, e, s0 + p + .1, s1 - p - .1, y0, y1, 2, 4);
      for (const [a, c] of [[s0, s0 + p], [s1 - p, s1]]) { const mid = (y0 + y1) / 2; e.quad(b, a, c, y0 + .06, mid - .06, .02, WHITE); e.quad(b, a, c, mid + .06, y1 - .04, .02, WHITE); }
    }
  });
  for (const k of [1.5, 3.5, 5.5]) addBox(b, -w / 2 + k * q - .85, -w / 2 + k * q + .85, g, g + .22, z / 2 + .2, z / 2 + .62, 0xc9c5bb);
  wing(L, w / 2 + 1.35, z / 2 + 1.3, top - .02, 2.35, { kind: 'paljak', wx: w / 2, wz: z / 2, g: .5, gap: 1.45, lift: .3, ridgeLift: .22, soffit: C.woodDark, rafters: 0 });
}
