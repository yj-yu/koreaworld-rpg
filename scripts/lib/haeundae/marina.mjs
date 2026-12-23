// Suyeongman yachting centre as it stood since 1986: club house with a teal hipped roof, boat sheds, quay, eight floating jetties, moored boats.
// Plan of the roofs, quay edge and jetties read by eye from an aerial view (reference only); facades and all heights but the club house are estimated.
import { createLeveled, ribbon, addBox, tube, surface, GLASS, GLOW } from '../leveled-kit.mjs';
import { frame, prism, walls } from './frame.mjs';

const WHITE = 0xd4d3cd, TEAL = 0x7fb3ae, DECK = 0xa58c70, GREY = 0xb3aea2, STEEL = 0xb6bbbd, PANE = 0x3c5563;
const { cos, sin, hypot, atan2 } = Math;
// Model origin, in the metres used below. It lies on open water between the jetties, so y = 0 is the sea.
export const ORIGIN = [-30, 60];
// Club house frame: u along it to the south east, w towards the city.
const H = frame([107, -90], [.671, .741], [.741, -.671]);
const oct = (a, c, k) => [[-a + k, -c], [a - k, -c], [a, -c + k], [a, c - k], [a - k, c], [-a + k, c], [-a, c - k], [-a, -c + k]];

/** Moored boat, nose along a, 20 to 30 triangles. kind 0 motor cruiser, 1 sailing yacht, 2 small open boat. */
function boat({ b, d }, x, z, a, len, kind, hull, band) {
  const B = frame([x, z], [cos(a), sin(a)]), w = len * (kind === 1 ? .14 : .165), f = len * (kind === 2 ? .09 : .115) + .25;
  const S = [[-.5, .82], [.12, 1], [.5, .02]], lo = (i, s) => B.at(S[i][0] * len * .94, -.35, s * w * S[i][1] * .72), hi = (i, s) => B.at(S[i][0] * len, f * (1 + i * i * .09), s * w * S[i][1]);
  for (const s of [-1, 1]) for (const i of [0, 1]) b.pushQuad(0, lo(i, s), lo(i + 1, s), hi(i + 1, s), hi(i, s), hull);
  b.pushQuad(0, lo(0, -1), lo(0, 1), hi(0, 1), hi(0, -1), hull);
  b.pushQuad(0, hi(0, -1), hi(1, -1), hi(1, 1), hi(0, 1), 0xc6bfae); b.pushTri(0, hi(1, -1), hi(2, 0), hi(1, 1), WHITE);
  if (hull === WHITE && kind === 0) for (const s of [-1, 1]) ribbon(d, [0, 1, 2].map(i => { const p = hi(i, s), q = lo(i, s); return p.map((v, k) => v * .8 + q[k] * .2 + (k === 1 ? 0 : (p[k] - (k ? z : x)) * .008)); }), .16, band);
  const cabin = (u0, u1, k, y0, y1, slope, side, roof, t0 = b) => {
    const q = [[u0, -k], [u1, -k * .8], [u1, k * .8], [u0, k]], t = [[u0 + .15, -k * .86], [u1 - slope, -k * .7], [u1 - slope, k * .7], [u0 + .15, k * .86]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; if (i < 3 || kind === 0) (i === 3 ? d : t0).pushQuad(i === 3 ? 0 : GLASS, B.at(q[i][0], y0, q[i][1]), B.at(q[j][0], y0, q[j][1]), B.at(t[j][0], y1, t[j][1]), B.at(t[i][0], y1, t[i][1]), i === 3 ? WHITE : side); }
    t0.pushQuad(0, ...t.map(v => B.at(v[0], y1, v[1])), roof);
  };
  if (kind === 0) {
    cabin(-.28 * len, .27 * len, w * .8, f, f + 1.35, len * .13, PANE, WHITE);
    if (len > 11.6) { cabin(-.2 * len, .06 * len, w * .55, f + 1.35, f + 2, .5, 0xc9ccca, 0xcfcdc5, d); for (const s of [-1, 1]) ribbon(d, [B.at(-.2 * len, f + 1.9, s * w * .5), B.at(-.24 * len, f + 3, s * w * .45)], .14, WHITE, { across: [cos(a), 0, sin(a)] }); }
  } else if (kind === 1) {
    cabin(-.12 * len, .2 * len, w * .62, f, f + .5, .6, 0x44525b, WHITE);
    const m = B.at(.06 * len, 0, 0), top = f + len * 1.15; ribbon(b, [[m[0], f, m[2]], [m[0], top, m[2]]], .15, 0xc3c7c8, { across: [.7, 0, .7] });
    ribbon(b, [[m[0], f + 1.4, m[2]], B.at(-.34 * len, f + 1.2, 0)], .3, band);
    ribbon(d, [B.at(.49 * len, f + .3, 0), [m[0], top - .1, m[2]], B.at(-.49 * len, f + .1, 0)], .05, 0x9aa0a2, { across: [cos(a), 0, sin(a)] });
  } else cabin(-.05 * len, .12 * len, w * .5, f, f + .95, .5, PANE, WHITE);
}

/** Window band on one wall edge: a glass strip per bay, a frame line, mullions close up. */
function band({ b, d }, e, s0, s1, y0, y1, n, lit) {
  const w = (s1 - s0) / n, P = (s, y, o) => e.p(s, y, o); e.quad(b, s0, s1, y0, y1, .05, PANE, GLASS);
  if (lit >= 0) e.quad(b, s0 + lit * w + .06, s0 + (lit + 1) * w - .06, y0 + .1, y1 - .1, .09, 0xf2dcae, GLOW);
  e.quad(b, s0 - .1, s1 + .1, y0 - .16, y0, .12, 0xc4c8c8);
  for (let k = 0; k <= n; k++) ribbon(d, [P(s0 + k * w, y0, .1), P(s0 + k * w, y1, .1)], .1, 0xc4c8c8, { across: [e.dx, 0, e.dz] });
  ribbon(d, [P(s0, y1 - .05, .1), P(s1, y1 - .05, .1)], .12, 0xc4c8c8);
}

export function marina() {
  const L = createLeveled({ emissive: [1, .84, .6], matte: { rough: .6, metal: .05 }, seed: 43, flat: true }), { b, d } = L, r = b.rng;

  // Club house, 82 x 24 m: white storeys with window bands under one low hipped teal roof.
  const G = 5.4, EAVE = G + 10.6, body = H.flat(oct(40.2, 11.6, 6.8)), roof = oct(41.4, 13, 7.4);
  prism(b, H.flat(oct(41.4, 13, 7.4)), 1, G, 0xaca698, { top: 0xb9b2a4 });
  prism(b, body, G, EAVE, WHITE, { top: false });
  walls(body, (e, k) => {
    const n = Math.max(1, Math.round(e.len / 11.2)), bay = e.len / n;
    for (let m = 0; m < n; m++) for (let s = 0; s < 3; s++) band(L, e, m * bay + .5, (m + 1) * bay - .5, G + s * 3.5 + (s ? 1 : .2), G + s * 3.5 + 3, Math.max(2, Math.round(bay / 3.6)), (m * 3 + k + s) % 4 ? -1 : m % 2);
    for (let s = 1; s < 3; s++) { e.quad(b, 0, e.len, G + s * 3.5 - .18, G + s * 3.5 + .12, .25, 0xc3c1b9); b.pushQuad(0, e.p(0, G + s * 3.5 + .12, 0), e.p(0, G + s * 3.5 + .12, .25), e.p(e.len, G + s * 3.5 + .12, .25), e.p(e.len, G + s * 3.5 + .12, 0), 0xc3c1b9, [0, 1, 0]); }
  });
  // Roof: eight planes rising 2.4 m to a flat strip, seams, edge board, dark lantern along the ridge.
  const up = oct(30.5, 2.4, 1.6), eave = H.flat(roof), ridge = H.flat(up);
  prism(b, eave, EAVE, EAVE + .45, WHITE, { bottom: 0xb4b6b2, top: false });
  prism(b, eave, EAVE + .45, EAVE + 2.7, TEAL, { topRing: ridge, top: 0x86b9b3 });
  for (const [k, n] of [[0, 18], [4, 18], [2, 6], [6, 6]]) for (let i = 1; i < n; i++) { const t = i / n, j = (k + 1) % 8, m = (p, y) => [p[k][0] + (p[j][0] - p[k][0]) * t, y, p[k][1] + (p[j][1] - p[k][1]) * t]; ribbon(d, [m(eave, EAVE + .5), m(ridge, EAVE + 2.75)], .09, 0x6a9b97); }
  H.box(b, -8.6, 8.6, EAVE + 2.6, EAVE + 3.6, -1.5, 1.5, 0x4c5a5c); H.box(b, -9, 9, EAVE + 3.6, EAVE + 3.8, -1.9, 1.9, 0x5d6b6c); for (let k = 0; k < 3; k++) for (const w of [-1.53, 1.53]) ribbon(d, [H.at(-8.4, EAVE + 2.85 + k * .28, w), H.at(8.4, EAVE + 2.85 + k * .28, w)], .08, 0x7f8c8d);
  // White steel frame along the city side with cross arms, and three curved awnings on the water side.
  const bar = (p, q, h = .3) => ribbon(b, [H.at(...p), H.at(...q)], h, WHITE);
  for (const y of [EAVE - .1, EAVE - 3.6]) { bar([-33.5, y, 16.2], [33.8, y, 16.2]); bar([33.8, y, 16.2], [43.6, y, 7]); bar([-33.5, y, 16.2], [-43.6, y, 7]); }
  for (let k = 0; k <= 8; k++) { const u = -33.5 + k * 67.3 / 8, long = k % 2 ? 4 : 0; for (const x of [[1, 0, 0], [0, 0, 1]]) ribbon(b, [H.at(u, 2, 16.2), H.at(u, EAVE + .2, 16.2)], .3, WHITE, { across: x }); bar([u, EAVE - .1, 12.4], [u, EAVE - .1, 16.4 + long], .22); if (long) bar([u, EAVE - 3.6, 16.2], [u, EAVE - .1, 20.4], .14); }
  H.box(b, -33.5, 33.8, EAVE - 7.2, EAVE - 6.95, 12, 16.4, 0xc3c1b9, 0, { bottom: 0xb4b6b2 }); ribbon(b, [H.at(-33.5, EAVE - 6, 16.2), H.at(33.8, EAVE - 6, 16.2)], .1, WHITE); ribbon(d, [H.at(-33.5, EAVE - 6.4, 16.2), H.at(33.8, EAVE - 6.4, 16.2)], .06, WHITE);
  for (const u of [-13.4, -6.2, 1]) {
    surface(b, (p, q) => H.at(u - 3.3 + 6.6 * p, G + 3.1 + (1 - q) * 1.1 + sin(p * Math.PI) * .5, -11.6 - q * (2.6 + 1.1 * sin(p * Math.PI))), 6, 2, 0x9fb9c2);
    for (const k of [-3.2, 3.2]) tube(b, [H.at(u + k, G, -14), H.at(u + k, G + 3.1, -14)], .07, STEEL, { sides: 3 });
  }
  H.box(b, -14, 14, G + 2.75, G + 2.85, -11.75, -11.6, 0xf2dcae, GLOW);
  // Wide steps from the quay side.
  for (let k = 0; k < 5; k++) { const y = G - .4 - k * .4, w = -13 - k * .5; H.quad(b, [-16, y, w], [5, y, w], [5, y, w - .5], [-16, y, w - .5], 0xbdb7a9); H.quad(b, [-16, y, w - .5], [5, y, w - .5], [5, k < 4 ? y - .4 : 0, w - .5], [-16, k < 4 ? y - .4 : 0, w - .5], 0xa8a294); }
  for (const u of [-16, 5]) b.pushQuad(0, H.at(u, 0, -13), H.at(u, G - .2, -13), H.at(u, G - 2, -15.5), H.at(u, 0, -15.5), 0xa8a294);

  // Boat sheds north west of it: two low gables of brown sheet, tall doors towards the quay.
  const S = frame([-11.5, -165.8], [.681, .732], [.732, -.681]), D = 17, sy = 2, W0 = 8.3, W1 = 11.2;
  S.prism(b, [[-28.3, -D], [28.3, -D], [28.3, D], [-28.3, D]], 0, W0, 0xb7b1a5, { top: false });
  for (const c of [-14.15, 14.15]) for (const s of [-1, 1]) {
    S.quad(b, [c, W1, -D - .7], [c, W1, D + .7], [c + s * 14.5, W0 - .05, D + .7], [c + s * 14.5, W0 - .05, -D - .7], s < 0 ? 0x86705f : 0xb07a5c);
    for (const w of [-D, D]) b.pushTri(0, S.at(c, W1, w), S.at(c, W0, w), S.at(c + s * 14.15, W0, w), 0xb7b1a5);
    for (let k = 1; k < 12; k++) ribbon(d, [S.at(c + s * .1, W1 + .03, -D - .7 + k * 2.95), S.at(c + s * 14.4, W0, -D - .7 + k * 2.95)], .07, s < 0 ? 0x75614f : 0x9b694e, { across: [.732, 0, -.681] });
    const m = c + s * 6.4; S.box(b, m - 4, m + 4, 1, sy + 5.4, -D - .12, -D, 0x7d8b93); for (let k = 1; k < 6; k++) ribbon(d, [S.at(m - 4, sy + k * .9, -D - .14), S.at(m + 4, sy + k * .9, -D - .14)], .06, 0x66747c);
    if (c * s > 0) for (let k = 0; k < 4; k++) ribbon(d, [S.at(c + s * 14.2, sy + 4.4, -13 + k * 7.6), S.at(c + s * 14.2, sy + 4.4, -9 + k * 7.6)], 1.2, 0x4a5a62);
  }
  // Round pavilion between them with a flat teal roof.
  const pv = (R, k = 0) => Array.from({ length: 8 }, (_, i) => [48 + R * cos((i + .5) * Math.PI / 4 + k), -139 + R * sin((i + .5) * Math.PI / 4 + k)]), P0 = 4.4;
  prism(b, pv(11.6), 2, P0 + 4.4, WHITE, { top: false }); walls(pv(11.6), (e, k) => band(L, e, .5, e.len - .5, P0 + .3, P0 + 3.3, 3, k % 3 ? -1 : 1));
  prism(b, pv(13), P0 + 4.4, P0 + 4.9, WHITE, { bottom: 0xb4b6b2, top: TEAL }); addBox(b, 42.5, 46, P0 + 4.9, P0 + 6.6, -143, -139, WHITE);

  // Quay edge with a strip of apron behind it.
  const T = 1.75, Q = [[-94, -168], [-68, -146], [-41, -119], [-12, -92], [15.5, -61], [16, -20.7], [31, -5], [57, -2.4], [70.8, -13.8], [93, 17], [131, 60], [185, 117]];
  const nrm = Q.map((p, i) => { const a = Q[Math.max(0, i - 1)], c = Q[Math.min(Q.length - 1, i + 1)], l = hypot(c[0] - a[0], c[1] - a[1]); return [(c[1] - a[1]) / l, -(c[0] - a[0]) / l]; }), ed = (i, k, y) => [Q[i][0] + nrm[i][0] * k, y, Q[i][1] + nrm[i][1] * k];
  for (let i = 0; i + 1 < Q.length; i++) {
    const g = (k0, y0, k1, y1, hex, n) => b.pushQuad(0, ed(i, k0, y0), ed(i + 1, k0, y0), ed(i + 1, k1, y1), ed(i, k1, y1), hex, n);
    g(0, -4, 0, T, 0x9a958a); g(0, T, .9, T, 0xc3bdaf, [0, 1, 0]); g(.9, T, 9, T, GREY, [0, 1, 0]); g(9, T, 9, -2, 0x9a958a);
    ribbon(b, [ed(i, -.03, .25), ed(i + 1, -.03, .25)], .5, 0x5d5f55);
    const n = Math.round(hypot(Q[i + 1][0] - Q[i][0], Q[i + 1][1] - Q[i][1]) / 26);
    for (let k = 0; k < n; k++) { const t = (k + .5) / n, p = ed(i, .55, 0).map((v, m) => v + (ed(i + 1, .55, 0)[m] - v) * t); addBox(d, p[0] - .18, p[0] + .18, T, T + .45, p[2] - .18, p[2] + .18, 0x3f4649); }
  }

  // Eight floating jetties from the quay to the south west, boats at right angles on both sides.
  const J = [[-68, -146, -165, -55], [-41, -119, -138, -28], [-12, -92, -107, 0], [15, -61, -83, 30], [68, -5, -20, 78], [97, 34, 13, 114], [131, 62, 43, 145], [160, 93, 71, 180]];
  const hulls = [WHITE, 0xcfcfca, WHITE, 0x2f4660, WHITE, 0xc9ccca, WHITE], bands = [0x2f5573, 0x8c3b36, 0x35454f, 0x2f6b66, 0x2b3f55]; let id = 0;
  J.forEach(([x0, z0, x1, z1], j) => {
    const len = hypot(x1 - x0, z1 - z0), F = frame([x0, z0], [(x1 - x0) / len, (z1 - z0) / len]), y = .5, u0 = 11, a = atan2(z1 - z0, x1 - x0);
    F.box(b, u0, len, -.3, y, -1.2, 1.2, DECK); for (const s of [-1, 1]) ribbon(b, [F.at(u0, y - .16, s * 1.23), F.at(len, y - .16, s * 1.23)], .3, 0xcfcdc5);
    F.quad(b, [-.4, T + .06, -.7], [-.4, T + .06, .7], [u0 + .6, y + .06, .7], [u0 + .6, y + .06, -.7], STEEL);
    for (const s of [-.7, .7]) { ribbon(b, [F.at(-.4, T + 1.05, s), F.at(u0 + .6, y + 1.05, s)], .07, STEEL); ribbon(b, [F.at(-.4, T + .1, s), F.at(u0 + .6, y + .1, s)], .3, STEEL); for (let k = 0; k <= 3; k++) { const q = k / 3, h = T + (y - T) * q; ribbon(d, [F.at(-.4 + q * (u0 + 1), h, s), F.at(-.4 + q * (u0 + 1), h + 1.05, s)], .06, STEEL, { across: [1, 0, 0] }); } }
    const n = Math.floor((len - u0 - 1) / 13), step = (len - u0 - 1) / n;
    for (let k = 0; k < n; k++) for (const s of [-1, 1]) {
      const u = u0 + k * step + .5, fl = 9;
      const w0 = s * 1.2, w1 = s * (1.2 + fl); F.quad(b, [u - .4, y - .05, w0], [u + .4, y - .05, w0], [u + .4, y - .05, w1], [u - .4, y - .05, w1], 0xb3a088); F.quad(b, [u, y - .06, w0], [u, y - .06, w1], [u, -.2, w1], [u, -.2, w0], 0x8d7c66);
      if (k % 2 === 0) { const p = F.at(u, 0, s * (1.6 + fl)); ribbon(b, [[p[0], -2, p[2]], [p[0], 2.8, p[2]]], .32, 0x59646a, { across: [.7, 0, .7] }); }
      if (k % 3 === 1 && s > 0) { F.box(d, u + .9, u + 1.15, y, y + 1, .85, 1.1, WHITE); ribbon(b, [F.at(u + .88, y + .9, .84), F.at(u + 1.17, y + .9, .84)], .2, 0xf2dcae, { bucket: GLOW }); }
      for (const h of [.27, .73]) {
        id++; if ((id * 11 + j * 5) % 17 < 8) continue;
        const big = k > n - 3 ? 2.6 : 0, kind = (id * 7 + j) % 10 < 5 ? 0 : (id * 7 + j) % 10 < 9 ? 1 : 2, l = kind === 2 ? 6.4 + r() : 9.6 + big + r() * 4;
        const nose = (id * 3 + j) % 4 ? 1 : -1, p = F.at(u + step * h + .1, 0, s * (1.7 + l / 2));
        boat(L, p[0], p[2], a + s * nose * Math.PI / 2 + (r() - .5) * .06, l, kind, hulls[(id * 5 + j) % 7], bands[id % 5]);
      }
    }
  });
  for (const q of [b, d]) for (const { pos } of q.buckets) for (let i = 0; i < pos.length; i += 3) { pos[i] -= ORIGIN[0]; pos[i + 2] -= ORIGIN[1]; }
  const f1 = q => q.map(([x, z]) => [+(x - ORIGIN[0]).toFixed(1), +(z - ORIGIN[1]).toFixed(1)]);
  return { L, coll: [{ pts: f1(body), h: +(EAVE + .5).toFixed(1) }, { pts: f1(S.flat([[-28.3, -D], [28.3, -D], [28.3, D], [-28.3, D]])), h: 9.5 }, { pts: f1(pv(11.6)), h: 9.3 }] };
}
