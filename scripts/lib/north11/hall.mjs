// Light Korean timber halls: tiled or thatched roof with lifted corners, bays of doors, windows and
// plaster, painted brackets and a stone podium. The standard version keeps shape and colours; tile
// rows, rafters, lattices and joints belong to the detail that is dropped with distance.
import { ribbon } from '../leveled-kit.mjs';

const mix = (a, b, t) => a + (b - a) * t;
const shade = (hex, k) => [16, 8, 0].reduce((s, n) => s + (Math.max(0, Math.min(255, Math.round((hex >> n & 255) * k))) << n), 0);

/**
 * U, V: half eaves along and across; ru: half ridge; split: share of the slope that is hipped (0 gable,
 * 1 full hip); y0, y1: eave and ridge height; wu, wv, wy: wall line and height the soffit runs back to.
 */
export function roof({ b, d }, F, { U, V, ru = U - .1, split = 0, y0, y1, wu = U - 1, wv = V - 1, wy = y0 + .15, lift = .4, sag = .25, tile = 0x42454b, rim = 0x33363b, under = 0x6b4a33, gable = 0xa98f72, rows = null, rafters = .7, rafter = 0x8a5f42, cap = .2, thatch = false, fine = 1, S = fine ? [-1, -.6, .6, 1] : [-1, 0, 1], T = null, fascia = .2, backRows = fine > 0, hidden = false, Vb = V, wvb = Vb === V ? wv : Vb - .3, crest = null, rowTone = 1.42 }) {
  rows ??= [1.35, .9, .6][fine];
  const rise = t => mix(y0, y1, t * (1 - sag) + t * t * sag);
  const half = t => split <= 0 ? mix(U, ru, t) : t < split ? mix(U, ru, t / split) : ru;
  const up = (s, t) => lift * Math.abs(s) ** 3 * (1 - t) ** 2;
  // Vb: a shorter slope behind, where a flat roof cuts it off. crest: own colour of the ridges.
  const D = s => s < 0 ? Vb : V, wall = s => s < 0 ? wvb : wv, cc = k => crest ? shade(crest, .62 + k * .25) : shade(tile, k);
  const at = (s, t, k) => F.p(half(t) * s, rise(t) + up(s, t), k * D(k) * (1 - t));
  const side = (w, t, k) => F.p(k * half(t), rise(t) + up(w, t), w * D(w) * (1 - t));
  T ??= split > 0 && split < 1 ? [0, split, 1] : split >= 1 ? [0, .5, 1] : [0, .45, 1];
  const Ts = split > 0 ? T.filter(t => t <= split) : [], W = fine > 1 ? [-1, -.6, .6, 1] : [-1, 0, 1];
  const lerp = (p, q, t) => p.map((x, i) => mix(x, q[i], t)), low = (p, h) => [p[0], p[1] - h, p[2]];
  const cell = (A, v) => { let i = 0; while (i < A.length - 2 && v > A[i + 1]) i++; return [i, (v - A[i]) / (A[i + 1] - A[i])]; };
  // Point on the drawn facets, not on the smooth curve, so rows never sink in.
  const on = (fn, A, s, t, k) => { const [j, g] = cell(T, t), [i, f] = cell(A, s), h = q => lerp(fn(A[i], T[q], k), fn(A[i + 1], T[q], k), f); return lerp(h(j), h(j + 1), g); };
  const quad = (B, pts, hex, out) => F.quad(B, pts.filter((p, i, a) => !i || p.some((x, c) => Math.abs(x - a[i - 1][c]) > 1e-5)), hex, out);
  const o = F.p(0, 0, 0), dir = (x, z) => F.p(x, 0, z).map((v, i) => i === 1 ? 0 : v - o[i]);

  const slope = (fn, A, TT, k, out, long, foot) => {
    for (let i = 0; i + 1 < A.length; i++) {
      for (let j = 0; j + 1 < TT.length; j++) quad(b, [fn(A[i], TT[j], k), fn(A[i + 1], TT[j], k), fn(A[i + 1], TT[j + 1], k), fn(A[i], TT[j + 1], k)], shade(tile, 1 + ((i * 2 + j) % 3 - 1) * .035 + (long ? 0 : -.05)), [out[0], 1, out[2]]);
      const p = fn(A[i], 0, k), q = fn(A[i + 1], 0, k);
      if (hidden && long && k < 0) continue;
      quad(b, [low(p, fascia), low(q, fascia), q, p], rim, out);
      quad(b, [low(p, fascia), low(q, fascia), foot(A[i + 1]), foot(A[i])], under, [0, -1, 0]);
    }
    const L0 = long ? U : V;
    if (rows && (backRows || k > 0)) for (let n = Math.round(2 * L0 / rows), i = 0; i <= n; i++) {
      const x = -L0 + .06 + i * (2 * L0 - .12) / n, a = Math.abs(x), pts = [];
      const stop = long ? (split > 0 && a > ru ? split * (U - a) / (U - ru) : 1) : Math.min(split, 1 - a / D(x));
      if (stop < .06 || !long && x < -Vb) continue;
      for (const t of [...TT.filter(t => t < stop - .02), stop]) { const s = long ? x / half(t) : t >= 1 ? 0 : x / (D(x) * (1 - t)); pts.push(on(fn, A, Math.max(-1, Math.min(1, s)), Math.min(t, .9999), k).map((v, c) => c === 1 ? v + (thatch ? .03 : .06) : v)); }
      ribbon(d, pts, rows * (thatch ? .3 : .36), shade(tile, thatch ? (i % 2 ? .9 : 1.08) : rowTone), { across: long ? dir(1, 0) : dir(0, 1) });
    }
    if (rafters && (fine > 1 || fine && long && k > 0)) for (let x = -L0 + .35; x < L0 - .2; x += fine > 1 ? rafters : 1) {
      const p = low(on(fn, A, x / L0, 0, k), fascia + .05), w = low(foot(x / L0), .05);
      ribbon(d, [p, w], .13, rafter, { across: long ? dir(1, 0) : dir(0, 1) });
    }
  };
  for (const k of [1, -1]) {
    slope(at, S, T, k, [0, 0, k], true, s => F.p(s * wu, wy, k * wall(k)));
    if (split > 0) slope(side, W, split >= 1 ? T : Ts, k, [k, 0, 0], false, s => F.p(k * wu, wy, s * wall(s)));
    if (split < 1) {
      const x = k * (half(split) - (split ? .3 : .25)), z = V * (1 - split), n = [k, 0, 0];
      if (split) quad(b, [F.p(x, rise(split) - .05, -Vb * (1 - split)), F.p(x, rise(split) - .05, z), F.p(x, y1, 0)], gable, n);
      // Verge boards and the soffit of the overhang follow the hanging curve of the slope.
      else { const g = (X, t, y) => F.p(k * X, rise(t) - y, 0), t = T[1], c = (X, s) => F.p(k * X, rise(t) - .3, s * V * (1 - t)); quad(b, [F.p(k * wu, wy, -wv), F.p(k * wu, wy, wv), c(wu, 1), c(wu, -1)], gable, n); quad(b, [c(wu, 1), c(wu, -1), g(wu, 1, .3)], gable, n);
        for (const s of [1, -1]) { quad(b, [low(side(s, 0, k), fascia), c(U, s), c(wu, s), F.p(k * wu, wy, s * wv)], under, [0, -1, 0]); quad(b, [c(U, s), g(U, 1, .3), g(wu, 1, .3), c(wu, s)], under, [0, -1, 0]); } }
      for (const s of [1, -1]) for (let j = Math.max(0, T.indexOf(split)); j + 1 < T.length; j++) quad(b, [side(s, T[j], k), side(s, T[j + 1], k), low(side(s, T[j + 1], k), .36), low(side(s, T[j], k), .36)], under, n);
    }
  }
  // Capped ridges: two leaning faces each.
  const bar = (P, w, h, sink = .04) => { for (let i = 0; i + 1 < P.length; i++) { const p = P[i], q = P[i + 1], l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, n = [-(q[2] - p[2]) / l, 0, (q[0] - p[0]) / l];
    for (const s of [w, -w]) { const m = r => [r[0] + n[0] * s, r[1] - sink, r[2] + n[2] * s], t = r => [r[0] + n[0] * s * .4, r[1] + h, r[2] + n[2] * s * .4], y = (n[0] * s) * dir(1, 0)[0] + (n[2] * s) * dir(1, 0)[2], z = (n[0] * s) * dir(0, 1)[0] + (n[2] * s) * dir(0, 1)[2]; F.quad(b, [m(p), m(q), t(q), t(p)], cc(1.18), [y, .3 * w, z]); if (s > 0 && h > .3) F.quad(b, [t(p), t(q), ...[q, p].map(r => [r[0] - n[0] * s * .4, r[1] + h, r[2] - n[2] * s * .4])], cc(1.5), [0, 1, 0]); } } };
  if (thatch) { bar([F.p(-ru, y1, 0), F.p(ru, y1, 0)], .3, .08); return { at, side }; }
  const e = F.p(ru, y1, 0), R = (fine > 1 ? [-1, -.5, .5, 1] : [-1, 0, 1]).map(s => F.p(ru * s, y1 + lift * .45 * s * s, 0));
  bar(R, cap * .8, cap * 2, .06 + lift * .45);
  for (const k of [1, -1]) {
    const c = F.p(k * ru, y1 + lift * .45, 0), n = dir(k, 0), m = dir(0, 1), q = (x, y, z) => c.map((v, i) => v + n[i] * x + m[i] * z + (i === 1 ? y : 0));
    for (const z of [cap, -cap]) quad(fine ? b : d, [q(-.35, -.1, z), q(.12, -.1, z), q(.22, cap * 2.7, z), q(-.1, cap * 2.2, z)], cc(1.75), [0, 0, z]);
    quad(b, [q(.12, -.3, cap), q(.12, -.3, -cap), q(.22, cap * 2.7, -cap), q(.22, cap * 2.7, cap)], cc(1.6), [k, 0, 0]);
    for (const s of [1, -1]) {
      if (split > 0) bar((fine > 1 ? [0, split * .5, split] : [0, split]).map(t => on(at, S, k, t, s)), cap * .7, cap * 1.3);
      if (split < 1) bar([split, 1].map(t => at(k, t, s)), cap * .7, cap * 1.3);
    }
  }
  return { at, side };
}

/**
 * One wall of n bays, `codes` one letter a bay seen from outside, left to right:
 * d lattice doors, g painted lattice doors, w plaster with a window, p plaster, b boards, o open dark
 * porch, x nothing.
 */
export function bays({ b, d }, e, codes, y0, y1, { post = 0x5f4433, wall = 0xcdc7b8, door = 0x8a6647, paper = 0xc9bfa6, lattice = 0x5a4030, board = 0x7d5f45, dark = 0x2b2622, beam = post, sill = .35, base = 0x9a9284, pw = .16, w2 = .9, green = 0x4f8f78, gframe = 0x3f6f5e, leaves = 0, fine = 1 } = {}) {
  const n = codes.length, w = e.len / n, top = y1 - .32;
  e.quad(b, 0, e.len, top, y1, .07, beam);
  if (/^x+$/.test(codes)) return;
  // Plain neighbours share one sheet of plaster.
  for (let k = 0, j; k < n; k = j + 1) { j = k; if (!'pw'.includes(codes[k])) continue; while (j + 1 < n && 'pw'.includes(codes[j + 1])) j++; const s0 = k * w, s1 = (j + 1) * w, r = mix(y0, top, .38); e.quad(b, s0, s1, y0, top, 0, wall); e.quad(b, s0, s1, r - .07, r + .07, .05, post); if (fine) e.quad(d, s0, s1, top - .5, top - .38, .05, post); if (fine) e.quad(d, s0, s1, y0, y0 + sill, .04, base); }
  for (let k = 0; k <= n; k++) if (!(codes[k] === 'x' && codes[k - 1] === 'x')) e.quad(b, Math.max(-pw * .5, k * w - pw), Math.min(e.len + pw * .5, k * w + pw), y0, top, .09, post);
  for (let k = 0; k < n; k++) {
    const c = codes[k], s0 = k * w + pw, s1 = (k + 1) * w - pw, m = (s0 + s1) / 2, tone = 1 + ((k * 7) % 3 - 1) * .03;
    if (c === 'x') continue;
    if (c === 'o') { e.quad(b, s0, s1, y0, top, 0, dark); e.quad(b, s0, s1, y0, y0 + sill, .02, board); continue; }
    if (c === 'b') { e.quad(b, s0, s1, y0, top, 0, shade(board, tone)); for (let s = s0 + .35; s < s1 - .1; s += fine > 1 ? .38 : .75) e.quad(d, s, s + .03, y0, top, .02, shade(board, .62)); e.quad(d, s0, s1, mix(y0, top, .5) - .07, mix(y0, top, .5) + .07, .03, post); continue; }
    if (c === 'd' || c === 'g') {
      const lift = c === 'g' ? top : Math.min(top, y0 + 2.35), leaf = c === 'g' ? green : paper, a = y0 + .12, frame = c === 'g' ? gframe : door;
      if (lift < top) e.quad(b, s0, s1, lift, top, 0, wall);
      e.quad(b, s0, s1, y0, lift, 0, frame);
      const N = leaves || Math.max(2, Math.round((s1 - s0) / .8)), lw = (s1 - s0) / N;
      const ya = a + (lift - a) * .26, yb = lift - .12, bar = c === 'g' ? 0x9fc4ad : lattice;
      if (fine < 2) { e.quad(b, s0 + .07, s1 - .07, ya, yb, .02, leaf); for (let i = 1; i < N; i++) e.quad(d, s0 + i * lw - .07, s0 + i * lw + .07, a, yb, .04, frame); }
      for (let i = 0; i < N; i++) {
        const p = s0 + i * lw + .07, q = p + lw - .14; if (fine > 1) e.quad(b, p, q, ya, yb, .02, leaf);
        const nx = fine > 1 ? 3 : fine ? 3 : 0; for (let x = 1; x < nx; x++) e.quad(d, mix(p, q, x / nx) - .014, mix(p, q, x / nx) + .014, ya, yb, .035, bar);
        if (fine > 1) for (let y = 1; y < 5; y++) { const h = mix(ya, yb, y / 5); e.quad(d, p, q, h - .013, h + .013, .035, bar); }
      }
      if (fine < 2) for (let y = 1; y < 3; y++) { const h = mix(ya, yb, y / 3); e.quad(d, s0, s1, h - .016, h + .016, .035, bar); }
      continue;
    }
    const r = mix(y0, top, .38);
    if (c === 'w') { const h = Math.min(w2 / 2, (s1 - s0) * .3), t = Math.min(top - .5, r + 1.05); e.quad(d, m - h - .08, m + h + .08, r + .05, t + .08, .07, door); e.quad(b, m - h, m + h, r + .12, t, .09, paper); if (fine) for (let i = 1; i < 3; i++) e.quad(d, mix(m - h, m + h, i / 3) - .015, mix(m - h, m + h, i / 3) + .015, r + .12, t, .1, lattice); if (fine) for (let i = 1; i < 3; i++) e.quad(d, m - h, m + h, mix(r + .12, t, i / 3) - .013, mix(r + .12, t, i / 3) + .013, .1, lattice); }
  }
}

/** Low stone base: sides with courses in the detail, and a paved rim. */
export function podium({ b, d }, F, u, v, y0, y1, hex = 0x9b9283, { inner = null, course = .45, fine = 1, rear = true } = {}) {
  F.sides(-u, u, -v, v).forEach((e, i) => {
    if (i === 2 && !rear) return;
    e.quad(b, 0, e.len, y0, y1, 0, shade(hex, .92 - (i % 2) * .05)); if (fine > 1 || !i) e.quad(d, 0, e.len, y1 - .16, y1, .04, shade(hex, 1.1)); if (fine < 2 && i || !fine) return;
    for (let y = y1 - .16 - course, r = 0; y > Math.max(y0, y1 - (fine > 1 ? 2.6 : 1.2)); y -= course, r++) { e.quad(d, 0, e.len, y - .015, y + .015, .015, shade(hex, .62)); for (let s = .5 + (r % 2) * .45; s < e.len; s += (fine > 1 ? 1.15 : 1.8) + ((r * 5 + Math.round(s)) % 3) * .2) e.quad(d, s - .012, s + .012, y, Math.min(y + course, y1 - .16), .015, shade(hex, .66)); }
  });
  const g = inner ?? [u - .9, v - .9], c = (x, z) => F.p(x, y1, z);
  for (const k of [1, -1]) { if (k > 0 || rear) F.quad(b, [c(-u, k * v), c(u, k * v), c(g[0], k * g[1]), c(-g[0], k * g[1])], shade(hex, 1.08), [0, 1, 0]); F.quad(b, [c(k * u, -v), c(k * u, v), c(k * g[0], g[1]), c(k * g[0], -g[1])], shade(hex, 1.08), [0, 1, 0]); }
}

/** Steps from y0 up to y1, centred on u, starting at the podium face v and going out. */
export function steps(b, F, u, v, w, y0, y1, hex = 0xa39b8c, tread = .32) {
  const n = Math.max(1, Math.round((y1 - y0) / .2)), h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) {
    const y = y1 - i * h, o = v + i * tread; // top tread first
    if (i) F.quad(b, [F.p(u - w, y, o - tread), F.p(u + w, y, o - tread), F.p(u + w, y, o), F.p(u - w, y, o)], shade(hex, 1.08), [0, 1, 0]);
    F.quad(b, [F.p(u - w, y - h - (i === n - 1 ? .6 : 0), o), F.p(u + w, y - h - (i === n - 1 ? .6 : 0), o), F.p(u + w, y, o), F.p(u - w, y, o)], shade(hex, .86), [0, 0, 1]);
  }
  if (n > 1) for (const s of [1, -1]) F.quad(b, [F.p(u + s * w, y0 - .6, v), F.p(u + s * w, y1, v), F.p(u + s * w, y0 + h, v + (n - 1) * tread), F.p(u + s * w, y0 - .6, v + (n - 1) * tread)], shade(hex, .9), [s, 0, 0]);
}

/** Whole hall in one call. u, v half walls; h wall height above the floor; over the eave overhang. */
export function hall(L, F, { u, v, h = 2.7, rise = 2.2, over = 1.1, overU = over, kind = 'gable', split = kind === 'gable' ? 0 : .5, front = 'pdp', back = null, left = 'p', right = left, base = .5, deep = 2, stone, colours = {}, roof: R = {}, bracket = 0, stepsAt = null, eave = null, fine = 1, rear = true }) {
  const n = front.length; back ??= 'p'.repeat(n);
  const o = bracket ? bracket * .5 : 0, U = u + overU + o, V = v + over + o, y0 = eave ?? h + bracket - .1;
  const E = F.sides(-u, u, -v, v);
  (L.solid ??= []).push([E.map(e => e.p(0, 0, 0)), h]); // walls, for the collision of the place
  [front, right, back, left].forEach((c, i) => c && bays(L, E[i], c, 0, h, { ...colours, fine }));
  if (base) podium(L, F, u + .75, v + .75, -base - deep, 0, stone, { inner: [u - .1, v - .1], fine, rear: rear && !/^x+$/.test(back) });
  if (stepsAt) for (const x of stepsAt) steps(L.b, F, x, v + .75, 1, -base, 0, stone);
  return roof(L, F, { U, V, ru: kind === 'gable' ? U : U * .64, split, y0, y1: y0 + rise, wu: u + o, wv: v + o, wy: h + bracket, fine, hidden: /^x+$/.test(back), ...R });
}

/** Tiled wall along points [[x, z, ground], ...]. */
export function tileWall({ b, d }, pts, { h = 1.5, deep = 1.2, w = .25, hex = 0xb39d7c, tile = 0x45484e, blocks = 0, joint = shade(hex, blocks ? 1.22 : .72), gap = .6 } = {}) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [p, q] = [pts[i], pts[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
    const c = (r, y, s) => [r[0] + n[0] * s, r[2] + y, r[1] + n[1] * s], Q = (B, a, x, e) => B.pushQuad(0, ...a, x, e);
    for (const s of [1, -1]) {
      Q(b, [c(p, -deep, s * w), c(q, -deep, s * w), c(q, h, s * w), c(p, h, s * w)], hex, [n[0] * s, 0, n[1] * s]);
      Q(b, [c(p, h - .06, s * (w + .2)), c(q, h - .06, s * (w + .2)), c(q, h + .3, 0), c(p, h + .3, 0)], tile, [n[0] * s * .5, .86, n[1] * s * .5]);
      const line = (a, e, y0, y1, x) => Q(d, [c(a, y0, s * (w + .012)), c(e, y0, s * (w + .012)), c(e, y1, s * (w + .012)), c(a, y1, s * (w + .012))], x, [n[0] * s, 0, n[1] * s]), on = k => [0, 1, 2].map(m => mix(p[m], q[m], k / l));
      const rows = [.35, .75, 1.15].filter(y => y < h - .1); for (const y of rows) line(p, q, y - .02, y + .02, joint);
      // Squared stones with light joints on the side that people walk along, a few of them darker.
      if (blocks === s) for (let y = -.05, r = 0; y < h - .1; y += .4, r++) for (let k = .25 + (r % 2) * .21, j = 0; k < l - .1; k += .46, j++) { line(on(k - .015), on(k + .015), y, Math.min(h - .05, y + .4), joint); if ((j * 7 + r * 3) % 4 === 0) line(on(k + .02), on(Math.min(l, k + .43)), y + .02, Math.min(h - .06, y + .38), shade(hex, (j + r) % 3 ? .82 : 1.1)); }
      for (let k = gap / 2; k < l; k += gap) { const m = [mix(p[0], q[0], k / l), mix(p[1], q[1], k / l), mix(p[2], q[2], k / l)]; ribbon(d, [c(m, h - .02, s * (w + .2)), c(m, h + .33, 0)], .15, shade(tile, 1.4), { across: [(q[0] - p[0]) / l, 0, (q[1] - p[1]) / l] }); }
    }
    for (const [r, s] of [[p, -1], [q, 1]]) if (i === (s < 0 ? 0 : pts.length - 2)) Q(b, [c(r, -deep, w), c(r, -deep, -w), c(r, h, -w), c(r, h, w)], hex, [(q[0] - p[0]) / l * s, 0, (q[1] - p[1]) / l * s]);
  }
}
export { mix, shade };
