// Gasil Catholic Church, Waegwan, Chilgok: red brick basilica of 1923 with one bell tower in the middle of the front.
// Map (OpenStreetMap, ODbL): outline 24.5 x 10.5 m and its angle on the slope above Gasil village.
// Known: brick church of 1923 in a Romanesque manner, red brick with grey brick trim, round arches, central tower
// (recalled facts; reference page not opened: https://encykorea.aks.ac.kr/Article/E0067399).
// Estimated: which end is the front (downhill), all heights, tower and spire size, window count, chancel shape, steps and colours.
import { createLeveled, addBox, addTaperedBox, addStrut, edge, slab, GLOW, GLASS } from '../leveled-kit.mjs';
import { place, boxPts, tone } from './hanok.mjs';
import { stairs } from './temple.mjs';

const F = { ry: -.443, y: .5 };
export const SITE = { lat: 35.936975, lon: 128.404666, dem: 37.8, h: 19.1, near: 1100, glow: .9 };
export const POLY = [[-13.5, 14.5], [-4, 19], [15, -10], [5, -15.5], [-2.5, -11]];
const R = 0x82503f, G = 0x8d8b85, ST = 0xb3ada0, ROOF = 0x5c6468, COP = 0x5f6d6b, GL = 0x4a5a66, WARM = 0xffdca0;

/** Round headed opening on an edge: glass, grey brick surround, sill. */
function arch({ b, d }, e, s, y, w, h, { glass = GL, lit = false, trim = G, tw = .2, o = .03, bars = true, n = 6, door = null } = {}) {
  const r = w / 2, ys = y + h - r, pt = (a, q) => [s + Math.cos(a) * q, ys + Math.sin(a) * q], face = (x, hex, bu) => { e.quad(b, s - x, s + x, y, ys, hex === trim ? o : o + .03, hex, bu); };
  const O = o + .03, bu = door ? 0 : lit ? GLOW : GLASS, hx = door ?? (lit ? 0x857a62 : glass);
  face(r, hx, bu);
  for (let i = 0; i < n; i++) { const [a0, a1] = [i, i + 1].map(k => Math.PI * k / n), p = pt(a0, r), q = pt(a1, r); b.pushTri(bu, e.p(s, ys, O), e.p(...p, O), e.p(...q, O), hx, e.p(1, 0, 1).map((v, k) => v - e.p(1, 0, 0)[k]));
    const P = pt(a0, r + tw), Q = pt(a1, r + tw); b.pushQuad(0, e.p(...p, O + .06), e.p(...q, O + .06), e.p(...Q, O + .06), e.p(...P, O + .06), trim); b.pushQuad(0, e.p(...p, O), e.p(...q, O), e.p(...q, O + .06), e.p(...p, O + .06), tone(trim, .8)); b.pushQuad(0, e.p(...P, 0), e.p(...Q, 0), e.p(...Q, O + .06), e.p(...P, O + .06), tone(trim, .9)); }
  for (const k of [-1, 1]) { const a = s + k * r, c = s + k * (r + tw); e.bar(b, Math.min(a, c), Math.max(a, c), y, ys, 0, O + .06, trim); }
  if (!door) e.bar(b, s - r - tw - .06, s + r + tw + .06, y - .16, y, 0, .2, ST);
  if (bars && !door) { e.quad(d, s - .025, s + .025, y, y + h, O + .015, 0x3f3a35); for (let k = 1; k <= 3; k++) e.quad(d, s - r, s + r, y + (h - r) * k / 3 - .02, y + (h - r) * k / 3 + .02, O + .015, 0x3f3a35); }
  if (door) { e.quad(d, s - .02, s + .02, y, ys, O + .012, tone(door, .5)); for (const k of [-1, 1]) for (const [v0, v1] of [[.15, .8], [1, ys - y - .15]]) e.quad(d, s + k * r * .5 - r * .34, s + k * r * .5 + r * .34, y + v0, y + v1, O + .012, tone(door, 1.22)); e.quad(b, s - r, s + r, ys - .05, ys + .05, O + .02, tone(door, .7)); }
}
/** Brick wall with a stone plinth and fine course lines up close. */
function wall({ b, d }, e, y0, y1, { plinth = true, lines = .31 } = {}) {
  e.quad(b, 0, e.len, y0, y1, 0, R);
  if (plinth) e.bar(b, -.06, e.len + .06, -3.4, y0 + .5, 0, .09, ST);
  for (let y = y0 + .5 + lines; y < y1 - .1; y += lines) e.quad(d, 0, e.len, y - .012, y + .012, .008, tone(R, .9));
}
/** Row of small stepped bricks under the eave. */
function cornice({ b, d }, e, y, s0 = 0, s1 = e.len) { e.bar(b, s0, s1, y - .2, y, 0, .16, G); const n = Math.round((s1 - s0) / .55); for (let i = 0; i < n; i++) { const s = s0 + (s1 - s0) * (i + .5) / n; e.quad(d, s - .12, s + .12, y - .42, y - .2, .07, G); } }
/** Corner pier of grey and red bricks. */
function pier(b, e, s0, s1, y0, y1, o = .2) { e.bar(b, s0, s1, y0, y1, 0, o, R); for (let y = y0 + .3; y < y1 - .3; y += .9) e.quad(b, s0, s1, y, y + .36, o + .008, G); }

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .82 }, emissive: [1, .8, .5] }), { b, d } = L;
  place(L, F, () => {
    const W = 5, ZF = 9.3, ZB = -9.2, E = 5.4, RG = 9.6, fl = .5, T = 1.95, TF = 12.05;
    // Nave.
    const ring = [[-W, ZF], [W, ZF], [W, ZB], [-W, ZB]], es = ring.map((p, i) => edge(p, ring[(i + 1) % 4], -1));
    for (const k of [0, 1, 2, 3]) wall(L, es[k], fl, E);
    for (const k of [1, 3]) { const e = es[k], n = 6, w = e.len / n; for (let i = 0; i < n; i++) arch(L, e, w * (i + .5), 1.75, 1.05, 2.75, { lit: (i + k) % 3 === 0 }); for (let i = 0; i <= n; i++) { const c = Math.max(.3, Math.min(e.len - .3, w * i)); pier(b, e, c - .26, c + .26, fl + .5, E - .55, .26); b.pushQuad(0, e.p(c - .26, E - .55, .26), e.p(c + .26, E - .55, .26), e.p(c + .26, E - .2, 0), e.p(c - .26, E - .2, 0), ST); } cornice(L, e, E); }
    // Gables and roof.
    for (const z of [ZF, ZB]) b.pushTri(0, [-W, E, z], [W, E, z], [0, RG - .1, z], R, [0, 0, Math.sign(z)]);
    const O = .45, m = (RG - E) / W, ey = E - O * m + .12;
    for (const s of [-1, 1]) { const A = [s * (W + O), ey, ZF + .3], B = [s * (W + O), ey, ZB - .3], C2 = [0, RG + .12, ZB - .3], D = [0, RG + .12, ZF + .3]; b.pushQuad(0, A, B, C2, D, ROOF, [s * m, 1, 0]);
      b.pushQuad(0, A, B, [B[0], ey - .16, B[2]], [A[0], ey - .16, A[2]], 0x4b4f50, [s, 0, 0]); b.pushQuad(0, [A[0], ey - .16, A[2]], [B[0], ey - .16, B[2]], [s * W, E - .02, ZB - .3], [s * W, E - .02, ZF + .3], 0x6b5a4a, [0, -1, 0]);
      for (const z of [ZF + .3, ZB - .3]) b.pushQuad(0, [A[0], ey + .02, z], [0, RG + .14, z], [0, RG - .2, z], [A[0], ey - .28, z], G, [0, 0, Math.sign(z)]);
      for (let i = 1; i < 24; i++) { const z = ZB - .3 + (ZF - ZB + .6) * i / 24, u = .035; d.pushQuad(0, [A[0], ey + .035, z - u], [A[0], ey + .035, z + u], [0, RG + .155, z + u], [0, RG + .155, z - u], tone(ROOF, .84), [s * m, 1, 0]); }
      // Small roof lights.
      for (const z of [-4.5, 0, 4.5]) { const x = s * 2.7, y = RG + .12 - 2.7 * m; addBox(b, x - .34, x + .34, y - .5, y + .42, z - .36, z + .36, tone(ROOF, 1.08)); b.pushQuad(0, [x + s * .35, y - .2, z - .26], [x + s * .35, y - .2, z + .26], [x + s * .35, y + .3, z + .26], [x + s * .35, y + .3, z - .26], GL, [s, 0, 0]); } }
    addBox(b, -.12, .12, RG + .05, RG + .24, ZB - .3, ZF - .4, tone(ROOF, .85));
    // Front: side doors' windows and stepped gable trim.
    { const e = es[0]; for (const s of [1.45, e.len - 1.45]) arch(L, e, s, 1.6, .95, 2.4, { lit: false }); for (const s of [.3, e.len - .3]) pier(b, e, s - .3, s + .3, fl + .5, E, .2); }
    // Chancel: five sided, lower roof.
    const c = [[-3, ZB], [-3, ZB - 1.4], [-1.4, ZB - 2.9], [1.4, ZB - 2.9], [3, ZB - 1.4], [3, ZB]], ce = 4.7, ct = [0, 7.1, ZB + .1];
    for (let i = 0; i < 5; i++) { const e = edge(c[i], c[i + 1], 1); wall(L, e, fl, ce); if (i && i < 4) arch(L, e, e.len / 2, 1.9, .75, 2, { lit: i === 2 }); cornice(L, e, ce); const p = c[i], q = c[i + 1], k = 1.12, zc = ZB; b.pushTri(0, [p[0] * k, ce, zc + (p[1] - zc) * k], [q[0] * k, ce, zc + (q[1] - zc) * k], ct, ROOF, [p[0] + q[0], 4, p[1] + q[1] - 2 * zc]); }
    // Tower: porch, clock storey, belfry, spire.
    const tr = [[-T, TF], [T, TF], [T, TF - 2 * T], [-T, TF - 2 * T]], te = tr.map((p, i) => edge(p, tr[(i + 1) % 4], -1)), t1 = 7, t2 = 12.2;
    te.forEach((e, i) => { const y0 = i === 2 ? 6 : fl; if (i === 2) e.quad(b, 0, e.len, y0, t2, 0, R); else wall(L, e, y0, t2);
      for (const s of [.27, e.len - .27]) pier(b, e, s - .27, s + .27, i === 2 ? 9 : fl + .5, t2 - .2, .17);
      if (i !== 2) e.bar(b, 0, e.len, t1 - .25, t1, 0, .22, ST);
      for (const s of [-.62, .62]) if (RG < 9 || i !== 2 || true) arch(L, e, e.len / 2 + s, 9.35, .78, 2.1, { glass: 0x3b3f40, tw: .15, bars: false }); 
      for (let k = 0; k < 4; k++) if (i !== 2) for (const s of [-.62, .62]) e.quad(d, e.len / 2 + s - .37, e.len / 2 + s + .37, 9.5 + k * .38, 9.62 + k * .38, .09, 0x8a8c88);
      e.bar(b, -.18, e.len + .18, t2 - .2, t2, 0, .3, ST); });
    arch(L, te[0], te[0].len / 2, fl, 1.6, 3.1, { door: 0x5a4333, tw: .32 }); arch(L, te[0], te[0].len / 2, 5, .8, 1.5, { lit: true });
    for (const i of [1, 3]) arch(L, te[i], te[i].len / 2 - (i === 1 ? .5 : -.5), 2, .6, 1.8, {});
    slab(b, [[-T - .3, TF + .3], [T + .3, TF + .3], [T + .3, TF - 2 * T - .3], [-T - .3, TF - 2 * T - .3]], t2, ST);
    const zc = TF - T; addTaperedBox(b, -T - .22, T + .22, zc - T - .22, zc + T + .22, -T + .5, T - .5, zc - T + .5, zc + T - .5, t2 + .02, t2 + 1, COP); addTaperedBox(b, -T + .5, T - .5, zc - T + .5, zc + T - .5, -.06, .06, zc - .06, zc + .06, t2 + 1, t2 + 5, COP);
    for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) addStrut(d, [p * (T - .5), t2 + 1, zc + q * (T - .5)], [0, t2 + 5, zc], .05, tone(COP, .8));
    addBox(b, -.05, .05, t2 + 4.9, t2 + 6.35, zc - .05, zc + .05, 0xc9c6bb); addBox(b, -.42, .42, t2 + 5.7, t2 + 5.8, zc - .05, zc + .05, 0xc9c6bb);
    // Steps and landing.
    addBox(b, -1.7, 1.7, -3, fl - .02, TF, TF + 1.3, 0xb0aa9d); stairs(L, -1.7, 1.7, TF + 1.36, TF + 4.4, -1.35, fl - .02, { hex: 0xb0aa9d });
    e4lamp(b, d, T, TF);
  });
  return L;
}
function e4lamp(b, d, T, TF) { for (const s of [-1, 1]) { addBox(b, s * 1.35 - .05, s * 1.35 + .05, 3, 3.05, TF, TF + .3, 0x3b3b3b); addBox(b, s * 1.35 - .1, s * 1.35 + .1, 2.72, 3, TF + .2, TF + .4, WARM, GLOW); } }
export const COLL = () => [{ pts: boxPts(F, -5.2, 5.2, -9.3, 9.4), h: 9 }, { pts: boxPts(F, -3, 3, -12.1, -9.3), h: 6 }, { pts: boxPts(F, -2, 2, 9.4, 12.1), h: 17 }, { pts: boxPts(F, -1.7, 1.7, 12.1, 13.3), h: .98 }];
