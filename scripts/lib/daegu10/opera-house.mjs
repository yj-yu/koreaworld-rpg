// Daegu Opera House. Written in the building's own frame: u along the long side (east south east), v to the street side.
import { createLeveled, slab, edge, ribbon, GLASS, addBox, hexToLinear } from '../leveled-kit.mjs';
import { turn, wallsOf, block, rect, spline, smooth, lerp } from './util.mjs';
import { ANGLE, rim, writeWalk } from './opera-doors.mjs';
import { lobby, finish } from './opera-lobby.mjs';
export { ANGLE };

const TAN = 0xaa8f68, TAN2 = 0x957c59, LINE = 0x8b7656, GREY = 0x8f8f8c, PALE = 0xc9c8c3, DARK = 0x4b4c48, GREEN = 0x37604d, STEEL = 0x9aa09f;
const TEAL = 0x6f918b;
const top = u => lerp(32, 19.8, smooth((u + 19) / 36));

// Average neighbouring tangents only across a continuous curved panel.
// Keep the hard lip where the wall turns into a roof, and retain all
// chords, so the silhouette agrees with the old ground outline.
function curved(b, path, sign, low, high, hex) {
  const points=[], normals=[], faces=[];
  for (const [i,[x,z]] of path.entries()) {
    const [a,c]=path[Math.max(i-1,0)], [u,v]=path[Math.min(i+1,path.length-1)];
    const n=[sign*(v-c),0,sign*(a-u)];
    points.push([x,low,z],[x,high,z]);
    normals.push(n,n);
    const t=2*i;
    if (i) faces.push(t-2,t-1,t+1,t-2,t+1,t);
  }
  const col=hexToLinear(hex);
  b.pushIndexedMesh(0,points,normals,points.map(()=>col),faces);
}

export function operaHouse() {
  const L = createLeveled({ flat: 'all', matte: { rough: .7, metal: .05 } }), { b, d } = L;
  // Tall hall in tan panels: two side walls falling in one long wave towards the lobby.
  const U0 = -35, U1 = 19.5, V0 = -9, V1 = 22, N = 30, us = Array.from({ length: N + 1 }, (_, i) => i < 3 ? lerp(U0, -19, i / 2) : lerp(-19, U1, (i - 2) / (N - 2)));
  for (const [v, s] of [[V0, -1], [V1, 1]]) {
    const base = u => u < -16 ? (s > 0 ? 12 : 0) : 13.5, w = v - s * .9;
    for (let i = 0; i < N; i++) {
      const a = us[i], c = us[i + 1], A = top(a), C = top(c);
      const y = base((a + c) / 2);
      b.pushQuad(0, [a, y, v], [c, y, v], [c, C, v], [a, A, v], TAN, [0, 0, s]);
      b.pushQuad(0, [a, A, v], [c, C, v], [c, C, w], [a, A, w], PALE, [0, 1, 0]);
      const f = u => u < -14 ? 30.6 : u < 1.5 ? 22.5 : 17.6, r = f((a + c) / 2);
      if (Math.min(A, C) > r) b.pushQuad(0, [a, r, w], [c, r, w], [c, C, w], [a, A, w], TAN2, [0, 0, -s]);
    }
    // Diamond joints, cut off at the wave.
    for (const dir of [1, -1]) for (let k = -46; k < 70; k += 3.6) {
      const run = []; for (let u = U0; u <= U1; u += .9) { const y = dir > 0 ? (u - k) * .8 + 13 : (k - u) * .8 + 13; if (y > base(u) + .2 && y < top(u) - .15) run.push(u); }
      if (run.length < 2) continue; const y = u => dir > 0 ? (u - k) * .8 + 13 : (k - u) * .8 + 13, a = run[0], c = run.at(-1);
      ribbon(d, [[a, y(a), v + s * .03], [c, y(c), v + s * .03]], .05, LINE);
    }
  }
  // Round front above the lobby roof.
  const front = spline([[U1, V0], [24, -1], [25.2, 6.5], [24, 14], [U1, V1]], 6);
  curved(b, front, 1, 13.8, 19.8, TAN);
  for (let i = 0; i + 1 < front.length; i++) {
    const e = edge(front[i], front[i + 1], 1), g = edge(front[i], front[i + 1], -1);
    g.quad(b, 0, g.len, 17.6, 19.8, .7, TAN2);
    b.pushQuad(0, e.p(0, 19.8), e.p(e.len, 19.8), e.p(e.len, 19.8, -.7), e.p(0, 19.8, -.7), PALE, [0, 1, 0]);
    const q = k => 14.28 + 5.4 * Math.abs((k + 12) % 6 - 3) / 3;
    for (const k of [0, 2, 4]) ribbon(d, [e.p(0, q(i + k), .03), e.p(e.len, q(i + k + 1), .03)], .05, LINE);
    if (i % 2 === 1) {
      const x = e.len/2;
      e.quad(d, x-.136, x+.136, 17.96, 18.24, .066, 0x27343b);
      e.quad(b, x-.088, x+.088, 18.012, 18.188, .082, 0xc0dbc2);
    }
  }
  // Roof steps between the side walls and the stage tower faces.
  const W0 = V0 + .9, W1 = V1 - .9;
  slab(b, rect(U0 + .8, -14.8, W0, W1), 30.6, DARK); slab(b, rect(-14, 1.5, W0, W1), 22.5, 0x5f6157);
  slab(b, [[2.3, W0], ...front.map(([u, v]) => [u - .6, Math.min(W1, Math.max(W0, v))]), [2.3, W1]], 17.6, 0x655f52);
  const face = (u, y0, y1, hex, n) => b.pushQuad(0, [u, y0, W0], [u, y0, W1], [u, y1, W1], [u, y1, W0], hex, [n, 0, 0]);
  const cap = (u0, u1, y) => b.pushQuad(0, [u0, y, W0], [u1, y, W0], [u1, y, W1], [u0, y, W1], PALE, [0, 1, 0]);
  face(-14, 22.5, 31.6, TAN, 1); face(-14.8, 30.6, 31.6, TAN2, -1); cap(-14.8, -14, 31.6);
  face(1.5, 22.5, 24.4, TAN2, -1); face(2.3, 17.6, 24.4, TAN, 1); cap(1.5, 2.3, 24.4);
  b.pushQuad(0, [U0, 0, V0], [U0, 0, V1], [U0, 32, V1], [U0, 32, V0], TAN, [-1, 0, 0]);
  face(U0 + .8, 30.6, 32, TAN2, 1); cap(U0, U0 + .8, 32);
  for (let k = -5; k < 9; k++) for (const s of [1, -1]) { const v = V0 + 1 + k * 3.8, a = Math.max(W0, v), c = Math.min(W1, v + 11.4); if (c - a < 1) continue; const y = q => s > 0 ? 22.5 + (q - v) * .8 : 31.6 - (q - v) * .8; ribbon(d, [[-13.96, y(a), a], [-13.96, y(c), c]], .06, LINE); }
  // North wing with a green roof, and the low loading side to the north west.
  block(b, [[-16.6, -26.5], [21, -26.5], [21, V0], [-16.6, V0]], 0, 14.4, GREY, GREEN, { parapet: .8, skip: [2] });
  block(b, rect(-38, -16.6, -24, V0), 0, 8.5, GREY, 0x777871, { skip: [1, 2] });
  addBox(b, 14, 17.5, 13.6, 17, -21, -16, PALE);
  for (let u = -14; u < 20; u += 3.4) addBox(d, u, u + 1.4, 9.4, 11.2, -26.56, -26.5, 0x3a4446);
  for (const y of [4.8, 9.6]) ribbon(b, [[-16.6, y, -26.54], [21, y, -26.54]], .12, 0x6d6e6b);
  // White box with a rust red rim and the grey service front on the street side.
  block(b, rect(-39, -15, 21.5, 30.6), 11, 18, PALE, GREEN, { parapet: 3.2, rim: .6 });
  for (const [p, q] of [[[-39.05, 30.65], [-14.95, 30.65]], [[-39.05, 21.5], [-39.05, 30.65]], [[-14.95, 21.5], [-14.95, 30.65]]]) {
    ribbon(b, [[p[0], 17.75, p[1]], [q[0], 17.75, q[1]]], .5, 0xa8492f);
  }
  ribbon(b, [[-39.05, 14.5, 30.66], [-39.05, 18, 30.66]], .5, 0xa8492f, { across: [1, 0, 0] });
  for (let u = -36; u < -15; u += 3) ribbon(d, [[u, 12.6, 30.64], [u, 17.5, 30.64]], .055, 0x9b9c99, { across: [1, 0, 0] });
  block(b, rect(-39, -14, 21.5, 33.6), 0, 12.6, GREY, 0x7d7e78, { parapet: .5 });
  for (const y of [2.1, 4.2, 6.3, 8.4, 10.5]) ribbon(b, [[-39, y, 33.64], [-14, y, 33.64]], .07, 0x70706d);
  for (let u = -36; u < -15; u += 3) ribbon(b, [[u, .4, 33.64], [u, 12.2, 33.64]], .07, 0x70706d, { across: [1, 0, 0] });
  for (const [u, w, h] of [[-36.5, 4.4, 4], [-29, 4.4, 4], [-20, 1.8, 2.3]]) { b.pushQuad(0, [u, 0, 33.66], [u + w, 0, 33.66], [u + w, h, 33.66], [u, h, 33.66], 0x5a5d5c, [0, 0, 1]); for (let y = .4; y < h; y += .4) ribbon(d, [[u, y, 33.69], [u + w, y, 33.69]], .05, 0x7b7e7c); }
  // New Blender glazing replaces the old balcony bars and flat flags.
  // Leave both portals clear, including below their recessed door heads.
  block(b, rect(-14, 9, V1, 28), 0, 12.6, 0xa9a59a, 0x7c5b45, { parapet: .9, skip: [0, 1, 2] });
  edge([9,28],[9,32.2],-1).quad(b,0,4.2,-.9,13.75,0,0x99a1a2);
  block(b, [[21,-23.04],[34.6,-23.04],[34.6,-21],[21,-21]], 0, 13.75, GREY, GREEN);
  lobby(L);
  // Thin cantilever roof over the glass.
  const R = [[21, -22], [19.4, V0], [9, V1], ...rim];
  curved(b, rim, -1, 13.75, 14.2, 0xa3a5a2);
  slab(b, R, 14.2, GREEN); slab(b, R, 13.75, 0xaaa89f, { down: true });
  for (let i = 0; i + 1 < rim.length; i++) { const e = edge(rim[i], rim[i + 1], -1); b.pushQuad(0, e.p(0, 14.23), e.p(e.len, 14.23), e.p(e.len, 14.23, -1.6), e.p(0, 14.23, -1.6), 0x9fa19c, [0, 1, 0]); }
  // Tall glass blade at the north end of the lobby, leaning out at the head.
  for (let i = 0; i < 8; i++) for (let j = 0; j < 7; j++) {
    const u = (k, y) => lerp(22, 40 + (y > 13 ? (y - 13) * .45 : 0), k / 8), y0 = j * 17.5 / 7, y1 = y0 + 2.5, m = .06;
    b.pushQuad(GLASS, [u(i, y0) + m, y0 + m, -23], [u(i + 1, y0) - m, y0 + m, -23], [u(i + 1, y1) - m, y1 - m, -23], [u(i, y1) + m, y1 - m, -23], [TEAL, 0x67877f, 0x7a9a92][(i * 5 + j * 3) % 3], [0, 0, 1]);
  }
  b.pushQuad(0, [22, -.9, -23.12], [40, -.9, -23.12], [40, 13, -23.12], [22, 13, -23.12], 0x5e7a74, [0, 0, -1]);
  b.pushQuad(0, [22, 13, -23.12], [40, 13, -23.12], [42.025, 17.5, -23.12], [22, 17.5, -23.12], 0x5e7a74, [0, 0, -1]);
  b.pushQuad(0, [22, 17.5, -23.12], [42, 17.5, -23.12], [42, 17.5, -23], [22, 17.5, -23], STEEL, [0, 1, 0]);
  ribbon(b, [[40, 0, -23.06], [40, 13, -23.06], [42, 17.5, -23.06]], .25, STEEL, { across: [0, 0, 1] });
  // Cut foundations back to the same street and loading outlines.
  const foot = [[-39,33.6],[-39,21.5],[-35,21.5],[-35,-9],[-38,-9],[-38,-24],
    [-16.6,-24],[-16.6,-26.5],[21,-26.5],[21,-23.04],[34.6,-23.04],[34.6,-21]];
  wallsOf(b, foot, -3, 0, 0x6f6e6a, { skip: [foot.length-1] });
  wallsOf(b, [[-14,28],[-14,33.6],[-39,33.6]], -3, 0, 0x6f6e6a, { skip: [2] });
  turn(L, ANGLE);
  return { ...L, everyDevice: true, finish, writeWalk };
}
