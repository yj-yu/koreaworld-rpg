// Pohang station (opened April 2015), main building beside the tracks. Published: ground
// station, three floors in the map data, 18 m. The angular roof outline, its fold, the two roof
// lights and the enclosed footbridge over the tracks were read off an aerial view (viewed only).
// Estimated: roof heights, glazing, wall panels, canopy, doors, lettering, bridge legs.
import { GLOW, GLASS, lathe, addBox, addStrut } from '../leveled-kit.mjs';
import { createLeveled, letters } from './common.mjs';
import { reader, slab, walls, edge, tube, ribbon, ringWall, grow, panels, curtain, shade, noise, prism } from '../r7-a8/blocks.mjs';

const WHITE = 0xd6d4cc, PANEL = 0xc6c5be, ROOF = 0xcbc6ba, GLASSC = 0x47667a, FRAME = 0xbfc4c4, DARK = 0x5c666c, STONE = 0xb3aea2;
const p = reader(780, 80, -16, 6);
// North part and south part meet along a fold.
export const NORTH = [p(522, 130), p(396, 385), p(338, 508), p(140, 498), p(150, 455), p(262, 217)];
export const SOUTH = [p(338, 508), p(260, 690), p(95, 650), p(140, 498)];
const LIGHTS = [[p(275, 375), p(340, 365), p(280, 505), p(212, 498)], [p(305, 288), p(378, 266), p(350, 310), p(290, 334)]];
// Roof planes: low along the fold, rising to the north tip and to the south edge.
const fold = [NORTH[2], NORTH[3]], fl = Math.hypot(fold[1][0] - fold[0][0], fold[1][1] - fold[0][1]), fn = [(fold[1][1] - fold[0][1]) / fl, -(fold[1][0] - fold[0][0]) / fl];
const off = ([x, z]) => (x - fold[0][0]) * fn[0] + (z - fold[0][1]) * fn[1];
const S = Math.sign(off(NORTH[0])) || 1;
export const roofY = q => { const t = off(q) * S; return t > 0 ? 13.6 + t * .062 : 13.6 - t * .055; };

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .6, metal: .1 }, emissive: [1, .87, .64] }), { b, d } = L, FL = .45, TH = 1.15;
  const lift = (ring, y, hex, up, holes = []) => { const t = { pushTri: (k, a, c, e, h) => b.pushTri(k, ...[a, c, e].map(q => [q[0], roofY([q[0], q[2]]) + y, q[2]]), h, [0, up ? 1 : -1, 0]) }; slab(t, ring, 0, hex, { down: !up, holes }); };
  const ALL = [...NORTH.slice(0, 3), ...SOUTH.slice(1, 3), ...NORTH.slice(3)];
  lift(NORTH, TH, ROOF, true, LIGHTS); lift(SOUTH, TH, shade(ROOF, .97), true); lift(NORTH, 0, 0xbebcb4, false); lift(SOUTH, 0, 0xbebcb4, false);
  walls(ALL, e => { const a = e.p(0, 0), c = e.p(e.len, 0), y = q => roofY([q[0], q[2]]); b.pushQuad(0, [a[0], y(a), a[2]], [a[0], y(a) + TH + .25, a[2]], [c[0], y(c) + TH + .25, c[2]], [c[0], y(c), c[2]], WHITE);
    // raised rim behind the edge
    const i0 = e.p(0, 0, -.5), i1 = e.p(e.len, 0, -.5); b.pushQuad(0, [a[0], y(a) + TH + .25, a[2]], [c[0], y(c) + TH + .25, c[2]], [i1[0], y(i1) + TH + .25, i1[2]], [i0[0], y(i0) + TH + .25, i0[2]], WHITE, [0, 1, 0]);
    const n = Math.round(e.len / 3); for (let k = 1; k < n; k++) { const s = e.len * k / n, q = e.p(s, 0, .02), t = y(q); ribbon(d, [[q[0], t, q[2]], [q[0], t + TH + .25, q[2]]], .04, 0x9c9c95, { across: [e.dx, 0, e.dz] }); } });
  // Roof lights: sunk glass with a kerb and bars, warm from below at night.
  for (const [k, R] of LIGHTS.entries()) {
    const G = p3 => [p3[0], roofY(p3) + TH - .35, p3[1]], n = k ? 5 : 11, m = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
    b.pushQuad(GLASS, ...R.map(G), 0x3f6d88, [0, 1, 0]);
    walls(R, e => { const a = e.p(0, 0), c = e.p(e.len, 0), y = q => roofY([q[0], q[2]]) + TH; b.pushQuad(0, [a[0], y(a) - .35, a[2]], [a[0], y(a) + .3, a[2]], [c[0], y(c) + .3, c[2]], [c[0], y(c) - .35, c[2]], WHITE); });
    for (let i = 1; i < n; i++) { const a = G(m(R[0], R[3], i / n)), c = G(m(R[1], R[2], i / n)); ribbon(b, [a, c].map(q => [q[0], q[1] + .05, q[2]]), .14, 0xa9b4b9, { across: [0, 0, 1] }); }
    for (let i = 1; i < 4; i++) { const a = G(m(R[0], R[1], i / 4)), c = G(m(R[3], R[2], i / 4)); ribbon(d, [a, c].map(q => [q[0], q[1] + .06, q[2]]), .1, 0xa9b4b9, { across: [1, 0, 0] }); }
  }
  // Standing seams of the roof, up close.
  for (const [R, holes] of [[NORTH, LIGHTS], [SOUTH, []]]) { const [a, c] = [R[R.length - 1], R[0]], dx = -fn[1], dz = fn[0], base = fold[0];
    const inside = (q, r) => { let h = 0; r.forEach((u, i) => { const v = r[(i + 1) % r.length]; if ((u[1] > q[1]) !== (v[1] > q[1]) && q[0] < (v[0] - u[0]) * (q[1] - u[1]) / (v[1] - u[1]) + u[0]) h ^= 1; }); return h; };
    for (let u = -70; u < 70; u += 2.4) { let start = null, last = null; for (let v = -40; v <= 85; v += 1) { const q = [base[0] + dx * u + fn[0] * S * v, base[1] + dz * u + fn[1] * S * v], on = inside(q, R) && !holes.some(h => inside(q, h)) ; if (on) { start ??= q; last = q; } else if (start) { if (start !== last) ribbon(d, [start, last].map(g => [g[0], roofY(g) + TH + .03, g[1]]), .07, 0xaaa69c, { across: [dx, 0, dz] }); start = null; } } } }

  // Body: set back under the roof on the town side, close to the edge on the track side.
  const inner = grow(ALL, -2.2), Y = q => roofY([q[0], q[2]]) + .02;
  ringWall(b, grow(inner, .35), -5, FL, STONE); slab(b, grow(inner, .35), FL, 0xb7b2a7);
  walls(inner, (e, i) => {
    const glass = i === 5 || i === 7 || i === 6 || i === 4, n = Math.max(1, Math.round(e.len / (glass ? 3.4 : 6))), w = e.len / n, track = i < 2;
    for (let k = 0; k < n; k++) {
      const s0 = k * w, s1 = s0 + w, a = e.p(s0, 0), c = e.p(s1, 0), ya = Y(a), yc = Y(c);
      if (glass) {
        const lv = [FL, 4.7, 9.1]; lv.forEach((y, j) => { const t0 = j < 2 ? lv[j + 1] : ya, t1 = j < 2 ? lv[j + 1] : yc, on = noise(k, j, i) < (j ? .1 : .4);
          b.pushQuad(on ? GLOW : GLASS, [a[0], y, a[2]], [a[0], t0, a[2]], [c[0], t1, c[2]], [c[0], y, c[2]], on ? 0x5f7a88 : GLASSC);
          if (j) e.bar(b, s0, s1, y - .16, y + .16, 0, .14, FRAME); if (j < 2) e.quad(d, s0, s1, y + 2.1, y + 2.17, .06, FRAME); });
        const x = e.p(s0, 0, .3), y = Y(x), t = .11; b.pushQuad(0, e.p(s0 - t, FL, .4), e.p(s0 - t, ya, .4), e.p(s0 + t, ya, .4), e.p(s0 + t, FL, .4), WHITE); for (const u of [-t, t]) b.pushQuad(0, e.p(s0 + u, FL, 0), e.p(s0 + u, ya, 0), e.p(s0 + u, ya, .4), e.p(s0 + u, FL, .4), shade(WHITE, .9), [e.dx * Math.sign(u), 0, e.dz * Math.sign(u)]);
        e.quad(d, (s0 + s1) / 2 - .03, (s0 + s1) / 2 + .03, FL, Math.min(ya, yc), .05, FRAME);
      } else {
        b.pushQuad(0, [a[0], FL, a[2]], [a[0], ya, a[2]], [c[0], yc, c[2]], [c[0], FL, c[2]], shade(PANEL, .96 + noise(k, i) * .06));
        e.quad(b, s0, s1, FL, FL + .6, .03, shade(PANEL, .7));
        for (const y of [1.6, 5.9, 10]) { if (y > 9 && !track) continue; const on = noise(k, y, i) < .16; e.quad(b, s0 + .5, s1 - .5, y, y + 2.3, .04, on ? 0x5f7a88 : 0x435b69, on ? GLOW : GLASS); e.bar(b, s0 + .4, s1 - .4, y - .14, y, 0, .16, shade(PANEL, .86)); for (const t of [.33, .67]) e.quad(d, s0 + .5 + (w - 1) * t - .035, s0 + .5 + (w - 1) * t + .035, y, y + 2.3, .07, FRAME); e.bar(d, s0 + .4, s1 - .4, y + 2.3, y + 2.4, 0, .1, FRAME); }
        ribbon(d, [e.p(s0, FL, .02), e.p(s0, ya, .02)], .04, 0x969790, { across: [e.dx, 0, e.dz] }); for (const y of [4.8, 9]) ribbon(d, [e.p(s0, y, .02), e.p(s1, y, .02)], .04, 0x969790);
      }
    }
  });
  // Town front: canopy on slim columns with the station name on it, and the doors.
  let F = null; walls(inner, (e, i) => { if (i === 6 || i === 5) if (!F || e.len > F.len) F = e; });
  const len = F.len, c0 = 3, c1 = len - 3, cy = 4.75, bk = (b, s0, s1, y0, y1, o0, o1, hex, k) => { F.bar(b, s0, s1, y0, y1, o0, o1, hex, k); };
  bk(b, c0, c1, cy, cy + .5, .35, 6.2, WHITE); bk(b, c0 - .02, c1 + .02, cy + .14, cy + .36, 6.1, 6.24, DARK);
  for (let s = c0 + 2; s < c1; s += 6.4) { const [x, , z] = F.p(s, 0, 5.4); lathe(b, x, z, [[.3, -1], [.3, .5], [.18, .52], [.18, cy]], 0xcfd2d0, { sides: 10 }); F.quad(b, s - 1, s + 1, cy - .02, cy, 2.9, 0xfff0cf, GLOW); b.pushQuad(GLOW, F.p(s - 1, cy - .02, 2.4), F.p(s + 1, cy - .02, 2.4), F.p(s + 1, cy - .02, 2.7), F.p(s - 1, cy - .02, 2.7), 0xfff0cf, [0, -1, 0]); }
  for (let k = 0; k < 3; k++) { const o = 6.6 + k * .36; bk(b, c0 - 1 - k * .3, c1 + 1 + k * .3, -2.5, FL - .01 - k * .15, 0, o, k % 2 ? 0xaaa599 : 0xb5b0a4); }
  for (const s of [len * .25, len * .5, len * .75]) { bk(b, s - 3.2, s + 3.2, FL, 3.4, .1, 1.5, 0x9aa3a6); for (let k = -2; k < 2; k++) { const on = k === -1 || k === 0; F.quad(b, s + k * 1.5 + .06, s + k * 1.5 + 1.44, FL + .05, 3, 1.53, on ? 0x5f7a88 : GLASSC, on ? GLOW : GLASS); F.bar(d, s + k * 1.5 - .04, s + k * 1.5 + .04, FL, 3.05, 1.5, 1.58, FRAME); F.bar(d, s + k * 1.5 + 1.2, s + k * 1.5 + 1.26, 1.3, 2.1, 1.53, 1.6, DARK); } }
  // Letters: built facing +z, then placed on the canopy edge.
  { const T = { pushQuad: (k, ...r) => { const hex = r[4], q = r.slice(0, 4).map(([x, y, z]) => F.p(len * .5 + x * (F.p(1, 0)[0] === undefined ? 1 : dir), y, z)); b.pushQuad(k, ...q, hex); } }, dir = Math.sign((F.p(1, 0, 0)[0] - F.p(0, 0, 0)[0]) * (F.p(0, 0, 1)[2] - F.p(0, 0, 0)[2]) - (F.p(1, 0, 0)[2] - F.p(0, 0, 0)[2]) * (F.p(0, 0, 1)[0] - F.p(0, 0, 0)[0])); letters(T, '포항역', 0, cy + .8, 5.7, 2.9, 0xf2f1ea, GLOW, { gap: 1.14, w: .13 }); bk(d, len * .5 - 5.6, len * .5 + 5.6, cy + .5, cy + .7, 5.3, 5.6, DARK); for (const x of [-4.4, -1.6, 1.6, 4.4]) bk(d, len * .5 + x - .04, len * .5 + x + .04, cy + .6, cy + 3.4, 5.4, 5.48, DARK); }

  // Enclosed footbridge from the hall over the tracks to the first platform.
  const A = p(345, 500), B = p(563, 598), l = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / l, uz = (B[1] - A[1]) / l, W = 5.4, Q = (u, v) => [A[0] + ux * u - uz * v, A[1] + uz * u + ux * v];
  const br = [Q(-1, -W), Q(l, -W), Q(l, W), Q(-1, W)], b0 = 8.4, b1 = 12.4;
  slab(b, br, b0, 0x8f918d, { down: true }); slab(b, grow(br, .35), b1 + .45, WHITE); slab(b, grow(br, .35), b1, WHITE, { down: true }); ringWall(b, grow(br, .35), b1, b1 + .45, WHITE);
  walls(br, (e, i) => { if (i === 3) return; e.quad(b, 0, e.len, b0, b1, 0, PANEL); if (i !== 1) { const n = Math.round(e.len / 5), w = e.len / n; for (let k = 0; k < n; k++) { const on = k % 4 === 1; e.quad(b, k * w + .35, (k + 1) * w - .35, b0 + 1.3, b1 - .5, .04, on ? 0x5f7a88 : GLASSC, on ? GLOW : GLASS); for (const t of [.33, .67]) e.quad(d, k * w + .35 + (w - .7) * t - .03, k * w + .35 + (w - .7) * t + .03, b0 + 1.3, b1 - .5, .07, FRAME); ribbon(d, [e.p(k * w, b0, .02), e.p(k * w, b1, .02)], .05, 0x969790, { across: [e.dx, 0, e.dz] }); } } });
  for (const u of [l * .5, l - 3]) for (const v of [-3.4, 3.4]) { const [x, z] = Q(u, v); lathe(b, x, z, [[.5, -4], [.5, b0]], 0xa9a79f, { sides: 10 }); }
  for (const u of [l * .5, l - 3]) prism(b, [Q(u - .6, -4.6), Q(u + .6, -4.6), Q(u + .6, 4.6), Q(u - .6, 4.6)], b0 - .9, b0, 0x9d9c95, { under: true });
  L.info = { inner, bridge: br, top: Math.max(...ALL.map(roofY)) + TH + .25 };
  return L;
}
