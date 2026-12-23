// Old Jinhae post office on Jungwon rotary, 40 Baekgu-ro, Jinhae-gu, Changwon (Historic Site 291).
// Published (ko.wikipedia.org and namu.wiki pages of the post office): one storey timber building of 1912 in an eclectic manner with
// Russian traits, about 452 m2, on the wedge between two roads of the rotary; narrow at the entrance and wider
// inside; two Tuscan columns with a strong swelling beside the front door; copper sheet roof, restored in 1984, with half round roof lights.
// Entrance at the sharp corner of the wedge, zinc sheet roof: https://encykorea.aks.ac.kr/Article/E0054990
// Front form (gabled entrance block with two columns under a curved canopy, long wings, half round roof lights, bow shaped gables at the far ends,
// ochre cornice, sage green door) after the visitor photo on https://www.ktriptips.com/kor/tourspot/250365 (looked at only).
// Plan: the five sided OpenStreetMap outline (ODbL), taken as the eave line. Estimated: heights from the photo, the sides away
// from the rotary, window counts, upper roof.
// y = 0 at the front yard; x east, z south.
import { createLeveled, addBox, edge, lathe, ribbon, slab, GLASS, GLOW } from '../leveled-kit.mjs';
import { tone } from './modern.mjs';

export const EAVE = [[3.9, -19.7], [18.8, -9.4], [16.8, 8.7], [-11.6, 5.4], [-10, -8.6]];
const WALL = 0xd3d1c9, TRIM = 0xdddbd3, BASE = 0xa39e93, ROOF = 0x606b66, OCHRE = 0x9a8259, PANE = 0x6f7b7c;
const Y0 = .75, H = 5.1;

const inset = (ring, t) => { const n = ring.length, line = i => { const [a, c] = [ring[i], ring[(i + 1) % n]], l = Math.hypot(c[0] - a[0], c[1] - a[1]), u = [(c[0] - a[0]) / l, (c[1] - a[1]) / l]; return { p: [a[0] - u[1] * t, a[1] + u[0] * t], u }; };
  return ring.map((_, i) => { const A = line((i + n - 1) % n), B = line(i), k = A.u[0] * B.u[1] - A.u[1] * B.u[0], s = ((B.p[0] - A.p[0]) * B.u[1] - (B.p[1] - A.p[1]) * B.u[0]) / k; return [A.p[0] + A.u[0] * s, A.p[1] + A.u[1] * s]; }); };
export const RING = inset(EAVE, .55);

/** One bay of wall with a round headed opening, trim and sash bars. */
function archBay({ b, d }, e, s0, s1, { w = 1.25, y0 = 1.75, spring = 3.75, top = H, lit = false, door = false, n = 6, bow = .28 }) {
  const m = (s0 + s1) / 2, r = w / 2, o = -.2, arc = Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (1 - i / n); return [m + Math.cos(a) * r, spring + Math.sin(a) * r * bow, m + Math.cos(a) * (r + .15), spring + .06 + Math.sin(a) * (r * bow + .1)]; });
  e.quad(b, s0, m - r, Y0, top, 0, WALL); e.quad(b, m + r, s1, Y0, top, 0, WALL); if (!door) e.quad(b, m - r, m + r, Y0, y0, 0, WALL);
  const nor = e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k]), g = lit ? GLOW : GLASS, c = lit ? 0x66726f : PANE;
  if (!door) e.quad(b, m - r, m + r, y0, spring, o, c, g);
  for (let i = 0; i < n; i++) { const [p, q] = [arc[i], arc[i + 1]];
    b.pushQuad(0, e.p(p[0], p[1]), e.p(p[0], top), e.p(q[0], top), e.p(q[0], q[1]), WALL, nor);
    b.pushTri(g, e.p(m, spring, o), e.p(p[0], p[1], o), e.p(q[0], q[1], o), c, nor);
    b.pushQuad(0, e.p(p[0], p[1], .07), e.p(p[2], p[3], .07), e.p(q[2], q[3], .07), e.p(q[0], q[1], .07), TRIM, nor);
    d.pushQuad(0, e.p(p[0], p[1], .07), e.p(p[0], p[1], o), e.p(q[0], q[1], o), e.p(q[0], q[1], .07), tone(TRIM, .88)); }
  if (!door) { e.bar(b, m - r - .22, m + r + .22, y0 - .14, y0, o, .16, TRIM); for (const s of [-1, 1]) e.quad(b, m + s * (r + .085) - .085, m + s * (r + .085) + .085, y0, spring, .07, TRIM); }
  for (const [s, k] of [[m - r, 1], [m + r, -1]]) (door ? b : d).pushQuad(0, e.p(s, door ? Y0 : y0, .07), e.p(s, spring, .07), e.p(s, spring, o), e.p(s, door ? Y0 : y0, o), tone(TRIM, .86), [e.dx * k, 0, e.dz * k]);
  if (door) return;
  e.quad(b, m - .035, m + .035, y0, spring + r * bow, o + .03, TRIM); e.quad(b, m - r, m + r, spring - .05, spring + .05, o + .04, TRIM);
  for (const s of [-1, 1]) e.quad(d, m + s * (r - .035) - .035, m + s * (r - .035) + .035, y0, spring, o + .03, TRIM);
  for (const y of [y0 + .04, y0 + (spring - y0) / 3, y0 + (spring - y0) * 2 / 3]) e.quad(d, m - r, m + r, y - .025, y + .025, o + .035, TRIM);
}

/** Wooden cornice in ochre under the eaves with blocks up close. */
const cornice = ({ b, d }, e, s0, s1, y) => { e.bar(b, s0, s1, y - .42, y - .3, 0, .1, OCHRE); e.bar(b, s0, s1, y - .12, y + .1, 0, .5, OCHRE); e.bar(b, s0, s1, y - .3, y - .12, 0, .22, tone(OCHRE, .82)); for (let s = s0 + .3; s < s1; s += .6) e.bar(d, s - .06, s + .06, y - .24, y - .12, .2, .42, tone(OCHRE, .9)); };
/** Block joints of the plaster, up close. */
const joints = ({ d }, e, s0, s1, y0, y1, o = .012) => { for (let y = y0; y < y1; y += .52) e.quad(d, s0, s1, y - .012, y + .012, o, tone(WALL, .84)); };

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .8, metal: 0 }, emissive: [1, .84, .56], seed: 9 }), { b, d } = L;
  const E = RING.map((p, i) => edge(p, RING[(i + 1) % 5], 1));
  // Entrance block at the point of the wedge, square to the rotary.
  const bx = 3.9, bw = 2.75, zf = -20.6, zb = -14.5, BH = 5.9;
  const box = [edge([bx + bw, zf], [bx - bw, zf], -1), edge([bx + bw, zb], [bx + bw, zf], -1), edge([bx - bw, zf], [bx - bw, zb], -1)];
  E.forEach((e, i) => {
    e.quad(b, -.12, e.len + .12, -2.2, Y0 - .1, .12, BASE); b.pushQuad(0, e.p(-.12, Y0 - .1, .12), e.p(-.05, Y0, .02), e.p(e.len + .05, Y0, .02), e.p(e.len + .12, Y0 - .1, .12), tone(BASE, 1.08), [0, 1, 0]);
    cornice(L, e, -.05, e.len + .05, H + .16);
  });
  // Wings toward the two streets: tall windows, then a wider bay under a bow shaped gable at the far end.
  for (const [i, far] of [[0, 1], [4, 0]]) { const e = E[i], G = 6.6, s0 = far ? 2.2 : G, s1 = far ? e.len - G : e.len - 2.2, n = 3, w = (s1 - s0) / n;
    e.quad(b, far ? 0 : e.len - 2.2, far ? 2.2 : e.len, Y0, H, 0, WALL); for (let k = 0; k < n; k++) archBay(L, e, s0 + k * w, s0 + (k + 1) * w, { w: 1.25, spring: 4.05, lit: (k + i) % 3 === 1 }); joints(L, e, far ? 0 : s0, far ? s1 : e.len, 1.3, 1.7); joints(L, e, far ? 0 : s0, far ? s1 : e.len, 4.5, H - .3);
    const a = far ? e.len - G : 0, c = a + G, m = (a + c) / 2, o = .55, T = 7, base = 5.35, N = 14, arc = k => { const t = -1 + 2 * k / N; return [m + t * G / 2, base + (T - base) * (1 - t * t) ** .75]; };
    const nor = e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k]);
    // Front of the bay with its three part window.
    const hw = 1.75, y0 = 1.7, y1 = 4.35; e.quad(b, a, m - hw, Y0, base, o, WALL); e.quad(b, m + hw, c, Y0, base, o, WALL); e.quad(b, m - hw, m + hw, Y0, y0, o, WALL); e.quad(b, m - hw, m + hw, y1, base, o, WALL); e.quad(b, a - .1, c + .1, -2.2, Y0, o + .12, BASE);
    for (const [q, u] of [[a, -1], [c, 1]]) b.pushQuad(0, e.p(q, -2, -.3), e.p(q, base, -.3), e.p(q, base, o), e.p(q, -2, o), WALL, [e.dx * u, 0, e.dz * u]);
    for (let k = 0; k < 3; k++) { const x0 = m - hw + k * hw * 2 / 3, x1 = x0 + hw * 2 / 3, on = k === 1 && !far; e.quad(b, x0, x1, y0, y1, o - .16, on ? 0x66726f : PANE, on ? GLOW : GLASS); for (const y of [2.35, 3, 3.65]) e.quad(d, x0, x1, y - .025, y + .025, o - .13, TRIM); e.quad(b, (x0 + x1) / 2 - .025, (x0 + x1) / 2 + .025, y0, y1, o - .13, TRIM); if (k) e.bar(b, x0 - .13, x0 + .13, y0, y1, o - .16, o + .05, TRIM); }
    e.bar(b, m - hw - .25, m + hw + .25, y0 - .16, y0, o - .16, o + .16, TRIM); e.bar(b, m - hw - .2, m + hw + .2, y1, y1 + .2, o - .16, o + .1, TRIM); for (const q of [-1, 1]) e.bar(b, m + q * (hw + .1) - .1, m + q * (hw + .1) + .1, y0, y1, o, o + .07, TRIM);
    for (let k = 0; k < N; k++) { const [p, q] = [arc(k), arc(k + 1)]; b.pushQuad(0, e.p(p[0], base, o), e.p(p[0], p[1], o), e.p(q[0], q[1], o), e.p(q[0], base, o), WALL, nor); const up = [0, 1, 0]; for (const [h0, h1, oo] of [[.02, .16, .45], [-.16, .02, .22]]) { b.pushQuad(0, e.p(p[0], p[1] + h0, o + oo), e.p(p[0], p[1] + h1, o + oo), e.p(q[0], q[1] + h1, o + oo), e.p(q[0], q[1] + h0, o + oo), h1 > .1 ? OCHRE : tone(OCHRE, .8), nor); b.pushQuad(0, e.p(p[0], p[1] + h0, o), e.p(p[0], p[1] + h0, o + oo), e.p(q[0], q[1] + h0, o + oo), e.p(q[0], q[1] + h0, o), tone(OCHRE, .7), [0, -1, 0]); }
      b.pushQuad(0, e.p(p[0], p[1] + .16, o + .45), e.p(p[0], p[1] + .16, -3.8), e.p(q[0], q[1] + .16, -3.8), e.p(q[0], q[1] + .16, o + .45), tone(0x7c8882, k % 2 ? 1 : .96), up); }
    for (const q of [-1, 1]) { const x = m + q * (G / 2 - .75); e.bar(b, x - .75, x + .75, base - .12, base + .12, o, o + .42, OCHRE); for (const u of [-.45, .35]) e.bar(b, x + u, x + u + .14, base - .5, base - .12, o, o + .3, tone(OCHRE, .85)); }
    { const r = .55, y = 5.85, K = 8, c0 = k => { const t = Math.PI * k / K; return [m + Math.cos(t) * r, y + Math.sin(t) * r * .9]; }; for (let k = 0; k < K; k++) { const [p, q] = [c0(k), c0(k + 1)]; b.pushTri(GLASS, e.p(m, y, o + .03), e.p(p[0], p[1], o + .03), e.p(q[0], q[1], o + .03), PANE, nor); const f = v => [m + (v[0] - m) * 1.28, y + (v[1] - y) * 1.28], [g, h] = [f(p), f(q)]; b.pushQuad(0, e.p(p[0], p[1], o + .05), e.p(g[0], g[1], o + .05), e.p(h[0], h[1], o + .05), e.p(q[0], q[1], o + .05), TRIM, nor); } e.bar(b, m - .75, m + .75, y - .12, y, o, o + .1, TRIM); }
    joints(L, e, a, m - hw - .25, 1.3, base, o + .012); joints(L, e, m + hw + .25, c, 1.3, base, o + .012);
  }
  // Entrance block walls, corner strips, side windows.
  box.forEach((e, k) => { e.quad(b, -.1, e.len + .1, -2.2, Y0, .1, BASE); if (k) { const m = e.len * (k === 1 ? .62 : .38); archBay(L, e, m - 1, m + 1, { w: 1.05, spring: 4.05, top: BH, lit: k === 1 }); e.quad(b, 0, m - 1, Y0, BH, 0, WALL); e.quad(b, m + 1, e.len, Y0, BH, 0, WALL); } joints(L, e, 0, k ? e.len * .3 : 1.2, 1.3, BH - .4); if (!k) joints(L, e, e.len - 1.2, e.len, 1.3, BH - .4); });
  const F = box[0], m = bw, nF = [0, 0, -1], PT = 7.25;
  F.quad(b, 0, m - .85, Y0, BH, 0, WALL); F.quad(b, m + .85, 2 * bw, Y0, BH, 0, WALL); F.quad(b, m - .85, m + .85, 3.75, BH, 0, WALL);
  b.pushTri(0, F.p(0, BH, 0), F.p(m, PT, 0), F.p(2 * bw, BH, 0), WALL, nF);
  for (const s of [-1, 1]) { const q = m + s * (bw - .3); F.bar(b, q - .3, q + .3, Y0, BH - .3, 0, .12, TRIM); }
  // Door: two sage green leaves with glazed upper panels and a light above.
  F.quad(b, m - .85, m + .85, Y0, 3.75, -.35, 0x9fa894); F.quad(b, m - .78, m + .78, 3.2, 3.68, -.33, 0xb9a876, GLOW); F.bar(b, m - .85, m + .85, 3.08, 3.2, -.35, -.25, 0x8d9782);
  for (const s of [-1, 1]) { const c = m + s * .41; F.quad(b, c - .3, c + .3, 1.95, 2.98, -.33, PANE, GLASS); F.quad(d, c - .3, c + .3, .92, 1.75, -.335, 0x8a947f); for (const x of [-.1, .1]) F.quad(d, c + x - .015, c + x + .015, 1.95, 2.98, -.32, 0xa7b09c); for (const y of [2.3, 2.64]) F.quad(d, c - .3, c + .3, y - .015, y + .015, -.32, 0xa7b09c); F.quad(d, m + s * .06 - .015, m + s * .06 + .015, 1.75, 2.0, -.3, 0x4a4a45); b.pushQuad(0, F.p(m + s * .85, Y0, 0), F.p(m + s * .85, 3.75, 0), F.p(m + s * .85, 3.75, -.35), F.p(m + s * .85, Y0, -.35), tone(WALL, .88), [s, 0, 0]); }
  F.quad(d, m - .012, m + .012, Y0, 3.08, -.33, 0x5f6858); b.pushQuad(0, F.p(m - .85, 3.75, 0), F.p(m + .85, 3.75, 0), F.p(m + .85, 3.75, -.35), F.p(m - .85, 3.75, -.35), WALL, [0, -1, 0]);
  // Two swelling columns on pedestals and the curved canopy over them.
  for (const s of [-1, 1]) { const x = m + s * 1.42, c = F.p(x, 0, .52); F.bar(b, x - .42, x + .42, -1.5, 1.42, 0, .95, TRIM); b.pushQuad(0, F.p(x - .42, 1.42, 0), F.p(x - .42, 1.42, .95), F.p(x + .42, 1.42, .95), F.p(x + .42, 1.42, 0), TRIM, [0, 1, 0]);
    lathe(b, c[0], c[2], [[.38, 1.42], [.38, 1.54], [.31, 1.62], [.3, 1.9], [.33, 2.6], [.31, 3.2], [.235, 4.0], [.29, 4.06], [.25, 4.12], [.36, 4.24], [.36, 4.32]], TRIM, { sides: 12 }); F.bar(b, x - .26, x + .26, 1.42, 4.3, 0, .12, TRIM); }
  for (const s of [-1, 1]) { F.bar(b, m + s * 1.42 - .4, m + s * 1.42 + .4, 4.32, 4.62, 0, 1.0, TRIM); F.bar(b, m + s * 1.42 - .52, m + s * 1.42 + .52, 4.62, 4.76, 0, 1.14, tone(TRIM, 1.03)); } F.bar(b, m - 1.02, m + 1.02, 4.44, 4.55, 0, .3, TRIM);
  { const K = 12, A = (k, h) => { const t = -1 + 2 * k / K; return [m + t * 2.05, 4.55 + h * (1 - t * t)]; }; for (let k = 0; k < K; k++) { const [p, q] = [A(k, .72), A(k + 1, .72)]; b.pushQuad(0, F.p(p[0], 4.55, .92), F.p(p[0], p[1], .92), F.p(q[0], q[1], .92), F.p(q[0], 4.55, .92), WALL, nF); b.pushQuad(0, F.p(p[0], p[1] - .04, 1.16), F.p(p[0], p[1] + .14, 1.16), F.p(q[0], q[1] + .14, 1.16), F.p(q[0], q[1] - .04, 1.16), TRIM, nF); b.pushQuad(0, F.p(p[0], p[1] + .14, 0), F.p(p[0], p[1] + .14, 1.16), F.p(q[0], q[1] + .14, 1.16), F.p(q[0], q[1] + .14, 0), 0xa9aca6, [0, 1, 0]); b.pushQuad(0, F.p(p[0], p[1] - .04, .92), F.p(p[0], p[1] - .04, 1.16), F.p(q[0], q[1] - .04, 1.16), F.p(q[0], q[1] - .04, .92), tone(TRIM, .8), [0, -1, 0]); } }
  // Steps between low curved cheeks.
  for (let i = 0; i < 5; i++) F.bar(b, m - 1.35, m + 1.35, -1.2, Y0 - i * .15, i ? .5 + i * .33 : 0, .83 + i * .33, tone(0xa8a499, i % 2 ? .94 : 1.03)); for (const s of [-1, 1]) { const x = m + s * 1.55; F.bar(b, x - .17, x + .17, -1.2, .62, .95, 1.75, 0xb5b1a7); F.bar(b, x - .17, x + .17, -1.2, .3, 1.75, 2.35, 0xb5b1a7); }
  // Gable: ochre raking cornice, scroll brackets, round mark without a sign, plain panel.
  for (const s of [-1, 1]) { const P = (t, y, o) => F.p(m + s * (bw + .45) * (1 - t), BH - .1 + (PT + .12 - BH + .1) * t + y, o); for (const [y0, y1, o] of [[0, .24, .5], [-.2, 0, .24]]) { b.pushQuad(0, P(0, y0, o), P(0, y1, o), P(1, y1, o), P(1, y0, o), y1 > 0 ? OCHRE : tone(OCHRE, .8), nF); b.pushQuad(0, P(0, y0, 0), P(0, y0, o), P(1, y0, o), P(1, y0, 0), tone(OCHRE, .7), [0, -1, 0]); }
    const n = 4; for (let k = 0; k < n; k++) b.pushQuad(0, P(k / n, .24, .5), P((k + 1) / n, .24, .5), P((k + 1) / n, .24, -6), P(k / n, .24, -6), tone(ROOF, 1 + .04 * (k % 2)), [s * .4, 1, 0]); const e = box[s < 0 ? 1 : 2]; cornice(L, e, 0, e.len, BH + .02);
    F.bar(b, m + s * 1.75 - .14, m + s * 1.75 + .14, BH - .62, BH - .05, 0, .34, 0x8f8a7c); F.bar(b, m + s * (bw - .32) - .4, m + s * (bw - .32) + .4, BH - .3, BH - .1, 0, .4, OCHRE); }
  { const r = .36, y = 6.15, K = 12; for (let k = 0; k < K; k++) { const [p, q] = [k, k + 1].map(v => v / K * Math.PI * 2), c = (a, rr) => F.p(m + Math.cos(a) * rr, y + Math.sin(a) * rr, .05); b.pushQuad(0, c(p, r * .8), c(p, r), c(q, r), c(q, r * .8), tone(TRIM, .85), nF); b.pushTri(0, c(0, 0), c(p, r * .8), c(q, r * .8), 0xc9c6bb, nF); } }
  F.quad(b, m - .55, m + .55, 4.72, 5.05, .935, 0x8d8a7e);
  // Quiet sides: plain sash windows.
  for (const [i, n] of [[1, 6], [2, 8], [3, 4]]) { const e = E[i], w = e.len / n; let s = 0; for (let k = 0; k < n; k++) { const c = (k + .5) * w, r = .6, dr = i === 2 && k === 3, y0 = dr ? Y0 : 1.75, y1 = 4.1, on = (k + i) % 4 === 0;
    e.quad(b, s, c - r, Y0, H, 0, WALL); if (!dr) e.quad(b, c - r, c + r, Y0, y0, 0, WALL); e.quad(b, c - r, c + r, y1, H, 0, WALL); e.quad(b, c - r, c + r, y0, y1, -.15, dr ? 0x9fa894 : on ? 0x66726f : PANE, dr ? 0 : on ? GLOW : GLASS); if (!dr) { e.bar(b, c - r - .12, c + r + .12, y0 - .12, y0, -.15, .12, TRIM); e.quad(b, c - .03, c + .03, y0, y1, -.12, TRIM); for (const y of [2.5, 3.3]) e.quad(d, c - r, c + r, y - .025, y + .025, -.11, TRIM); } e.bar(b, c - r - .12, c + r + .12, y1, y1 + .14, -.15, .1, TRIM);
    s = c + r; } e.quad(b, s, e.len, Y0, H, 0, WALL); joints(L, e, 0, e.len, 4.5, H - .3); }
  // Roof: a steep lower band of dark sheets, a flatter upper band in weathered zinc and a flat middle.
  const ye = H + .26, bands = [[0, 0, ROOF], [1.9, 1.55, ROOF], [5.4, 2.35, 0x87918d]];
  for (let k = 0; k < 2; k++) { const [t0, h0] = bands[k], [t1, h1, hex] = bands[k + 1], A = inset(EAVE, t0), B = inset(EAVE, t1); for (let i = 0; i < 5; i++) { const j = (i + 1) % 5, V = (p, h) => [p[0], ye + h, p[1]], e = edge(EAVE[i], EAVE[j], 1), N = [e.dz * (h1 - h0), t1 - t0, -e.dx * (h1 - h0)]; b.pushQuad(0, V(A[i], h0), V(B[i], h1), V(B[j], h1), V(A[j], h0), tone(hex, .97 + .02 * i), N);
      const ln = Math.hypot(B[j][0] - B[i][0], B[j][1] - B[i][1]), c = Math.round(ln / (k ? 1.2 : .7)); for (let q = 0; q <= c; q++) { const mx = (P, u) => [P[i][0] + (P[j][0] - P[i][0]) * u, P[i][1] + (P[j][1] - P[i][1]) * u], p1 = mx(B, q / c), p0 = [p1[0] + e.dz * (t1 - t0), p1[1] - e.dx * (t1 - t0)]; ribbon(d, [[p0[0], ye + h0 + .03, p0[1]], [p1[0], ye + h1 + .03, p1[1]]], .06, tone(hex, .8), { across: [e.dx, .2, e.dz] }); }
      if (!k) for (const f of [.33, .66]) ribbon(d, [i, j].map(q => { const p = [0, 1].map(m2 => A[q][m2] + (B[q][m2] - A[q][m2]) * f); return [p[0], ye + 1.55 * f + .03, p[1]]; }), .05, tone(hex, .75)); ribbon(b, [V(B[i], h1 + .06), V(B[j], h1 + .06)], .16, tone(OCHRE, .7)); } }
  slab(b, inset(EAVE, 5.4), ye + 2.35, 0x8d9591);
  // Half round roof lights: broad moulded hood on a sill, louvred lunette, a knob on top.
  for (const [i, ss] of [[0, [4.6, 8.6]], [4, [9.4, 13.4]]]) { const e = edge(EAVE[i], EAVE[(i + 1) % 5], 1), nor = [e.dz, 0, -e.dx], SH = 0x9d9a8c;
    for (const s of ss) { const y = ye + .5, o = -.42, K = 10, c = (k, r, oo) => { const a = k / K * Math.PI; return e.p(s + Math.cos(a) * r, y + Math.sin(a) * r * .92, oo); };
      for (let k = 0; k < K; k++) { const a = (k + .5) / K * Math.PI, N = [e.dx * Math.cos(a), Math.sin(a), e.dz * Math.cos(a)]; b.pushQuad(0, c(k, .5, o), c(k, .8, o), c(k + 1, .8, o), c(k + 1, .5, o), SH, nor); b.pushQuad(0, c(k, .72, o + .1), c(k, .86, o + .1), c(k + 1, .86, o + .1), c(k + 1, .72, o + .1), tone(SH, 1.12), nor); b.pushQuad(0, c(k, .86, o + .1), c(k, .86, -1.75), c(k + 1, .86, -1.75), c(k + 1, .86, o + .1), tone(ROOF, .92), N); d.pushQuad(0, c(k, .5, o), c(k, .5, o - .12), c(k + 1, .5, o - .12), c(k + 1, .5, o), tone(SH, .7), N.map(v => -v)); b.pushTri(0, e.p(s, y, o - .1), c(k, .5, o - .1), c(k + 1, .5, o - .1), 0x4d5552, nor); }
      for (let k = 0; k < 4; k++) { const v = .06 + k * .11, w = .47 * Math.sqrt(Math.max(.05, 1 - (v / .46) ** 2)); e.bar(d, s - w, s + w, y + v, y + v + .05, o - .1, o - .03, tone(SH, .92)); }
      e.bar(b, s - .95, s + .95, y - .14, y + .02, o - .5, o + .16, SH); e.bar(b, s - .1, s + .1, y + .72, y + .98, o - .16, o + .16, tone(SH, 1.05)); const q = e.p(s, 0, o); lathe(d, q[0], q[2], [[.05, y + .96], [.12, y + 1.08], [.05, y + 1.2], [0, y + 1.3]], SH, { sides: 6 }); } }
  // Downpipes.
  for (const i of [1, 2, 3]) { const q = E[i].p(.3, 0, .1); addBox(b, q[0] - .05, q[0] + .05, 0, H, q[2] - .05, q[2] + .05, 0x6f6d64); }
  return L;
}
