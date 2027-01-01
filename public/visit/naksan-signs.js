// The shops and cafes of Ihwa mural village: whole house fronts before the plain walls of the map, their boards, and what stands before them.
//   Read off road view of Kakao Map, 27 July 2026, looked at only: colours, awnings, which window sits where, names and colours of the boards, straw parasols, surf boards.
//   Each front stands on the wall of the map that lies where the real house is (SHOPS in naksan-line.js). Sizes, what is seen behind the panes, upper windows and the
//   lengths of the walls are estimates. A figure of a well known magazine on the balcony letters is left out. Boards: ../markets/kit/signs.js, one draw.
import { HALL } from './naksan-build.js';
import { SHOPS, SQUARE } from './naksan-line.js';

const { sin, cos, PI, max, min, abs, atan2, round, hypot } = Math, DARK = 0x23262a, IRON = 0x33373b, WHITE = 0xf1f0eb, GLASS = 0x3c4a54, WOOD = 0x7d5433;
export const at = id => SHOPS.find(q => q.id === id);
/** a point of a front: u metres from its left end, o metres out into the street */
export const spot = (id, u, o) => { const q = at(id), n = sin(q.yaw), c = cos(q.yaw); return [q.x + c * u + n * o, q.z - n * u + c * o]; };
/** the ground of a front which the map keeps clear of its own boards, frames and goods */
export function covers(x, z, h = 0) { if (h > 6.6) return false; for (const q of SHOPS) { const dx = x - q.x, dz = z - q.z, n = sin(q.yaw), c = cos(q.yaw), u = dx * c - dz * n, o = dx * n + dz * c; if (u > -.3 && u < q.L + .3 && o > -.8 && o < 1.3) return true; } return false; }

/** Adds everything to the meshes of naksan-build.js. Returns the boards and the places people use: { boards, seats, desks } */
export function* shops(K, { s, V, foot, solid, gy }, R) {
  let home = [0, 0, 0, 0]; const { THREE } = K, boards = [], seats = {}, desks = {}; T3 = THREE;
  for (const q of SHOPS) {
    const n = sin(q.yaw), c = cos(q.yaw), L = q.L, W = (u, y, o) => [q.x + c * u + n * o, y, q.z - n * u + c * o], g = (u, o = .5) => { const p = W(u, 0, o); return gy(p[0], p[2]); };
    let hi = -1e9, lo = 1e9; for (let i = 0; i <= 6; i++) { const y = g(L * i / 6); hi = max(hi, y); lo = min(lo, y); }
    const y0 = hi, top = q.h - .12;
    home = [q.x, y0, q.z, q.yaw]; s.at(...home);
    const F = {
      L, top, g: (u, o) => g(u, o) - y0,
      /** a coat over the wall from u0 to u1, y a to b, o in front of it */
      coat(cell, hex, u0, u1, a, b, o = .03, tw = 2.6, th = 2.6) { const p = W(u0, 0, o), r = W(u1, 0, o); V.wall(cell, hex, p[0], p[2], r[0], r[2], y0 + a, y0 + b, tw, th); return F; },
      pic(cell, u0, u1, a, b, o, part, hex = 0xffffff) { V.q(cell, hex, W(u0, y0 + a, o), W(u1, y0 + a, o), W(u1, y0 + b, o), W(u0, y0 + b, o), part); return F; },
      tri(hex, a, b, d, o) { V.q(null, hex, W(a[0], y0 + a[1], o), W(b[0], y0 + b[1], o), W(d[0], y0 + d[1], o), W(d[0], y0 + d[1], o)); return F; },
      add(...a) { s.add(...a); return F; },
      box(hex, u, y, o, w, h, d, more) { s.box(hex, u, y, o, w, h, d, more); return F; },
      /** window or glazed door: frame, bars, and either the room behind it or plain dark glass */
      win(u0, u1, a, b, { frame = WHITE, cell = null, nx = 2, ny = 1, o = .07, part, t = .06, sill = false, hex = 0xffffff, curtain = 0 } = {}) {
        const w = u1 - u0, h = b - a, m = (u0 + u1) / 2; F.pic(cell, u0, u1, a, b, o, part, cell ? hex : GLASS); if (!cell) { F.pic(null, u0 + w * .12, u0 + w * .42, a, b, o + .004, undefined, 0x5b6c78); }
        if (curtain) for (const e of [0, 1]) F.pic(null, e ? u1 - w * .2 : u0, e ? u1 : u0 + w * .2, a, b, o + .006, undefined, curtain);
        for (const [x, y, ww, hh] of [[m, a - t / 2, w + t, t], [m, b - t / 2, w + t, t]]) s.box(frame, x, y, o, ww, hh, .09); for (let i = 0; i <= nx; i++) s.box(frame, u0 + w * i / nx, a, o, i % nx ? t * .7 : t, h, .08); for (let i = 1; i < ny; i++) s.box(frame, m, a + h * i / ny - t * .35, o, w, t * .6, .075);
        if (sill) s.box(0xc9c5bb, m, a - .1, o + .05, w + .24, .06, .2); return F;
      },
      door(u0, u1, b, hex, { glass = 0, o = .07, frame = hex } = {}) { const m = (u0 + u1) / 2, w = u1 - u0; s.box(frame, m, 0, o - .02, w + .1, b + .06, .07).box(hex, m, .02, o + .02, w - .04, b - .04, .05); if (glass) { F.pic(null, u0 + .12, u1 - .12, b * (1 - glass), b - .14, o + .055, undefined, GLASS); } s.box(0xb9bcbd, u1 - .12, .98, o + .07, .03, .16, .05); return F; },
      /** cloth awning: from the wall at height y down by drop, out metres deep, with a hanging edge and closed sides */
      awning(u0, u1, y, out, drop, hex, { cell = null, edge = .2, under = 0x55585a } = {}) {
        const A = o => (e, u) => W(u, y0 + e, o), a = A(.06), b = A(out), k = max(1, round((u1 - u0) / 1.2)); for (let i = 0; i < k; i++) { const p = u0 + (u1 - u0) * i / k, r = u0 + (u1 - u0) * (i + 1) / k; V.q(cell, hex, b(y - drop, p), b(y - drop, r), a(y, r), a(y, p)).q(cell, hex, b(y - drop - edge, p), b(y - drop - edge, r), b(y - drop, r), b(y - drop, p), [1, .3]); }
        V.q(null, under, b(y - drop - .01, u1), b(y - drop - .01, u0), a(y - .02, u0), a(y - .02, u1)); for (const [u, f] of [[u0, 0], [u1, 1]]) { const P = [a(y - drop, u), b(y - drop, u), a(y, u), a(y, u)]; V.q(null, shade(hex, .8), ...(f ? [P[1], P[0], P[2], P[3]] : P)).q(null, shade(hex, .6), ...(f ? P : [P[1], P[0], P[2], P[3]])); }
        s.box(0xb8babb, (u0 + u1) / 2, y - drop - .03, out - .02, u1 - u0, .03, .03); return F;
      },
      ac(u, y, o) { s.box(0xe9e8e3, u, y, o + .15, .8, .56, .3).add(new THREE.CylinderGeometry(.22, .22, .02, 20), 0x3d4144, u - .1, y + .28, o + .305, { rx: PI / 2 }); for (let i = 0; i < 6; i++) s.box(0xc9cbcb, u - .1, y + .08 + i * .075, o + .317, .44, .012, .01); s.add(new THREE.CylinderGeometry(.06, .06, .03, 12), 0xd6d7d6, u - .1, y + .28, o + .315, { rx: PI / 2 }).box(0xcfd1d0, u + .29, y + .1, o + .303, .14, .36, .01); for (const e of [-.3, .3]) s.box(0x6b6f72, u + e, y - .05, o + .15, .04, .06, .34); return F; },
      /** pots along the wall with leaves and flowers of their own */
      pots(u0, u1, o = .35, { bloom = [0xf0c63a, 0xe7628a, 0xf4efe6], size = 1, every = .45, pot = [0x8c4a34, 0x4a4540, 0x9a9790] } = {}) { let i = 0; for (let u = u0; u <= u1 + .01; u += every) { const k = R.noise(u * 7 + q.x, i), oo = o + (k - .5) * .18, y = F.g(u, oo); s.post(pot[(k * 9 | 0) % pot.length], u, y, oo, .11 * size, .15 * size, .24 * size, 9); plant(W(u, y0 + y + .22 * size, oo), (.42 + .3 * k) * size, .3 * size, k, k > .35 ? bloom[(k * 31 | 0) % bloom.length] : 0); i++; } return F; },
      sign(u, y, w, h, o, parts, more) { const p = W(u, 0, o); boards.push({ x: p[0], y: y0 + y, z: p[2], yaw: q.yaw, w, h, text: '', parts, ...more }); return F; },
      /** something low to bump into: middle u, o */
      stop(u, o, w, d, h) { const p = W(u, 0, o); solid(foot(p[0], p[2], w, d, q.yaw), y0 + h); return F; },
      bench(u, o, w, hex = 0x8a5c38) { const y = F.g(u, o); for (const e of [-1, 1]) s.box(IRON, u + e * (w / 2 - .12), y, o, .06, .42, .34); for (let i = 0; i < 3; i++) s.box(hex, u, y + .42, o - .13 + i * .13, w, .04, .115); return F.stop(u, o, w, .4, y + .46); },
      seat(name, u, o, yaw, h = .45, table = .72) { const p = W(u, 0, o); (seats[name] ||= []).push({ x: p[0], y: gy(p[0], p[2]), z: p[2], yaw: q.yaw + yaw, h, table }); return F; },
      desk(name, u, o, trade) { const p = W(u, 0, o), b = W(u, 0, o + 1.25); desks[name] = { x: p[0], y: gy(p[0], p[2]), z: p[2], yaw: q.yaw, trade, front: [b[0], b[2]] }; return F; },
      straw(u, o, r = 1.3) { const y = F.g(u, o), p = W(u, 0, o); s.post(WOOD, u, y, o, .035, .03, 2.45, 7).post(0x5f5b54, u, y, o, .3, .26, .1, 12); straw(p[0], y0 + y + 2.02, p[2], r); solid(foot(p[0], p[2], .2, .2, q.yaw), y0 + y + 2.4); return F; },
      parasol(u, o, r, hex) { const y = F.g(u, o), p = W(u, 0, o), Y = y0 + y; s.post(0xcfcac0, u, y, o, .03, .03, 2.75, 7).post(0x4d5052, u, y, o, .3, .27, .1, 12); const n = 8; for (const [r0, r1, a, b] of [[r, r * .3, 2.1, 2.62], [r * .36, .02, 2.66, 2.84]]) for (let i = 0; i < n; i++) { const P = (k, rr, h) => [p[0] + rr * cos(k / n * 2 * PI), Y + h, p[2] - rr * sin(k / n * 2 * PI)]; const Q = [P(i, r0, a), P(i + 1, r0, a), P(i + 1, r1, b), P(i, r1, b)]; V.q(null, i & 1 ? hex : shade(hex, .94), ...Q).q(null, shade(hex, .72), Q[1], Q[0], Q[3], Q[2]).q(null, hex, P(i, r0, a - .14), P(i + 1, r0, a - .14), Q[1], Q[0]); } solid(foot(p[0], p[2], .2, .2, q.yaw), Y + 2.4); return F; },
      table(u, o, hex = 0x8a5c38, r = .34) { const y = F.g(u, o); s.post(IRON, u, y, o, .2, .18, .03, 10).post(IRON, u, y + .03, o, .025, .025, .67, 6).post(hex, u, y + .7, o, r, r, .035, 16); return F.stop(u, o, r * 1.6, r * 1.6, y + .74); },
      stool(u, o, hex) { const y = F.g(u, o); for (const a of [-.13, .13]) for (const b of [-.13, .13]) s.box(IRON, u + a, y, o + b, .025, .43, .025); s.box(hex, u, y + .43, o, .36, .03, .36); return F; },
      steps(u, w, o = .3) { const d = -F.g(u, .9); if (d > .22) { const k = min(5, Math.ceil(d / .18)); for (let i = 0; i < k; i++) s.box(0xb0ada5, u, -d + (k - 1 - i) * d / k - .02 - .1, .12 + i * .26 + .13, w, d / k + .1, .27); } return F; },
    };
    // the base below the front where the lane falls
    F.coat('concrete', 0xd8d6d0, 0, L, lo - hi - .15, .02, .035);
    LOOK[q.id](F, { s }); s.at(0, 0, 0); yield;
  }
  function plant([x, y, z], h, r, k, bloom) { const G = [0x4f7a38, 0x3f6a34, 0x6b9446]; for (let i = 0; i < 11; i++) { const a = i * 2.4 + k * 9, e = .35 + .65 * R.noise(i, k * 50), t = h * (.5 + .5 * R.noise(i + 3, k * 70)), dx = cos(a) * r * e, dz = sin(a) * r * e, w = .055 + .03 * k, px = -sin(a) * w, pz = cos(a) * w, m = [x + dx * .55, y + t * .75, z + dz * .55], o = [x + dx, y + t * .82, z + dz], b = [x, y, z], A = [m[0] + px, m[1], m[2] + pz], B = [m[0] - px, m[1], m[2] - pz]; V.q(null, G[i % 3], b, B, o, A).q(null, G[(i + 1) % 3], b, A, o, B); if (bloom && i % 3 === 0) { s.at(o[0], o[1], o[2], a).add(new THREE.SphereGeometry(.045, 6, 4), bloom, 0, .01, 0, { sy: .6 }).at(...home); } } }
  function straw(x, y, z, r) { const n = 14; for (const [r0, r1, a, b] of [[r, r * .62, -.2, .14], [r * .72, r * .34, .06, .36], [r * .42, .03, .28, .56]]) for (let i = 0; i < n; i++) { const w = k => r0 * (1 + .05 * sin(k * 5)), P = (k, rr, h) => [x + rr * cos(k / n * 2 * PI), y + h, z - rr * sin(k / n * 2 * PI)], Q = [P(i, w(i), a - .03 * (i & 1)), P(i + 1, w(i + 1), a - .03 * (i + 1 & 1)), P(i + 1, r1, b), P(i, r1, b)]; V.q('straw', 0xffffff, ...Q, [.35, .95]).q('straw', 0x8d7a5c, Q[1], Q[0], Q[3], Q[2], [.35, .95]); } }
  { // the yellow and blue van by the wall that sells coffee and ice cream under its flap
    const x = 2697, z = -1141, yaw = -PI / 2, y = max(...foot(x, z, 3.4, 2, yaw).map(p => gy(...p))); home = [x, y, z, yaw]; s.at(...home).box(0xf2c832, 0, .45, 0, 3.3, 1.0, 1.9).box(0x2f79b8, 0, 1.45, 0, 3.3, 1.05, 1.86).box(0xf4f3ee, 0, 2.5, 0, 3.36, .1, 1.96).box(0x1f2326, -.1, 1.3, .9, 2.3, .95, .1).box(0xffe6bd, -.1, 1.4, .955, 2.2, .8, .01, { uv: [-3, -3, -3, -3] }).box(0xf4f3ee, -.1, 1.24, 1.1, 2.4, .06, .4);
    for (const e of [-1, 1]) s.add(new THREE.CylinderGeometry(.31, .31, .22, 16), 0x202224, e * 1.0, .31, .86, { rx: PI / 2 }).add(new THREE.CylinderGeometry(.16, .16, .23, 12), 0xb9bcbe, e * 1.0, .31, .87, { rx: PI / 2 }); s.box(0x3a3d40, 1.95, .5, 0, .7, .08, .1).box(0x3a3d40, 2.2, 0, 0, .07, .5, .07);
    for (let i = 0; i < 8; i++) s.box(i & 1 ? 0xf2c832 : 0xf6f5f0, -1.29 + i * .34, 2.27, 1.42, .34, .03, 1.05, { rx: .24 }); for (let i = 0; i < 4; i++) s.box([0xf4efe6, 0xd8503f, 0x3f8f57, 0x4a6fa8][i], -.9 + i * .16, 1.3, 1.12, .09, .2, .09); s.box(0x8a5c38, 1.95, 0, 1.3, .55, .85, .04, { rx: -.2 }); solid(foot(x, z, 3.4, 2, yaw), y + 2.5);
    boards.push({ x: x + sin(yaw) * .97, y: y + .98, z: z + cos(yaw) * .97, yaw, w: 2.6, h: .5, text: '', parts: [['print', '커피 | 아이스크림'.replace('|', ' '), 0, .02, 2.1, .3, .01, '#1f5d92', 12, .06, LIT]] }); const p = (a, b) => [x + a * cos(yaw) + b * sin(yaw), z - a * sin(yaw) + b * cos(yaw)], [a, b] = p(-1.45, 1.35); desks.kiosk = { x: a, z: b, y: gy(a, b), yaw, trade: 'food', front: p(-1.0, 2.35) };
  }
  { // name of the exhibition hall over its doors
    const { x, z, front, yaw } = HALL;
    boards.push({
      x: x + sin(yaw) * (front + .24), y: SQUARE.y + 3.05, z: z + cos(yaw) * (front + .24), yaw, w: 4, h: .68, text: '',
      parts: [
        ['raise', '낙산전시관', 0, .09, 2.68, .35, .01, .07, '#d8b773', '#796a4d', LIT, 9, .14],
        ['print', 'NAKSAN GALLERY', 0, -.19, 2.19, .127, .02, '#dec89c', 9, .04, LIT],
      ],
    });
  }
  return { boards, seats, desks, plant, straw };
}
let T3 = null;
const shade = (hex, k) => [16, 8, 0].reduce((a, b) => a | min(255, round((hex >> b & 255) * k)) << b, 0);
const LIT = 2.7;          // boards lit by day as much as the wall round them

const LOOK = {
  // pale green upper floor over a wall of green, pink and white glazed bricks, one big black window with a blue awning, a long wooden bench
  bricks(F) {
    const L = F.L; F.coat('mixbrick', 0xffffff, 0, L, 0, 3.05, .03, 3.2, .8);
    F.coat('stucco', 0xa9d38a, 0, L, 3.2, F.top); for (let y = 3.35; y < F.top; y += .16) F.pic(null, 0, L, y, y + .012, .036, undefined, 0x86ad6a); F.box(0x34383a, L / 2, 3.03, .06, L, .2, .14);
    F.win(L * .55, L * .8, .62, 2.62, { frame: 0x1a1c1e, cell: 'cafewin', nx: 2, ny: 3, curtain: 0xdfe6ec }).awning(L * .5, L * .86, 2.95, .85, .32, 0x2f77bd, { edge: .16 }); F.win(L * .12, L * .3 - .25, 4.1, 5.3).win(L * .62, L * .84, 4.1, 5.3);
    F.win(L * .03, L * .12, .55, 2.5, { frame: 0x1a1c1e, nx: 1, ny: 3 }).box(0x1a1c1e, L * .25, 0, .05, L * .2, 3, .1).win(L * .16, L * .34, .06, 2.5, { frame: 0x111314, nx: 2, ny: 3, o: .12, t: .1 }).steps(L * .25, 1.7); F.bench(L * .68, .42, L * .3, 0x6d4630).pots(L * .02, L * .1, .3).ac(L * .88, .55, .1).door(L * .94, L * .995, 2.1, 0x1f2224).stop(L * .88, .25, .8, .4, 1.1);
    F.box(0xb86f22, L * .45, 1.0, .06, .95, .5, .05); F.seat('bricks', L * .62, .42, 0, .46, 0).seat('bricks', L * .75, .42, 0, .46, 0);
  },
  // a clothes shop in a frame of bare concrete under a white house with an outside stair
  verb(F) {
    const L = F.L; F.coat('stucco', WHITE, 0, L, 0, F.top); const a = L * .12, b = L * .52; F.box(0xc9c5bc, (a + b) / 2, 2.28, .1, b - a + .5, .86, .3).box(0xc9c5bc, a - .12, 0, .1, .26, 2.3, .3).box(0xc9c5bc, b + .12, 0, .1, .26, 2.3, .3);
    F.win(a + .02, b - .95, .12, 2.26, { frame: 0x26292b, cell: 'shopwin', nx: 2 }).win(b - .93, b, .05, 2.26, { frame: 0x26292b, cell: 'shopwin', nx: 1, part: [.4, 1] }).steps(b - .46, 1);
    F.sign((a + b) / 2 - .3, 2.72, 1.6, .5, .26, [['raise', 'VERB', 0, 0, 1.15, .34, .01, .05, '#3a3633', '#26231f', .4, 9, .12]]); for (const u of [.2, .55, .84]) F.win(L * u - .5, L * u + .5, 3.9, 5.3, { sill: true });
    F.box(0x9a9fa2, L * .6, 3.12, .55, L * .74, .08, 1.0); for (let u = L * .24; u < L * .97; u += .14) F.box(0xa4a9ab, u, 3.2, 1.02, .022, .9, .022); F.box(0xa4a9ab, L * .6, 4.08, 1.02, L * .74, .05, .05);
    F.pots(L * .6, L * .95, .3); F.box(0xdad6c8, L * .03, .1, .22, .5, 1.2, .3); F.desk('verb', a - .55, .75, 'cloth');
  },
  // the white wall on which everybody stops: I, a heart, SEOUL
  seoul(F) {
    const L = F.L; F.coat('stucco', WHITE, 0, L, 0, F.top).win(L * .2, L * .8, 3.9, 5.2, { sill: true }).awning(.1, L - .1, 2.98, 1.05, .42, 0x2b4f9c, { edge: .18 });
    F.sign(L / 2, 1.35, L, 2, .05, [['print', 'I', -.78, .42, .3, .62, .01, '#1d1d1f', 4, 0, LIT], ['print', 'SEOUL', 0, -.42, 2.5, .68, .01, '#1d1d1f', 4, .06, LIT]]); heart(F, L / 2 + .12, 1.5, .42, 0x53b9d9); F.pots(.15, .5, .3).pots(L - .5, L - .1, .3);
  },
  // black steel shop with a white panel above the doors, brick floor above, a planter of box along the wall
  black(F) {
    const L = F.L; F.coat('redbrick', 0xf0d9d0, 0, L, 3.3, F.top, .03, 2, 1).coat('stucco', WHITE, 0, L, 0, 3.3); F.box(0x25282a, L * .27, 0, .06, L * .5, 5.6, .12); F.win(L * .05, L * .49, .08, 2.35, { frame: 0x17191a, nx: 2, o: .13, cell: 'cafewin' }).win(L * .05, L * .49, 3.55, 5.4, { frame: 0x17191a, nx: 2, o: .13 }); F.box(0xf4f3ef, L * .27, 2.42, .14, L * .46, 1.02, .06);
    F.sign(L * .27, 2.93, L * .46, .9, .18, [['print', '라디오데이즈', 0, 0, L * .3, .2, .005, '#8f8d88', 9, .16, LIT]]); F.win(L * .62, L * .8, 3.9, 5.1, { frame: 0x2b2724 }).win(L * .84, L * .96, 3.9, 5.1, { frame: 0x2b2724 }).win(L * .6, L * .9, .75, 2.2, { frame: 0x201f1e, cell: 'cafewin' });
    F.box(0x5b3326, L * .76, 0, .42, L * .4, .5, .42).stop(L * .76, .42, L * .4, .45, .55); for (let i = 0; i < 9; i++) F.pots(L * .57 + i * L * .045, L * .57 + i * L * .045, .42, { size: .9, bloom: [0x4f7a38], pot: [0x5b3326] });
  },
  // brick house at the corner with a green awning, a black board and beige parasols before it
  corner(F) {
    const L = F.L; F.coat('redbrick', 0xe8b9a6, 0, L, 0, F.top, .03, 2, 1); for (const [u, w] of [[.22, 1], [.5, 1.1], [.78, .9]]) { F.win(L * u - w / 2, L * u + w / 2, 4.1, 5.4, { frame: 0x4a3f38 }).awning(L * u - w / 2 - .15, L * u + w / 2 + .15, 5.85, .55, .3, 0xd9cdb4, { edge: .1 }); }
    F.win(L * .3, L * .62, .7, 2.35, { frame: 0x3a2c22, cell: 'cafewin', nx: 3 }).door(L * .68, L * .8, 2.15, 0x3a2c22, { glass: .65 }).steps(L * .74, 1.1).awning(L * .22, L * .97, 3.1, 1.25, .45, 0x4a7f6c, { edge: .22 });
    F.box(0x1f211f, L * .86, 3.18, .08, 1.7, .95, .07).sign(L * .86, 3.66, 1.7, .95, .13, [['print', 'MOK', 0, .1, 1.15, .42, .005, '#d8c37a', 9, .08, LIT], ['print', 'COFFEE', 0, -.27, .7, .12, .005, '#d8c37a', 9, .2, LIT]]);
    F.box(0xe5632a, L * .93, 4.75, .1, .95, .95, .06, { rz: PI / 4 }).box(0xf4f1ea, L * .93, 4.86, .14, .72, .72, .03, { rz: PI / 4 }); F.parasol(L * .82, 2.35, 1.35, 0xe3cfa8).table(L * .82, 2.35).stool(L * .82 - .75, 2.35, 0x6d4630).stool(L * .82 + .75, 2.35, 0x6d4630); F.seat('corner', L * .82 - .75, 2.35, PI / 2).seat('corner', L * .82 + .75, 2.35, -PI / 2); F.pots(L * .3, L * .6, .35); F.desk('corner', L * .6, .8, 'food');
  },
  // two houses: orange with a blue awning and a turquoise door, white with a big picture in a window
  orange(F) {
    const L = F.L, m = L * .47; F.coat('stucco', 0xe5532a, 0, m, 2.95, F.top).coat('stucco', 0xe9e7e0, 0, m, 0, 2.95).coat('stucco', WHITE, m, L, 0, F.top); F.win(m * .1, m * .36, 4, 5.2).win(m * .62, m * .8, 4.1, 5.1);
    F.win(m * .06, m * .46, .35, 2.3, { cell: 'shopwin', nx: 2 }).win(m * .48, m * .68, .1, 2.3, { cell: 'shopwin', nx: 1, frame: 0x2d3033, part: [.4, 1] }).door(m * .75, m * .95, 2.15, 0x49a9bd, { glass: .55, frame: 0x3b93a6 }).awning(.05, m * .72, 2.95, .95, .5, 0x2560b4, { edge: .22 }).steps(m * .6, 1.2);
    F.win(m + L * .05, m + L * .16, 4.1, 5.4, { frame: 0x1d2022, nx: 3 }).box(0xdedbd2, m + L * .31, 3.95, .08, 1.75, 1.72, .08).pic('camel', m + L * .31 - .78, m + L * .31 + .78, 4.04, 5.58, .17, [.62, 1]);
    F.box(0x9fa19f, m + L * .33, 0, .08, L * .34, 3, .1).door(m + L * .24, m + L * .33, 2.2, 0xd6d8d6, { glass: .75, o: .14 }).door(m + L * .35, m + L * .43, 2.2, 0xd6d8d6, { glass: .75, o: .14 }).win(m + L * .03, m + L * .14, .3, 2.2, { frame: 0x3a3d40 }).awning(m + .1, m + L * .17, 2.75, .5, .2, 0x8b2f33, { edge: .1 }).steps(m + L * .34, 1.9); F.pots(m - .1, m + .35, .3);
  },
  turquoise(F) {
    const L = F.L; F.coat('stucco', 0x2b9db3, 0, L, 0, F.top).win(L * .12, L * .44, 4, 5.3, { sill: true }).win(L * .66, L * .86, 4.1, 5.2).win(L * .14, L * .38, 1.1, 2, { nx: 2 }).door(L * .55, L * .74, 2.1, 0xe9e8e3).steps(L * .64, 1.1).pots(L * .8, L * .97, .3).pots(.2, L * .42, .32); F.box(0x34acc2, L * .47, 1.2, .1, .22, .34, .14).box(0xa9d5dc, L * .5, 2.55, .06, L * .9, .05, .05).box(0xa9d5dc, L * .06, .5, .06, .05, 2.1, .05);
  },
  beige(F) { const L = F.L; F.coat('stucco', 0xcfc6b0, 0, L, 0, F.top).win(L * .35, L * .6, 4, 5.3, { sill: true }).win(L * .1, L * .2, 4.3, 5).door(L * .1, L * .3, 2.1, 0x3a332c).steps(L * .2, 1.1).awning(.05, L * .44, 2.85, .9, .5, 0x5a4a38, { edge: .1 }).pots(L * .45, L * .95, .4, { size: 1.2 }); for (const u of [.62, .7]) F.box(0xb4b6b5, L * u, 1.0, .1, .2, .3, .16); F.box(0x9da09f, L * .62, 1.3, .06, .04, 2.6, .04).box(0x9da09f, L * .82, 3.85, .06, L * .36, .04, .04); },
  // the hair salon at the bend: wine and cream board, posters behind the panes, a red awning over the door, a garden of pots
  hair(F) {
    const L = F.L; F.coat('stucco', WHITE, 0, L, 2.95, F.top).coat('redbrick', 0xe6c4b4, 0, L, 0, 2.95, .03, 2, 1).win(L * .16, L * .42, 4, 5.2, { frame: 0x7a6a58 }); F.win(L * .06, L * .58, .75, 2.08, { frame: 0xb9bdbe, nx: 4 });
    F.box(0x7d2433, L * .33, 2.18, .1, L * .6, .72, .14).pic(null, L * .28, L * .62, 2.21, 2.87, .176, undefined, 0xe9d9b8).sign(L * .33, 2.54, L * .6, .7, .19, [['print', '정', -.02, .12, .3, .34, .008, '#c2314c', 13, 0, LIT], ['print', '헤어샵', L * .16, -.06, L * .2, .27, .008, '#6d1c2c', 12, .06, LIT], ['print', 'Hair Shop', -L * .19, -.22, .62, .1, .008, '#e8c65a', 6, 0, LIT]]);
    flower(F, L * .14, 2.6, .2, 0xe8bd3f); flower(F, L * .19, 2.42, .12, 0xe8bd3f); F.sign(L * .3, 1.35, L * .5, .5, .13, [['print', '정', -L * .12, .05, .28, .32, .005, '#c2314c', 13, 0, LIT], ['print', '정', L * .1, .05, .28, .32, .005, '#c2314c', 13, 0, LIT], ['print', '헤어샵', -L * .12, -.24, .34, .1, .005, '#c2314c', 9, 0, LIT], ['print', '헤어샵', L * .1, -.24, .34, .1, .005, '#c2314c', 9, 0, LIT]]);
    F.door(L * .72, L * .9, 2.1, 0x46382e, { glass: .7 }).steps(L * .8, 1.1).awning(L * .64, L * .99, 3.5, .95, 1.0, 0xc4313a, { edge: .16 }).pots(.05, L * .58, .42, { size: 1.35, every: .4 }).pots(.2, L * .5, .85, { size: 1.1, every: .5 }); F.box(0xe6952c, L * .62, .95, .2, .3, .26, .2);
  },
  // its other side: a black and white shop board along the wall
  super(F) {
    const L = F.L; F.coat('stucco', 0xeceae4, 0, L, 0, F.top); for (let u = .3; u < L - .2; u += .3) F.box(0xdedbd3, u, 3.25, .1, .12, .62, .1); F.box(0xe4e1da, L / 2, 3.12, .1, L, .14, .16).box(0xe4e1da, L / 2, 3.86, .1, L, .12, .16); F.box(0x1c1d1f, L * .62, .35, .05, L * .62, 1.15, .05);
    F.sign(L * .62, .92, L * .62, 1.1, .11, [['print', 'SUPER', L * .13, .2, 1.5, .4, .005, '#f3f2ee', 8, .06, LIT], ['print', 'NO.7', L * .15, -.26, 1.1, .36, .005, '#f3f2ee', 8, .06, LIT]]).pic('roses', L * .34, L * .58, 1.55, 2.75, .06).pic('hill', L * .6, L * .92, 1.55, 2.75, .06, [.7, 1]); F.sign(L * .16, 1.5, 1.4, 1, .05, [['print', 'I', -.36, .18, .12, .26, .005, '#1d1d1f', 4, 0, LIT], ['print', 'SEOUL', 0, -.18, 1.0, .27, .005, '#1d1d1f', 4, .05, LIT]]); heart(F, L * .16 + .02, 1.55, .17, 0xd8384a);
  },
  // the white house with a sky blue ground floor and a striped awning
  sea(F) {
    const L = F.L; F.coat('stucco', WHITE, 0, L, 3, F.top).coat('stucco', 0x6fb6dd, 0, L, 0, 3); F.win(L * .5, L * .76, 3.9, 5.2, { frame: 0x57504a }).box(0x3d6a5a, L * .22, 3.55, .06, 1.5, .5, .05);
    F.awning(L * .1, L * .72, 2.95, .8, .3, 0xffffff, { cell: 'stripes', edge: .16 }).win(L * .16, L * .36, .5, 2.4, { frame: 0x8a4a2c, nx: 3, ny: 4, cell: 'cafewin' }).win(L * .72, L * .92, .5, 2.4, { frame: 0x8a4a2c, nx: 3, ny: 4, cell: 'cafewin' }).door(L * .46, L * .62, 2.15, 0x9a3b34, { glass: .6 }).steps(L * .54, 1.1); F.box(0x2b56a8, L * .03 + .3, 0, .45, .62, 1.75, .6).box(0xbfd8ea, L * .03 + .3, .55, .76, .5, 1.05, .01).stop(L * .03 + .3, .45, .62, .6, 1.75); F.pots(L * .68, L * .95, .4, { size: 1.6 });
  },
  // the yellow cafe: glass over two floors, balcony with a red rail, a white board on the roof
  yellow(F) {
    const L = F.L; F.coat('stucco', 0xf0cf3e, 0, L, 0, F.top); F.win(L * .06, L * .5, .12, 2.6, { cell: 'cafewin', nx: 2, ny: 2 }).win(L * .54, L * .94, .05, 2.6, { cell: 'cafewin', nx: 1, ny: 3, part: [.5, 1] }).win(L * .06, L * .72, 3.2, 5.3, { cell: 'cafewin', nx: 3 }).door(L * .76, L * .95, 5.2, 0x8a5a34, {}).coat('stucco', 0xf0cf3e, L * .74, L * .98, 0.02, 3.1, .15); F.win(L * .54, L * .94, .05, 2.6, { cell: 'cafewin', nx: 1, ny: 3, part: [.5, 1], o: .17 });
    F.box(0xe8c437, L / 2, 2.86, .5, L, .16, 1.0); for (let u = .06; u < L; u += .155) F.box(0xcf6a48, u, 3.02, .96, .03, .95, .03); F.box(0xcf6a48, L / 2, 3.97, .96, L, .05, .05); F.box(0x8d9294, L * .2, F.top, -.4, .05, 1.0, .05).box(0x8d9294, L * .8, F.top, -.4, .05, 1.0, .05).box(0xf3f2ee, L / 2, F.top + .25, -.36, L * .86, .78, .06).sign(L / 2, F.top + .64, L * .86, .76, -.31, [['print', 'Cafe', 0, 0, L * .4, .34, .01, '#26282b', 6, .06, LIT]]);
    F.steps(L * .74, 1.2).pots(L * .02, L * .1, .3); F.desk('yellow', L * .35, .75, 'food'); F.box(0xc8402f, L * .92, .2, .62, .42, .8, .3).stop(L * .92, .62, .42, .3, 1).table(L * .2, 1.6, 0xf3f2ee).stool(L * .2 - .68, 1.6, 0xf0cf3e).stool(L * .2 + .68, 1.6, 0xf0cf3e).seat('yellow', L * .2 - .68, 1.6, PI / 2).seat('yellow', L * .2 + .68, 1.6, -PI / 2);
  },
  // white brick with a long balcony, letters of old lamps on it, surf boards, the oval board and straw parasols
  holly(F, { s }) {
    const L = F.L, T = 3.15; F.coat('whitebrick', 0xffffff, 0, L, T, F.top, .03, 3.2, .8); F.coat('stucco', 0xdedcd6, 0, L, 0, T); for (const [u, w, f] of [[.1, .9, 0xf3f2ee], [.38, .95, 0xc98a2c], [.78, 1.5, 0x2b45a8]]) F.win(L * u - w / 2, L * u + w / 2, T + .75, T + 2.35, { frame: f, nx: 3, ny: 3 }); F.awning(.05, L * .24, T + 3.1, .6, .25, 0xffffff, { cell: 'stripes', edge: .12 });
    F.box(0x2b2d2f, L / 2, T - .12, .62, L + .3, .2, 1.25).box(0x4a4d4f, L / 2, T - .2, .62, L + .1, .08, 1.15); for (const u of [.02, .34, .66, .985]) s.box(0x25272a, L * u, 0, 1.12, .1, T - .15, .1).box(0x25272a, L * u, T - .5, .7, .07, .07, .95, { rx: .5 }); for (let i = 0; i <= 8; i++) s.box(0x3b3e41, L * i / 8, T + .08, 1.2, .04, 1.0, .04); for (const y of [.35, .7, 1.04]) s.box(0x3b3e41, L / 2, T + y, 1.2, L, .025, .025);
    F.sign(L * .47, T + .62, 4.9, .8, 1.24, [['raise', 'HOLLYWOOD', 0, 0, 4.7, .66, .0, .11, '#e6d6b4', '#7a4a2c', LIT, 5, .05]]);
    surf(F, L * .19, T + .1, .5, 1.95, 0xe84f9a, .1); surf(F, L * .30, .12, .3, 1.9, 0xb8344e, -.06); surf(F, L * .235, T + .1, .42, 1.7, 0x4a6b86, -.08);
    // oval board on two cords
    s.add(oval(1.2, .3), 0xf6f6f3, L * .5, 2.46, 1.16, {}).box(0x55585a, L * .5 - .7, 2.7, 1.16, .01, .3, .01).box(0x55585a, L * .5 + .7, 2.7, 1.16, .01, .3, .01); F.sign(L * .5, 2.46, 2.3, .56, 1.2, [['print', 'FULLPOST', .05, .08, 1.6, .28, .008, '#2f8fd0', 4, 0, LIT], ['print', 'PLATFORM', -.05, -.15, 1.1, .16, .008, '#d8274a', 8, .02, LIT]]);
    F.win(L * .36, L * .56, .3, 2.2, { frame: 0x2a2724, cell: 'shopwin', nx: 2 }).door(L * .58, L * .68, 2.2, 0x171614, {}); for (let i = 0; i < 3; i++) { const u = L * .74 + i * .74; s.box(0xdfe3e4, u, 0, .42, .7, 1.95, .6).box(0x9fc0cc, u, .22, .725, .6, 1.5, .01); for (let k = 0; k < 4; k++) for (let j = 0; j < 5; j++) s.box([0xd8503f, 0x3f8f57, 0xe3b23a, 0xf1efe8, 0x4a6fa8][(j * 3 + k + i) % 5], u - .22 + j * .11, .3 + k * .36, .735, .07, .2, .02); s.box(0xf2f3f3, u, 1.76, .73, .62, .15, .01); } F.stop(L * .74 + .74, .42, 2.2, .6, 1.95);
    F.win(L * .06, L * .24, .8, 2.1, { frame: 0x6b4a33, cell: 'cafewin' }); F.straw(L * .14, 1.95).straw(L * .87, 1.95); for (const u of [.14, .87]) { F.table(L * u, 1.95 + .0, WOOD, .4).stool(L * u - .82, 1.95, WOOD).stool(L * u + .82, 1.95, WOOD).seat('holly', L * u - .82, 1.95, PI / 2, .45, .72).seat('holly', L * u + .82, 1.95, -PI / 2, .45, .72); }
    F.pots(L * .3, L * .36, 1.3, { size: 1.5, bloom: [0x4f7a38] }).box(0xb08a5c, L * .63, 0, 1.18, .9, .72, .04).pots(L * .02, L * .05, .4, { size: 1.6 }); F.desk('holly', L * .45, 1.0, 'cloth');
  },
  // white gable with a sliding front of framed glass, a sheet with pots and pans behind it
  gable(F) {
    const L = F.L, t = F.top; F.coat('stucco', WHITE, 0, L, 0, t); F.win(L * .22, L * .96, .3, 2.75, { frame: 0x6f6a62, nx: 2, ny: 1 }).pic('sewing', L * .24, L * .58, .35, 1.55, .085, [.8, .9], 0xf4ec9a).box(0x6f6a62, L * .59, 2.1, .09, L * .74, .08, .1).awning(L * .2, L * .98, 3.05, .4, .06, 0x8b8a84, { edge: .05 }).door(L * .06, L * .17, 2.05, 0x2f3230).pots(.05, L * .2, .45, { size: 1.5 }).pots(L * .3, L * .9, .3);
  },
  // earth coloured wall with a picture of a painter
  painter(F) { const L = F.L; F.coat('soil', 0xb8935f, 0, L, 0, F.top, .03, 2, 2).pic('painter', L * .5 - .38, L * .5 + .38, 1.55, 2.4, .05).box(0x1c1a18, L * .5, .85, .05, 1.35, .46, .1).pic('cafewin', L * .5 - .6, L * .5 + .6, .9, 1.25, .11, [1, .4]).box(0xe9e6de, L / 2, F.top - .32, .05, L, .2, .1).box(0x5b4a38, L * .92, 0, .15, .16, F.top - .2, .14).pots(.15, L * .8, .35); },
  // white cafe of three floors with wide panes
  horse(F) {
    const L = F.L; F.coat('stucco', 0xf6f4ee, 0, L, 0, F.top); for (const [a, b] of [[.05, .42], [.5, .78]]) F.win(L * a, L * b, .55, 2.55, { frame: 0x9aa0a4, cell: 'cafewin', nx: 1, sill: false }); F.door(L * .83, L * .96, 2.15, 0x8b4a2a, { glass: .5 }).steps(L * .9, 1.1).win(L * .5, L * .78, 3.7, 5.5, { frame: 0x9aa0a4, nx: 1 }).win(L * .85, L * .97, 3.9, 5.5, { frame: 0x9aa0a4, nx: 1 }).win(L * .1, L * .38, 3.7, 5.5, { frame: 0x9aa0a4, nx: 1 });
    F.box(0xb3222e, L * .17, .56, .1, 1.25, .24, .02).sign(L * .17, .68, 1.25, .24, .115, [['print', 'HORSE HOUSE', 0, 0, 1.1, .15, .006, '#fbf6ee', 8, .04, LIT]]).box(0xb3222e, L * .9, 2.42, .1, .9, .36, .05).sign(L * .9, 2.6, .9, .36, .16, [['print', 'HORSE HOUSE', 0, 0, .76, .12, .006, '#fbf6ee', 8, .02, LIT]]); F.sign(L * .64, 2.36, 1.3, .2, .12, [['print', '2F / 3F ROOFTOP', 0, 0, 1.05, .11, .006, '#bfe3ee', 9, .06, 2.9]]).sign(L * .28, 2.36, 1.3, .2, .12, [['print', '2F / 3F 루프탑', 0, 0, .95, .11, .006, '#bfe3ee', 9, .06, 2.9]]);
    for (const u of [.02, .46, .81]) F.box(0x26282a, L * u, 2.75, .1, .12, .3, .12); F.box(0x7d8388, L / 2, F.top, -.08, L, .06, .06); for (let i = 0; i <= 24; i++) F.box(0x7d8388, L * i / 24, F.top, -.08, .02, .95, .02); F.box(0x7d8388, L / 2, F.top + .92, -.08, L, .05, .05); F.box(0xd9b56a, L * .3, .0, .7, 1.1, .05, .5); F.bench(L * .62, .55, 1.5).seat('horse', L * .56, .55, 0, .46, 0).seat('horse', L * .68, .55, 0, .46, 0).desk('horse', L * .8, .8, 'food').pots(L * .02, L * .1, .35);
  },
};

const oval = (a, b) => { const g = new T3.CylinderGeometry(1, 1, .05, 28); g.rotateX(PI / 2); g.scale(a, b, 1); g.computeVertexNormals(); return g; };
function shapeFan(F, u, y, pts, hex, o) { for (let i = 1; i + 1 < pts.length; i++) { const P = k => [u + pts[k][0], y + pts[k][1]]; F.tri(hex, P(0), P(i), P(i + 1), o); } }
function heart(F, u, y, r, hex) { const n = 22, pts = [[0, 0]]; for (let i = 0; i <= n; i++) { const t = i / n * 2 * PI; pts.push([-r * sin(t) ** 3 * 1.05, r * (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) / 15.5]); } shapeFan(F, u, y, pts, hex, .062); }
function flower(F, u, y, r, hex) { const n = 30, pts = [[0, 0]]; for (let i = 0; i <= n; i++) { const t = i / n * 2 * PI, k = r * (.62 + .38 * abs(cos(t * 2.5))); pts.push([k * cos(t), k * sin(t)]); } shapeFan(F, u, y, pts, hex, .182); }
function surf(F, u, y, o, h, hex, tilt) { F.add(new T3.SphereGeometry(1, 14, 10), hex, u, y + h / 2, o, { sx: .24, sy: h / 2, sz: .035, rz: tilt }); F.add(new T3.SphereGeometry(1, 12, 10), 0xf6e6ee, u, y + h / 2, o + .012, { sx: .03, sy: h / 2 * .96, sz: .03, rz: tilt }); }
