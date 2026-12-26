// Light tiled roofs with lifted corners, built in a local frame (see frame.mjs).
import { ribbon } from '../leveled-kit.mjs';

const mix = (a, b, t) => a + (b - a) * t;

/**
 * Curved roof. eu, ev: half eave along and across; ru: half ridge; split: how far up the hip runs
 * (0 plain gable, 1 full hip); y0, y1: eave and ridge height; wu, wv: half wall for the soffit.
 */
export function tiled({ b, d }, F, { eu, ev, ru, split = .45, y0, y1, wu = eu - 1.5, wv = ev - 1.5, lift = .5, sag = .25, nu = 8, nv = 3, tile = 0x3d4046, wood = 0x6d4630, gable = 0x7a5a45, rib = .9, fineRib = .5, back = true, rafters = .75, ridge = .42, fine = 1 }) {
  const rise = t => mix(y0, y1, t * (1 - sag) + t * t * sag);
  const half = t => split <= 0 ? mix(eu, ru, t) : t < split ? mix(eu, ru, t / split) : ru;
  const at = (s, t, k) => F.p(half(t) * s, rise(t) + lift * Math.abs(s) ** 3 * (1 - t) ** 2, k * ev * (1 - t) * (1 + .03 * Math.abs(s) ** 3 * (1 - t)));
  const T = [...new Set((split > 0 ? [0, .22, split, 1] : [0, .5, 1]).filter(t => t <= 1 && t >= 0))].sort((a, c) => a - c).filter((t, i, a) => !i || t - a[i - 1] > .12);

  const tone = (i, j) => tile + ((i * 5 + j * 3) % 3 - 1) * 0x030303;
  for (const k of back ? [1, -1] : [1]) {
    for (let j = 0; j + 1 < T.length; j++) for (let i = 0; i < nu; i++) {
      const s0 = -1 + 2 * i / nu, s1 = s0 + 2 / nu, q = [at(s0, T[j], k), at(s1, T[j], k), at(s1, T[j + 1], k), at(s0, T[j + 1], k)];
      F.quad(b, q, tone(i, j), [0, 1, k * .4]);
    }
    // Round tile rows, light on top, run down the slope.
    const u = F.p(1, 0, 0), o = F.p(0, 0, 0), across = u.map((x, c) => x - o[c]);
    const row = (B, x, w, hex) => {
      const pts = [];
      for (const t of split > 0 ? T : lift || sag > .1 ? [0, .45, 1] : [0, 1]) { const h = half(t); if (Math.abs(x) <= h) pts.push([t, h]); else break; }
      if (split > 0 && Math.abs(x) > ru) pts.push([split * (eu - Math.abs(x)) / (eu - ru), Math.abs(x)]);
      if (pts.length > 1) ribbon(B, pts.map(([t, h]) => at(x / h, t, k).map((v, c) => c === 1 ? v + .075 : v)), w, hex, { across });
    };
    const n = Math.round(2 * eu / rib);
    for (let i = 0; i <= n; i++) row(b, -eu + (i * 2 * eu) / n, .13, 0x5c5f65);
    const m = fine === 2 || fine && k > 0 ? Math.round(2 * eu / fineRib) : -1;
    for (let i = 0; i <= m; i++) row(d, -eu + (i * 2 * eu) / m, .1, 0x585b61);
    // Eave edge, soffit and rafter ends.
    for (let i = 0; i < nu; i++) {
      const s0 = -1 + 2 * i / nu, s1 = s0 + 2 / nu, a = at(s0, 0, k), c = at(s1, 0, k), low = p => [p[0], p[1] - .24, p[2]];
      F.quad(b, [low(a), low(c), c, a], 0x3f4147, [0, 0, k]);
      const w = s => F.p(s * wu, y0 + .15, k * wv);
      F.quad(b, [low(a), low(c), w(s1), w(s0)], wood, [0, -1, 0]);
    }
    if (rafters && k > 0) for (let x = -eu + .3; x < eu - .2; x += rafters) {
      const a = at(x / eu, 0, k), i = F.p(x * wu / eu, y0 + .1, k * wv), dn = p => [p[0], p[1] - .28, p[2]];
      ribbon(d, [dn(a), [i[0], i[1] - .04, i[2]]], .14, 0x8a5b3f, { across });
    }
  }
  for (const k of [1, -1]) {
    if (split > 0) {
      const S = [-1, -.5, 0, .5, 1], side = (s, t) => { const c = at(k, t, 1), m = F.p(k * half(t), rise(t) + lift * Math.abs(s) ** 3 * (1 - t) ** 2, s * ev * (1 - t)); return Math.abs(s) === 1 ? at(k, t, s) : (c, m); };
      const Ts = T.filter(t => t <= split + 1e-9); if (Ts.at(-1) < split) Ts.push(split);
      for (let j = 0; j + 1 < Ts.length; j++) for (let i = 0; i < 4; i++) F.quad(b, [side(S[i], Ts[j]), side(S[i + 1], Ts[j]), side(S[i + 1], Ts[j + 1]), side(S[i], Ts[j + 1])].filter((p, z, a) => !z || p.some((v, c) => Math.abs(v - a[z - 1][c]) > 1e-6)), tone(i, j) - 0x020202, [k * .4, 1, 0]);
      for (let i = 0; i < 4; i++) { const a = side(S[i], 0), c = side(S[i + 1], 0), low = p => [p[0], p[1] - .24, p[2]]; F.quad(b, [low(a), low(c), c, a], 0x3f4147, [k, 0, 0]); F.quad(b, [low(a), low(c), F.p(k * wu, y0 + .15, S[i + 1] * wv), F.p(k * wu, y0 + .15, S[i] * wv)], wood, [0, -1, 0]); }
      const v = F.p(0, 0, 1), o = F.p(0, 0, 0);
      for (let i = 1; i < 2 * ev / rib; i++) { const z = -ev + i * rib, t = Math.min(split, 1 - Math.abs(z) / ev); if (t > .05) ribbon(b, [0, t].map(q => { const p = side(0, q); const e = F.p(k * half(q), rise(q) + lift * Math.abs(z / ev / Math.max(.01, 1 - q)) ** 3 * (1 - q) ** 2 + .06, z); return e ?? p; }), .13, 0x5c5f65, { across: v.map((x, c) => x - o[c]) }); }
    }
    if (split < 1) {
      const x = k * (split > 0 ? ru - .35 : half(split) - .3), t = split, z = ev * (1 - t);
      F.quad(b, [F.p(x, rise(t) - (split ? 0 : .1), z - .2), F.p(x, rise(t) - (split ? 0 : .1), -z + .2), F.p(x, y1 - .15, 0)], gable, [k, 0, 0]);
      for (const s of [1, -1]) F.quad(b, [F.p(k * half(t), rise(t), s * z), F.p(k * half(1), y1, 0), F.p(k * half(1), y1 - .5, 0), F.p(k * half(t), rise(t) - .45, s * z)], wood, [k, 0, 0]);
    }
    // Hip and gable ridges.
    for (const s of [1, -1]) {
      const bar = (P, w, h) => { for (let i = 0; i + 1 < P.length; i++) { const [p, q] = [P[i], P[i + 1]], up = r => [r[0], r[1] + h, r[2]]; ribbon(b, [up(p), up(q)], w, 0x5a5d63, { across: F.p(split && split < 1 && i ? 1 : .7, 0, .7 * -s * k).map((v, c) => v - F.p(0, 0, 0)[c]) }); b.pushQuad(0, p, q, up(q), up(p), 0x3e4046, F.p(0, 0, s).map((v, c) => v - F.p(0, 0, 0)[c])); b.pushQuad(0, p, q, up(q), up(p), 0x3e4046, F.p(k, 0, 0).map((v, c) => v - F.p(0, 0, 0)[c])); } };
      if (split > 0) bar([at(k, 0, s), at(k, T[1] < split ? T[1] : split / 2, s), at(k, split, s)], .3, ridge * .8);
      if (split < 1) bar([at(k, split, s), at(k, 1, s)], .3, ridge * .8);
    }
  }
  // Main ridge, higher at its ends.
  const N = 4, R = i => { const s = -1 + 2 * i / N; return [ru * s, y1 + .1 * lift + .5 * lift * s * s]; };
  for (let i = 0; i < N; i++) {
    const [x0, h0] = R(i), [x1, h1] = R(i + 1), w = .19;
    for (const z of [w, -w]) F.quad(b, [F.p(x0, y1 - .25, z), F.p(x1, y1 - .25, z), F.p(x1, h1 + ridge, z), F.p(x0, h0 + ridge, z)], 0x474a50, [0, 0, z]);
    F.quad(b, [F.p(x0, h0 + ridge, -w), F.p(x1, h1 + ridge, -w), F.p(x1, h1 + ridge, w), F.p(x0, h0 + ridge, w)], 0x606369, [0, 1, 0]);
    for (const z of [w + .02, -w - .02]) for (const f of [.3, .62]) F.quad(d, [F.p(x0, h0 + ridge * f - .02, z), F.p(x1, h1 + ridge * f - .02, z), F.p(x1, h1 + ridge * f + .02, z), F.p(x0, h0 + ridge * f + .02, z)], 0x8b8d90, [0, 0, z]);
  }
  for (const k of [1, -1]) F.box(b, k * ru - .12, k * ru + .12, y1 - .3, y1 + .6 * lift + ridge + .28, -.24, .24, 0x7d8084);
}

/** Plaster wall between posts with rails, a stone base and, where asked, a small lattice window. */
export function plaster({ b, d }, e, { y0, y1, bay = 3.7, win = () => true, base = .5, post = 0x7c4c31, wall = 0xdad7cf, glass = 0x3a3c3b, upper = true, s0 = 0, s1 = e.len }) {
  const n = Math.max(1, Math.round((s1 - s0) / bay)), w = (s1 - s0) / n, a = y0 + base, m0 = a + (y1 - a) * .3, m1 = a + (y1 - a) * .64;
  e.quad(b, s0, s1, y0, y1, 0, wall);
  if (base) e.quad(b, s0, s1, y0, a, .06, 0x9c9383);
  for (const y of upper ? [a, m0, m1] : [a, m0]) e.quad(b, s0, s1, y, y + .15, .05, post);
  e.quad(b, s0, s1, y1 - .35, y1, .06, post);
  for (let k = 0; k <= n; k++) { const s = s0 + k * w; e.bar(b, Math.max(s0, s - .17), Math.min(s1, s + .17), y0, y1, 0, .16, post); }
  for (let k = 0; k < n; k++) if (win(k)) {
    const c = s0 + (k + .5) * w, h = Math.min(.75, w * .2);
    e.quad(b, c - h, c + h, m0 + .1, m1 + .06, .08, post); e.quad(b, c - h + .1, c + h - .1, m0 + .2, m1 - .04, .1, glass);
    for (let x = c - h + .3; x < c + h - .15; x += .3) e.quad(d, x - .015, x + .015, m0 + .2, m1 - .04, .12, 0x8a6246);
  }
}
