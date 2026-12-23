// Busan High and District Court building, Geoje-dong (2001).
// Plan of the wings and height of the roof (44 m): OpenStreetMap (ODbL).
// Compared by eye with public aerial imagery (nothing stored): a tall thin slab of two leaves with a slot between them,
//   low link behind it, two low wings with planted roofs round a garden court.
// Estimated: floor counts (11 and 5), portico, courtyard hall, colours, lit rooms. No public drawings were found.
import { createLeveled, GLASS, GLOW, addStrut, slab, walls, railing } from '../leveled-kit.mjs';
import { blend, doors, facade, hash, offset, rect, roof, steps, turn } from './common.mjs';

const STONE = 0xcdc6b8, STONE2 = 0xb3ab9d, BASE = 0x8f897e, GLS = 0x4c6472, STEEL = 0xaeb5b8;
export function build() {
  const L = createLeveled({ emissive: [1, .88, .67] }), { b, d } = L;
  // Local z faces the street (south-east), x runs along the long front.
  const T = turn(-50.8 * Math.PI / 180), P = (x, y, z) => { const [u, v] = T(x, z); return [u, y, v]; }, ring = (x0, x1, z0, z1) => rect(x0, x1, z0, z1).map(p => T(...p));
  const box = (B, x0, x1, y0, y1, z0, z1, hex, { bucket = 0, bottom = false } = {}) => { const r = ring(x0, x1, z0, z1); walls(r, e => e.quad(B, 0, e.len, y0, y1, 0, hex, bucket)); slab(B, r, y1, hex, { bucket }); if (bottom) slab(B, r, y0, hex, { bucket, down: true }); };
  const FH = 3.85, G = 5.4, body = (r, floors, skip, seed, { s = {} } = {}) => walls(r, (e, i) => {
    if (skip.includes(i)) return; const c = 4.2, z = s[i] || [0, e.len], a = z[0], q = z[1], top = G + floors * FH;
    e.quad(b, a, q, -13, .9, .16, BASE); e.quad(b, a, q, .9, G, .02, STONE2); for (const y of [2, 3.1, 4.2]) e.quad(d, a, q, y, y + .06, .035, 0x958d80);
    const n = Math.max(2, Math.round((q - a - 2) / 4.4)), w = (q - a) / n; for (let k = 0; k < n; k++) { const on = hash(seed, i, k) < .22; e.quad(b, a + (k + .22) * w, a + (k + .78) * w, 1.5, 4.4, .05, on ? 0x7f969f : GLS, on ? GLOW : GLASS); e.bar(d, a + (k + .18) * w, a + (k + .82) * w, 1.36, 1.5, .02, .22, STONE); for (const u of [.4, .6]) e.quad(d, a + (k + u) * w - .035, a + (k + u) * w + .035, 1.5, 4.4, .08, STEEL); }
    e.bar(b, a, q, G - .35, G, 0, .4, STONE);
    for (const [s0, s1] of [[a, a + c], [q - c, q]]) { e.quad(b, s0, s1, G, top, .25, STONE); const s = s0 === a ? s1 : s0; b.pushQuad(0, e.p(s, G, -.35), e.p(s, top, -.35), e.p(s, top, .25), e.p(s, G, .25), STONE); for (let f = 1; f < floors; f++) e.quad(d, s0, s1, G + f * FH, G + f * FH + .07, .265, 0xa39b8d); }
    facade(L, e, { s0: a + c, s1: q - c, y0: G, floors, fh: FH, wall: STONE, glass: GLS, band: 1.45, bay: 4.6, pier: 1.15, depth: .35, mull: 3, lit: .1, seed: seed + i, detail: seed !== 5 });
  });
  // Tall slab of two leaves, 10 floors over the ground floor, with glazed links in the slot between them.
  const SB = ring(-69, 41.5, 7, 13.6), SF = ring(-67.5, 42.5, 15.8, 23.5), W1 = ring(24.5, 57, -30.5, -3), W2 = ring(-55, -23, -30, -3), WF = 4, WT = G + WF * FH;
  body(SF, 10, [0], 1); body(SB, 10, [2], 5);
  for (const [r, i] of [[SF, 0], [SB, 2]]) walls(r, (e, k) => { if (k === i) e.quad(b, 0, e.len, 0, G + 10 * FH, 0, STONE2); });
  for (const [x0, x1] of [[-67, -66], [-30, -24], [6, 12], [40, 41]]) box(b, x0, x1, -13, G + 10 * FH, 13.4, 16, GLS, { bucket: GLASS });
  // Low link behind the slab with its paved roof, a grid of small roof lights at the north-east end.
  const link = ring(-66, 56, -3, 8), east = ring(42.6, 56, 8, 24); for (const [r, u] of [[link, 1], [east, 0]]) { walls(r, (e, i) => { if (u && i === 2) return; e.quad(b, 0, e.len, -13, .9, .1, BASE); e.quad(b, 0, e.len, .9, 6.6, 0, STONE); const n = Math.max(1, Math.round(e.len / 4.6)), w = e.len / n; for (let k = 0; k < n; k++) { const on = hash(k, i, 91) < .3; e.quad(b, k * w + .5, (k + 1) * w - .5, 1.3, 5.6, .04, on ? 0x7f969f : GLS, on ? GLOW : GLASS); e.quad(d, (k + .5) * w - .05, (k + .5) * w + .05, 1.3, 5.6, .08, STEEL); } }); roof(b, r, 6.6, { up: .9, wall: STONE, top: 0x9b9a94 }); }
  for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) slab(b, ring(43 + i * 1.9, 44.2 + i * 1.9, -1 + k * 2, .2 + k * 2), 6.66, 0x55646b);
  body(W1, WF, [], 11); body(W2, WF, [], 21);
  const TOP = G + 10 * FH; for (const r of [SB, SF]) roof(b, offset(r, .3), TOP, { up: 1.3, t: .6, wall: 0xd3cdc0, top: 0x8c887a });
  // Planted roofs of the wings with a pale kerb path.
  for (const [w, x0, x1, z0, z1] of [[W1, 24.5, 57, -30.5, -3], [W2, -55, -23, -30, -3]]) { roof(b, offset(w, .35), WT, { up: 1.1, wall: STONE, top: 0x8f8d84 }); slab(b, ring(x0 + 3, x1 - 3, z0 + 3, z1 - 3), WT + .25, 0x5f7549); const m = (z0 + z1) / 2; slab(b, ring(x0 + 3, x1 - 3, m - .4, m + .4), WT + .3, 0x9a978d); box(b, x0 + 6, x0 + 13, WT, WT + 2.6, z1 - 9, z1 - 3.4, 0xaeb1ad); for (let k = 1; k < 5; k++) box(d, x0 + 5.9, x0 + 13.1, WT + k * .5, WT + k * .5 + .1, z1 - 9.1, z1 - 3.3, 0x868b8b); }
  // Street front: shallow centre bay with six tall piers, glass behind.
  const C = 17, H = TOP + 1.3; const c = ring(-C, C, 22.6, 27.2);
  walls(c, (e, i) => { if (i === 0) return; if (i !== 2) { e.quad(b, 0, e.len, -13, H, 0, STONE); for (let f = 1; f < 12; f++) e.quad(d, 0, e.len, G + f * FH - 3.85, G + f * FH - 3.78, .02, 0xa39b8d); return; }
    e.quad(b, 0, e.len, -13, 1.6, .05, BASE); const n = 5, a = 2.6, w = (e.len - 2 * a) / n;
    for (const s of [0, e.len - a]) e.quad(b, s, s + a, 1.6, H, 0, STONE); e.quad(b, a, e.len - a, TOP - 1.2, H, 0, STONE);
    for (let k = 0; k < n; k++) for (let f = 0; f < 11; f++) { const y = f ? G + (f - 1) * FH : 1.6, y1 = f ? y + FH : G, top = Math.min(y1, TOP - 1.2), on = f && hash(k, f, 77) < .2; e.quad(b, a + k * w, a + (k + 1) * w, y + .7, top, -1.5, on ? 0x86a0aa : blend(0x57798b, 0x7f9fae, hash(f, k)), on ? GLOW : GLASS); e.quad(b, a + k * w, a + (k + 1) * w, y, y + .7, -1.45, 0x7e8b90); for (const u of [.25, .5, .75]) e.quad(d, a + (k + u) * w - .05, a + (k + u) * w + .05, y + .7, top, -1.42, STEEL); }
    for (let k = 0; k <= n; k++) { const s = a + k * w; e.bar(b, s - .75, s + .75, 1.6, TOP - 1.2, -1.5, .7, STONE); e.bar(d, s - .95, s + .95, 1.6, 2.5, .7, .85, STONE2); e.bar(d, s - .95, s + .95, TOP - 2, TOP - 1.2, .7, .9, STONE2); }
    e.bar(b, -1, e.len + 1, H - .2, H + .9, -4, 1.7, 0xd3cdc0);
    // Blank round plate over the doors, canopy, doors and grand stairs.
    const m = P(0, TOP - .1, 27.35), ox = e.p(0, 0, 1)[0] - e.p(0, 0, 0)[0], oz = e.p(0, 0, 1)[2] - e.p(0, 0, 0)[2]; for (let k = 0; k < 16; k++) { const f = t => [m[0] + e.dx * Math.cos(t) * 1.5, m[1] + Math.sin(t) * 1.5, m[2] + e.dz * Math.cos(t) * 1.5]; b.pushTri(0, m, f(k / 8 * Math.PI), f((k + 1) / 8 * Math.PI), 0xa99b72, [ox, 0, oz]); }
    e.bar(b, 5, e.len - 5, 6.2, 6.9, -1.4, 7.2, 0xd3cdc0); for (const s of [6.2, e.len / 2 - 4.5, e.len / 2 + 4.5, e.len - 6.2]) e.bar(b, s - .5, s + .5, -8, 6.2, 5.6, 6.6, STONE); e.bar(b, 8, e.len - 8, 6.13, 6.19, 3, 3.3, 0xf0e4c8, GLOW);
    doors(L, e, e.len / 2, { w: 9, h: 3, y: 1.6, n: 6, o: -1.3 });
    e.bar(b, 1.5, e.len - 1.5, -8, 1.6, 0, 7.4, 0xb3ada1); steps(b, e, 3, e.len - 3, 1.6, 10, .36, 0xb8b2a6, 7.4);
    for (const s of [3.2, e.len / 3, e.len * 2 / 3, e.len - 3.2]) { addStrut(b, e.p(s, 2.5, 7.4), e.p(s, .95, 11), .045, STEEL); for (const [y, o] of [[1.6, 7.4], [.8, 9.2], [.05, 11]]) addStrut(d, e.p(s, y, o), e.p(s, y + .9, o), .035, STEEL); }
  }); roof(b, c, TOP + .1, { up: 1.2, wall: STONE });
  // Garden court between the wings: paved frame, planters, brown planting bed.
  const Y = -5.5; slab(b, ring(-23, 24.5, -33, -3), Y, 0x9c9a92); walls(ring(-23, 24.5, -33, -3), e => e.quad(b, 0, e.len, -13, Y, 0, BASE)); slab(b, ring(-9, 13.5, -33, -12), Y + .2, 0x77624c); walls(ring(-9, 13.5, -33, -12), e => e.bar(b, 0, e.len, Y, Y + .5, -.3, .1, STONE2));
  for (const [x0, x1, z0, z1, n, v] of [[-19.5, -17.5, -31, -9, 7, 1], [-14, -12, -31, -9, 7, 1], [16, 18, -31, -9, 7, 1], [21, 23, -31, -9, 7, 1], [-19, 23, -8.2, -6.4, 11, 0]]) for (let k = 0; k < n; k++) { const f = t => v ? [x0, x1, z0 + (z1 - z0) * (k + t[0]) / n, z0 + (z1 - z0) * (k + t[1]) / n] : [x0 + (x1 - x0) * (k + t[0]) / n, x0 + (x1 - x0) * (k + t[1]) / n, z0, z1], q = f([.15, .8]); box(b, q[0], q[1], Y, Y + .5, q[2], q[3], STONE2); box(b, q[0] + .2, q[1] - .2, Y + .5, Y + 1.2, q[2] + .2, q[3] - .2, 0x5f6b45); }
  // Rooftop plant, antenna, terrace rails.
  for (const [x0, x1] of [[-46, -38], [-8, -1], [18, 26]]) { box(b, x0, x1, TOP, TOP + 2.2, 8.6, 12.2, 0xaeb1ad); for (let k = 1; k < 5; k++) box(d, x0 - .1, x1 + .1, TOP + k * .45, TOP + k * .45 + .1, 8.5, 12.3, 0x868b8b); }
  addStrut(b, P(4, TOP, 10.5), P(4, TOP + 9, 10.5), .14, STEEL); addStrut(d, P(3, TOP + 6, 10.5), P(5, TOP + 6, 10.5), .06, STEEL);
  railing(d, [P(-67, TOP + 1.3, 23.4), P(42, TOP + 1.3, 23.4)], { gap: 5, bars: 1, h: .7 });
  return L;
}
