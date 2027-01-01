// Ulsan University Hospital: long ward slab on the street, newer wing to the east, helipad block to the west
// and a long clinic wing to the south.
// Compared by eye with public aerial imagery (nothing stored): green roofs with separate plant rooms, square blue
//   helipad on the west block, grey south wing with plant rows on a high west half and garden terraces on the low east half.
// Outlines: OpenStreetMap contributors (ODbL). Estimated: heights of the west and south blocks, all facades, entrances.
import { slab, ribbon, tube, edge, walls, addStrut, GLOW } from '../leveled-kit.mjs';
import { ringWall, prism, grow, parapet, circle } from './shared.mjs';

const WHITE = 0xd3d2cc, CREAM = 0xc9c3b5, CREAM2 = 0xaca597, GREY = 0xb4b9bb, GREY2 = 0x969da1, GL = 0x4e6f84, GL2 = 0x5c8197, FRAME = 0xa5adb1, STONE = 0x8d887e, ROOF = 0x92938e, GREEN = 0x5c8a70, DARK = 0x3c454c, LIT = 0x6b7f88;
const OX = 48, OZ = 50; // model origin inside the mapped site
const frame = (a, c) => { const at = (u, v) => [a * u - c * v - OX, c * u + a * v - OZ]; return { at, box: (u0, u1, v0, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], ring: r => r.map(p => at(...p)), dir: [a, 0, c] }; };
const M = frame(.9613, .2753), N = frame(.943, .333);
let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const across = e => [e.dx, 0, e.dz];

/** Ward front: a window strip and a wall band per floor, panes and sills up close. */
function wards(L, e, y0, y1, floors, { hex = CREAM, sill = CREAM2, s0 = 0, s1 = e.len, end = 1.2, bay = 3.3, lit = .16, piers = 4 } = {}) {
  const { b, d } = L, h = (y1 - y0) / floors, a0 = s0 + end, a1 = s1 - end, n = Math.max(1, Math.round((a1 - a0) / bay)), w = (a1 - a0) / n;
  e.quad(b, s0, a0, y0, y1, 0, hex); e.quad(b, a1, s1, y0, y1, 0, hex); e.quad(b, a0, a1, y0, y1, -.22, GL);
  for (const [s, k] of [[a0, 1], [a1, -1]]) b.pushQuad(0, e.p(s, y0, 0), e.p(s, y1, 0), e.p(s, y1, -.22), e.p(s, y0, -.22), hex, [e.dx * k, 0, e.dz * k]);
  for (let f = 0; f < floors; f++) {
    const y = y0 + f * h; e.quad(b, a0, a1, y, y + h * .34, 0, hex); b.pushQuad(0, e.p(a0, y + h * .34, 0), e.p(a1, y + h * .34, 0), e.p(a1, y + h * .34, -.22), e.p(a0, y + h * .34, -.22), sill, [0, 1, 0]);
    e.quad(b, a0, a1, y + h * .88, y + h, 0, hex); ribbon(d, [e.p(s0, y + h * .3, .03), e.p(s1, y + h * .3, .03)], .1, sill); ribbon(d, [e.p(a0, y + h * .72, -.17), e.p(a1, y + h * .72, -.17)], .07, FRAME);
    for (let k = 0; k < n; k++) { if (rnd() < lit) e.quad(b, a0 + k * w + .12, a0 + (k + 1) * w - .12, y + h * .35, y + h * .87, -.19, LIT, GLOW); if (rnd() < .16) e.quad(d, a0 + k * w + .1, a0 + (k + .5) * w, y + h * .55, y + h * .88, -.18, 0xb9bbb4); }
  }
  for (let k = 0; k <= n; k++) { const s = a0 + k * w; if (k % piers === 0) e.quad(b, s - .45, s + .45, y0, y1, .02, hex); else ribbon(d, [e.p(s, y0, -.16), e.p(s, y1, -.16)], .12, FRAME, { across: across(e) }); ribbon(d, [e.p(Math.min(a1 - .1, s + w / 2), y0, -.17), e.p(Math.min(a1 - .1, s + w / 2), y1, -.17)], .06, FRAME, { across: across(e) }); }
}
/** Plain curtain wall with floor lines and fins. */
function curtain(L, e, y0, y1, step, bay, { hex = GL2, fin = .35 } = {}) {
  const { b, d } = L, n = Math.max(1, Math.round(e.len / bay)), w = e.len / n; e.quad(b, 0, e.len, y0, y1, 0, hex);
  for (let y = y0 + step, k = 0; y < y1 - .5; y += step, k++) { e.bar(b, 0, e.len, y - .22, y + .22, 0, .16, WHITE); if (k % 2 === 0) e.quad(b, .3, e.len - .3, y - .62, y - .38, .05, LIT, GLOW); ribbon(d, [e.p(0, y - step * .45, .06), e.p(e.len, y - step * .45, .06)], .07, FRAME); }
  for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .09, Math.max(.09, k * w)); if (k % 2) ribbon(d, [e.p(s, y0, .07), e.p(s, y1, .07)], .1, FRAME, { across: across(e) }); else b.pushQuad(0, e.p(s, y0, 0), e.p(s, y1, 0), e.p(s, y1, fin), e.p(s, y0, fin), WHITE); }
}

export function hospital(L) {
  const { b, d } = L, S = -6; seed = 3;
  // Main building: two floor base, seven ward floors, set back plant floor. 34.5 m to the roof.
  const B = 8.8, H = 34.5, main = M.ring([[-39, 22.6], [94.9, 22.6], [95.4, 75.2], [71.9, 75.2], [66, 68.4], [66, 47.5], [-39, 47.5]]);
  ringWall(b, grow(main, .2), S, .6, STONE);
  walls(main, (e, i) => {
    if (i === 0) { // street front: glass base, stair shafts dividing the wards
      e.quad(b, 0, e.len, .6, B, 0, CREAM); const cuts = [0, 37, 44, 92, 99, e.len];
      for (let k = 0; k < 5; k++) { const s0 = cuts[k], s1 = cuts[k + 1]; if (k % 2) { e.bar(b, s0, s1, .6, H + 3, 0, 1.6, WHITE); e.quad(b, s0 + 2.2, s1 - 2.2, 2, H + 1.6, 1.64, GL2); for (let y = B - 2; y < H; y += 3.67) e.bar(b, s0 + 2.2, s1 - 2.2, y, y + .5, 1.6, 1.72, WHITE); ribbon(d, [e.p((s0 + s1) / 2, 2, 1.7), e.p((s0 + s1) / 2, H + 1.6, 1.7)], .1, FRAME, { across: across(e) }); } else wards(L, e, B, H, 7, { s0, s1 }); }
      const n = 32, w = e.len / n; for (let k = 0; k < n; k++) if (![9, 10, 22, 23].includes(k)) { const s = k * w + .4, t = (k + 1) * w - .4; e.quad(b, s, t, 1.2, 3.9, .05, GL); e.quad(b, s, t, 5.4, 7.6, .05, (k * 7) % 5 ? GL : LIT, (k * 7) % 5 ? 0 : GLOW); e.bar(d, s, t, 1.05, 1.2, 0, .16, WHITE); e.bar(d, s, t, 5.25, 5.4, 0, .16, WHITE); for (const [a, c] of [[1.2, 3.9], [5.4, 7.6]]) ribbon(d, [e.p((s + t) / 2, a, .09), e.p((s + t) / 2, c, .09)], .08, FRAME, { across: across(e) }); }
      e.bar(b, 0, e.len, 4.25, 4.75, 0, .2, WHITE); e.bar(b, 0, e.len, B - .6, B, 0, .3, WHITE);
    } else if (i === 1 || i === 5) wards(L, e, .6, H, 9, { end: 2.4 }); else if (i === 2) wards(L, e, .6, H, 9, { end: 7, piers: 9 }); else if (i === 6) { wards(L, e, .6, H, 9, { end: 9.6, piers: 9 }); } else if (i === 3) { e.quad(b, 0, e.len, .6, H, 0, CREAM); }
    else wards(L, e, .6, H, 9, { end: 1.4 });
  });
  parapet(b, main, H, 1.2, .4, WHITE, GREEN);
  // Separate plant rooms on the green roof.
  for (const [u0, u1, v0, v1, h] of [[2, 20, 29, 39, 4.2], [27, 43, 30, 46.5, 6.4], [70, 88, 36, 45, 4.6]]) {
    const q = M.box(u0, u1, v0, v1); walls(q, e => { e.quad(b, 0, e.len, H, H + h, 0, WHITE); const n = Math.max(1, Math.round(e.len / 5)), w = e.len / n; for (let k = 0; k < n; k++) { e.quad(b, k * w + 1, (k + 1) * w - 1, H + 1.4, H + 2.8, .04, DARK); for (const y of [1.75, 2.1, 2.45]) ribbon(d, [e.p(k * w + 1, H + y, .08), e.p((k + 1) * w - 1, H + y, .08)], .1, GREY2); } }); parapet(b, q, H + h, .5, .3, WHITE, GREEN);
  }
  for (const u of [-30, -14, 52, 60]) { prism(b, M.box(u - 2.4, u + 2.4, 31, 36), H + .3, H + 2.4, 0xa9aeae); for (const o of [-1.2, 1.2]) prism(d, M.box(u + o - .8, u + o + .8, 32.6, 34.4), H + 2.4, H + 2.7, DARK); }
  prism(b, M.box(76, 88, 54, 66), H, H + 3.4, GREY, { top: ROOF });
  { const [x, z] = M.at(82, 60); tube(b, [[x, H + 3.4, z], [x, H + 11, z]], t => .16 - .1 * t, 0xb8bbbb, { sides: 5 }); }
  // Drop off: deep canopy on columns with the glazed main lobby behind.
  const lob = M.box(20, 44, 16.6, 22.6); walls(lob, (e, i) => { if (i !== 2) curtain(L, e, .3, 6.2, 3.1, 2, { fin: .2 }); }); ringWall(b, lob, S, .3, STONE); prism(b, M.box(14, 50, 5, 23), 6.2, 7.4, WHITE, { under: true, top: GREY2 });
  slab(b, M.box(14, 50, 13.6, 22.6), .15, 0xaaa69c); ringWall(b, M.box(14, 50, 13.6, 22.6), S, .15, STONE);
  { const e = edge(M.at(14, 5), M.at(50, 5), 1); e.quad(b, .5, e.len - .5, 6.32, 6.46, .05, LIT, GLOW); e.bar(b, 11, 25, 6.55, 7.25, 0, .14, 0x476a80); }
  for (const u of [16, 27, 37, 48]) { const [x, z] = M.at(u, 6.5); tube(b, [[x, S, z], [x, 6.2, z]], .38, WHITE, { sides: 10 }); prism(d, M.box(u - .6, u + .6, 5.9, 7.1), S, .7, STONE); for (const v of [9, 14]) b.pushQuad(GLOW, ...[[u + 2, v], [u + 3.4, v], [u + 3.4, v + .3], [u + 2, v + .3]].map(p => { const q = M.at(...p); return [q[0], 6.17, q[1]]; }), LIT, [0, -1, 0]); }
  { const e = edge(M.at(20, 16.6), M.at(44, 16.6), 1); for (const s of [8, 12, 16]) { e.quad(b, s - 1.4, s + 1.4, .32, 2.7, .12, DARK); for (const o of [-1.4, 0, 1.4]) e.bar(d, s + o - .05, s + o + .05, .32, 2.7, .12, .22, WHITE); } }
  // East wing: ten floors, 41 m. Glass north block, panelled wards, helipad.
  const T = 41, west = N.ring([[106.5, 23], [196, 23], [197.4, 27.4], [196, 55.4], [171.6, 55.4], [171.6, 47.7], [133.1, 47.7], [133.1, 56], [106.9, 56]]);
  const opt = { hex: GREY, sill: GREY2, bay: 3, piers: 5 };
  ringWall(b, grow(west, .2), S, .6, STONE);
  walls(west, (e, i) => {
    if (i === 0) { wards(L, e, .6, T, 10, { ...opt, s0: 0, s1: 9.6, piers: 9 }); wards(L, e, .6, T, 10, { ...opt, s0: 42, s1: e.len }); }
    else if (i === 1) e.quad(b, 0, e.len, .6, T, 0, GL2); else if (e.len < 9) e.quad(b, 0, e.len, .6, T, 0, GREY); else wards(L, e, .6, T, 10, { ...opt, end: i === 2 || i === 8 ? 4 : 1.4 });
  });
  { const e = edge(N.at(196, 23), N.at(197.4, 27.4), 1); for (let k = 1; k < 10; k++) e.bar(b, 0, e.len, .4 + k * 4.04, .9 + k * 4.04, 0, .15, WHITE); }
  parapet(b, west, T, 1.2, .4, WHITE, ROOF);
  const nb = N.box(116.4, 148.4, 7.3, 23.4), NT = T + 2.6; ringWall(b, grow(nb, .15), S, .6, STONE);
  walls(nb, (e, i) => { if (i === 0) { e.quad(b, 0, 3, .6, NT, .05, WHITE); e.quad(b, e.len - 3, e.len, .6, NT, .05, WHITE); curtain(L, edge(e.p(3, 0).filter((_, k) => k !== 1), e.p(e.len - 3, 0).filter((_, k) => k !== 1), 1), .6, NT - 1, 4.04, 2.2); } else if (i !== 2) wards(L, e, .6, NT, 10, { ...opt, hex: WHITE, end: 3 }); else e.quad(b, 0, e.len, T, NT, 0, WHITE); });
  parapet(b, nb, NT, .9, .4, WHITE, ROOF); edge(nb[0], nb[1], 1).bar(b, 2.8, 29.2, NT - 1, NT + .9, 0, .3, WHITE);
  // Lower entrance of the wing.
  prism(b, N.box(120, 145, 2, 7.4), 4.6, 5.5, WHITE, { under: true, top: GREY2 }); for (const u of [121.5, 143.5]) { const [x, z] = N.at(u, 3); tube(b, [[x, S, z], [x, 4.6, z]], .28, WHITE, { sides: 8 }); }
  { const e = edge(nb[0], nb[1], 1); for (const s of [13, 16.5, 20]) { e.quad(b, s - 1.4, s + 1.4, .62, 3, .4, DARK); for (const o of [-1.4, 0, 1.4]) e.bar(d, s + o - .05, s + o + .05, .62, 3, .4, .5, WHITE); } }
  prism(b, N.box(150, 164, 30, 42), T, T + 3.8, GREY, { top: ROOF }); for (const u of [110, 117, 124]) { prism(b, N.box(u - 2.4, u + 2.4, 34, 39), T + .3, T + 2.4, 0xa9aeae); prism(d, N.box(u - 1.4, u + 1.4, 35, 38), T + 2.4, T + 2.7, DARK); }
  // Glazed bridges join the two buildings.
  for (const y of [9.6, 13.7]) for (const [v0, v1] of [[56, 59.4]]) {
    const p = M.at(95.2, v0), q = M.at(95.2, v1), dir = [N.dir[0], N.dir[2]], k = 10.5, r = [p, [p[0] + dir[0] * k, p[1] + dir[1] * k], [q[0] + dir[0] * k, q[1] + dir[1] * k], q];
    walls(r, (e, i) => { if (i % 2) return; e.quad(b, 0, e.len, y, y + .8, 0, WHITE); e.quad(b, 0, e.len, y + .8, y + 2.8, 0, GL2); e.quad(b, 0, e.len, y + 2.8, y + 3.5, 0, WHITE); for (let j = 1; j < 5; j++) ribbon(d, [e.p(j * e.len / 5, y + .8, .05), e.p(j * e.len / 5, y + 2.8, .05)], .1, WHITE, { across: across(e) }); }); slab(b, r, y + 3.5, GREY2); slab(b, r, y, GREY, { down: true });
  }
  westBlock(L); southWing(L);
}

/** West block beside the main building, with the square helipad on a steel frame. */
function westBlock(L) {
  const { b, d } = L, S = -12, T = 32, q = M.box(-74.5, -39.4, 1, 46.5);
  ringWall(b, grow(q, .2), S, .6, STONE);
  walls(q, (e, i) => { if (i === 1) { e.quad(b, 0, e.len, .6, T, 0, WHITE); e.quad(b, 3, 11, 1.4, T - 2, .05, GL2); for (let y = 4; y < T - 2; y += 3.9) e.bar(b, 3, 11, y, y + .5, 0, .2, WHITE); } else wards(L, e, .6, T, 8, { hex: WHITE, sill: GREY2, end: i ? 2.4 : 4, piers: 5 }); });
  parapet(b, q, T, 1.2, .4, WHITE, GREEN);
  prism(b, M.box(-46, -39.6, 14, 46), T, T + 6.5, WHITE, { top: ROOF }); prism(b, M.box(-56, -47, 34, 44), T, T + 3.2, WHITE, { top: GREEN }); prism(b, M.box(-72, -60, 34, 44), T, T + .7, GREY, { top: 0x6f7f5a });
  const y = T + 6.2, pad = M.box(-73, -45, -1.5, 28.5); ringWall(b, pad, y - .6, y, 0x7d8589); slab(b, pad, y, 0x3f6f9a); slab(b, pad, y - .6, GREY2, { down: true });
  slab(b, M.box(-68.5, -49.5, 3.5, 23.5), y + .03, WHITE, { holes: [M.box(-68, -50, 4, 23)] }); slab(b, M.box(-60.4, -57.6, 9, 18), y + .05, WHITE); for (const [a, c] of [[-63.5, -60.4], [-57.6, -54.5]]) slab(b, M.box(a, c, 12.1, 14.9), y + .05, WHITE);
  const out = grow(pad, 1.5); for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; b.pushQuad(0, [pad[k][0], y - .1, pad[k][1]], [out[k][0], y + .2, out[k][1]], [out[m][0], y + .2, out[m][1]], [pad[m][0], y - .1, pad[m][1]], 0xa9b0b1); }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { if (i % 3 && j % 3) continue; const u = -71.5 + i * 8.3, v = 2.4 + j * 8, [x, z] = M.at(u, v); addStrut(b, [x, T, z], [x, y - .6, z], .22, GREY2); if (i < 3) { const [x1, z1] = M.at(u + 8.3, v); addStrut(d, [x, T, z], [x1, y - .6, z1], .1, GREY2); } }
  for (let i = 0; i <= 4; i++) for (const v of [-1, 28]) { const [x, z] = M.at(-72.5 + i * 6.75, v); prism(b, circle(x, z, .16, 4), y, y + .25, LIT, { bucket: GLOW }); }
}

/** South wing: high clinic half to the west, lower terraced half to the east. */
function southWing(L) {
  const { b, d } = L, S = -9, X = [.967, .265], Z = [-.254, .967], at = (p, q) => [-18.4 + X[0] * p + Z[0] * q, 41.5 + X[1] * p + Z[1] * q], box = (p0, p1, q0, q1) => [at(p0, q0), at(p1, q0), at(p1, q1), at(p0, q1)];
  const hi = box(0, 22.5, 0, 102.6), lo = box(22.5, 36.5, 0, 102.6), T = 29, U = 17, G = 0xa3a7a7;
  for (const q of [hi, lo]) ringWall(b, grow(q, .15), S, .6, STONE);
  walls(hi, (e, i) => { if (i === 1) { e.quad(b, 0, e.len, U, T, 0, G); for (let f = 0; f < 3; f++) { const y = U + 1.3 + f * 3.9; e.quad(b, 1.5, e.len - 1.5, y, y + 2, .04, f % 2 ? GL : GL2); e.bar(b, 0, e.len, y - .5, y - .2, 0, .5, WHITE); } for (let k = 1; k < 34; k++) ribbon(d, [e.p(k * 3, U, .08), e.p(k * 3, T, .08)], .12, FRAME, { across: across(e) }); } else wards(L, e, .6, T, 7, { hex: G, sill: GREY2, bay: 4.2, piers: 4, end: i === 3 ? 1.4 : 2.6 }); });
  parapet(b, hi, T, 1.1, .4, WHITE, ROOF);
  walls(lo, (e, i) => { if (i === 3) return; if (i === 1) curtain(L, e, .6, U, 4.1, 4, { fin: .5 }); else wards(L, e, .6, U, 4, { hex: G, sill: GREY2, bay: 3.5, end: 1.4 }); });
  parapet(b, lo, U, 1.1, .4, WHITE, 0x8b8f8d);
  // Garden terraces and the slatted middle part.
  for (const [q0, q1] of [[5, 34], [66, 98]]) { slab(b, box(25, 34.5, q0, q1), U + .06, 0x957a62); for (let k = 0; k < 4; k++) { const m = q0 + (k + .5) * (q1 - q0) / 4; prism(b, box(26, 28.4, m - 2.4, m + 2.4), U, U + .8, GREY, { top: 0x6f7a52 }); } }
  for (let k = 0; k < 11; k++) prism(b, box(23, 35.8, 38 + k * 2.3, 38.9 + k * 2.3), U + 2.6, U + 3, WHITE); for (const p of [23.5, 35.2]) for (const q of [38, 49.5, 61]) { const [x, z] = at(p, q); addStrut(b, [x, U, z], [x, U + 2.6, z], .16, WHITE); }
  // Plant rows on the high roof.
  for (const [p0, p1, q0, q1] of [[9, 20, 9, 33], [6, 17, 39, 62], [9, 20, 68, 95]]) { ringWall(b, box(p0, p1, q0, q1), T, T + 2.9, WHITE); slab(b, box(p0, p1, q0, q1), T + 2.2, 0x59646c); const n = Math.round((q1 - q0) / 3); for (let k = 1; k < n; k++) prism(b, box(p0 + .5, p1 - .5, q0 + k * 3 - .25, q0 + k * 3 + .25), T + 2.2, T + 2.9, GREY); }
  for (let k = 0; k < 11; k++) { const q = 38 + k * 5.4; prism(b, box(1.8, 4.6, q, q + 3.6), T, T + 2.2, 0xc3c6c5, { top: 0xa9aeae }); prism(d, circle(...at(3.2, q + 1.8), 1.1, 8), T + 2.2, T + 2.5, DARK); }
  // Entrance under a flat canopy on the east side.
  const e = edge(at(36.5, 40), at(36.5, 62), -1), o = e.p(0, 0, 1), i = e.p(0, 0, 0), E = (o[0] - i[0]) * X[0] + (o[2] - i[2]) * X[1] > 0 ? e : edge(at(36.5, 40), at(36.5, 62), 1);
  E.bar(b, 2, 20, 4.4, 5.1, 0, 6, WHITE); b.pushQuad(0, E.p(2, 4.4, 0), E.p(20, 4.4, 0), E.p(20, 4.4, 6), E.p(2, 4.4, 6), GREY2, [0, -1, 0]); for (const m of [3.5, 18.5]) E.bar(b, m - .3, m + .3, S, 4.4, 4.8, 5.4, WHITE); E.quad(b, 6, 16, .6, 3.8, .55, DARK); E.bar(b, 4, 18, .1, .6, 0, 4.5, STONE);
}
