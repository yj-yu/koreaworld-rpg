// UN Memorial Cemetery in Korea, Daeyeon-dong: main gate (1966), chapel (1964) and nearby halls.
// Facts: gate by Kim Chung-up, 1966, roof on eight pillars whose heads are shaped as bowls; chapel 1964, display hall 1968
//   https://en.wikipedia.org/wiki/United_Nations_Memorial_Cemetery
// Plan: OpenStreetMap footprints of the gate (11.5 x 16 m), chapel wedge and three low buildings.
// Estimated: heights, roof curve, rib spacing, chapel roof and coloured glass, which hall is which, fences.
import { createLeveled, GLASS, GLOW, addBox, addStrut, edge, lathe, slab, surface, walls } from '../leveled-kit.mjs';
import { blend, doors, hash, mix, offset, roof, steps, turn } from './common.mjs';

const WHITE = 0xd8d5cc, WARM = 0xc6c2b7, GREY = 0x9c9a93, IRON = 0x3d4240;
export function build() {
  const L = createLeveled({ matte: { rough: .84, metal: .02 }, emissive: [1, .87, .62] }), { b, d } = L;
  // Gate. Local x runs through the gate from the road (west) into the park, z along the road.
  const T = turn(-.063), P = (x, y, z) => { const [u, v] = T(x, z); return [u, y, v]; };
  const HX = 5.9, HZ = 8.1;
  const top = (u, v) => 6.75 + 2.5 * (1 - Math.abs(u)) ** 1.75 * (1 - .12 * v * v) + 1.15 * Math.abs(u) ** 2.4 * v * v + .75 * v ** 4;
  const pt = (u, v, o = 0) => { const k = 1 + .05 * u * u * v * v; return P(u * HX * k, top(u, v) + o, v * HZ * k); };
  for (const s of [-1, 1]) surface(b, (u, v) => pt(s * (1 - u), s * (v * 2 - 1), 0), 7, 12, 0xcfccc3);         // two curved slopes
  for (const s of [-1, 1]) surface(b, (u, v) => pt(s * u, s * (v * 2 - 1), -.34), 5, 10, 0xc2beb3);            // soffit
  for (let k = 0; k < 14; k++) { const a = k / 7 - 1, c = (k + 1) / 7 - 1; for (const s of [-1, 1]) {
    b.pushQuad(0, pt(s, a, -.34), pt(s, a), pt(s, c), pt(s, c, -.34), WHITE); b.pushQuad(0, pt(a, s, -.34), pt(a, s), pt(c, s), pt(c, s, -.34), WHITE); } }
  // Raised concrete lines on the roof: ridge, edge and ribs.
  const run = (B, f, n, r, hex) => { for (let k = 0; k < n; k++) addStrut(B, f(k / n), f((k + 1) / n), r, hex); };
  run(b, t => pt(0, t * 2 - 1, .06), 10, .2, WHITE); for (const s of [-1, 1]) { run(b, t => pt(s * .97, t * 2 - 1, .02), 10, .11, WHITE); run(b, t => pt(t * 2 - 1, s * .98, .02), 12, .11, WHITE); addStrut(b, pt(0, s * .9, .1), pt(0, s * 1.05, .55), .16, WHITE); }
  for (let k = 1; k < 12; k++) for (const s of [-1, 1]) run(d, t => pt(s * t, k / 6 - 1, .03), 5, .055, 0xbab6aa);
  // Exposed rafters below, radiating from the pillar heads.
  for (let k = 0; k < 15; k++) { const v = k / 7 - 1; for (const s of [-1, 1]) run(k % 2 ? d : b, t => pt(s * (.05 + t * .92), v * .96, -.46), 3, .11, 0xb5b1a5); }
  // Eight pillars, slim waists and bowl shaped heads, linked by curved beams.
  const cols = [-6.1, -2.55, 2.55, 6.1];
  for (const x of [-2.9, 2.9]) for (const z of cols) { const [cx, cz] = T(x, z), h = top(x / HX, z / HZ) - .55;
    lathe(b, cx, cz, [[.62, -3], [.62, .35], [.47, .5], [.36, 2.6], [.38, h - 1.75], [.5, h - 1.35], [.86, h - .85], [1.2, h - .25], [1.24, h - .05]], WHITE, { sides: 12 });
    lathe(b, cx, cz, [[1.24, h - .05], [.02, h]], WARM, { sides: 12 }); lathe(d, cx, cz, [[.4, h - 1.78], [.46, h - 1.72], [.4, h - 1.66]], GREY, { sides: 12 }); }
  for (const x of [-2.9, 2.9]) { const y = z => top(x / HX, z / HZ) - .62; run(b, t => P(x, y(mix(-7.7, 7.7, t)), mix(-7.7, 7.7, t)), 10, .24, WARM); }
  for (const z of cols) run(b, t => P(mix(-5.2, 5.2, t), top(mix(-5.2, 5.2, t) / HX, z / HZ) - .6, z), 8, .2, WARM);
  // Side rooms between the outer pairs, with slit windows; the middle stays open.
  for (const s of [-1, 1]) { const r = [[-2.5, s * 3.05], [2.5, s * 3.05], [2.5, s * 5.6], [-2.5, s * 5.6]].map(p => T(...p));
    walls(r, (e, i) => { e.quad(b, 0, e.len, -3, .3, .04, GREY); e.quad(b, 0, e.len, .3, 3.1, 0, 0xcbc6ba); const n = Math.round(e.len / 1.25), w = e.len / n; for (let k = 0; k < n; k++) e.quad(b, k * w + .2, (k + 1) * w - .2, 1.15, 2.6, .02, k % 2 ? 0x8b9ba0 : 0x47565d, k % 2 ? GLOW : GLASS); for (let k = 0; k < n; k++) for (const q of [.18, w - .24]) e.bar(d, k * w + q, k * w + q + .06, 1.1, 2.65, 0, .08, 0x777a77); });
    slab(b, offset(r, .15), 3.22, WHITE); walls(offset(r, .15), e => e.quad(b, 0, e.len, 3.08, 3.22, 0, WHITE)); slab(b, offset(r, .15), 3.08, WARM, { down: true }); }
  // Paving with joints, open iron leaves, lamps, blank name stones.
  const pave = [[-6.6, -8.6], [6.6, -8.6], [6.6, 8.6], [-6.6, 8.6]].map(p => T(...p)); slab(b, pave, .12, 0xaaa69b); walls(pave, e => e.quad(b, 0, e.len, -3, .12, 0, 0x8f8c83));
  for (let k = -6; k <= 6; k++) d.pushQuad(0, P(k - .03, .14, -8.5), P(k + .03, .14, -8.5), P(k + .03, .14, 8.5), P(k - .03, .14, 8.5), 0x86837a, [0, 1, 0]);
  for (let k = -8; k <= 8; k++) d.pushQuad(0, P(-6.5, .14, k - .03), P(-6.5, .14, k + .03), P(6.5, .14, k + .03), P(6.5, .14, k - .03), 0x86837a, [0, 1, 0]);
  for (const s of [-1, 1]) { const f = t => [-3.4 - t * 2.3, s * (2.35 + t * .25)]; for (const y of [.35, 1.1, 1.9]) addStrut(b, P(f(0)[0], y, f(0)[1]), P(f(1)[0], y, f(1)[1]), .04, IRON); for (let k = 0; k <= 14; k++) { const [x, z] = f(k / 14); addStrut(k % 14 ? d : b, P(x, .2, z), P(x, 2 + .25 * Math.sin(k / 14 * Math.PI), z), k % 14 ? .022 : .05, IRON); }
    const o = P(-3.5, 0, s * 4.33);
    addBox(b, o[0] - .16, o[0] + .16, 4.4, 4.75, o[2] - .16, o[2] + .16, 0xf0e2c2, GLOW, { bottom: true }); addStrut(d, [o[0], 4.75, o[2]], [o[0], 6.6, o[2]], .02, IRON);
    // Low stone wall and railings along the road.
    for (let k = 0; k < 6; k++) { const z0 = s * (8.9 + k * 2.4), z1 = s * (8.9 + (k + 1) * 2.4), q = [T(-3.3, z0), T(-2.8, z0), T(-2.8, z1), T(-3.3, z1)]; walls(q, e => e.quad(b, 0, e.len, -3, .75, 0, blend(0xb5b0a4, 0x9d998e, hash(k, s)))); slab(b, q, .75, WARM);
      const p = T(-3.05, z0); addBox(b, p[0] - .24, p[0] + .24, -3, 1.95, p[1] - .24, p[1] + .24, WARM); for (const y of [.95, 1.65]) addStrut(b, P(-3.05, y, z0), P(-3.05, y, z1), .025, IRON); for (let j = 1; j < 12; j++) addStrut(d, P(-3.05, .75, mix(z0, z1, j / 12)), P(-3.05, 1.8, mix(z0, z1, j / 12)), .015, IRON); } }

  // Chapel: a wedge in plan under one steep folded roof that climbs to the wide end.
  const ox = 148.3, oz = 16.8, g = -4.4, C = p => [p[0] + ox, p[1] + oz];
  const [A, B, Cc, D, E, F] = [[-98.3, 27.6], [-107.2, 21.8], [-109.3, 24.3], [-99.6, 38.8], [-89.7, 47.7], [-83.2, 39.4]].map(C);
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], R0 = mid(B, Cc), R1 = mid(A, D), R2 = mid(E, F), ax = [R2[0] - R0[0], R2[1] - R0[1]], len = Math.hypot(...ax), dir = [ax[0] / len, ax[1] / len];
  const rid = [[...R0, 5.2], [...R1, 9.4], [R2[0] + dir[0] * 1.6, R2[1] + dir[1] * 1.6, 14.2]], ev = 2.5, ext = (p, k) => [p[0] + dir[0] * k, p[1] + dir[1] * k];
  const sideA = [B, A, ext(F, 1.6)], sideB = [Cc, D, ext(E, 1.6)], V = (p, y) => [p[0], g + y, p[1]];
  for (const [side, tone] of [[sideA, 0xb9bdbb], [sideB, 0xaeb3b1]]) for (let k = 0; k < 2; k++) { const p = side[k], q = side[k + 1], r0 = rid[k], r1 = rid[k + 1], n = k ? 10 : 6;
    b.pushQuad(0, V(p, ev), V(r0, r0[2]), V(r1, r1[2]), V(q, ev), tone);
    for (let j = 0; j <= n; j++) { const t = j / n, lo = V([mix(p[0], q[0], t), mix(p[1], q[1], t)], ev + .13), hi = V([mix(r0[0], r1[0], t), mix(r0[1], r1[1], t)], mix(r0[2], r1[2], t) + .13); addStrut(d, lo, hi, .035, 0x8f9694); }
    addStrut(b, V(p, ev), V(q, ev), .14, 0x9aa09e); addStrut(b, V(r0, r0[2]), V(r1, r1[2]), .13, 0xc6c9c6); }
  walls([B, A, F, E, D, Cc], (e, i) => { e.quad(b, 0, e.len, -3 + g, g + .25, .06, GREY); if (i === 2) return; e.quad(b, 0, e.len, g + .25, g + ev, 0, WHITE); const n = Math.max(1, Math.round(e.len / 2.2)), w = e.len / n; if (e.len > 6) for (let k = 0; k < n; k++) { e.quad(b, (k + .32) * w, (k + .68) * w, g + .7, g + 2.2, .02, k % 3 ? 0x54707a : 0x9b8a5c, k % 3 ? GLASS : GLOW); e.bar(d, (k + .28) * w, (k + .72) * w, g + .62, g + .7, 0, .12, WARM); } });
  b.pushTri(0, V(B, ev), V(Cc, ev), V(R0, 5.2), WHITE);
  // Wide gable: coloured triangular panes in a white frame above the doors.
  const Gt = (s, y) => { const p = [mix(E[0], F[0], s), mix(E[1], F[1], s)]; return V(p, y); }, apex = 13.7, W = s => ev + (apex - ev) * (1 - Math.abs(s * 2 - 1)), hues = [0x5a7f9a, 0x9a6a5a, 0xa99a62, 0x5f8a72, 0x7a6a94, 0x8aa0aa], nor = [dir[0], 0, dir[1]];
  const lift = (p, k) => [p[0] + dir[0] * k, p[1], p[2] + dir[1] * k];
  for (let k = 0; k < 8; k++) { const s0 = k / 8, s1 = (k + 1) / 8, rows = 6; for (let j = 0; j < rows; j++) { const y0 = q => mix(3.1, Math.max(3.1, W(q) - .5), j / rows), y1 = q => mix(3.1, Math.max(3.1, W(q) - .5), (j + 1) / rows), h = hash(k, j, 2), on = h < .55, m = j % 2 ? [Gt(s0, y0(s0)), Gt(s1, y0(s1)), Gt(s1, y1(s1)), Gt(s0, y1(s0))] : [Gt(s1, y0(s1)), Gt(s1, y1(s1)), Gt(s0, y1(s0)), Gt(s0, y0(s0))];
      b.pushTri(on ? GLOW : GLASS, m[0], m[1], m[2], hues[Math.floor(h * 60) % 6], nor); b.pushTri(GLASS, m[0], m[2], m[3], hues[(j + k * 2) % 6], nor); addStrut(d, lift(Gt(s0, y0(s0)), .05), lift(Gt(s1, y0(s1)), .05), .05, WHITE); addStrut(d, lift(m[0], .05), lift(m[2], .05), .04, WHITE); }
    if (k) addStrut(b, lift(Gt(s0, 3), .06), lift(Gt(s0, W(s0) - .2), .06), .08, WHITE); }
  for (const s of [0, 1]) addStrut(b, lift(Gt(s, ev), .1), lift(Gt(.5, apex), .1), .24, WHITE);
  b.pushQuad(0, Gt(0, 2.7), Gt(1, 2.7), Gt(1, 3.15), Gt(0, 3.15), WHITE); const fe = edge([E[0], E[1]], [F[0], F[1]], 1), out = fe.p(0, 0, 1), f1 = edge(E, F, (out[0] - E[0]) * dir[0] + (out[2] - E[1]) * dir[1] > 0 ? 1 : -1);
  f1.quad(b, 0, f1.len, g + .25, g + 2.7, -.05, 0xcac6bb); doors(L, f1, f1.len / 2, { w: 3.4, h: 2.3, y: g + .3, n: 2, frame: 0x7b6547 }); f1.bar(b, f1.len / 2 - 3, f1.len / 2 + 3, g - 2, g + .28, 0, 2.2, 0xaeaaa0);
  { const p = V(R2, 14.2), q = lift(p, 1.2); addStrut(b, q, [q[0], q[1] + 1.4, q[2]], .05, 0x8f9694); }

  // Memorabilia hall, office and annex: low flat roofs on plain walls.
  const hall = (pts, y, h, front, { porch = 0, seed = 1 } = {}) => { const r = pts.map(C); walls(r, (e, i) => { e.quad(b, 0, e.len, y - 3, y + .4, .08, GREY); e.quad(b, 0, e.len, y + .4, y + h, 0, i % 2 ? WHITE : 0xcfcabf); const n = Math.max(2, Math.round(e.len / 2.6)), w = e.len / n; for (let k = 0; k < n; k++) { if (i === front && porch && Math.abs(k + .5 - n / 2) < 1) continue; const on = hash(seed, i, k) < .25; e.quad(b, (k + .2) * w, (k + .8) * w, y + 1.1, y + h - .9, .02, on ? 0x8b9ba0 : 0x4a5d66, on ? GLOW : GLASS); e.bar(d, (k + .16) * w, (k + .84) * w, y + 1, y + 1.1, 0, .14, WARM); e.quad(d, (k + .49) * w, (k + .51) * w, y + 1.1, y + h - .9, .05, 0xa9adab); }
      if (i === front && porch) { doors(L, e, e.len / 2, { w: 3, h: 2.4, y: y + .35, n: 4 }); steps(b, e, e.len / 2 - 3, e.len / 2 + 3, .001, 1, 1, 0xaeaaa0); e.bar(b, e.len / 2 - 3.4, e.len / 2 + 3.4, y - 2, y + .35, 0, porch, 0xaeaaa0); for (const s of [-3, -1.9, 1.9, 3]) e.bar(b, e.len / 2 + s - .16, e.len / 2 + s + .16, y + .35, y + h - .3, porch - .6, porch - .28, WHITE); e.bar(b, e.len / 2 - 3.8, e.len / 2 + 3.8, y + h - .3, y + h + .15, 0, porch, WHITE); } });
    roof(b, offset(r, .5), y + h - .1, { up: .45, t: .3, wall: WHITE, top: 0xa9a9a3 }); slab(b, offset(r, .5), y + h - .45, WARM, { down: true }); };
  hall([[-100.6, -29.5], [-85.5, -20.7], [-90, -12.9], [-105.1, -21.8]], -2.4, 5, 2, { porch: 2.6, seed: 3 });
  hall([[-97.4, 3.8], [-103.2, 13.1], [-121.1, 2.1], [-115.3, -7.2]], -3, 5.6, 2, { porch: 1.8, seed: 5 });
  hall([[-104.3, -37.3], [-112.6, -23.6], [-121.6, -29], [-113.3, -42.7]], -1, 4.4, 1, { seed: 8 });
  return L;
}
