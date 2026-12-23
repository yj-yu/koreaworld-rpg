// Hwasun dolmen site: the Pingmaebawi capstone (7.3 by 5 m on five supports)
// above the valley path, southern-style dolmens on the slope and a bedrock
// quarry with wedge holes. 596 dolmens stand in six groups in the real valley;
// this is a sample of the forms. Placing, sizes and path are estimated.
// The ground rises to the east, so every part is set on the terrain heights.
import { NodeIO } from '@gltf-transform/core';
import { MeshoptSimplifier } from 'meshoptimizer';
import { signText } from './lib/hangul-mesh.mjs';
import { detailLast } from './lib/detail-last.mjs';
import { dropHidden } from './lib/drop-hidden.mjs';
import { exportHeritageGlb } from './lib/heritage-park-kit.mjs';
import { markHeritageGlb } from './lib/heritage-watermark.mjs';
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, hexToLinear, jitter, mulberry32, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(7304, [.95, .78, .44]), id = 'hwasun-dolmen-park', LIFT = .3;
b.matteOpts.rough = .8;
// Terrain on the game's 10 m grid (x from -32.8, z from -33.2), in metres above the pivot.
const DEM = [-8.55, -6.57, -4.52, -2.27, .04, 2.36, 4.66, 7.08, -7.27, -5.38, -3.5, -1.53, .8, 3.29, 5.41, 7.73, -6, -4.29, -2.75, -.9, 1.42, 3.92, 6.01, 8.33, -5.01, -3.48, -2.1, -.53, 1.51, 3.81, 5.83, 8.29, -4.39, -3.03, -1.71, -.36, 1.36, 3.37, 5.27, 7.79, -4.28, -2.96, -1.64, -.32, 1.35, 3.25, 4.84, 7.19, -4.54, -3.37, -2.05, -.73, .81, 2.52, 4.15, 6.55];
const ground = (x, z) => { const p = Math.max(0, Math.min(6.99, (x + 32.82) / 10)), q = Math.max(0, Math.min(5.99, (z + 33.2) / 10)), i = p | 0, j = q | 0, u = p - i, v = q - j, g = (a, c) => DEM[c * 8 + a]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v - LIFT; };

// ---- Pingmaebawi: the surveyed-size hero of this repository, simplified.
{
  const source = await new NodeIO().read('public/models/heroes/hwasun-pingmaebawi-dolmen.glb');
  const [stone] = source.getRoot().listMeshes()[0].listPrimitives(), P = stone.getAttribute('POSITION'), N = stone.getAttribute('NORMAL'), C = stone.getAttribute('COLOR_0'), n = P.getCount();
  // Pale lichen spots and dark runoff, estimated, baked before simplifying.
  const flecks = [[-2.28, 1.62, 2.21, .12, .33, .49], [-2.25, 2.2, 2.23, .09, .16, .12], [-2.91, .9, 1.76, .16, .19, .24], [-2.99, .65, 1.56, .2, .2, .36], [-1.7, 3.69, 1.95, .15, .16, .5], [-.5, 3.06, 2.45, .17, .2, .31], [-.1, 3.52, 1.51, .15, .13, .45], [1.21, 2.26, 2.34, .14, .26, .46], [2.89, 2.31, 1.48, .13, .21, .21], [2.73, .88, 1.96, .13, .24, .34], [2.61, 1.5, 2.03, .11, .18, .33], [3.46, 1.06, .7, .18, .28, .25]];
  const locked = new Uint8Array(n), A = new Float32Array(n * 6);
  const weather = (i, x, y, z, [r, g, c]) => {
    if (y < .36 || (x > .05 && x < 1.06 && y > 1.34 && y < 3.02 && z > 2)) return [r, g, c];
    let lichen = 0;
    for (const [cx, cy, cz, w, h, gain] of flecks) { const d = ((x - cx) ** 2 + (z - cz) ** 2) / (w * w) + ((y - cy) / h) ** 2; if (d < 1.95 && gain > .31) locked[i] = 1; lichen = Math.max(lichen, gain * Math.exp(-1.33 * d)); }
    const u = x + .12 * z + .045 * Math.sin(4 * y + 3 * x) + .018 * Math.sin(14 * y), flow = Math.sin(15 * u - 2 * Math.cos(2 * u)) * .5 + .5, base = Math.max(0, 1.35 - y);
    const seam = z > 1.8 ? Math.max(0, 1 - Math.abs(u + 2.03) * 5) * Math.max(0, Math.min(1, 3.2 - y)) : 0;
    if (seam > .59 && y > .58) locked[i] = 1;
    const k = Math.max(.24, .87 + .57 * (g - .1) - .49 * seam - .33 * base + .44 * (flow - .5)), pale = .53 * lichen + .125 * base * flow ** 4;
    return [(.64 * r + .36 * g) * k + pale, g * k + 1.02 * pale, (.62 * c + .38 * g) * k + .93 * pale];
  };
  for (let i = 0; i < n; i++) {
    const [x, y, z] = P.getElement(i, []);
    locked[i] = (x > 0 && x < 1.08 && y > 1.2 && y < 2.9 && z > 2) || y < .01 || y > 4.299 || Math.abs(x) > 3.649 || Math.abs(z) > 2.499 || (Math.abs(z) < .2 && y > 2.5 && Math.abs(x) > 2.5) ? 1 : 0;
    A.set(N.getElement(i, []), 6 * i); A.set(weather(i, x, y, z, C.getElement(i, [])), 6 * i + 3);
  }
  await MeshoptSimplifier.ready;
  const [idx] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(stone.getIndices().getArray()), P.getArray(), 3, A, 6, [.045, .045, .045, .27, .27, .27], locked, 2200 * 3, .05, ['RegularizeLight']);
  const S = b.buckets[0], first = S.pos.length / 3, map = new Map();
  for (const i of new Set(idx)) { map.set(i, first + map.size); const [x, y, z] = P.getElement(i, []); S.pos.push(x - 1.2, y + .04, z - 3.8); S.norm.push(...N.getElement(i, [])); S.color.push(...A.subarray(6 * i + 3, 6 * i + 6)); }
  for (const i of idx) S.idx.push(map.get(i));
}
// Level earth bed held by a low stone edge on the downhill side.
{
  const ring = Array.from({ length: 18 }, (_, i) => { const a = i / 18 * 6.2832; return [-1.2 + Math.cos(a) * 4.7, -3.8 + Math.sin(a) * 3.5]; });
  for (let i = 0; i < 18; i++) {
    const [p, q] = [ring[i], ring[(i + 1) % 18]], out = ([x, z], k) => [-1.2 + (x + 1.2) * k, -3.8 + (z + 3.8) * k], gp = ground(...out(p, 1.12)) - .3, gq = ground(...out(q, 1.12)) - .3;
    addTri(b, [-1.2, .035, -3.8], [q[0], .035, q[1]], [p[0], .035, p[1]], jitter(b, 0x7c7358, .06));
    if (Math.min(gp, gq) < -.15) { const e = out(p, 1.05), g = out(q, 1.05); addQuad(b, [q[0], .035, q[1]], [p[0], .035, p[1]], [e[0], .06, e[1]], [g[0], .06, g[1]].map((v, k) => k === 1 ? .06 : v), 0x827b6e);
      const lo = Math.min(gp, gq); for (let y = .06, r = 0; y > lo; y -= .34, r++) for (const [s, t] of r % 2 ? [[0, .35], [.35, 1]] : [[0, .6], [.6, 1]]) { const at = (k, h) => { const m = 1.05 + .001 * r; return [e[0] + (g[0] - e[0]) * k, h, e[1] + (g[1] - e[1]) * k].map((v, w) => w === 1 ? v : (w ? -3.8 : -1.2) + (v - (w ? -3.8 : -1.2)) * m / 1.05); }; addQuad(b, at(t, y - .345), at(s, y - .345), at(s, y), at(t, y), jitter(b, 0x79736a, .16)); } }
  }
}

// ---- weathered boulder: an ellipsoid cut by planes, with lichen and runoff
const noise = (x, y, z) => Math.sin(x * 2.1 + z * 1.3) * Math.cos(y * 2.7 - x * .8) * .5 + Math.sin(z * 4.3 + y * 3.1 + x * 1.7) * .3 + Math.sin(x * 9.1 - y * 7.3 + z * 8.2) * .2;
function boulder({ x, z, y, rx, ry, rz, rot = 0, seed = 1, cuts = 9, seg = 16, rings = 8, hex = 0x77736a, box = 0, tilt = 0, rough = .035 }) {
  const r = mulberry32(seed), planes = [[0, -1, 0, box ? 1 : .55]];
  if (box) for (const s of BOTH) planes.push([s, (r() - .5) * .16, (r() - .5) * .2, .8], [(r() - .5) * .2, (r() - .5) * .16, s, .8]);
  planes.push([(r() - .5) * .22, 1, (r() - .5) * .22, box ? .78 : .62 + r() * .12]);
  for (let i = 0; i < cuts; i++) { const a = r() * 6.2832, e = (r() - .35) * 1.2; planes.push([Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e), (box ? 1.02 : .7) + r() * .2]); }
  const K = planes.map(([a, c, e, d]) => { const l = Math.hypot(a, c, e); return [a / l, c / l, e / l, d]; }), cr = Math.cos(rot), sr = Math.sin(rot), ct = Math.cos(tilt), st = Math.sin(tilt);
  const pt = (u, v) => { // u around, v from -1 (under) to 1 (top)
    const e = v * Math.PI / 2, d = [Math.cos(e) * Math.cos(u), Math.sin(e), Math.cos(e) * Math.sin(u)]; let R = box ? 1.7 : 1.16;
    for (const [a, c, g, k] of K) { const q = a * d[0] + c * d[1] + g * d[2]; if (q > .05) R = Math.min(R, k / q); }
    R *= 1 + rough * noise(d[0] * 3 + seed, d[1] * 3, d[2] * 3);
    const X = d[0] * R * rx, Y = d[1] * R * ry, Z = d[2] * R * rz, A = X * ct - Y * st, B = X * st + Y * ct; return [x + A * cr + Z * sr, y + B, z - A * sr + Z * cr];
  };
  const pos = [], nor = [], col = [], idx = [], c0 = hexToLinear(hex), low = -.62;
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) {
    const u = i / seg * 6.2832, v = low + (1 - low) * j / rings, h = .03, vv = Math.min(.985, v), p = pt(u, Math.min(.999, v)), du = pt(u + h, vv), dv = pt(u, Math.min(1, vv + .03)), o = pt(u - h, vv), w = pt(u, vv - .03);
    const s = du.map((q, k) => q - o[k]), t = dv.map((q, k) => q - w[k]); let m = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]]; const l = Math.hypot(...m) || 1; m = m.map(q => q / l); if (v > .97) m = [st * -cr, 1, 0];
    const up = Math.max(0, m[1]), patch = Math.max(0, noise(p[0] * 1.7, p[1] * 2.3 + 4, p[2] * 1.7)), run = .5 + .5 * Math.sin((p[0] + p[2]) * 5.3 + Math.sin(p[1] * 3)), k = .66 + .34 * up + .2 * (run - .5) * (1 - up) - .22 * Math.max(0, -m[1]) + noise(p[0] * 3, p[1] * 3, p[2] * 3) * .1;
    pos.push(...p); nor.push(...m); col.push(c0[0] * k + .16 * patch * up, c0[1] * k + .17 * patch * up, c0[2] * k + .14 * patch * up);
  }
  const W = seg + 1; for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) { const a = j * W + i, c = a + W; idx.push(...(i + j) % 2 ? [a, c, a + 1, a + 1, c, c + 1] : [a, c, c + 1, a, c + 1, a + 1]); }
  // Broken faces: each triangle leans towards its own plane, so edges stay crisp.
  const P = [], N = [], C = [], at = (q, i) => [q[i * 3], q[i * 3 + 1], q[i * 3 + 2]];
  for (let t = 0; t < idx.length; t += 3) {
    const [p, q, o] = [0, 1, 2].map(k => at(pos, idx[t + k])), s = q.map((v, k) => v - p[k]), w = o.map((v, k) => v - p[k]), m = [s[1] * w[2] - s[2] * w[1], s[2] * w[0] - s[0] * w[2], s[0] * w[1] - s[1] * w[0]], l = Math.hypot(...m) || 1, k0 = .93 + r() * .14;
    for (let k = 0; k < 3; k++) { P.push(...at(pos, idx[t + k])); N.push(...at(nor, idx[t + k]).map((v, e) => v * .35 + m[e] / l * .65)); C.push(...at(col, idx[t + k]).map(v => v * k0)); }
  }
  b.pushIndexedMesh(0, P, N, C, P.map((_, i) => i).slice(0, P.length / 3));
  return P;
}
// A capstone on small supports. gap: height of the clear space under it.
function dolmen(x, z, rx, rz, th, gap, rot, seed, legs = 3) {
  const g = ground(x, z), y = g + gap + th * .62;
  boulder({ x, z, y, rx, ry: th, rz, rot, seed, tilt: .15 * Math.cos(rot), hex: [0x77706a, 0x7d766c, 0x6f6963][seed % 3] });
  for (let i = 0; i < legs; i++) { const a = i / legs * 6.2832 + rot + .5, u = x + Math.cos(a) * rx * .6, v = z + Math.sin(a) * rz * .58, f = ground(u, v); addPolyFrustum(b, { cx: u, cz: v, y0: f - .5, y1: y - th * .3 + (u - x) * .15, r0: .46 + (seed * 7 + i) % 3 * .05, r1: .36, sides: 6, angleOff: i + seed, hex: jitter(b, 0x6a665d, .12) }); }
}
dolmen(-12.2, -9, 2.35, 1.7, 1, .5, .4, 21, 4); dolmen(-17.3, -3.6, 1.7, 1.35, .7, .22, -.5, 22); dolmen(-11.6, 8.3, 2.5, 1.85, 1.15, .38, -.3, 23, 4); dolmen(-17.4, 10, 1.5, 1.2, .65, .15, .9, 24);
dolmen(-3.9, 10.6, 2, 1.5, .85, .3, .2, 25); dolmen(4.6, 9, 2.3, 1.65, 1.05, .3, -.7, 26, 4); dolmen(11.4, 11.6, 1.7, 1.4, .75, .2, .5, 27); dolmen(-6.4, -14.2, 1.8, 1.4, .8, .3, 1, 28);

// ---- quarry: bedrock benches up the slope, split along straight joints
{
  const rock = (x, z, up, rx, ry, rz, rot, seed) => boulder({  x, z, y: ground(x, z) + up, rx, ry, rz, rot, seed, box: 1, cuts: 2, tilt: -.1, hex: 0x837d70, rough: .025, seg: 18, rings: 7 });
  rock(15.6, -12.4, .55, 4.3, 3, 3.3, .22, 31); rock(9.2, -14.6, .1, 3.2, 2.2, 2.4, .1, 32); rock(18.3, -6.9, .3, 2.6, 2.3, 2.3, .35, 33);
  // A slab split off and left on the slope, with its row of wedge holes.
  const T = rock(9.8, -8.6, .1, 2.4, 1, 1.6, .5, 34);
  const top = (x, z) => { let y = -9; for (let t = 0; t < T.length; t += 9) { const [a, h, c, d, i, f, g, k, m] = T.slice(t, t + 9), D = (f - m) * (a - g) + (g - d) * (c - m); if (Math.abs(D) < 1e-6) continue; const u = ((f - m) * (x - g) + (g - d) * (z - m)) / D, v = ((m - c) * (x - g) + (a - g) * (z - m)) / D; if (u >= 0 && v >= 0 && u + v <= 1) y = Math.max(y, u * h + v * i + (1 - u - v) * k); } return y; };
  const hole = (x, z, c, e) => { const q = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([m, n]) => { const X = x + m * .09 * c + n * .045 * e, Z = z - m * .09 * e + n * .045 * c; return [X, top(X, Z) + .012, Z]; }); if (q.every(v => v[1] > -5)) addQuad(b, ...q, 0x2c2924); };
  for (let i = -5; i <= 5; i++) hole(9.8 + i * .3 * Math.cos(.5) + .35 * Math.sin(.5), -8.6 - i * .3 * Math.sin(.5) + .35 * Math.cos(.5), Math.cos(.5), Math.sin(.5));
}

// ---- gravel path following the slope, rope fence, boards, lamps
const PX = -19, n = 24, dx = 38 / n;
for (let i = 0; i < n; i++) {
  const a = PX + i * dx, c = a + dx, y = (x, z) => ground(x, z) + .06, zs = [1.55, 2.8, 4.05];
  for (let k = 0; k < 2; k++) addQuad(b, [a, y(a, zs[k + 1]), zs[k + 1]], [c, y(c, zs[k + 1]), zs[k + 1]], [c, y(c, zs[k]), zs[k]], [a, y(a, zs[k]), zs[k]], jitter(b, 0x958a72, .06));
  for (const z of [1.5, 4.1]) if (i % 2 === 0) addStrut(b, [a + .04, y(a, z), z], [c + dx - .04, y(c + dx, z), z], .075, jitter(b, 0x6b5238, .12));
}
const rope = pts => { for (let i = 0; i < pts.length; i++) { const [x, z] = pts[i], g = ground(x, z), top = Math.max(g, -.02); addPolyFrustum(b, { cx: x, cz: z, y0: g - .3, y1: top + .82, r0: .065, r1: .055, sides: 6, hex: jitter(b, 0x6b5238, .1) }); if (!i) continue; const [u, v] = pts[i - 1], h = Math.max(ground(u, v), -.02); for (const e of [.42, .72]) { const m = [(x + u) / 2, (top + h) / 2 + e - .1, (z + v) / 2]; addStrut(b, [u, h + e, v], m, .017, 0xa3977c); addStrut(b, m, [x, top + e, z], .017, 0xa3977c); } } };
rope([[-7.3, -5.4], [-7.1, -2.6], [-6.1, -.4], [-3.7, .6], [-1.2, .85], [1.3, .6], [3.7, -.4], [4.7, -2.6]]);
function board(x, z, title, w) {
  const g = ground(x, z), f = wallFrame('front', 0, x, z), t = (u, y, d) => f(u, g + 1 + (y - 1) * .8, d - (y - 1) * .55);
  for (const s of BOTH) addBox(b, x + s * w * .36 - .05, x + s * w * .36 + .05, g - .5, g + .98, z - .16, z - .06, 0x55483a);
  bar(b, t, -w / 2, w / 2, .86, 1.62, -.05, .03, 0x4e4438); panel(b, t, -w / 2 + .05, w / 2 - .05, .9, 1.58, .036, 0xb9b09a);
  signText(b, t, title, 0, 1.33, .19, { d: .045, hex: 0x3b352b, gap: .14 }); for (let k = 0; k < 4; k++) panel(b, t, -w / 2 + .15, w / 2 - (k === 3 ? .6 : .15), 1.22 - k * .08, 1.245 - k * .08, .042, 0x7a705e);
  addQuad(b, t(w / 2, .86, -.05), t(-w / 2, .86, -.05), t(-w / 2, 1.62, -.05), t(w / 2, 1.62, -.05), 0x40382f);
}
board(-6.9, 1.2, '핑매바위 고인돌', 1.9); board(9.6, 1.1, '고인돌 채석장', 1.7);
{ // name stone at the lower end of the path
  const x = -16.4, z = .4, g = ground(x, z), f = wallFrame('front', .3, x, z);
  boulder({ x, z: z - .16, y: g + .72, rx: 2.15, ry: 1.35, rz: .72, seed: 44, box: 1, cuts: 3, hex: 0x827d73, rough: .012 });
  addBox(b, x - 1.45, x + 1.45, g + .45, g + 1.25, z + .1, z + .47, 0x6d685f); const q = (u, y, d) => f(u, g + y, d + .17); signText(b, q, '화순 고인돌 유적', 0, .68, .32, { d: .012, hex: 0xd6cfbd, gap: .1 });
}
for (const [x, z] of [[-4.8, 1.2], [3.6, 1.2], [-13.4, 4.5], [12.2, 4.5]]) { const g = ground(x, z); addBox(b, x - .07, x + .07, g - .4, g + .86, z - .07, z + .07, 0x4b443b); addBox(b, x - .08, x + .08, g + .86, g + .98, z - .08, z + .08, 0xb39d72, GLOW); addBox(b, x - .1, x + .1, g + .98, g + 1.03, z - .1, z + .1, 0x4b443b); }
// Dry winter grass round the stones.
for (let i = 0; i < 230; i++) {
  const x = -19 + b.rng() * 38, z = -17 + b.rng() * 31; if (z > 1.2 && z < 4.5) continue; if (((x + 1.2) / 4.9) ** 2 + ((z + 3.8) / 3.7) ** 2 < 1) continue;
  const g = ground(x, z) - .05, a = b.rng() * 6.28, h = .22 + b.rng() * .3, w = .05, hex = shade(0x9a8a55, .7 + b.rng() * .6);
  for (const t of [0, 1.3]) { const c = Math.cos(a + t) * w * 2.4, s = Math.sin(a + t) * w * 2.4; addTri(b, [x - c, g, z - s], [x + c, g, z + s], [x + c * 1.4, g + h, z + s * .4], hex); }
}
// The runtime stone shader is tied to this material name, so the name stays.
const out = `${process.env.HERO_OUT || 'public/models/heroes'}/${id}.glb`;
const stat = await exportHeritageGlb(b, { prefix: 'hwasun_dolmen_park', outPath: out, quantum: .001 });
const { after } = await dropHidden(out, { width: 1 }), { standard } = await detailLast(out, { width: 1 });
console.log(id, stat.triangles, '->', after, 'tris', standard, 'far', stat.drawCalls, 'draws', markHeritageGlb(id, out), 'bytes', 'y', stat.minY.toFixed(2), stat.maxY.toFixed(2));
