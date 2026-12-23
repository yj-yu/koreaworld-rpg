// Bujeon Market, the middle hall of Bujeon Market Town, with its covered lane.
// Facts: six markets joined in August 2006, about 3,220 shops; the covered middle lane opened in late April 2008.
//   https://www.kookje.co.kr/news2011/asp/newsbody.asp?code=0200&key=20080807.22010214751
// Plan: OpenStreetMap outline of the hall (77.5 x 36 m, 11 m in the game map) and the 5.8 m lane on its west side.
// Estimated: three floors, shop widths, signs, awnings, goods, arcade height and hoops, gate boards, roof clutter, colours.
import { createLeveled, GLASS, GLOW, ribbon, slab, surface, tube, walls, mulberry32 } from '../leveled-kit.mjs';
import { lettering } from '../nampo/jamo.mjs';
import { blend } from './common.mjs';
import { frame, lip, step } from './frame.mjs';

const WALL = 0xc4bba9, TRIM = 0xa79f90, WHITE = 0xd0d0ca, STEEL = 0x8f979a, DARK = 0x55565a;
const SIGN = [0x3a6d56, 0x9a4238, 0x37607e, 0xcfc9ba, 0xb98b38, 0xcfc9ba, 0x54708a, 0x8a5538];
const GOODS = [0xa8453a, 0xd09a42, 0x6b8f48, 0xc9bf9f, 0x7a4f6d, 0xb5713c, 0x4f7a4a, 0xcdb66a];
const CLOTH = [0x3f7a63, 0xa85a48, 0x4d7391, 0xc7bda5];
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .82, metal: .02 }, emissive: [1, .9, .7] }), { b, d } = L, rng = mulberry32(83), pick = a => a[Math.floor(rng() * a.length)];
  // Local x runs along the hall to the south-south-east, +z is the covered lane, -z the wide market street.
  const F = frame(61.15), { P, V, ring, box } = F, X = 38.7, Z = 18, G = 4.1, F2 = 7.55, TOP = 11;
  box(b, -X + 1.2, X - 1.2, -5, G, -Z + 1.2, Z - 1.2, 0x6a635a, { top: false });
  walls(ring(-X, X, -Z, Z), (e, side) => {
    const lane = side === 2, n = Math.round(e.len / 4.3), w = e.len / n;
    e.quad(b, 0, e.len, -5, .12, 0, 0x8a857b);
    b.pushQuad(0, e.p(0, G - .6, -1.2), e.p(e.len, G - .6, -1.2), e.p(e.len, G - .6, 0), e.p(0, G - .6, 0), 0x7c776d, [0, -1, 0]);
    b.pushQuad(0, e.p(0, .12, -1.2), e.p(e.len, .12, -1.2), e.p(e.len, .12, 0), e.p(0, .12, 0), 0x8f8a80, [0, 1, 0]);
    for (let k = 0; k < n; k++) {
      const a = k * w, c = a + w, m = (a + c) / 2, kind = rng(), gate = k === n >> 1;
      e.bar(b, Math.max(0, a - .2), a + .2, .12, G - .6, -1.2, .02, TRIM); if (k === n - 1) e.quad(b, c - .2, c, .12, G - .6, .02, TRIM);
      // Shop sign, goods, shutter or lit stall.
      const sg = pick(SIGN); e.bar(b, a + .12, c - .12, G - .6, G + .45, 0, .22, gate ? 0x37607e : sg);
      e.quad(d, a + .5, a + .5 + (w - 1) * (.5 + rng() * .5), G - .25, G + .1, .24, sg === 0xcfc9ba && !gate ? 0x8a4238 : 0xdad6c8);
      if (gate) { e.quad(b, a + .3, c - .3, .12, G - .7, -1.15, 0x77715f, GLOW); e.quad(d, m - .06, m + .06, .12, G - .7, -1.1, DARK); }
      else if (kind < .16) { e.quad(b, a + .2, c - .2, .12, G - .6, -.1, 0x98a0a0); for (let y = .5; y < 3.4; y += .55) e.quad(d, a + .2, c - .2, y, y + .05, -.08, 0x7a8283); }
      else {
        const lit = rng() < .5; e.quad(b, a + .2, c - .2, 1.2, 3.3, -1.14, lit ? 0x76705f : 0x4a4740, lit ? GLOW : 0);
        lip(b, e, a + .4, c - .4, .12, .78, .75, 0x7d705f, -.7);
        for (let s = a + .45; s < c - .9; s += .8) { const h = pick(GOODS); step(d, e, s, s + .7, .78, .9 + rng() * .16, .72, h, .1); step(d, e, s, s + .7, .84, 1.06 + rng() * .14, .05, pick(GOODS), -.6); }
        for (const y of [1.7, 2.35]) { e.quad(d, a + .3, c - .3, y - .06, y, -.92, 0xa49c8c); for (let s = a + .4; s < c - .9; s += 1.6) e.quad(d, s, s + 1.35, y, y + .22 + rng() * .2, -.95, pick(GOODS)); }
        // Awning with a hanging front edge and thin stays.
        const hex = pick(CLOTH), o = lane ? 1.0 : 2.3, y0 = G - .62, y1 = y0 - (lane ? .35 : .7);
        b.pushQuad(0, e.p(a + .1, y0, .2), e.p(c - .1, y0, .2), e.p(c - .1, y1, o), e.p(a + .1, y1, o), hex); e.quad(b, a + .1, c - .1, y1 - .22, y1, o, blend(hex, 0xffffff, .12));
        for (let s = a + .5; s < c - .4; s += 1.5) d.pushQuad(0, e.p(s, y0 + .012, .2), e.p(s + .75, y0 + .012, .2), e.p(s + .75, y1 + .012, o), e.p(s, y1 + .012, o), blend(hex, 0xe0dccf, .7));
        for (const s of [a + .16, c - .16]) ribbon(d, [e.p(s, y0 - .7, .05), e.p(s, y1, o - .05)], .05, STEEL);
      }
      // Two upper floors: window strips, air units, a few hung boards.
      for (const [f, y] of [G + .45, F2].entries()) { const h = f ? TOP - F2 : F2 - G - .45; e.quad(b, a, c, y, y + h * .34, 0, WALL); e.quad(b, a, c, y + h * .84, y + h, 0, WALL); e.quad(b, a, a + .45, y + h * .34, y + h * .84, 0, WALL); e.quad(b, c - .45, c, y + h * .34, y + h * .84, 0, WALL);
        const on = rng() < .2, y2 = y + h * .34, y3 = y + h * .84; e.quad(b, a + .2, c - .2, y2 - .15, y3 + .15, -.14, on ? 0x74868b : blend(0x46585f, 0x78898c, rng() * .6), on ? GLOW : GLASS);
        lip(d, e, a + .4, c - .4, y2 - .1, y2, .12, WHITE, -.14); for (const u of [.25, .5, .75]) e.quad(d, a + .45 + (w - .9) * u - .035, a + .45 + (w - .9) * u + .035, y2, y3, -.1, WHITE); e.quad(d, a + .45, c - .45, y3 - .5, y3 - .43, -.1, WHITE);
        if (rng() < .3) { const s = a + .6 + rng() * (w - 2); step(d, e, s, s + .85, y + .12, y + .7, .42, 0xbfc0ba); e.quad(d, s + .12, s + .6, y + .19, y + .63, .43, 0x6c7376); } }
    }
    lip(b, e, 0, e.len, F2 - .12, F2 + .16, .16, TRIM); lip(b, e, -.2, e.len + .2, TOP, TOP + .95, .2, WALL); e.quad(d, 0, e.len, TOP + .1, TOP + .2, .22, TRIM);
    b.pushQuad(0, e.p(-.2, TOP + .95, .2), e.p(e.len + .2, TOP + .95, .2), e.p(e.len, TOP + .95, -.25), e.p(0, TOP + .95, -.25), TRIM, [0, 1, 0]); e.quad(b, 0, e.len, TOP, TOP + .95, -.25, WALL);
    for (let s = 8.6; s < e.len; s += 17.2) ribbon(d, [e.p(s, .2, .12), e.p(s, TOP, .12)], .12, 0x8a8f8f, { across: V(1, 0, 0) });
  });
  slab(b, ring(-X, X, -Z, Z), TOP + .02, 0x74877a);
  // Street front: name board across the middle bays, ends in white frames.
  const s0 = F.line([-X, -Z], [X, -Z], [0, -1]), along = e => (x, y) => e.p(e.len / 2 + x, y, .74);
  s0.bar(b, X - 11, X + 11, TOP - 1.55, TOP + 1.75, .1, .7, 0x355a73); s0.bar(b, X - 11.2, X + 11.2, TOP + 1.75, TOP + 1.95, 0, .85, WHITE); s0.bar(b, X - 11.2, X + 11.2, TOP - 1.75, TOP - 1.55, 0, .85, WHITE);
  { const e = s0, dir = e.p(1, 0, 1).map((v, k) => v - e.p(1, 0, 0)[k]), right = [dir[2], 0, -dir[0]], sgn = right[0] * e.dx + right[2] * e.dz > 0 ? 1 : -1; lettering(b, '부전시장', 2.1, (x, y) => e.p(X + sgn * x, TOP - .95 + y, .74), 0xd6d1bf, { weight: .15, bucket: GLOW }); }
  // Roof: stair houses, water tanks, vents, green waterproof coat with sheds.
  for (const [x0, x1, z0, z1, h] of [[-31, -25, -6, 2, 3], [22, 28, -4, 4, 3], [-8, 7, 6, 13, 2.4]]) { box(b, x0, x1, TOP, TOP + h, z0, z1, 0xb8b0a0); box(b, x0 - .25, x1 + .25, TOP + h, TOP + h + .2, z0 - .25, z1 + .25, TRIM, { bottom: true }); const e = F.line([x0, z0], [x1, z0], [0, -1]); e.quad(d, 1, 2, TOP + .1, TOP + 2.1, .03, 0x5b6d72); e.quad(d, 3, 4.6, TOP + 1.1, TOP + 1.9, .03, 0x46585f); }
  for (const [x, z, hex] of [[-21, -3, 0xc2a044], [-18, -3, 0xc2a044], [31, 1, 0x4f7793]]) { const pts = [P(x, TOP, z), P(x, TOP + 2, z)]; tube(b, pts, 1.15, hex, { sides: 10 }); slab(b, Array.from({ length: 10 }, (_, i) => { const p = P(x, 0, z), a = i * Math.PI / 5; return [p[0] + Math.cos(a) * 1.15, p[2] + Math.sin(a) * 1.15]; }), TOP + 2, blend(hex, 0xffffff, .12)); }
  for (let k = 0; k < 9; k++) { const x = -34 + k * 8, z = k % 2 ? -13 : 14.5; box(d, x, x + 1.3, TOP, TOP + 1.1, z, z + .8, 0xb9bbb6); }
  // Covered lane: steel hoops, pale vault with a raised vent ridge, lamps and hung boards.
  const zc = 22.1, R = 3.85, Y = 7.1, H = 2.3, x0 = -X - 2, x1 = X + 2, arc = (t, k = 1) => [zc - Math.cos(t * Math.PI) * R * k, Y + Math.sin(t * Math.PI) * H * k];
  for (const [t0, t1, lift] of [[0, .4, 0], [.6, 1, 0], [.36, .64, .42]]) for (const k of [1.012, 1]) surface(b, (u, v) => { const [z, y] = arc(k > 1 ? t0 + (t1 - t0) * u : t1 - (t1 - t0) * u, k); return P(x0 + (x1 - x0) * v, y + lift, z); }, 5, 1, k > 1 ? 0xb4bdbb : 0xc6cbc6);
  const N = 14; for (let i = 0; i <= N; i++) {
    const x = x0 + (x1 - x0) * i / N, pts = Array.from({ length: 9 }, (_, k) => { const [z, y] = arc(k / 8, .985); return P(x, y, z); }); ribbon(b, pts, .16, WHITE, { across: V(1, 0, 0) });
    ribbon(b, [P(x, Y, zc - R), P(x, Y, zc + R)], .12, WHITE); for (const s of [-1.9, 0, 1.9]) ribbon(d, [P(x, Y, zc + s), P(x, Y + H * Math.sqrt(1 - (s / R) ** 2), zc + s)], .06, WHITE, { across: V(0, 0, 1) });
    for (const s of [-1, 1]) { const z = zc + s * (R - .12); box(b, x - .12, x + .12, s > 0 ? -4 : 5, Y, z - .12, z + .12, WHITE, { top: false }); if (s > 0) box(d, x - .2, x + .2, 0, .8, z - .2, z + .2, 0xb5893a); }
    if (i < N) { const m = x + 1.4; box(b, m, m + 2.2, 6.2, 6.3, zc - .1, zc + .1, 0xd8d0ba, { bucket: GLOW, bottom: true }); for (const q of [m + .2, m + 2]) ribbon(d, [P(q, 6.3, zc), P(q, Y + H, zc)], .03, DARK, { across: V(1, 0, 0) });
      if (i % 2) { box(b, m + 3.1, m + 3.2, 5.2, 6.1, zc - 1.1, zc + 1.1, pick(SIGN), { bottom: true }); for (const q of [-.9, .9]) ribbon(d, [P(m + 3.15, 6.1, zc + q), P(m + 3.15, Y + 1.6, zc + q)], .03, DARK, { across: V(0, 0, 1) }); }
      // Stall row between the outer posts.
      box(b, x + .6, x + 5, -1, .72, zc + 2.65, zc + 3.75, pick([0x7d705f, 0x5f7486, 0x86806f])); for (let q = x + .7; q < x + 4.4; q += 1.42) for (const z of [2.7, 3.24]) box(d, q, q + 1.3, .72, .86 + rng() * .2, zc + z, zc + z + .48, pick(GOODS));
      const c = pick(CLOTH); b.pushQuad(0, P(x + .5, 2.5, zc + 2.3), P(x + 5.1, 2.5, zc + 2.3), P(x + 5.1, 2.95, zc + 3.75), P(x + .5, 2.95, zc + 3.75), c, [0, 1, 0]); b.pushQuad(0, P(x + .5, 2.3, zc + 2.3), P(x + 5.1, 2.3, zc + 2.3), P(x + 5.1, 2.5, zc + 2.3), P(x + .5, 2.5, zc + 2.3), blend(c, 0xffffff, .15), V(0, 0, -1)); for (const q of [x + .55, x + 5.05]) box(d, q - .03, q + .03, 0, 2.45, zc + 2.36, zc + 2.42, STEEL, { top: false }); }
  }
  for (const s of [-1, 1]) ribbon(b, [P(x0, Y, zc + s * R), P(x1, Y, zc + s * R)], .3, WHITE);
  // Gate boards at both ends of the lane.
  for (const s of [-1, 1]) {
    const x = s > 0 ? x1 + .35 : x0 - .35, e = F.line([x, zc - 4.1], [x, zc + 4.1], [s, 0]);
    for (const q of [.45, e.len - .45]) e.bar(b, q - .3, q + .3, q < 1 ? 0 : -4, 8.4, -.25, .25, 0xb9bdbb);
    e.bar(b, 0, e.len, 5.5, 7.7, -.3, .3, 0x3f7560); e.quad(b, 0, e.len, 5.5, 7.7, -.3, 0x3f7560); e.bar(b, -.2, e.len + .2, 7.7, 7.95, -.4, .4, WHITE); e.bar(b, -.2, e.len + .2, 5.25, 5.5, -.4, .4, WHITE);
    const hoop = Array.from({ length: 11 }, (_, k) => { const [z, y] = arc(k / 10, 1.16); return P(x, y + .7, z); }); tube(b, hoop, .16, 0xb98b38, { sides: 5 });
    for (let k = 1; k < 8; k++) { const [z, y] = arc(k / 8, 1.14); ribbon(d, [P(x, 7.95, zc + (z - zc) * .3), P(x, y + .7, z)], .07, WHITE, { across: V(0, 0, 1) }); }
    const out = V(s, 0, 0), sgn = out[2] * e.dx - out[0] * e.dz > 0 ? 1 : -1; lettering(b, '부전시장', 1.35, (q, y) => e.p(e.len / 2 + sgn * q, 5.95 + y, .34), 0xd6d1bf, { weight: .15, bucket: GLOW });
  }
  // Neighbour hall to the north-west, plainer, on its own outline (cut short of the main hall).
  { const r = F.poly([[-84, 16.4], [-84, -12], [-78.6, -18], [-51.3, -17.8], [-40.2, -.4], [-40.2, 16.4]]); slab(b, r, 9, 0x8a8f88);
    walls(r, e => { const n = Math.max(2, Math.round(e.len / 4.6)), w = e.len / n; e.quad(b, 0, e.len, -5, .3, 0, 0x8a857b); e.quad(b, 0, e.len, 3.1, 5.5, 0, 0xb9b2a4); e.quad(b, 0, e.len, 7.3, 9.9, 0, 0xb9b2a4); e.quad(b, 0, e.len, 9, 9.9, -.05, 0xa79f90);
      for (let k = 0; k < n; k++) { const a = k * w, c = a + w, on = rng() < .35; e.quad(b, a + .2, c - .2, .3, 3.1, -.15, on ? 0x76705f : pick([0x98a0a0, 0x5a544b]), on ? GLOW : 0); e.quad(b, a, a + .2, .3, 3.1, 0, TRIM); e.quad(b, c - .2, c, .3, 3.1, 0, TRIM); e.quad(b, a + .15, c - .15, 3.2, 4.1, .12, pick(SIGN));
        e.quad(b, a + .4, c - .4, 5.5, 7.3, -.06, 0x46585f, GLASS); e.quad(b, a, a + .4, 5.5, 7.3, 0, 0xb9b2a4); e.quad(b, c - .4, c, 5.5, 7.3, 0, 0xb9b2a4); for (const u of [.33, .66]) e.quad(d, a + w * u - .04, a + w * u + .04, 5.5, 7.3, -.03, WHITE); } });
    box(b, -66, -60, 9, 11.6, -4, 3, 0xb0a99b); }
  return L;
}
