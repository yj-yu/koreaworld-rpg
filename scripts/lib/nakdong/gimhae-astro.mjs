// Gimhae observatory on the Bunseongsan summit, opened 2002. Published (korean.visitkorea.or.kr
// article, knnews.co.kr 497769): giant egg shaped steel exhibition hall about 20 m across, a
// planetarium with an 8 m screen joined to it, a roof deck reached by a spiral stair, and an
// observation building with two domed rooms and a sliding roof room between them.
// OpenStreetMap (ODbL): the two domed blocks and the sliding roof room between them. Spot and size of the egg and
// of the green roofed hall with the planetarium dome compared by eye with public aerial views.
// Estimated: all heights, panels, windows, inner deck fittings.
import { addBox, lathe, surface, tube, ribbon, edge, slab, walls, GLASS, GLOW } from '../leveled-kit.mjs';
import { kit, place, block, terrain } from './parts.mjs';

// Ground every 10 m from x -38, z -40; origin sits between egg and domes.
const G = [[363.1,362.9,362.3,361.6,361.1,360.3,358.8,357.3,355.4],[364.1,364.3,364.2,363.6,362.9,362,360.8,359.1,356.7],[364.7,365.3,365.8,365.5,364.4,363.3,362.6,361.1,358.7],[364.9,365.9,366.6,366.9,366.2,365,364.1,362.9,360.8],[364.4,366.2,367.5,368,367.8,366.8,365.5,364.2,362.3],[363,366.2,368.4,368.7,368.7,368.4,366.9,364.9,362.5],[361.6,365.4,368.1,369.3,369.6,369.2,367.6,365.3,362.7],[360.1,363.8,367,369.4,370.3,369.6,367.6,365.5,363.4],[357.6,361.9,365.9,368.9,370.1,369.7,368.1,365.8,363.4]];
export const DEM = 368.2, F = { x: 6.4, z: 4.85, ry: .2 }, EGG = [-36.4, 9.1];
export const ground = terrain(G, -38, -40, 10, DEM);
const T = Math.PI * 2, WHITE = 0xd3d2cc, PALE = 0xc6c6c1, STEEL = 0x8d9498, SILVER = 0xb4babd, GL = 0x4a6070, LIT = 0xb5af98;

export function build() {
  const L = kit({ matte: { rough: .55, metal: .12 }, emissive: [1, .86, .62], seed: 2 }), { b, d } = L;
  const c = Math.cos(F.ry), s = Math.sin(F.ry), g = (x, z) => ground(F.x + x * c + z * s, F.z - x * s + z * c);
  place(L, F, L => {
    place(L, { y: -2.6 }, L => { const { b, d } = L;
    // ---- Egg: panelled shell, fat end down, on a ring of stone.
    const [ex, ez] = EGG, H = 16.6, f0 = .62, egg = (a, v, o = 0) => { const f = f0 + (Math.PI - f0) * v, r = (10 + o) * Math.sin(f) * (1 + .13 * Math.cos(f)); return [ex + Math.cos(a) * r, .5 + (H - .5 + o) * (Math.cos(f0) - Math.cos(f)) / (Math.cos(f0) + 1), ez + Math.sin(a) * r]; };
    const N = 28, V = 10, nrm = (a, v) => { const p = egg(a, v), q = egg(a + .01, v), r = egg(a, Math.min(1, v + .005)), k = egg(a, Math.max(0, v - .005)), u = q.map((x, i) => x - p[i]), w = r.map((x, i) => x - k[i]); const m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const o = (m[0] * (p[0] - ex) + m[2] * (p[2] - ez)) < 0 ? -1 : 1; return v >= 1 ? [0, 1, 0] : m.map(x => x * o); };
    surface(b, (u, v) => egg(-u * T, v), N, V, (u, v) => { const i = Math.round(u * N), j = Math.round(v * V); return (i + j) % 2 ? 0xbec4c5 : 0xb5bcbe; });
    // Belt of triangular windows between crossed steel ribs, set a little proud.
    const v0 = .34, v1 = .5;
    for (let i = 0; i < N; i++) { const a = i / N * T, w = T / N, up = i % 2, K = 4, lit = i % 5 === 1, m = a + w / 2; for (let j = 0; j < K; j++) { const P = (k, o) => { const t = k / K; return egg(m + o * w / 2 * (up ? 1 - t : t) * .92, v0 + .008 + (v1 - v0 - .016) * t, .13); }; b.pushQuad(lit ? GLOW : GLASS, P(j, -1), P(j, 1), P(j + 1, 1), P(j + 1, -1), lit ? LIT : GL, nrm(m, .42)); } }
    for (const v of [v0, v1]) tube(b, Array.from({ length: N }, (_, i) => egg(i / N * T, v, .08)), .1, STEEL, { sides: 3, closed: true });
    for (let i = 0; i < 16; i++) tube(b, Array.from({ length: 9 }, (_, j) => egg(i / 16 * T, j / 8 * .97, .05)), .07, STEEL, { sides: 3 });
    for (const v of [.14, .24, .6, .7, .8, .9]) tube(d, Array.from({ length: N }, (_, i) => egg(i / N * T, v, .04)), .045, 0xa3a8a9, { sides: 3, closed: true });
    lathe(b, ex, ez, [[9.6, -6], [9.4, .3], [8.6, .3], [8.3, .62], [5.6, .62]], 0x9a948a, { sides: 32 });
    lathe(d, ex, ez, [[9.45, .0], [9.62, .0], [9.62, .12], [9.45, .12]], 0x847e74, { sides: 32 });
    // Entrance porch on the south, glass doors under a curved hood.
    place(L, { x: ex, z: ez + 8.4, y: 0 }, L => { const { b, d } = L, h = u => 3.1 + .9 * Math.sin(u * Math.PI);
      surface(b, (u, v) => { const a = Math.PI * u; return [-Math.cos(a) * 2.4, .3 + Math.sin(a) * 3.6, 3 * v - 1.6]; }, 12, 1, SILVER);
      for (let i = 0; i < 12; i++) { const P = k => { const a = Math.PI * k / 12; return [-Math.cos(a) * 2.38, .3 + Math.sin(a) * 3.58, .9]; }; b.pushTri(GLASS, P(i), P(i + 1), [0, .3, .9], GL, [0, 0, 1]); }
      b.pushQuad(GLOW, [-.95, .35, .93], [.95, .35, .93], [.95, 2.5, .93], [-.95, 2.5, .93], LIT, [0, 0, 1]); for (const x of [-.95, 0, .95]) ribbon(b, [[x, .32, .96], [x, x ? 3.3 : 3.8, .96]], .09, 0x5b6266, { across: [1, 0, 0] }); ribbon(b, [[-2.1, 2.5, .96], [2.1, 2.5, .96]], .1, 0x5b6266);
      block(b, 0, -3, 1.6, 5.2, 3.28, 3.4, 0xa29c91); for (let i = 0; i < 4; i++) block(b, 0, -3, 3.5 + i * .35, 4.6, 3.1 - i * .17, .36, 0xaaa499); }); });
    // ---- Hall with a green roof deck, tapering to the egg, and the planetarium dome on it.
    { const W = (x, z) => { const X = x - F.x, Z = z - F.z; return [X * c - Z * s, X * s + Z * c]; }, gy = -3.2, top = 2.4;
      const R = [[-38.4, -31.9], [-30.1, -32.3], [-27.4, -18.4], [-24, -1], [-30.6, .2], [-36.7, -7], [-38.6, -10.5]].map(p => W(...p));
      slab(b, R, top, 0x5f8a64); walls(R, (e, i) => { e.quad(b, 0, e.len, -9, gy + .8, .05, 0x8f897f); e.quad(b, 0, e.len, gy + .8, top, 0, PALE); e.bar(b, 0, e.len, top - .3, top + .75, -.3, .12, WHITE);
        const n = Math.floor((e.len - 1.4) / 2.7); for (let k = 0; k < n; k++) { const a = .9 + k * 2.7, on = (k + i * 2) % 5 === 1; e.quad(b, a, a + 2.1, gy + 1.7, gy + 4, .03, on ? LIT : GL, on ? GLOW : GLASS); e.bar(b, a - .06, a + 2.16, gy + 1.6, gy + 1.7, 0, .14, 0x757c80); e.bar(d, a + 1.02, a + 1.08, gy + 1.7, gy + 4, .03, .08, 0x757c80); e.bar(d, a - .05, a + 2.15, gy + 4, gy + 4.08, 0, .1, 0x757c80); }
        ribbon(b, [e.p(0, top + 1.5, -.1), e.p(e.len, top + 1.5, -.1)], .07, STEEL); for (let q = 0; q < e.len; q += 1.6) ribbon(d, [e.p(q, top + .7, -.1), e.p(q, top + 1.5, -.1)], .05, STEEL, { across: [e.dx, 0, e.dz] }); });
      const [px, pz] = W(-30.6, -11.6); lathe(b, px, pz, [[5.5, top], [5.5, top + 1.5], [5.7, top + 1.5], [5.7, top + 1.9], [5.2, top + 1.9]], WHITE, { sides: 28 });
      lathe(b, px, pz, Array.from({ length: 8 }, (_, i) => { const a = i / 7 * Math.PI / 2; return [5.2 * Math.cos(a), top + 1.9 + 4.7 * Math.sin(a)]; }), SILVER, { sides: 28 });
      for (let i = 0; i < 16; i++) { const a = i / 16 * T; ribbon(d, Array.from({ length: 6 }, (_, j) => { const f = j / 5 * 1.5; return [px + Math.cos(a) * 5.23 * Math.cos(f), top + 1.92 + 4.73 * Math.sin(f), pz + Math.sin(a) * 5.23 * Math.cos(f)]; }), .06, 0x8e9598, { across: [-Math.sin(a), 0, Math.cos(a)] }); }
      // Short covered way from the hall to the egg.
      const K = [[-30.2, .2], [-24.3, -.8], [-22.4, 8], [-29, 12]].map(p => W(...p)); slab(b, K, .9, 0xb9b8b2); walls(K, e => { e.quad(b, 0, e.len, -8, .9, 0, PALE); e.bar(b, 0, e.len, .6, 1, 0, .2, WHITE); e.quad(b, .8, e.len - .8, -1.9, .2, .03, GL, GLASS); }); }
    // ---- Observation building: two square blocks with slit domes, moved a little east of the frame axis.
    place(L, { x: .9 }, L => { const { b, d } = L;
    for (const [z, h, r] of [[-23.2, 7.2, 3.7], [8.5, 7.2, 3.7]]) { addBox(b, -5, 5, g(3, z) - 5, h, z - 4.55, z + 4.55, WHITE); addBox(b, -5.15, 5.15, h, h + .5, z - 4.7, z + 4.7, SILVER, 0, { bottom: true }); addBox(b, -5.04, 5.04, z < 0 ? -8 : -5, z < 0 ? -1.2 : .9, z - 4.59, z + 4.59, 0x8f897f);
      lathe(b, 0, z, [[r, h + .5], [r, h + 1.5], [r + .12, h + 1.5], [r + .12, h + 1.75]], PALE, { sides: 28 });
      lathe(b, 0, z, Array.from({ length: 8 }, (_, i) => { const a = i / 7 * Math.PI / 2; return [r * Math.cos(a), h + 1.75 + r * Math.sin(a)]; }), SILVER, { sides: 28 });
      // shutter: dark slot with two raised cheeks from the rim to just past the crown
      const A = z < 0 ? .5 : 1.1, R = (f, w, o) => { const q = (r + o) * Math.cos(f); return [Math.cos(A) * q - Math.sin(A) * w, h + 1.75 + (r + o) * Math.sin(f), z + Math.sin(A) * q + Math.cos(A) * w]; };
      const M = 9, fs = Array.from({ length: M + 1 }, (_, i) => .05 + i / M * 1.75);
      for (let i = 0; i < M; i++) { const p = fs[i], q = fs[i + 1]; b.pushQuad(0, R(p, -.6, .05), R(p, .6, .05), R(q, .6, .05), R(q, -.6, .05), 0x9aa1a5, R((p + q) / 2, 0, 1).map((v, k) => v - R((p + q) / 2, 0, 0)[k])); for (const w of [-1, 1]) { b.pushQuad(0, R(p, w * .6, 0), R(q, w * .6, 0), R(q, w * .6, .22), R(p, w * .6, .22), 0x747c81); b.pushQuad(0, R(p, w * .6, .22), R(q, w * .6, .22), R(q, w * .75, .22), R(p, w * .75, .22), 0xc3c8ca); b.pushQuad(0, R(p, w * .75, 0), R(q, w * .75, 0), R(q, w * .75, .22), R(p, w * .75, .22), 0xa7adb0); } }
      for (let i = 0; i < 20; i++) { const a = i / 20 * T; ribbon(d, Array.from({ length: 6 }, (_, j) => { const f = j / 5 * 1.45; return [Math.cos(a) * (r + .02) * Math.cos(f), h + 1.76 + (r + .02) * Math.sin(f), z + Math.sin(a) * (r + .02) * Math.cos(f)]; }), .05, 0x8e9598, { across: [-Math.sin(a), 0, Math.cos(a)] }); }
      for (const k of [1, -1]) { const e = k > 0 ? edge([5, z + 4.55], [5, z - 4.55], -1) : edge([-5, z - 4.55], [-5, z + 4.55], -1); for (const [y0, y1] of [[1.2, 2.8], [4.6, 6.1]]) for (let i = 0; i < 3; i++) { const a = .9 + i * 2.6; if (k < 0 && y0 < 4 && z < 0) continue; const lit = i === 1 && k > 0 && y0 > 4; e.quad(b, a, a + 2.1, y0, y1, .03, lit ? LIT : GL, lit ? GLOW : GLASS); e.bar(b, a - .06, a + 2.16, y0 - .08, y0, 0, .12, 0x757c80); e.bar(d, a - .06, a + 2.16, y1, y1 + .07, 0, .1, 0x757c80); for (const q of [0, .7, 1.4, 2.04]) e.bar(d, a + q, a + q + .06, y0, y1, .03, .08, 0x757c80); }
        for (let i = 0; i < 4; i++) e.quad(d, 0, e.len, 1.1 + i * 1.8, 1.13 + i * 1.8, .012, 0xb5b4ae); } }
    // Sliding roof room between them under a low gable, its south leaf pushed back to open the floor.
    addBox(b, -4, 4, -7, 5.4, -18.7, 4, PALE); addBox(b, -4.05, 4.05, -8, -.6, -18.6, 3.9, 0x8f897f); for (const k of [-1, 1]) addBox(b, k * 3.9 - .15, k * 3.9 + .15, 5.4, 5.75, -18.6, 3.9, STEEL);
    for (const [q0, q1, y, hx] of [[-18.5, -5.6, 5.8, 4.2], [-7.2, -1.4, 5.98, 4.35]]) { for (const k of [-1, 1]) { b.pushQuad(0, [0, y + 1.5, q0], [0, y + 1.5, q1], [k * hx, y, q1], [k * hx, y, q0], k > 0 ? 0x6f7b80 : 0x78848a, [k * .33, .94, 0]); b.pushQuad(0, [k * hx, y - .18, q0], [k * hx, y - .18, q1], [k * hx, y, q1], [k * hx, y, q0], WHITE, [k, 0, 0]); for (let z = q0 + .8; z < q1; z += .8) ribbon(d, [[0, y + 1.53, z], [k * hx, y + .03, z]], .07, 0x5f6a6f, { across: [0, 0, 1] }); }
      ribbon(b, [[0, y + 1.54, q0], [0, y + 1.54, q1]], .3, WHITE, { across: [1, 0, 0] }); for (const z of [q0, q1]) b.pushTri(0, [-hx, y - .1, z], [hx, y - .1, z], [0, y + 1.5, z], 0xaab1b3, [0, 0, z === q0 ? -1 : 1]); }
    addBox(b, -3.7, 3.7, 5.4, 5.44, -1.3, 3.8, 0xbab8b0); for (const [x, z] of [[-1.8, 0], [1.6, 1.4]]) { tube(b, [[x, 5.4, z], [x, 6.4, z]], .16, 0x4b5357, { sides: 6 }); tube(b, [[x - .3, 6.2, z + .5], [x + .35, 7.2, z - .6]], .2, WHITE, { sides: 8 }); }
    // East gallery with its rail, west entrance stair under a small white canopy.
    addBox(b, 4, 6.6, 2.5, 2.8, -17.6, 3.2, WHITE, 0, { bottom: true }); for (let z = -17; z < 4; z += 4) addBox(b, 6.2, 6.5, -7, 2.5, z - .15, z + .15, PALE); for (const y of [3.3, 3.85]) ribbon(y > 3.5 ? b : d, [[6.55, y, -17.6], [6.55, y, 3.2]], .07, STEEL); for (let z = -17.6; z < 3.3; z += 1.3) ribbon(d, [[6.55, 2.8, z], [6.55, 3.85, z]], .05, STEEL, { across: [0, 0, 1] });
    addBox(b, -9.5, -4, 3.1, 3.4, -13.6, -11.4, WHITE, 0, { bottom: true }); for (const z of [-13.4, -11.6]) addBox(b, -9.3, -9.1, -4, 3.1, z - .1, z + .1, STEEL); for (let i = 0; i < 6; i++) addBox(b, -10.4 + i * .4, -4, -4, -1.6 + i * .27, -13.4, -11.6, 0xaaa499);
    for (const e of [edge([4, 4], [4, -18.7], -1), edge([-4, -18.7], [-4, 4], -1)]) for (const y of [-.2, 3.2]) for (let i = 0; i < 7; i++) { const a = 1 + i * 3.1, on = (i * 3 + (y > 1 ? 1 : 0)) % 7 === 0; e.quad(b, a, a + 2.2, y, y + 1.7, .03, on ? LIT : GL, on ? GLOW : GLASS); e.bar(b, a - .05, a + 2.25, y - .08, y, 0, .12, 0x757c80); e.bar(d, a + 1.07, a + 1.13, y, y + 1.7, .03, .08, 0x757c80); e.bar(d, a - .05, a + 2.25, y + 1.7, y + 1.77, 0, .1, 0x757c80); }
    // Low path lamps and paving toward the road end.
    surface(b, (u, v) => { const x = 7.6 + 2.4 * u, z = 13 - 40 * v; return [x, g(x, z) + .1, z]; }, 1, 24, (u, v) => Math.round(v * 24) % 2 ? 0xaaa499 : 0xa39d92);
    for (let i = 0; i < 6; i++) { const x = 10.2, z = 11 - i * 7, y = g(x, z); addBox(b, x - .07, x + .07, y - .6, y + .8, z - .07, z + .07, 0x54595c); addBox(b, x - .1, x + .1, y + .8, y + .95, z - .1, z + .1, LIT, GLOW); }
    // Side windows of the two domed blocks.
    for (const [e, y0, y1] of [[edge([-5, 13.05], [5, 13.05], -1), 4.6, 6], [edge([-5, 13.05], [5, 13.05], -1), 1.2, 2.8], [edge([5, -27.75], [-5, -27.75], -1), 4.6, 6]]) for (let i = 0; i < 3; i++) { const a = 1 + i * 2.9; e.quad(b, a, a + 2.1, y0, y1, .03, GL, GLASS); e.bar(b, a - .06, a + 2.16, y0 - .08, y0, 0, .12, 0x757c80); for (const q of [0, 1.02, 2.04]) e.bar(d, a + q, a + q + .06, y0, y1, .03, .08, 0x757c80); }
    });
  });
  return L;
}
