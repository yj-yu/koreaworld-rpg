// Golgulsa: the bare tuff crag with its steep spur, the rock-cut seated Buddha (Treasure 581, about
// 4 m tall) under a clear barrel shelter on steel posts, railed stairs winding up the right side, and
// the small tiled cave chapel on the left.
// Shape and colours from public visitor photos (view only); place and facing from the aerial view: the
// bare pale rock just north-west of the big hall. Published: seated figure of 4 m, raised crown, petal
// halo, twelve caves (encykorea.aks.ac.kr E0041004).
// Estimated: heights along the rock, the exact course of the stairs, the chapel, back of the rock.
// Frame: x right, z towards the viewer (south-east), origin under the Buddha.
import { createLeveled, addBlob, addStrut, addBox, ribbon, GLASS, GLOW } from '../leveled-kit.mjs';
import { place, boxPts, tone } from './hanok.mjs';
import { hall } from './halls.mjs';
import { P } from './parts.mjs';

export const F = { ry: Math.PI / 4 };
const S = 9, BX = 0, BY = S + .9; // ledge level, Buddha base
const ROCK = [0x78725f, 0x8f8775, 0x6a6556, 0xa0977f], MOSS = [0x696a48, 0x7a7b50];

const rnd = (i, j) => { const n = Math.sin(i * 127.1 + j * 311.7 + 7) * 43758.5453; return n - Math.floor(n); };
function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), s = t => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j); return (rnd(i, j) * (1 - u) + rnd(i + 1, j) * u) * (1 - v) + (rnd(i, j + 1) * (1 - u) + rnd(i + 1, j + 1) * u) * v; }
const lerp = (pts, t) => { if (t <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const [a, b] = [pts[i - 1], pts[i]]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); } return pts[pts.length - 1][1]; };
// Slope of the hill in this frame (terrain data).
export const ground = (x, z) => { const t = x + z; return t < 0 ? -.4 * t : -.39 * t; };
// Stair tiers on the right flank: start, end.
const TIER = [[[2.6, S, 2.6], [19, S - 5, -3]], [[7.5, S - 4.2, 4.6], [19.6, S - 8, -.6]], [[7, S - 7.6, 7.4], [20.4, S - 11, 2]]];
const at = (k, x) => { const [a, c] = TIER[k], f = Math.max(0, Math.min(1, (x - a[0]) / (c[0] - a[0]))); return a.map((v, i) => v + (c[i] - v) * f); };
const SPUR = [[2, S], [3.6, S - .2], [5, S - 2.4], [8, S - 3.4], [10.5, S - 4.6], [12.4, S - 5.6], [13.3, S - 9.4], [16, S - 10.6], [19, S - 12.6], [21, S - 16], [23, S - 20]];
const cx = z => lerp([[3, 0], [9, .3], [13, -2], [22, -4.5]], z);
export function H(x, z) {
  let h = ground(x, z) - 2.5;
  // Tower behind the Buddha.
  if (z < 0) { const w = 1 - Math.abs((x + .4) / lerp([[-14, 8], [-1.2, 5]], z)) ** 5; if (w > 0) h = Math.max(h, z > -.7 ? S : lerp([[-13, ground(x, -13) - 2.5], [-9, S - 1], [-4.5, S + 5.4], [-1.6, S + 7.2], [-.8, S + 6.6]], z) * w + (1 - w) * (S - 7)); }
  if (z > -1 && z < 3.8 && Math.abs(x) < 4.4) h = Math.max(h, S - .04);
  // Spur down to the front.
  if (z > 1.5) { const d = Math.abs(x - cx(z)) / lerp([[3, 4.4], [6, 3.3], [12, 3.8], [17, 4.6], [22, 5.5]], z); h = Math.max(h, lerp(SPUR, z) - (d < .55 ? d * 1.2 : .66 + (d - .55) * 13)); }
  // Right flank in steps between the tiers.
  if (x > 1.2) { const [p, q, r] = [at(0, x), at(1, x), at(2, x)], g = ground(x, z) - 1.4, e = x > 20 ? (x - 20) * 2.4 : 0;
    const prof = [[p[2] - 9, Math.min(p[1] + 1, ground(x, p[2] - 9) - 1)], [p[2] - 3.2, p[1] + 2.6 - x * .06], [p[2] - .9, p[1] + (x > 5 ? 1.5 : 0)], [p[2] - .8, p[1] - .06], [p[2] + .8, p[1] - .06], [q[2] - .9, q[1] + .9], [q[2] - .8, q[1] - .06], [q[2] + .8, q[1] - .06], [r[2] - .9, r[1] + .8], [r[2] - .8, r[1] - .06], [r[2] + .8, r[1] - .06], [r[2] + 3.4, Math.min(g, r[1] - 2)]];
    h = Math.max(h, lerp(prof, z) - e); }
  // Low rounded boulders at the left foot.
  for (const [a, c, r, y] of [[-9, 13, 3.6, 2.2], [-11, 8.5, 3, 1.8], [2.5, 16.5, 2.8, 1.9], [-14.5, 11.5, 2.6, 1.5]]) { const q = 1 - ((x - a) ** 2 + (z - c) ** 2) / r / r; if (q > 0) h = Math.max(h, ground(a, c) + y * Math.sqrt(q) - .2); }
  // Rock wall behind the chapel.
  { const u = (x + 12) / 6.2, w = 1 - u * u; if (w > 0 && z < 1.4) h = Math.max(h, lerp([[-9, ground(x, -9) - 2], [-4, S + 2.6], [-.6, S + 2], [.4, ground(x, .4) - 1]], z) * Math.sqrt(w) + (1 - Math.sqrt(w)) * (S - 6)); }
  return h;
}

function buddha(L, z) {
  const { b, d } = L, S = 0xb3a78f, D = 0x9d927b;
  const lump = (x, y, o, rx, ry, rz, sub = 1, hex = S) => addBlob(b, { x: BX + x, y: BY + y, z: z + o, rx, ry, rz, hex, shadeHex: hex, sunHex: hex, jit: 0, sub, flattenBottom: 1, skyBias: .1 });
  // Halo: a shallow disc with a petal ring and flame edge.
  const N = 20, c = [BX, BY + 3.05, z + .05];
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, e = (i + 1) / N * Math.PI * 2, m = (a + e) / 2, R = (t, r, o = .05) => [BX + Math.cos(t) * r, BY + 3.05 + Math.sin(t) * r, z + o];
    b.pushTri(0, c, R(a, 1.15), R(e, 1.15), 0xb9ae96, [0, 0, 1]); b.pushQuad(0, R(a, 1.15), R(e, 1.15), R(e, 1.5, -.3), R(a, 1.5, -.3), D, [0, 0, 1]);
    d.pushTri(0, R(a + .03, .72, .09), R(e - .03, .72, .09), R(m, 1.1, .1), S, [0, 0, 1]); }
  lump(0, .1, .35, 2.05, .62, .75); lump(-1.15, .32, .6, .95, .42, .6); lump(1.15, .32, .6, .95, .42, .6);
  lump(0, 1.45, .2, 1.02, 1.35, .55); lump(0, 2.25, .16, 1.28, .55, .45); lump(-1.12, 1.45, .24, .3, .95, .32); lump(1.12, 1.45, .24, .3, .95, .32);
  lump(0, 3.05, .38, .52, .68, .48, 2); lump(0, 3.72, .32, .27, .26, .26); lump(0, 2.55, .3, .3, .3, .3);
  lump(-.35, .75, .78, .42, .2, .26); lump(.55, .6, .85, .4, .18, .22);
  // Regular parallel robe folds and the face, close range.
  const fold = (pts, h = .035) => ribbon(d, pts.map(([x, y, o]) => [BX + x, BY + y, z + o]), h, 0x8f836c);
  for (let i = 0; i < 6; i++) { const y = 2.35 - i * .27, w = .62 - i * .03; fold([[-w, y + .16, .5], [-w * .5, y - .02, .74], [0, y - .09, .8], [w * .5, y - .02, .74], [w, y + .16, .5]]); }
  for (let i = 0; i < 4; i++) fold([[-1.6 + i * .12, .42 - i * .12, 1.08], [-.6, .2 - i * .1, 1.18], [.6, .2 - i * .1, 1.18], [1.6 - i * .12, .42 - i * .12, 1.08]]);
  for (const s of [-1, 1]) { fold([[s * .09, 3.18, .85], [s * .2, 3.16, .84], [s * .31, 3.19, .78]], .045); fold([[s * .08, 3.32, .84], [s * .2, 3.35, .82], [s * .34, 3.29, .76]], .035); lump(s * .53, 3.0, .32, .09, .32, .14, 0); }
  fold([[-.14, 2.8, .82], [0, 2.77, .86], [.14, 2.8, .82]], .05);
  d.pushTri(0, [BX - .09, BY + 2.93, z + .84], [BX + .09, BY + 2.93, z + .84], [BX, BY + 3.2, z + .86], 0xd0c7b1); d.pushTri(0, [BX, BY + 2.95, z + .96], [BX - .09, BY + 2.93, z + .84], [BX, BY + 3.2, z + .86], 0xd0c7b1); d.pushTri(0, [BX, BY + 2.95, z + .96], [BX + .09, BY + 2.93, z + .84], [BX, BY + 3.2, z + .86], 0xb8ad95);
}

export function build() {
  const L = createLeveled({ flat: true, emissive: [1, .8, .52], matte: { rough: .93, metal: 0 } }), { b, d } = L;
  place(L, F, () => {
    // Rock skin: a grid with denser columns, roughened sideways so walls are broken and hollowed.
    const xs = [], zs = []; for (let x = -19; x <= 24.5; x += (x > -6 && x < 9 ? 1.08 : 1.5)) xs.push(x); for (let z = -13; z <= 25; z += (z > -2 && z < 9 ? .85 : 1.3)) zs.push(z);
    const onPath = (x, z) => (Math.abs(x) < 4.2 && z > -.6 && z < 3.6) || (x > 2 && [0, 1, 2].some(k => { const p = at(k, x); return x >= TIER[k][0][0] - .5 && Math.abs(z - p[2]) < 1.1; }));
    const G = zs.map((z, j) => xs.map((x, i) => { const calm = onPath(x, z) || (Math.abs(x) < 3 && z < 0 && z > -2.5), k = calm ? 0 : 1, X = x + k * (rnd(i, j) - .5) * .9, Z = z + k * (rnd(j, i + 40) - .5) * .8, h = H(X, Z);
      return { p: [X, Math.max(-19, h + k * ((noise(x * .5, z * .5) - .5) * 1.5 + (rnd(i + 5, j + 3) - .6) * .5)), Z], in: h > ground(X, Z) - 1.6 }; }));
    const tri = (a, c, e) => { if (!(a.in || c.in || e.in)) return; const m = [0, 1, 2].map(k => (a.p[k] + c.p[k] + e.p[k]) / 3), u = c.p.map((v, k) => v - a.p[k]), w = e.p.map((v, k) => v - a.p[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], ny = Math.abs(n[1]) / (Math.hypot(...n) || 1), q = noise(m[0] * .55, m[1] * .6 + m[2] * .3), t = noise(m[0] * 1.7 + 3, m[1] * 1.9 + m[2]);
      let c0 = tone(ROCK[Math.floor((q * .6 + t * .4) * 3.99)], .9 + .2 * t); if (Math.abs(m[0]) < 4.6 && m[2] < .3 && m[2] > -2.4 && m[1] > S) c0 = tone(0xa39275, .92 + t * .16); else if (ny < .5 && q < .36) c0 = tone(0x4e493e, .85 + t * .3); else if (ny > .5 && q > .5 && !(Math.abs(m[0]) < 4 && m[2] > -1 && m[2] < 4)) c0 = MOSS[t > .5 ? 1 : 0];
      b.pushTri(0, a.p, c.p, e.p, c0); };
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const [a, c, e, f] = [G[j + 1][i], G[j + 1][i + 1], G[j][i + 1], G[j][i]]; if (rnd(i + 3, j + 9) > .5) { tri(a, c, e); tri(a, e, f); } else { tri(a, c, f); tri(c, e, f); } }
    buddha(L, -.55);
    // Ledge paving and rails.
    addBox(b, -4.1, 4.1, S - .3, S + .05, .5, 3.7, 0xaaa294, 0);
    const STEEL = 0xb9bebe, rail = (a, c) => { const n = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[2] - a[2]) / 1.7)); for (const h of [.4, .75, 1.1]) ribbon(h > 1 || h < .5 ? b : d, [[a[0], a[1] + h, a[2]], [c[0], c[1] + h, c[2]]], h > 1 ? .08 : .05, STEEL); for (let i = 0; i <= n; i++) { const p = a.map((v, k) => v + (c[k] - v) * i / n); addStrut(i % 2 ? d : b, [p[0], p[1] - .3, p[2]], [p[0], p[1] + 1.12, p[2]], .035, STEEL); } };
    rail([-4, S, 3.6], [2.2, S, 3.6]); rail([-4, S, 3.6], [-4, S, .4]);
    // A flight: stepped top, closed below.
    const flight = (a, c, sides = [1]) => { const D = [c[0] - a[0], c[2] - a[2]], l = Math.hypot(...D), n = Math.max(2, Math.round(Math.max(l / 1.3, Math.abs(c[1] - a[1]) / .5))), nx = -D[1] / l * .7, nz = D[0] / l * .7, p = k => a.map((v, m) => v + (c[m] - v) * k / n);
      for (let i = 0; i < n; i++) { const [e, f] = [p(i), p(i + 1)], y = Math.max(e[1], f[1]), lo = Math.min(e[1], f[1]), q = e[1] < f[1] ? e : f;
        b.pushQuad(0, [e[0] + nx, y, e[2] + nz], [f[0] + nx, y, f[2] + nz], [f[0] - nx, y, f[2] - nz], [e[0] - nx, y, e[2] - nz], 0xb7b0a2, [0, 1, 0]);
        b.pushQuad(0, [q[0] + nx, lo, q[2] + nz], [q[0] - nx, lo, q[2] - nz], [q[0] - nx, y, q[2] - nz], [q[0] + nx, y, q[2] + nz], 0x8f897c); }
      for (const s of [-1, 1]) { b.pushQuad(0, [a[0] + s * nx, a[1] - 1.4, a[2] + s * nz], [c[0] + s * nx, c[1] - 1.4, c[2] + s * nz], [c[0] + s * nx, c[1] + .1, c[2] + s * nz], [a[0] + s * nx, a[1] + .1, a[2] + s * nz], 0x857e70); if (sides.includes(s)) rail([a[0] + s * nx, a[1], a[2] + s * nz], [c[0] + s * nx, c[1], c[2] + s * nz]); } };
    for (const [a, c] of TIER) flight(a, c, [1]);
    flight(TIER[0][1], TIER[1][1]); flight(TIER[1][1], TIER[2][1]);
    const foot = [9.5, ground(9.5, 15.5) + .1, 15.5]; flight(TIER[2][1], foot, [-1, 1]);
    // Left: from the ledge down to the chapel terrace.
    const CH = [-12.2, ground(-12.2, 3) + .7, 2.6]; flight([-4, S, 1.6], [-7.6, CH[1], 5.4], [-1, 1]);
    // Clear barrel shelter: glazed fan front, two steel posts.
    const R = 3.7, CY = S + 6.4, N = 10, FR = 0x59605f, z1 = 4.1, z0 = -1.6, arc = (i, z, r = R) => { const a = Math.PI * i / N; return [-Math.cos(a) * r, CY + Math.sin(a) * r * .86, z]; };
    for (let i = 0; i < N; i++) { b.pushQuad(GLASS, arc(i, z1), arc(i + 1, z1), arc(i + 1, z0), arc(i, z0), 0xc3d0d2); b.pushTri(GLASS, [0, CY, z1], arc(i + 1, z1), arc(i, z1), 0xd9dedd, [0, 0, 1]);
      addStrut(b, arc(i, z1), arc(i + 1, z1), .08, FR); addStrut(d, arc(i, z0 + 2.6), arc(i + 1, z0 + 2.6), .05, FR); addStrut(d, arc(i, z1, R * .66), arc(i + 1, z1, R * .66), .03, FR); addStrut(d, arc(i, z1, R * .3), arc(i + 1, z1, R * .3), .03, FR);
      if (i) addStrut(b, arc(i, z1, R * .3), arc(i, z1), .035, FR); if (!(i % 2)) addStrut(d, arc(i, z0), arc(i, z1), .045, FR); }
    b.pushQuad(GLASS, [-R, CY - 1, z1], [R, CY - 1, z1], [R, CY, z1], [-R, CY, z1], 0xd9dedd, [0, 0, 1]);
    for (const y of [CY, CY - 1]) addStrut(b, [-R, y, z1], [R, y, z1], .08, FR); for (let i = 1; i < 6; i++) addStrut(d, [-R + i * R / 3, CY - 1, z1], [-R + i * R / 3, CY, z1], .03, FR);
    for (const s of [-1, 1]) { addStrut(b, [s * R, S - 2.4, z1], [s * R, CY - .9, z1], .2, 0xb6bbb9); addStrut(b, [s * R, CY - 1.3, z1], [s * R, CY + .1, z1], .24, FR); addStrut(b, [s * R, CY, z1], [s * R, CY, z0], .08, FR); }
    b.pushQuad(GLOW, [-1.3, S + .1, 2.5], [1.3, S + .1, 2.5], [1.3, S + .2, 2.4], [-1.3, S + .2, 2.4], 0xefe0bd, [0, 1, -.4]);
    // Cave chapel: a small tiled front set against the rock, on a rubble terrace with a rail.
    const Y = CH[1]; addBox(b, -17.4, -7, Y - 5, Y, .4, 6.1, 0x8a8376, 0); addBox(b, -17.4, -7, Y, Y + .06, .4, 6.1, 0xada696, 0);
    for (let k = 0; k < 4; k++) ribbon(d, [[-17.4, Y - .5 - k * .65, 6.12], [-7, Y - .6 - k * .65, 6.12]], .06, 0x6b6559);
    rail([-17.3, Y, 6], [-8.6, Y, 6]);
    place(L, { x: CH[0], y: Y - .3, z: 2.2 }, () => hall(L, { xs: [-3.4, -1.1, 1.1, 3.4], zs: [-1.7, .9], floor: .5, foot: -.5, head: 2.9, r: .14, wood: P.red, X: 4.3, Z: 2.6, y: 3.4, h: 1.4, base: .5, stair: 0, sides: { front: 'door', back: 'wall', left: 'wall', right: 'wall' }, leaves: 2, bg: 2.6, bout: .5, lit: k => k === 1, roof: { lift: .2, gap: 1.1, rafters: 1.3, ornament: .2 } }));
    // Winter shrubs in the lee of the rock.
    for (const [x, z, r] of [[5.5, 12.5, 1.7], [8, 11, 1.4], [-6.5, 9.5, 1.3], [-14, 8, 1.2], [15, 6.5, 1.5]]) addBlob(b, { x, y: ground(x, z) + r * .5, z, rx: r * 1.2, ry: r * .8, rz: r, hex: 0x73734e, shadeHex: 0x5c5d40, sunHex: 0x85855c, jit: .22, sub: 1 });
  });
  return L;
}
export const coll = [
  { pts: boxPts(F, -4.4, 4.2, -9, -.6), h: S + 6 }, { pts: boxPts(F, -4.2, 4.2, -.6, 4), h: S }, { pts: boxPts(F, -3, 3.6, 4, 12.6), h: 4.5 },
  { pts: boxPts(F, 4.2, 19, -8, 2.6), h: 5 }, { pts: boxPts(F, 4.2, 18, 2.6, 7.6), h: 1 }, { pts: boxPts(F, -17.4, -7.4, -6, 6), h: 8 },
];
