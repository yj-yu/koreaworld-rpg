// What stands beside the cycle paths of some Hangang parks: the rose walk of Gwangnaru (white scroll-work fence, rose beds, arches, a timber rail, a
//   long row of poplars, '천천히' signs), the yellow and white concrete blocks and a hedge at Ichon, a clump of poplars at Banpo.
// Places: public/data/nature/river-rows.json (scripts/nature/river-rows.mjs), laid along the paths of the map. What stands there was read by eye off road
//   views; spacing, sizes and colours are estimates. Roses flower in May and June and again a little in autumn; in winter only the canes are left.
// Poplars are trees of the streamer's own pools, drawn narrow: no draw call, bare when other trees are.
import { hash, mix, tint } from './kit.js';
const { sin, cos, PI, hypot, max, atan2, floor, round } = Math;
const WHITE = [.86, .87, .86], WOOD = [.3, .22, .16], YELLOW = [.9, .68, .1], PALE = [.66, .65, .61], RED = [.74, .1, .12], STEEL = [.58, .6, .6], SOIL = [.4, .33, .25];
const LEAF = [.17, .31, .13], FADED = [.34, .33, .2], BARE = [.5, .42, .31], CANE = [.27, .2, .14], GOLD = [.62, .6, .16], ROSE = [[.8, .1, .2], [.9, .42, .52], [.85, .16, .24], [.93, .86, .8]];
const MONTHS = { green: 6, foliage: 10, bare: 1 }; // ?season= to look at another time of the year
const PIECE = 12; // points of a run in one site, 2 m apart

/** One of the groups of the file as a module of public/nature/index.js. R: metres from which its sites are drawn */
export const rows = (group, R) => ({
  id: 'rows-' + group, R, FINE: 8, // the strokes of the fence, flowers and canes: from the edge of a site of 24 m
 
  async load(env) {
    const D = (await env.json('nature/river-rows.json'))[group], out = [];
    const site = (k, P, o) => { const X = P.map(p => p[0]), Z = P.map(p => p[1]), x = (Math.min(...X) + max(...X)) / 2, z = (Math.min(...Z) + max(...Z)) / 2; out.push({ k, x, z, r: max(...P.map(p => hypot(p[0] - x, p[1] - z))) + .5, ...o }); };
    D.runs.forEach(([kind, ...v], i) => { const P = []; for (let j = 0; j < v.length; j += 2) P.push([v[j] / 10, v[j + 1] / 10]); for (let j = 0; j + 1 < P.length; j += PIECE) { const L = P.slice(j, j + PIECE + 1); site(kind + i + '.' + j, L, { kind, P: L, first: j === 0, n: i * 1000 + j }); } });
    const heap = new Map(); // the blocks and trees of 30 m make one site
    D.spots.forEach(([kind, x, z, yaw, a], i) => { const k = kind + floor(x / 300) + ',' + floor(z / 300); (heap.get(k) || heap.set(k, []).get(k)).push([x / 10, z / 10, yaw / 100, a, i]); });
    for (const [k, L] of heap) site(k, L, { kind: k.match(/^\w+?(?=-?\d)/)[0], L });
    return out;
  },
  sites: (data, x, z, r) => data.filter(s => hypot(s.x - x, s.z - z) - s.r < r),
  build,
});

export function* build(s, env, out) {
  const F = out.far.at(0, 0, 0), N = out.near.at(0, 0, 0), m = env.month ?? MONTHS[typeof location < 'u' ? new URLSearchParams(location.search).get('season') : ''] ?? new Date(Date.now() + 324e5).getUTCMonth() + 1;
  if (s.P) yield* KINDS[s.kind](s, env, out, F, N, m);
  else for (const q of s.L) { KINDS[s.kind](q, env, out, F, N, m); yield; }
}
const line = (H, P) => P.map(([x, z], i) => { const a = P[i - 1] || P[i], b = P[i + 1] || P[i], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return { x, z, y: H(x, z), u: (b[0] - a[0]) / l, v: (b[1] - a[1]) / l }; });
// a stroke between two points of an upright plane through a and b, seen from both sides; t: share of the way, h: metres up
const stroke = (S, a, b, t0, h0, t1, h1, w, col) => { const at = (t, h) => [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t + h, a.z + (b.z - a.z) * t], L = hypot(b.x - a.x, b.z - a.z), dx = (t1 - t0) * L, dy = h1 - h0, l = hypot(dx, dy) || 1, p = -dy / l * w / 2 / L, q = dx / l * w / 2, A = at(t0 - p, h0 - q), B = at(t1 - p, h1 - q), C = at(t1 + p, h1 + q), D = at(t0 + p, h0 + q); S.quad(A, B, C, D, col); S.quad(B, A, D, C, col); };
// keeps walkers from stepping through: posts closer than a person is wide
const wall = (out, a, b, top, r = .07) => { const l = hypot(b.x - a.x, b.z - a.z), n = Math.ceil(l / .7); for (let i = 0; i < n; i++) { const t = i / n; out.solid(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, r, a.y + (b.y - a.y) * t + top); } };
// a low strip of bushes from a to b, no clipped top: width and height change from joint to joint. 6 triangles
function bank(S, H, a, b, k0, k1, w, h, col) {
  const e = (p, k, o, y) => { const q = .8 + .4 * hash(k, 3), t = o * w * q + (hash(k, 5) - .5) * .2, x = p.x - p.v * t, z = p.z + p.u * t; return [x, H(x, z) + y * h * (.75 + .5 * hash(k, 4)), z]; }, up = [0, 1, 0];
  S.skin('leaf', { at: [(a.x + b.x) / 2, a.y + h / 3, (a.z + b.z) / 2] });
  S.quad(e(a, k0, 1, 0), e(b, k1, 1, 0), e(b, k1, .35, 1), e(a, k0, .35, 1), tint(col, .84)); S.quad(e(b, k1, -1, 0), e(a, k0, -1, 0), e(a, k0, -.35, 1), e(b, k1, -.35, 1), tint(col, .84));
  S.quad(e(a, k0, .35, 1), e(b, k1, .35, 1), e(b, k1, -.35, 1), e(a, k0, -.35, 1), col, [up, up, up, up]); S.skin();
}
const bushes = (m, k) => tint(m > 11 || m < 4 ? BARE : m === 4 || m === 11 ? FADED : LEAF, .85 + .3 * hash(k, 2));
const KINDS = {
  *fence({ P, first }, { H }, out, F, N) { // white iron, 0.9 m, a pair of scrolls in every metre
    const L = line(H, P); for (let i = 0; i < L.length; i++) {
      const a = L[i], b = L[i + 1]; if (i || first) { F.bar([a.x, a.y - .1, a.z], [a.x, a.y + 1, a.z], .035, .035, 4, WHITE, 1); }
      if (!b) break; for (const h of [.14, .82]) stroke(F, a, b, 0, h, 1, h, .045, WHITE);
      // the rest in a few strokes: two S shapes, back to back, with a ring between them
      for (const e of [0, 1]) { const X = t => e ? 1 - t : t, S = [[.06, .24], [.18, .2], [.23, .34], [.13, .58], [.14, .74], [.27, .78], [.37, .64], [.4, .34], [.5, .2]]; for (let j = 0; j + 1 < S.length; j++) stroke(N, a, b, X(S[j][0]), S[j][1], X(S[j + 1][0]), S[j + 1][1], .022, WHITE); }
      wall(out, a, b, .9); yield;
    }
  },
  *rail({ P, first, n }, { H }, out, F, N, m) { // dark timber: posts and two rails, low shrubs along its far side
    const L = line(H, P); for (let i = 0; i < L.length; i++) {
      const a = L[i], b = L[i + 1]; if (i || first) { F.bar([a.x, a.y - .1, a.z], [a.x, a.y + .92, a.z], .065, .06, 4, WOOD, 1); }
      if (!b) break; for (const h of [.42, .78]) (h > .5 ? F : N).bar([a.x, a.y + h, a.z], [b.x, b.y + h, b.z], .045, .045, 3, tint(WOOD, 1.15), 0);
      if (hash(n, i >> 2) > .25) { const o = p => ({ ...p, x: p.x + p.v * .85, z: p.z - p.u * .85 }); bank(F, H, o(a), o(b), n + i, n + i + 1, .7, .7, bushes(m, n + i)); }
      wall(out, a, b, .85); yield;
    }
  },
  *bed({ P, n }, { H }, out, F, N, m) {
    const L = line(H, P), e = (p, k) => { const x = p.x - p.v * k, z = p.z + p.u * k; return [x, H(x, z) + .07, z]; };
    for (let i = 0; i + 1 < L.length; i++) {
      const a = L[i], b = L[i + 1]; F.mark(1).quad(e(a, .7), e(b, .7), e(b, -.7), e(a, -.7), tint(SOIL, .9 + .2 * hash(n, i))).mark();
      const k = n + i, winter = m > 11 || m < 4, n1 = m === 5 || m === 6 ? 5 : m === 9 || m === 10 ? 3 : 0, at = (t, o) => { const x = a.x + (b.x - a.x) * t - a.v * o, z = a.z + (b.z - a.z) * t + a.u * o; return [x, H(x, z), z]; };
      bank(F, H, a, b, k, k + 1, .5, winter ? .26 : .55, bushes(m, k)); // pruned low for the winter, canes standing out of it
      if (winter) for (let j = 0; j < 4; j++) { const [x, y, z] = at((j + hash(k, j)) / 4, (hash(k, j, 1) - .5) * .7); N.blade(x, y + .1, z, .35 + .3 * hash(k, j, 4), .04, hash(k, j, 6) * 6.3, .16, CANE); }
      for (let j = 0; j < n1; j++) { const [x, y, z] = at((j + hash(k, j, 7)) / n1, (hash(k, j, 8) - .5) * .9), w = .1, h = y + .58 + .1 * hash(k, j, 9); (j % 3 ? N : F).quad([x - w, h, z + w], [x + w, h + .03, z + w], [x + w, h + .07, z - w], [x - w, h + .04, z - w], ROSE[floor(hash(k >> 2, 5) * 4)]); }
      yield;
    }
  },
  *kerb({ P }, { H }, out, F) { // the pale edge of the walk
    const L = line(H, P), e = (p, k, h) => { const x = p.x - p.v * k, z = p.z + p.u * k; return [x, H(x, z) + h, z]; };
    for (let i = 0; i + 1 < L.length; i++) { const a = L[i], b = L[i + 1]; F.mark(1).quad(e(a, .07, .12), e(b, .07, .12), e(b, -.07, .12), e(a, -.07, .12), PALE).mark(); F.quad(e(a, .07, 0), e(b, .07, 0), e(b, .07, .12), e(a, .07, .12), PALE); F.quad(e(b, -.07, 0), e(a, -.07, 0), e(a, -.07, .12), e(b, -.07, .12), PALE); } yield;
  },
  *hedge(s, env, out, F, N, m) { yield* hedge(s, env, out, F, mix(GOLD, BARE, m > 11 || m < 4 ? .25 : 0), .75, .45); },
  *hedge2(s, env, out, F, N, m) { yield* hedge(s, env, out, F, m > 11 || m < 4 ? mix(LEAF, BARE, .7) : LEAF, 1, .5); },
  block([x, z, yaw, , i], { H }, out, F, N) { // concrete, 1 m long, a white band round it
    const y = H(x, z); F.at(x, y, z, yaw + (hash(i, 1) - .5) * .06); F.box(0, -.1, 0, .32, .72, .95, tint(YELLOW, .9 + .15 * hash(i, 2))); N.at(x, y, z, yaw);
    for (const e of [-1, 1]) { const X = e * .166, k = e * .47; F.quad([X, .28, k], [X, .28, -k], [X, .44, -k], [X, .44, k], WHITE); }
    for (const e of [-1, 1]) { const Z = e * .481, k = e * .155; N.quad([-k, .28, Z], [k, .28, Z], [k, .44, Z], [-k, .44, Z], WHITE); }
    for (const e of [-.3, .3]) out.solid(x + sin(yaw) * e, z + cos(yaw) * e, .2, y + .62); F.at(0, 0, 0); N.at(0, 0, 0);
  },
  arch([x, z, yaw, a, i], { H }, out, F, N, m) { // a short tunnel of white hoops with climbing roses on both feet
    const w = a / 100, y = H(x, z), h0 = 1.7, n = 8, P = k => { const t = k / n * PI; return [-w * cos(t), h0 + .85 * sin(t)]; }, leaf = m > 11 || m < 4 ? null : m === 4 || m === 11 ? FADED : LEAF;
    F.at(x, y, z, yaw); N.at(x, y, z, yaw);
    for (const d of [-.8, 0, .8]) { for (const e of [-1, 1]) F.bar([e * w, -.1, d], [e * w, h0, d], .025, .025, 4, WHITE, 0); for (let k = 0; k < n; k++) F.bar([...P(k), d], [...P(k + 1), d], .022, .022, 3, WHITE, 0); }
    for (let k = 0; k <= n; k++) N.bar([...P(k), -.8], [...P(k), .8], .012, .012, 3, WHITE, 0);
    for (const e of [-1, 1]) for (let k = 0; k < 6; k++) { const Y = .25 + k * .38, d = (hash(i, k, e + 3) - .5) * 1.1, X = e * (w + .05);
      if (leaf) F.rock(X, Y, d, .26, .34, .5, tint(leaf, .8 + .4 * hash(i, k, e)), { seed: i * 9 + k + (e + 1) * 31, sides: 5, rows: 1, rough: .4, sunk: 0 }); else N.bar([X, max(0, Y - .4), d], [X, Y + .25, -d * .6], .014, .01, 3, CANE, 0);
      if (m === 5 || m === 6) N.quad([X - e * .27, Y - .09, d + e * .09], [X - e * .27, Y - .09, d - e * .09], [X - e * .25, Y + .09, d - e * .09], [X - e * .25, Y + .09, d + e * .09], ROSE[k % 3]); }
    const c = cos(yaw), q = sin(yaw); for (const e of [-1, 1]) for (const d of [-.8, -.2, .4, .8]) out.solid(x + c * e * (w + .12) + q * d, z - q * e * (w + .12) + c * d, .1, y + 1.9); F.at(0, 0, 0); N.at(0, 0, 0);
  },
  slow([x, z, yaw], { H }, out, F, N) { // the red and white triangle, point down, to both directions
    const y = H(x, z), t = [[-.42, 2.5], [.42, 2.5], [0, 1.78]], T = k => t.map(([a, b]) => [a * k, 2.26 + (b - 2.26) * k]);
    F.at(x, y, z, yaw); F.bar([0, -.1, 0], [0, 2.55, 0], .035, .035, 6, STEEL, 1);
    for (const e of [-1, 1]) for (const [k, d, col] of [[1, .045, RED], [.72, .05, WHITE]]) { const [a, b, c] = T(k), q = p => [p[0] * e, p[1], d * e]; F.tri(q(a), q(c), q(b), col); }
    const u = sin(yaw), v = cos(yaw); for (const e of [-1, 1]) out.text('천천히', x + u * .055 * e, z + v * .055 * e, u * e, v * e, .22, y + 2.27, .15, [.08, .08, .08]);
    out.solid(x, z, .06, y + 2.5); F.at(0, 0, 0);
  },
  poplar([x, z, , a, i], { H, low }, out) { // the tall narrow form. The shared tree branches high up, a poplar near the ground: its foot is sunk, so that the crown starts lower
    if (low && i & 1) return; // every other tree on low settings
    const h = a / 10; out.crowns.reach = 45; out.crown('zelk', x, H(x, z) - h * .16, z, h * 1.16, .23 + .05 * hash(i, 1), hash(i, 2) * 6.3, (hash(i, 3) - .5) * .03, (hash(i, 4) - .5) * .03); out.solid(x, z, .25, H(x, z) + 4);
  },
};
function* hedge({ P, n }, { H }, out, F, col, h, w) { // clipped: sides leaning in a little, top in two tones
  const L = line(H, P), e = (p, k, y) => { const x = p.x - p.v * k, z = p.z + p.u * k; return [x, p.y + y, z]; }, up = [0, 1, 0];
  for (let i = 0; i + 1 < L.length; i++) {
    const a = L[i], b = L[i + 1], c = tint(col, .88 + .24 * hash(n, i)), T = h + (hash(n, i, 1) - .5) * .05, k = w * .9; F.skin('leaf', { at: [(a.x + b.x) / 2, a.y + h / 2, (a.z + b.z) / 2] });
    F.quad(e(a, w, -.05), e(b, w, -.05), e(b, k, T), e(a, k, T), tint(c, .82)); F.quad(e(b, -w, -.05), e(a, -w, -.05), e(a, -k, T), e(b, -k, T), tint(c, .82)); F.quad(e(a, k, T), e(b, k, T), e(b, -k, T), e(a, -k, T), c, [up, up, up, up]);
    if (!i) F.quad(e(a, -w, -.05), e(a, w, -.05), e(a, k, T), e(a, -k, T), c); if (i + 2 === L.length) F.quad(e(b, w, -.05), e(b, -w, -.05), e(b, -k, T), e(b, k, T), c);
    F.skin(); wall(out, a, b, h, .3); yield;
  }
}
