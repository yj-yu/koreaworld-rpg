// Daegu baseball park: octagonal bowl cut into a hill, home plate near the southwest corner.
// Outline, field, stands, roof depth and boards measured on an aerial view; heights are estimated.
import { createLeveled, addBox, addStrut, slab, GLASS, GLOW } from '../leveled-kit.mjs';
import { loft, grow, plate, curtain, mix, edge, lerp } from './shapes.mjs';

const RING = [[27, 115], [94, 68], [106, -34], [76, -75], [-14, -94], [-84, -52], [-95, 53], [-61, 94]];
const LIFT = 18.5; // field level over the ground at the origin
const A = [.777, -.629], HP = [-16.5, 33]; // home plate to centre field, northeast; home plate itself
const M = (u, v) => [HP[0] + A[0] * (u + 70) - A[1] * v, HP[1] + A[1] * (u + 70) + A[0] * v];

export function baseball() {
  const L = createLeveled({ flat: true, matte: { rough: .85, metal: .02 }, emissive: [1, .95, .84] }), { b, d } = L;
  const C = { con: 0xbdbab2, conD: 0x9b9a95, seat: 0x3f6d9e, seat2: 0x5a87b2, white: 0xd6d5d0, steel: 0xc3c7c9, louv: 0x9fb0ba, blue: 0x54718f, grass: 0x5f8a45, grass2: 0x6b964e, dirt: 0xa77b56, glass: 0x415a6a };
  // Outer octagon in winding order starting beside the third base stand end.
  const O = [RING[4], RING[5], RING[6], RING[7], RING[0], RING[1], RING[2], RING[3]].map(p => p.slice());
  // O[0..1] north side west part, O[1..2] west, O[2..3] home corner, O[3..4] south, O[4..5], O[5..6] east, O[6..7] centre field, O[7..0].
  // Infield stand: inner line follows the foul lines, outer line the octagon.
  const inner = [[-9, -72], [-14, -40], [-35, 22], [-22, 54], [14, 60], [29, 62]];
  const outer = [O[0], O[1], O[2], O[3], O[4], O[5]].map(p => p.slice());
  // Stand ends stop at the poles so the corners of the park stay open.
  outer[0] = mix(O[1], O[0], .86); outer[4] = mix(O[3], O[4], .78); outer[5] = O[4].slice();
  const at = (t, i) => mix(inner[i], outer[i], t);
  const line = t => inner.map((_, i) => at(t, i));
  const strip = (bl, P, y0, Q, y1, hex, bk = 0) => { for (let i = 0; i < 5; i++) bl.pushQuad(bk, [P[i][0], y0, P[i][1]], [P[i + 1][0], y0, P[i + 1][1]], [Q[i + 1][0], y1, Q[i + 1][1]], [Q[i][0], y1, Q[i][1]], hex, Math.abs(y1 - y0) < .01 ? [0, 1, 0] : null); };
  const wall = (P, y0, y1, hex, bk = 0, bl = b, out = -1) => { for (let i = 0; i < 5; i++) { const e = edge(P[i], P[i + 1], out); e.quad(bl, 0, e.len, y0, y1, 0, hex, bk); } };
  const deck = (t0, t1, y0, y1, rows, hexes) => {
    for (let r = 0; r < rows; r++) {
      const P = line(lerp(t0, t1, r / rows)), Q = line(lerp(t0, t1, (r + 1) / rows)), y = lerp(y0, y1, r / (rows - 1)), rise = (y1 - y0) / (rows - 1);
      strip(b, P, y, Q, y, r % 2 ? C.con : C.conD);
      if (r) wall(P, y - rise, y, C.conD, 0, b, 1);
      // Seat backs: one leaning band per row and block, gaps are the aisles.
      const S = line(lerp(t0, t1, (r + .42) / rows)), U = line(lerp(t0, t1, (r + .62) / rows));
      for (let i = 0; i < 5; i++) { const n = [2, 8, 3, 8, 2][i]; for (let k = 0; k < n; k++) { const a = (k + .05) / n, z = (k + .95) / n, p = mix(S[i], S[i + 1], a), q = mix(S[i], S[i + 1], z), u = mix(U[i], U[i + 1], a), v = mix(U[i], U[i + 1], z); (r % 2 ? d : b).pushQuad(0, [p[0], y + .06, p[1]], [q[0], y + .06, q[1]], [v[0], y + .82, v[1]], [u[0], y + .82, u[1]], hexes[(k + (i % 2)) % hexes.length]); } }
    }
  };
  // Lower deck, concourse with rooms, upper deck.
  wall(line(0), -1, 1.5, C.blue, 0, b, 1);
  deck(.0, .46, 1.4, 9, 14, [C.seat, C.seat, C.seat2]);
  strip(b, line(.46), 9, line(.62), 9, C.con);
  for (let i = 0; i < 5; i++) { const P = line(.6), e = edge(P[i], P[i + 1], 1); curtain(L, e, { y0: 9, y1: 12.4, bay: 4, rows: 1, glass: C.glass, frame: C.steel, lit: c => (c + i) % 4 === 0, glow: 0x8a9390 }); }
  strip(b, line(.52), 12.4, line(.62), 12.4, C.white); wall(line(.52), 12.4, 13.7, C.blue, 0, b, 1);
  strip(b, line(.52), 12.38, line(.62), 12.38, C.conD);
  deck(.53, .97, 13.2, 23.6, 13, [C.seat2, C.seat]);
  strip(b, line(.97), 23.6, line(1), 23.6, C.con);
  // Roof over the upper deck: thin white canopy on raking trusses.
  const Ri = line(.64), Ro = line(1.05);
  strip(b, Ro, 28.4, Ri, 31.6, C.white); strip(b, Ro, 27.9, Ri, 31.2, C.steel);
  wall(Ri, 31.2, 31.6, C.white, 0, b, 1); wall(Ro, 27.9, 28.4, C.white);
  for (const i of [0, 5]) { const n = i ? 1 : -1, p = Ri[i], q = Ro[i]; b.pushQuad(0, [p[0], 31.2, p[1]], [p[0], 31.6, p[1]], [q[0], 28.4, q[1]], [q[0], 27.9, q[1]], C.white, null); }
  for (let i = 0; i < 5; i++) { const n = [2, 7, 3, 7, 2][i]; for (let k = 0; k <= n; k++) { if (i < 4 && k === n) continue; const s = t => mix(at(t, i), at(t, i + 1), k / n), a = s(.99), f = s(.66), m = s(.84), c = s(.88); addStrut(b, [a[0], 23.6, a[1]], [a[0], 28.2, a[1]], .3, C.steel); addStrut(b, [c[0], 20.9, c[1]], [f[0], 30.8, f[1]], .2, C.steel); addStrut(d, [a[0], 24.4, a[1]], [m[0], 27.4, m[1]], .14, C.steel); addStrut(d, [a[0], 27.6, a[1]], [f[0], 30.2, f[1]], .12, C.steel); } }
  // Roof edge light bars.
  for (let i = 0; i < 5; i++) for (let k = 0; k < [1, 4, 2, 4, 1][i]; k++) { const n = [1, 4, 2, 4, 1][i], p = mix(Ri[i], Ri[i + 1], (k + .2) / n), q = mix(Ri[i], Ri[i + 1], (k + .8) / n), e = edge(p, q, 1); e.bar(b, 0, e.len, 31.75, 32.7, 0, .25, 0xb9bfc0, GLOW); }
  // Outside of the infield stand: open ground arcade, louvre band, top slot.
  for (let i = 0; i < 5; i++) {
    const e = edge(outer[i], outer[i + 1], -1), n = Math.max(2, Math.round(e.len / 8));
    curtain(L, e, { y0: 0, y1: 5.2, bay: e.len / n / 2, rows: 2, glass: 0x3d4e59, frame: 0x8f979b, lit: (c, r) => !r && c % 5 === 1, glow: 0x7f8885 });
    e.bar(b, 0, e.len, 5.2, 6.2, 0, 1.6, C.white);
    e.quad(b, 0, e.len, 6.2, 22.4, 0, C.conD);
    for (let k = 0; k < n; k++) { const s = k * e.len / n, w = e.len / n; e.bar(b, s + .5, s + w - .5, 7.4, 13.2, .1, .8, k % 4 === 1 ? C.blue : C.louv); e.bar(b, s + .5, s + w - .5, 14.4, 21, .1, .8, k % 4 === 3 ? C.blue : C.louv); for (let r = 0; r < 3; r++) { e.quad(d, s + .5, s + w - .5, 8.4 + r * 1.7, 8.65 + r * 1.7, .83, 0x7f8f99); e.quad(d, s + .5, s + w - .5, 15.6 + r * 1.9, 15.85 + r * 1.9, .83, 0x7f8f99); } }
    for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .4, Math.max(.4, k * e.len / n)); e.bar(b, s - .4, s + .4, -.2, 23.2, 0, 1.3, C.con); }
    e.bar(b, 0, e.len, 22.4, 24.7, -.3, 1.3, C.white);
    e.quad(b, 0, e.len, 23.6, 24.7, -.3, C.con);
  }
  // Stand ends.
  for (const [i, s] of [[0, 1], [5, -1]]) { const p = inner[i], q = outer[i], pt = (t, y) => { const r = mix(p, q, t); return [r[0], y, r[1]]; }; const n = [(q[1] - p[1]) * s, 0, -(q[0] - p[0]) * s]; b.pushQuad(0, pt(0, -1), pt(0, 1.4), pt(.46, 9), pt(.46, -1), C.con, n); b.pushQuad(0, pt(.46, -1), pt(.46, 12.4), pt(1, 12.4), pt(1, -1), C.con, n); b.pushQuad(0, pt(.53, 12.4), pt(.53, 13.3), pt(1, 24), pt(1, 12.4), C.con, n); }
  // Outfield: two banks of seats and a grass slope in left centre.
  const fence = [[-6, -67], [56, -58], [84, -30], [82, 44]], fo = grow([...fence, M(-75, 0)], 2.4).slice(0, 4);
  const back = [mix(O[7], O[0], .92), mix(O[7], O[0], .03), mix(O[6], O[5], .03), mix(O[6], O[5], .92)];
  for (let i = 0; i < 3; i++) { const e = edge(fence[i], fence[i + 1], -1); e.quad(b, 0, e.len, -1, 3.6, 0, 0x35557a); e.quad(b, 0, e.len, 3.6, 3.85, 0, 0xc9b45a); e.quad(b, 0, e.len, -1, 3.85, .5, 0x35557a); b.pushQuad(0, e.p(0, 3.85, 0), e.p(0, 3.85, .5), e.p(e.len, 3.85, .5), e.p(e.len, 3.85, 0), 0xc9b45a, [0, 1, 0]); }
  const fan = (i, t0, t1, y0, y1, rows, F = [fo[i], fo[i + 1]], K = [back[i], back[i + 1]], nn = [-A[0], 0, -A[1]]) => {
    const P = t => [mix(F[0], K[0], t), mix(F[1], K[1], t)];
    const wq = (a, z, ya, yb, hex) => b.pushQuad(0, [a[0], ya, a[1]], [z[0], ya, z[1]], [z[0], yb, z[1]], [a[0], yb, a[1]], hex, nn);
    wq(...P(t0), -1, y0, C.con);
    for (let r = 0; r < rows; r++) { const [a, z] = P(lerp(t0, t1, r / rows)), [u, v] = P(lerp(t0, t1, (r + 1) / rows)), y = lerp(y0, y1, r / (rows - 1)); if (r) wq(a, z, y - (y1 - y0) / (rows - 1), y, C.conD); b.pushQuad(0, [a[0], y, a[1]], [z[0], y, z[1]], [v[0], y, v[1]], [u[0], y, u[1]], C.con, [0, 1, 0]); for (let k = 0; k < 6; k++) { const f = (p, q, t) => mix(p, q, t), g = mix(a, u, .4), h = mix(z, v, .4), g2 = mix(a, u, .6), h2 = mix(z, v, .6), p = f(g, h, (k + .06) / 6), q = f(g, h, (k + .94) / 6), p2 = f(g2, h2, (k + .06) / 6), q2 = f(g2, h2, (k + .94) / 6); (r % 2 ? d : b).pushQuad(0, [p[0], y + .06, p[1]], [q[0], y + .06, q[1]], [q2[0], y + .82, q2[1]], [p2[0], y + .82, p2[1]], (k + i) % 3 ? C.seat : C.seat2); } }
    const [a, z] = P(t1), [u, v] = P(1); b.pushQuad(0, [a[0], y1, a[1]], [z[0], y1, z[1]], [v[0], y1, v[1]], [u[0], y1, u[1]], 0xaaa69d, [0, 1, 0]);
  };
  fan(0, 0, .62, 3.4, 8.2, 9); fan(1, 0, .4, 3.4, 8.2, 5); fan(2, 0, .6, 3.4, 8.2, 8);
  // Open bank past the end of the south roof.
  fan(3, 0, .82, 1.4, 9.4, 12, [[30, 62], [80, 49]], [[30, 111], mix(O[4], O[5], .96)], [-.24, 0, -.97]);
  // Promenade edge wall, side walls and railing.
  const rim = [mix(fo[0], back[0], .02), back[0], back[1], back[2], back[3], mix(fo[3], back[3], .02)];
  for (let i = 0; i < 5; i++) { const e = edge(rim[i], rim[i + 1], 1), side = i === 0 || i === 4; if (side) b.pushQuad(0, e.p(0, -1), e.p(0, i ? 8.2 : 3.4), e.p(e.len, i ? 3.4 : 8.2), e.p(e.len, -1), C.con, e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k])); else { e.quad(b, 0, e.len, -.5, 8.2, 0, C.con); const n = Math.round(e.len / 9); for (let k = 0; k < n; k++) { const s = (k + .5) * e.len / n; e.bar(b, s - 3.2, s + 3.2, 1, 6.6, 0, .35, k % 3 ? C.louv : C.blue); } e.bar(b, 0, e.len, 8.2, 8.6, -.3, .5, C.white); for (const h of [9, 9.4]) e.bar(d, 0, e.len, h, h + .06, 0, .06, 0x8f979b); for (let k = 0; k <= e.len / 5; k++) e.bar(d, k * 5 - .03, k * 5 + .03, 8.6, 9.46, 0, .06, 0x8f979b); } }
  // Scoreboard on two legs, blank screen.
  { const c0 = [100, -20], c1 = [101, 17], e = edge(c0, c1, 1); const s = Math.sign((e.p(0, 0, 1)[0] - e.p(0, 0, 0)[0]) * -A[0] + (e.p(0, 0, 1)[2] - e.p(0, 0, 0)[2]) * -A[1]);
    for (const q of [6, e.len - 6]) e.bar(b, q - 1, q + 1, 7, 13.4, -1.2, 1.2, C.steel);
    e.bar(b, 0, e.len, 13, 33.6, -1.6, 1.6, 0x4a545c); e.quad(b, 0, e.len, 13, 33.6, -1.6, 0x5b666e); e.quad(b, 1, e.len - 1, 14.4, 32, 1.66 * (s || 1), 0x26333c); for (let k = 0; k < 10; k++) for (const [a, z] of [[2, 5 + k % 3], [11, 14 + k * 2 % 5], [21, 24 + k % 4], [30, 36]]) if (k % 5 !== 4) e.quad(b, a, z, 16 + k * 1.5, 16.7 + k * 1.5, 1.74 * (s || 1), 0x8f9a9c, GLOW);
    e.bar(d, 1, e.len - 1, 28.4, 28.6, 1.6, 1.72, 0x8f979b); for (let k = 1; k < 5; k++) e.quad(d, 1, e.len - 1, 13 + k * 4, 13.15 + k * 4, -1.63, 0x8f979b); }
  // Smaller screen on the north bank.
  { const e = edge([20, -84], [56, -78], 1), s = e.p(0, 0, 1)[2] > e.p(0, 0)[2] ? 1 : -1; e.bar(b, 0, e.len, 9, 17, -.8, .8, 0x4a545c); e.quad(b, .6, e.len - .6, 9.6, 16.4, .86 * s, 0x26333c); for (const q of [4, e.len - 4]) e.bar(b, q - .5, q + .5, 7, 9.2, -.6, .6, C.steel); }
  // Seven light towers.
  for (const [x, z, y0] of [[-52, -69, 28], [-87, -16, 28], [-90, 14, 28], [-22, 101, 28], [4, 107, 28], [30, -83, 8], [66, 84, 8]]) {
    const l = Math.hypot(x - 25, z), n = [(25 - x) / l, -z / l], t = [-n[1], n[0]];
    addStrut(b, [x, y0, z], [x + n[0] * 1.5, 47, z + n[1] * 1.5], .62, C.steel);
    const e = edge([x + n[0] * 1.8 - t[0] * 6, z + n[1] * 1.8 - t[1] * 6], [x + n[0] * 1.8 + t[0] * 6, z + n[1] * 1.8 + t[1] * 6], 1), s = (e.p(0, 0, 1)[0] - e.p(0, 0, 0)[0]) * n[0] + (e.p(0, 0, 1)[2] - e.p(0, 0, 0)[2]) * n[1] > 0 ? 1 : -1;
    e.quad(b, 0, 12, 43, 50, 0, 0x7d868b); for (let r = 0; r < 4; r++) { e.quad(b, .3, 11.7, 43.3 + r * 1.7, 44.6 + r * 1.7, .14 * s, 0xc4c8c4, GLOW); e.quad(d, 0, 12, 43.05 + r * 1.7, 43.2 + r * 1.7, .3 * s, 0x6f787d); }
    for (let k = 1; k < 8; k++) e.quad(d, k * 1.5 - .06, k * 1.5 + .06, 43, 50, .2 * s, 0x6f787d);
  }
  // Field: warning track, turf bands, infield.
  const H = HP, base = [...fence, ...[...inner].reverse()];
  slab(b, base, .02, C.dirt);
  const G = (pts, y, hex) => slab(b, pts.map(p => M(...p)), y, hex);
  G([[-3, -64], [43, -17], [43, 17], [-3, 64], [-79, 5], [-79, -5]], .12, C.grass);
  for (let k = 0; k < 4; k++) { const u = -20 + k * 17, w = u < 1 ? 48 + (u + 20) * .8 : 65 - (u + 1) * .95 - 7; G([[u, -Math.max(16, w)], [u + 8, -Math.max(16, w - 7)], [u + 8, Math.max(16, w - 7)], [u, Math.max(16, w)]], .2, C.grass2); }
  const arc = Array.from({ length: 13 }, (_, i) => { const a = -.98 + i * 1.96 / 12; return [-51.6 + Math.cos(a) * 29, Math.sin(a) * 29]; });
  G([[-73, -3], ...arc, [-73, 3]], .28, C.dirt);
  G([[-66, 0], [-50.6, -15.4], [-35, 0], [-50.6, 15.4]], .34, C.grass);
  const disc = (u, v, r, y, hex) => G(Array.from({ length: 14 }, (_, i) => [u + Math.cos(i / 14 * 6.2832) * r, v + Math.sin(i / 14 * 6.2832) * r]), y, hex);
  disc(-51.6, 0, 2.8, .4, C.dirt); disc(-70, 0, 4, .4, C.dirt);
  for (const s of [-1, 1]) { const n = [.7071, .7071 * s], w = [.12 * n[1], -.12 * n[0]]; G([[-69 + w[0], w[1]], [-70 + 99.4 * n[0] + w[0], 99.4 * n[1] + w[1]], [-70 + 99.4 * n[0] - w[0], 99.4 * n[1] - w[1]], [-69 - w[0], -w[1]]], .46, C.white); const p = fence[s > 0 ? 3 : 0]; addStrut(b, [p[0], 0, p[1]], [p[0], 16, p[1]], .16, 0xd2b13e); }
  for (const [u, v] of [[-50.6, -19.4], [-31.2, 0], [-50.6, 19.4]]) { const [x, z] = M(u, v); addBox(d, x - .25, x + .25, .3, .5, z - .25, z + .25, C.white); }
  // Dugouts.
  for (const s of [-1, 1]) { const e = s > 0 ? edge([-4, 51], [18, 55], -1) : edge([-27, 10], [-19, -14], 1), k = (e.p(0, 0, 1)[0] - e.p(0, 0, 0)[0]) * (H[0] + A[0] * 30 - e.p(0, 0)[0]) + (e.p(0, 0, 1)[2] - e.p(0, 0, 0)[2]) * (H[1] + A[1] * 30 - e.p(0, 0)[2]) > 0 ? 1 : -1; const o = k; b.pushQuad(0, e.p(0, 2.7, 2 * o), e.p(e.len, 2.7, 2 * o), e.p(e.len, 2.9, -2 * o), e.p(0, 2.9, -2 * o), C.blue, [0, 1, 0]); e.quad(b, 0, e.len, 0, 2.7, -1.6 * o, 0x3f484d); for (let q = 0; q <= 5; q++) { const p = e.p(q * e.len / 5, 0, 1.9 * o); addStrut(d, p, [p[0], 2.7, p[2]], .08, C.steel); } for (const h of [.6, 1.1]) addStrut(d, e.p(0, h, 1.9 * o), e.p(e.len, h, 1.9 * o), .05, C.steel); }
  // Ground inside the octagon but outside stands and turf.
  const foot = grow(RING, 1.5);
  slab(b, foot, -.3, 0xa5a29a);
  // The field lies at the level of the hilltop, 18.5 m over the ground at the origin.
  for (const k of [b, d]) for (const { pos } of k.buckets) for (let i = 1; i < pos.length; i += 3) pos[i] += LIFT;
  // Below it, three stone terraces step down the slope on the north side (estimated).
  const T = [[1.5, LIFT - .1, 9.5], [6, 9.5, 0], [10.5, 0, -20]];
  T.forEach(([o, y1, y0], k) => {
    const ring = grow(RING, o), next = T[k + 1] && grow(RING, T[k + 1][0]);
    ring.forEach((p, i) => { const q = ring[(i + 1) % 8]; if (i === 0 && k) return;
      const e = edge(p, q, -1), n = Math.max(2, Math.round(e.len / 11)); e.quad(b, 0, e.len, y0 - (k < 2 ? .3 : 0), y1, 0, [0xaaa598, 0xa19c90, 0x989388][k]); e.bar(b, 0, e.len, y1 - .1, y1 + .5, -.3, .25, 0xbdb9ae);
      for (let j = 0; j <= n; j++) { const s = Math.min(e.len - .45, Math.max(.45, j * e.len / n)); if (k < 2) e.bar(k ? d : b, s - .45, s + .45, y0, y1, 0, .4, 0xb3aea2); }
      if (k < 2) for (let y = y0 + 2; y < y1 - 1; y += 2.4) e.quad(d, 0, e.len, y, y + .12, .03, 0x87837a);
      for (const h of [1, 1.45]) e.quad(d, 0, e.len, y1 + h, y1 + h + .06, .1, 0x8f979b); if (!k) for (let s = 1; s < e.len; s += 5) e.quad(d, s, s + .07, y1 + .5, y1 + 1.5, .1, 0x8f979b);
      if (next) { const u = next[i], v = next[(i + 1) % 8]; b.pushQuad(0, [p[0], y0, p[1]], [q[0], y0, q[1]], [v[0], y0, v[1]], [u[0], y0, u[1]], 0x6f8252, [0, 1, 0]); }
    });
  });
  // Solid parts for the collision list: stands and outfield banks, open at both corners.
  const quad = (p, q, r, s, h) => ({ pts: [p, q, r, s].map(v => v.map(x => +x.toFixed(1))), h });
  L.coll = [0, 1, 2, 3, 4].map(i => quad(inner[i], inner[i + 1], outer[i + 1], outer[i], 24 + LIFT)).concat([0, 1, 2].map(i => quad(fence[i], fence[i + 1], back[i + 1], back[i], 8.2 + LIFT)), [quad([30, 62], [80, 49], mix(O[4], O[5], .96), [30, 111], 9 + LIFT)]);
  const r0 = foot, r1 = grow(RING, 10.5); for (let i = 1; i < 7; i++) L.coll.push(quad(r0[i], r0[i + 1], r1[i + 1], r1[i], LIFT - .3));
  L.site = r1;
  L.plat = [{ pts: foot.map(v => v.map(x => +x.toFixed(1))), h: LIFT }];
  return L;
}
