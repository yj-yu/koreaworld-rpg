// National ocean science museum in Jukbyeon, Uljin. Published: opened 31 July 2020, three storeys above ground,
// 12,345 m2 of floor on a 111,000 m2 site, 393 m sea walk to an undersea viewing tower
// (https://www.kbmaeil.com/852636). Bent plan with a point to the north and one to the west, its bearing and the
// 18.5 m top (itself an estimate there): OpenStreetMap footprint (ODbL).
// Estimated: white bands and their wave, glass, roof slope, court entrance, terrace. Roof colours, the south
// terrace and the parapet that sweeps on to the hill: aerial imagery (viewed only).
// The sea walk and viewing tower stand off the shore outside this model.
import { createLeveled, walls, edge, addBox, addPolyFrustum, slab, ribbon, ringArea, GLASS, GLOW } from '../leveled-kit.mjs';
import { rail, lampBox } from './common.mjs';

const W = 0xd8d7d2, W2 = 0xc6c7c4, SH = 0xa9adad, G = 0x48626f, F = 0x9aa5a9, CON = 0xa09d95, ROOF = 0x6e787a, ST = 0x7b878c, LIT = 0x5c6d72;
export const PLAN = [[-14.8, -64.2], [-61, 0], [-11.4, -4.9], [3, -2.2], [11.5, 10.2], [14.7, 67.2], [23, 70.5], [43.1, 37.6], [32.6, 21.6], [36, 17.8], [11.4, -16], [-1.4, -63.7], [-7.5, -67.5]];
const HT = [17, 10.4, 14, 14.4, 15.2, 18.5, 18.5, 16.5, 15.6, 15.4, 15, 17.2, 17.4], RAD = [2, 1.6, 9, 9, 9, 3, 3, 4, 2, 2, 12, 2, 2];
const { sin, cos, PI } = Math;
const roofY = (x, z) => { let s = 0, w = 0; PLAN.forEach(([a, q], i) => { const k = 1 / (.5 + (x - a) ** 2 + (z - q) ** 2) ** 1.1; s += k * HT[i]; w += k; }); return s / w; };
/** Ring with rounded corners. */
function round(P) {
  const out = [];
  P.forEach((p, i) => {
    const a = P[(i - 1 + P.length) % P.length], c = P[(i + 1) % P.length], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lc = Math.hypot(c[0] - p[0], c[1] - p[1]);
    const r = Math.min(RAD[i], la * .45, lc * .45), p0 = [0, 1].map(k => p[k] + (a[k] - p[k]) * r / la), p2 = [0, 1].map(k => p[k] + (c[k] - p[k]) * r / lc), n = RAD[i] > 5 ? 4 : 2;
    for (let j = 0; j <= n; j++) { const t = j / n; out.push([0, 1].map(k => (1 - t) ** 2 * p0[k] + 2 * t * (1 - t) * p[k] + t * t * p2[k])); }
  });
  return out;
}
export const RING = round(PLAN);

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .6, metal: .05 }, emissive: [1, .9, .7], seed: 8 }), { b, d } = L;
  // Long straight runs are cut so the wavy bands bend smoothly.
  const R = []; RING.forEach((p, i) => { const q = RING[(i + 1) % RING.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 5.5)); for (let k = 0; k < n; k++) R.push([0, 1].map(m => p[m] + (q[m] - p[m]) * k / n)); });
  const N = R.length, out = ringArea(R) > 0 ? 1 : -1, S = [0]; R.forEach((p, i) => { const q = R[(i + 1) % N]; S.push(S[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); });
  const T = S[N], turns = 7, wave = (s, ph, a) => a * sin(s / T * turns * 2 * PI + ph), HY = R.map(([x, z]) => roofY(x, z)); HY.push(HY[0]);
  // Mitred outward normal at each corner, so offset bands meet.
  const NV = R.map((p, i) => { const a = R[(i - 1 + N) % N], c = R[(i + 1) % N], u = (q, r) => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]); return [-(-(r[1] - q[1])) / l * out, -(r[0] - q[0]) / l * out]; }; const m = u(a, p), n = u(p, c), s = [m[0] + n[0], m[1] + n[1]], k = 2 / Math.max(.8, s[0] ** 2 + s[1] ** 2); return [s[0] * k, s[1] * k]; });
  const pt = (i, y, o) => { const j = i % N; return [R[j][0] + NV[j][0] * o, y, R[j][1] + NV[j][1] * o]; };
  const strip = (to, i, lo, hi, o, hex, k = 0) => { if (hi(i) - lo(i) < .02 && hi(i + 1) - lo(i + 1) < .02) return; const n = [(NV[i][0] + NV[(i + 1) % N][0]), 0, (NV[i][1] + NV[(i + 1) % N][1])]; to.pushQuad(k, pt(i, lo(i), o), pt(i, Math.max(lo(i), hi(i)), o), pt(i + 1, Math.max(lo(i + 1), hi(i + 1)), o), pt(i + 1, lo(i + 1), o), hex, n); };
  const shelf = (i, f, o0, o1, hex, up) => b.pushQuad(0, pt(i, f(i), o0), pt(i, f(i), o1), pt(i + 1, f(i + 1), o1), pt(i + 1, f(i + 1), o0), hex, [0, up, 0]);
  const top = i => HY[i], cap = v => i => Math.min(v(i), HY[i] - 1);
  // Lower and upper edge of the three white bands.
  const b1 = [i => 4.1 + wave(S[i], 0, .45), cap(i => 6 + wave(S[i], 1.2, .4))], b2 = [cap(i => 8.7 + wave(S[i], 2.2, .5)), cap(i => 10.5 + wave(S[i], .6, .4))], b3 = [i => Math.max(Math.min(13.2 + wave(S[i], 3.4, .7), HY[i] - 2.4), b2[1](i)), top];
  const flat = y => () => y;
  for (let i = 0; i < N; i++) {
    strip(b, i, flat(-9), flat(.35), .15, CON); strip(b, i, flat(.35), b1[0], -1.3, G, GLASS); shelf(i, flat(.35), -1.3, .15, 0xb3b0a8, 1);
    strip(b, i, ...b1, .45, W); shelf(i, b1[0], -1.3, .45, W2, -1); shelf(i, b1[1], -.35, .45, W2, 1);
    strip(b, i, b1[1], b2[0], -.35, G, GLASS);
    strip(b, i, ...b2, .15, W); shelf(i, b2[0], -.35, .15, W2, -1); shelf(i, b2[1], -.35, .15, W2, 1);
    strip(b, i, b2[1], b3[0], -.35, G, GLASS);
    strip(b, i, ...b3, .6, W); shelf(i, b3[0], -.35, .6, W2, -1); shelf(i, top, -.5, .6, 0xe0dfda, 1); strip(b, i, i => HY[i] - .9, top, -.5, W2);
    // Panel joints, mullions and a few lit rooms.
    const v = (to, lo, hi, o, w, hex) => ribbon(to, [pt(i, lo(i), o), pt(i, hi(i), o)], w, hex, { across: [NV[i][1], 0, -NV[i][0]].map((q, k, a) => q / Math.hypot(...a)) });
    v(b, flat(.35), b1[0], -1.24, .12, F); v(b, b1[1], b2[0], -.3, .12, F); if (b3[0](i) - b2[1](i) > .3) v(b, b2[1], b3[0], -.3, .12, F);
    v(d, ...b1, .47, .035, SH); v(d, ...b2, .17, .035, SH); v(d, ...b3, .62, .035, SH);
    const mid = (f, t) => (f(i) + (f(i + 1) - f(i)) * t), len = S[i + 1] - S[i], m = Math.round(len / 1.4), ax = [NV[i][1], 0, -NV[i][0]].map((q, k, a) => q / Math.hypot(...a));
    const lp = (t, y, o) => { const p = pt(i, y, o), q = pt(i + 1, y, o); return p.map((c, k) => c + (q[k] - c) * t); };
    for (let k = 1; k < m; k++) { const t = k / m; for (const [lo, hi, o] of [[flat(.35), b1[0], -1.25], [b1[1], b2[0], -.31], [b2[1], b3[0], -.31]]) if (mid(hi, t) - mid(lo, t) > .3) ribbon(d, [lp(t, mid(lo, t), o), lp(t, mid(hi, t), o)], .07, F, { across: ax }); }
    strip(d, i, i => b3[0](i) + (HY[i] - b3[0](i)) * .5 - .02, i => b3[0](i) + (HY[i] - b3[0](i)) * .5 + .02, .62, SH);
    if (i % 5 === 1 && len > 3) strip(b, i, i => b1[1](i) + .2, i => b2[0](i) - .2, -.32, LIT, GLOW);
    if (i % 4 === 2 && len > 3) strip(b, i, flat(.7), flat(3.3), -1.27, LIT, GLOW);
    if (len > 3 && i % 2 === 0) { const p = lp(.5, 0, -.3); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: .35, y1: 4.9, r0: .3, r1: .3, sides: 8, hex: W2, capTop: false }); }
  }
  // Plain grey roof sunk behind the parapet; the south wing is a lower sand coloured terrace.
  const inner = R.map((p, i) => [p[0] - NV[i][0] * .5, p[1] - NV[i][1] * .5]), CUT = 21.6;
  const clip = keep => inner.flatMap((p, i) => { const q = inner[(i + 1) % N], a = keep(p[1]), c = keep(q[1]), t = (CUT - p[1]) / (q[1] - p[1] || 1); return [...(a ? [p] : []), ...(a !== c ? [[p[0] + (q[0] - p[0]) * t, CUT]] : [])]; });
  const roofAt = ([x, z]) => { let k = 0, m = 1e9; inner.forEach((p, j) => { const q = Math.hypot(p[0] - x, p[1] - z); if (q < m) { m = q; k = j; } }); return HY[k]; };
  for (const [part, drop, hex] of [[clip(z => z < CUT), .9, ROOF], [clip(z => z >= CUT), 1.7, 0xb7a88e]]) {
    const from = b.buckets[0].pos.length; slab(b, part, 0, hex);
    const pos = b.buckets[0].pos; for (let i = from; i < pos.length; i += 3) pos[i + 1] = roofAt([pos[i], pos[i + 2]]) - drop;
  }
  { const c = clip(z => z < CUT).filter(p => p[1] === CUT).sort((p, q) => p[0] - q[0]), e = edge(c[0], c[1], 1), y = Math.min(...c.map(roofAt)); for (const o of [-.2, .2]) e.quad(b, 0, e.len, y - 2.4, y + .1, o, W2); b.pushQuad(0, e.p(0, y + .1, -.2), e.p(e.len, y + .1, -.2), e.p(e.len, y + .1, .2), e.p(0, y + .1, .2), W, [0, 1, 0]); }
  // Terrace joints on the south wing, close up.
  for (let z = CUT + 4; z < 62; z += 4) { const c = [...inner.keys()].flatMap(i => { const p = inner[i], q = inner[(i + 1) % N]; return (p[1] < z) !== (q[1] < z) ? [p[0] + (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1])] : []; }).sort((p, q) => p - q); if (c.length > 1) ribbon(d, [[c[0], roofAt([c[0], z]) - 1.68, z], [c.at(-1), roofAt([c.at(-1), z]) - 1.68, z]], .06, 0x968970, { across: [0, 0, 1] }); }
  // The white east parapet sweeps on south east and runs out on the hill, with a terrace beside it.
  { const sweep = [[34, 18.6, 15.4], [40, 25, 14.2], [47, 31, 13.1], [55, 36.6, 12.3], [64, 41.4, 11.9], [74, 45.6, 11.8], [84, 49, 11.9]];
    for (let i = 0; i + 1 < sweep.length; i++) { const [x, z, y] = sweep[i], [u, v, w] = sweep[i + 1], l = Math.hypot(u - x, v - z), n = [-(v - z) / l * .45, (u - x) / l * .45], c = (s, t, k) => [s[0] + n[0] * k, s[2] + t, s[1] + n[1] * k], A = [x, z, y], B = [u, v, w];
      for (const k of [-1, 1]) b.pushQuad(0, c(A, -6.5, k), c(A, 0, k), c(B, 0, k), c(B, -6.5, k), W, [n[0] * k, 0, n[1] * k]);
      b.pushQuad(0, c(A, 0, -1), c(B, 0, -1), c(B, 0, 1), c(A, 0, 1), 0xe0dfda, [0, 1, 0]);
      for (const t of [1.6, 3.2]) d.pushQuad(0, ...[[A, -t], [A, -t + .04], [B, -t + .04], [B, -t]].map(([q, h]) => c(q, h, 1.02)), SH, [n[0], 0, n[1]]); }
    const ring = [[36.6, 17.4], [41, 12.4], [52, 22.6], [62, 32.4], [67.4, 38.2], [61, 39.4], [55, 36], [47, 30.4], [40, 24.4]], y = 10.4; slab(b, ring, y, 0xb9a48b); walls(ring, (e, i) => { e.quad(b, 0, e.len, -2, y, 0, CON); if (i > 0 && i < 5) { e.bar(b, 0, e.len, y - .2, y + .9, -.3, .06, W); } }); }
  // Court entrance on the west side of the bend: canopy, steps and glass doors.
  { const e = edge([-34, -2.6], [-11.4, -4.9], -1), P = (s, y, o) => e.p(s, y, o), k = P(0, 0, 1)[2] > P(0, 0, 0)[2] ? 1 : -1, s0 = 9, s1 = 21;
    const q = (s, y, o) => P(s, y, o * k), box = (a, c, y0, y1, o0, o1, hex, bk = 0) => { const v = y => [q(a, y, o0), q(c, y, o0), q(c, y, o1), q(a, y, o1)], lo = v(y0), hi = v(y1); b.pushQuad(bk, ...hi, hex, [0, 1, 0]); b.pushQuad(bk, ...lo, hex, [0, -1, 0]); for (let i = 0; i < 4; i++) b.pushQuad(bk, lo[i], hi[i], hi[(i + 1) % 4], lo[(i + 1) % 4], hex, lo[i].map((n, m) => (n + lo[(i + 1) % 4][m]) / 2 - (lo[0][m] + lo[2][m]) / 2)); };
    box(s0 - 1, s1 + 1, 4.05, 4.5, -.5, 6.4, W); for (const s of [s0, s1]) box(s - .2, s + .2, -2, 4.1, 5.5, 5.9, W2);
    for (let i = 0; i < 6; i++) box(s0 - 2, s1 + 2, -4, .35 - i * .17, 0, 5 + i * .42, i % 2 ? 0xb5b2a9 : 0xaaa79e);
    b.pushQuad(GLOW, q(s0, .4, -1.15), q(s0, 3.4, -1.15), q(s1, 3.4, -1.15), q(s1, .4, -1.15), LIT); for (let i = 0; i <= 8; i++) { const s = s0 + (s1 - s0) * i / 8; ribbon(b, [q(s, .4, -1.1), q(s, 3.6, -1.1)], .12, F, { across: [e.dx, 0, e.dz] }); }
    for (const s of [11.5, 15, 18.5]) lampBox(b, ...q(s, 4, 3), .18, 0xd8d2c0);
    // Blank sign on the band above the canopy.
    b.pushQuad(0, q(s0 + 1, 4.95, .95), q(s0 + 1, 5.6, .95), q(s1 - 1, 5.6, .95), q(s1 - 1, 4.95, .95), 0x49667a, q(0, 0, 1).map((n, m) => n - q(0, 0, 0)[m]));
  }
  // Sea terrace along the east front with a rail.
  { const p = [[-.2, -63], [12.6, -16.4], [36.6, 17.2]], o = [[6.5, -62], [16.5, -20.5], [41, 14]], ring = [...p, ...[...o].reverse()], y = .3;
    slab(b, ring, y, 0xb9a48b); walls(ring, e => e.quad(b, 0, e.len, -9, y, 0, CON));
    rail(L, [p[0], ...o, p[2]].map(([x, z]) => [x, y, z]), { gap: 2.4, hex: ST });
    for (let i = 0; i < 2; i++) for (let t = .06; t < 1; t += .06) { const f = (u, v) => [u[0] + (v[0] - u[0]) * t, y + .012, u[1] + (v[1] - u[1]) * t]; ribbon(d, [f(p[i], p[i + 1]), f(o[i], o[i + 1])], .06, 0x8d7a64, { across: [0, 0, 1] }); }
  }
  return L;
}
