// The banks of the side streams of Seoul (Jungnangcheon, Anyangcheon, Hongjecheon, Bulgwangcheon, Yangjaecheon, Tancheon): a ragged wet toe with riprap, boulders, gabion mattresses or concrete revetment blocks with grass in the joints, winter reed and
//   silvergrass, willow shrubs, and behind it storm water outfalls with a flap gate, steps of timber or concrete, flood warning posts, level gauges,
//   stream name boards, distance posts, corners with exercise machines or a pergola, barrier gates where a path goes down.
// Data: public/data/nature/stream-banks.json (scripts/nature/stream-banks.mjs). The waterline is where the game's own water meets its ground, course
//   from Overture Maps / OpenStreetMap contributors (ODbL). The stream names are real, all belong to the Han river system.
//   A distance post counts along a rough course of the stream from its mouth, so it is good to about 0.2 km.
// Estimates, not a survey: which stretch has which kind of toe, every size, the plants, where each outfall, stair, post, gate, board and
//   corner stands.
import { hash, tint, mix } from './kit.js';
export const id = 'stream-banks', R = 80, FINE = 22;
const { hypot, sin, cos, PI, max, min, floor, atan2, round, abs } = Math;
const S = 4, D = 9.6, LEN = S * D, CELL = 200, SR = { o: 5, s: 6, w: 1.5, n: 1.5, m: 1, g: 3, k: .5, x: 4 };

export async function load(env) {
  const j = await env.json('nature/stream-banks.json'), B = Uint8Array.from(atob(j.runs), c => c.charCodeAt(0)), v = new DataView(B.buffer), grid = new Map();
  const add = s => { const k = floor(s.x / CELL) + ',' + floor(s.z / CELL); (grid.get(k) || grid.set(k, []).get(k)).push(s); };
  for (let o = 0, r = 0; o < B.length; r++) {
    let x = v.getInt16(o, true) / 2, z = v.getInt16(o + 2, true) / 2, y = v.getInt16(o + 4, true) / 100; const s = B[o + 6], n = B[o + 7], P = [[x, z, y]], F = []; o += 8;
    for (let i = 0; i < n; i++) { F.push(B[o++]); for (let k = 0; k < S; k++, o += 2) { const a = B[o] / 128 * PI; x += cos(a) * D; z += sin(a) * D; y += v.getInt8(o + 1) * .04; P.push([x, z, y]); } }
    const N = P.map((_, i) => { const a = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }); // towards the land
    F.forEach((f, i) => { if (f & 7) { const m = P[i * S + 2]; add({ k: `t${r}.${i}`, x: m[0], z: m[1], r: LEN / 2, t: 't', P, N, i, run: r, s, w: f & 7, deck: f >> 3 & 1, rise: (f >> 4) / 10 }); } });
  }
  for (const t in j.spots) { const L = j.spots[t]; for (let i = 0; i < L.length; i += 5) add({ k: t + i / 5, x: L[i] / 2, z: L[i + 1] / 2, r: SR[t], t, yaw: L[i + 2] / 100, s: L[i + 3], e: L[i + 4], name: t === 'k' ? [j.names[L[i + 3]], j.into[L[i + 3]]] : j.names[L[i + 3]] }); }
  // where many banks lie close together (mouths, both sides of a narrow stream) every stretch gets fewer pieces, so the sum stays in bounds
  for (const L of grid.values()) for (const s of L) if (s.t === 't') { let n = 0; for (const q of sites(grid, s.x, s.z, R)) if (q.t === 't') n++; s.k2 = min(1, 7 / n); }
  return grid;
}
export function sites(grid, x, z, R) {
  const out = [], a = floor((x - R) / CELL), b = floor((x + R) / CELL), c = floor((z - R) / CELL), d = floor((z + R) / CELL);
  for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) for (const s of grid.get(i + ',' + j) || []) if (hypot(s.x - x, s.z - z) < R + s.r) out.push(s);
  return out;
}

const GREY = [.47, .475, .465], TAN = [.5, .47, .415], MUD = [.27, .245, .205], GRAVEL = [.42, .385, .325], CONC = [.6, .595, .57], STEEL = [.55, .565, .57], WOOD = [.37, .305, .235];
// broken quarry stone: an uneven foot, a bulging shoulder, one corner knocked off the top (n = 5: 13 triangles, 4: 10)
function stone(g, x, y, z, r, h, seed, col, n = 5) {
  g.at(x, y, z, hash(seed, 1) * 6.3); const q = i => hash(seed, i, 3), lo = [], hi = [], sx = .78 + q(1) * .44, tx = (q(2) - .5) * 1.1, tz = (q(3) - .5) * 1.1, ox = (q(4) - .5) * .3 * r, oz = (q(5) - .5) * .3 * r;
  for (let i = 0; i < n; i++) { const a = -(i + (q(10 + i) - .5) * .7) / n * 2 * PI, k = r * (.78 + q(20 + i) * .4), t = .45 + q(30 + i) * .42, c = cos(a) * k * sx, s = sin(a) * k / sx; lo.push([c, -h * .8, s]); hi.push([ox + c * t, h * max(.25, 1 + (cos(a) * tx + sin(a) * tz) * .6 - (i ? 0 : q(6) * .4)), oz + s * t]); }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, c = tint(col, .8 + q(40 + i) * .22); i & 1 ? g.tri(lo[i], lo[j], hi[j], c).tri(lo[i], hi[j], hi[i], tint(c, 1.05)) : g.tri(lo[i], lo[j], hi[i], c).tri(lo[j], hi[j], hi[i], tint(c, 1.05)); }
  for (let i = 1; i < n - 1; i++) g.tri(hi[0], hi[i], hi[i + 1], tint(col, 1.04 + q(50 + i) * .1));
}
const stoneCol = seed => tint(mix(GREY, TAN, hash(seed, 7)), .8 + hash(seed, 8) * .38);

// one stand of reed (kind 0, 1.9 to 2.6 m, brown plumes, by the water) or silvergrass (kind 1, 1.3 to 1.9 m, pale plumes): stems all through a
// lens shaped patch L long and W deep, thick in the middle. pos(u, d) gives the foot. far: broad blades that make the body, near: stems, plumes, leaves
function* stand(far, near, pos, u0, d0, L, W, seed, kind, bare, k) {
  const q = (i, j) => hash(seed + i * 53, j, 11), dry = kind ? [.64, .53, .34] : [.55, .45, .29], green = [.27, .39, .15], plume = kind ? [.7, .63, .52] : [.4, .31, .24], n = [0, 1, 0], nf = round(L * 6 * k), nn = round(L * 13 * k);
  for (let i = 0; i < nf + nn; i++) {
    const g = i < nf ? far : near, a = q(i, 1) * 6.283, m = Math.sqrt(q(i, 2)), x = cos(a) * m, p = pos(u0 + x * L / 2, d0 + sin(a) * m * W / 2), H = (kind ? 1.3 + q(i, 3) * .6 : 1.85 + q(i, 3) * .75) * (1 - .45 * m * m), yaw = q(i, 4) * 6.283, l = .06 + q(i, 5) * .3, col = bare ? tint(dry, .7 + q(i, 6) * .5) : tint(green, .75 + q(i, 6) * .55), c = cos(yaw), s = sin(yaw);
    g.at(p[0], p[1], p[2], 0);
    if (g === far ? i % 3 : i % 4 === 0) { g.blade(0, 0, 0, H * (.45 + q(i, 7) * .4), g === far ? .055 + q(i, 8) * .035 : .035, yaw, l * 1.5, tint(col, .85)); continue; } // leaves
    g.blade(0, 0, 0, H, g === far ? .04 : .024, yaw, l, col); if (i % 4 === 3 || kind && !bare) continue; // silvergrass flowers in autumn only
    const y = H * .86, f = l * .86, w = kind ? .022 : .021, A = [s * f - c * w, y, c * f + s * w], B = [s * f + c * w, y + .02, c * f - s * w], T = [s * (f + .06 + l * .45), y + H * .13 + .08, c * (f + .06 + l * .45)], M = [s * (f + .02), y + .16, c * (f + .02)], e = tint(plume, .85 + q(i, 9) * .28); // plume, nodding to the lee side
    g.tri(A, B, T, e, [n, n, n]).tri(B, A, T, e, [n, n, n]); if (g === near) g.tri([M[0] + s * w, y - .03, M[2] + c * w], [M[0] - s * w, y - .03, M[2] - c * w], T, tint(e, .9), [n, n, n]);
    if (!(i % 20)) yield;
  }
}
// gaetbeodeul (rose-gold pussy willow): many thin upright branches from the root, reddish brown without leaves
function willow(far, near, x, y, z, seed, bare) {
  const q = i => hash(seed, i, 17), H = 1.5 + q(1) * 1.1; far.at(x, y, z, q(2) * 6.3); near.at(x, y, z, q(2) * 6.3);
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * 6.283 + q(3 + i) * .6, l = H * (.25 + q(20 + i) * .35), h = H * (.7 + q(30 + i) * .35), c = tint([.37, .29, .22], .8 + q(40 + i) * .5), sx = sin(a), cz = cos(a), m = [sx * l * .45, h * .5, cz * l * .45], t = [sx * l, h, cz * l];
    far.bar([sx * .06, 0, cz * .06], m, .022, .015, 3, c).bar(m, t, .015, .004, 3, c);
    for (let j = 0; j < (bare ? 3 : 7); j++) {
      const f = .3 + j * (bare ? .2 : .1) + q(60 + i * 7 + j) * .1, p = [0, 1, 2].map(o => f < .5 ? m[o] * f * 2 : m[o] + (t[o] - m[o]) * (f - .5) * 2), b = a + (j & 1 ? 1 : -1) * (.5 + q(130 + i * 7 + j) * .7);
      if (bare) near.blade(p[0], p[1], p[2], .35 + q(200 + i * 3 + j) * .3, .014, b, .2, tint(c, 1.15)); else { const g = j < 5 ? far : near; g.blade(p[0], p[1] - .1, p[2], .3 + q(200 + i + j) * .15, .16, b, .3, tint([.37, .47, .22], .8 + q(230 + i * 7 + j) * .4)); }
    }
  }
}

function* toe(s, env, { far, near }) {
  const { P, N, i: I, run, w, rise, deck, k2 } = s, o = I * S, bare = env.bare, seed = run * 1009 + I * 31;
  const at = (u, d) => { const f = max(0, min(S - .001, u / D)), i = floor(f), t = f - i, a = P[o + i], b = P[o + i + 1], n = N[o + i], m = N[o + i + 1]; return [a[0] + (b[0] - a[0]) * t + (n[0] + (m[0] - n[0]) * t) * d, a[2] + (b[2] - a[2]) * t, a[1] + (b[1] - a[1]) * t + (n[1] + (m[1] - n[1]) * t) * d]; };
  // the drawn ground behind the line: the baked rise to 3 m, then into the running terrain, which is exact 10 m from the line
  const gnd = (u, d) => { const p = at(u, d); return d < 0 ? p[1] + d * .12 : d <= 3 ? p[1] + rise * d / 3 : p[1] + rise + (max(p[1], env.H(p[0], p[2])) - p[1] - rise) * min(1, (d - 3) / 6); };
  // kind of the toe, the same over a stretch of 4 to 6 sites. The two small streams in dense blocks are mostly lined with boulders
  const small = s.s === 2 || s.s === 3, z = hash(run, floor(I / 5), 71), even = P.slice(max(0, o - 1), o + S + 2).every((a, i, L) => !L[i + 2] || hypot(L[i + 2][0] - a[0], L[i + 2][1] - a[1]) > 18.2), kind = !deck && w > 4 && even && hash(run, floor(I / 5), 72) < .3 ? 3 : deck ? (z < .7 ? 0 : 1) : z < (small ? .55 : .38) ? 0 : z < (small ? .68 : .56) ? k2 < .6 ? 0 : 1 : 2; // 0 stones, 1 gabions, 2 natural, 3 concrete blocks
  // wet mud and gravel in two bands with ragged edges: hides the ruled line where flat water meets the lawn
  const K = 12, st = k => { const e = I * K + k, u = k / K * LEN, a = hash(run, e, 1), b = hash(run, e, 2), c = min(w, .5 + b * b * 2.3 + (kind === 2 ? .4 : 0)), p = at(u, -.35 - a * 1.25), m = at(u, .15 + a * .35), q = at(u, c); p[1] -= .1; m[1] += .1; q[1] = gnd(u, c) - .03; m[1] = max(m[1], gnd(u, .3) + .07); return [p, m, q]; };
  let A = st(0); far.at(0, 0, 0).mark(1); const up = [0, 1, 0], nn = [up, up, up, up];
  for (let k = 0; k < K; k++) { const B = st(k + 1), t = .92 + hash(run, I * K + k, 4) * .16; far.quad(A[0], B[0], B[1], A[1], tint(MUD, t), nn).quad(A[1], B[1], B[2], A[2], tint(mix(MUD, GRAVEL, .55), t), nn); A = B; }
  far.mark(); yield;
  if (kind === 3) { // revetment blocks of about 1.2 x 0.9 m on a skirt of soil, a concrete beam at the water, grass where the joints are open
    const M = 30, V = 12, E = min(w - .2, 2.75), n = max(1, floor((E + .35) / .9)), top = (u, d, h) => { const p = at(u, d); p[1] = max(gnd(u, d), p[1] + .05) + h; return p; }, q = (i, j) => hash(seed * 40 + i, j, 31), S = d => d * .9 - .35, base = env.bare ? [.33, .285, .18] : [.23, .31, .13];
    far.at(0, 0, 0).mark(1); near.at(0, 0, 0);
    for (let i = 0; i < V; i++) { const a = i / V * LEN, b = (i + 1) / V * LEN, c = tint(base, .85 + q(i, 1) * .3); far.quad(top(a, -.4, .045), top(b, -.4, .045), top(b, 0, .045), top(a, 0, .045), c, nn).quad(top(a, 0, .045), top(b, 0, .045), top(b, S(n) + .1, .045), top(a, S(n) + .1, .045), c, nn); }
    for (let i = 0; i < V; i++) { const a = i / V * LEN, b = (i + 1) / V * LEN - .04, c = tint(CONC, .72 + q(i, 2) * .12), A = [top(a, -.62, .13), top(b, -.62, .13), top(b, -.36, .13), top(a, -.36, .13)], f = A.slice(0, 2).map(p => [p[0], p[1] - .6, p[2]]); far.quad(A[0], A[1], A[2], A[3], c, nn).quad(f[0], f[1], A[1], A[0], tint([.27, .27, .21], .9 + q(i, 3) * .2)); }
    yield;
    for (let j = 0; j < n; j++) for (let i = 0; i < M; i++) {
      const e = i + j * M, o = j & 1 ? .5 : 0, a = (i + o) / M * LEN + .05, b = min(LEN, (i + 1 + o) / M * LEN) - .05, d0 = S(j) + .05, d1 = S(j + 1) - .05, l = .1 + (q(e, 4) - .5) * .035; if (q(e, 5) < .04 || b - a < .3) continue;
      const c = tint(mix(CONC, j ? [.44, .43, .36] : [.31, .32, .24], q(e, 6) * (j ? .5 : .9)), .8 + q(e, 7) * .2), A = [top(a, d0, l), top(b, d0, l), top(b, d1, l), top(a, d1, l)]; far.quad(...A, c, nn);
      const k = p => [p[0], p[1] - .09, p[2]]; near.quad(k(A[0]), k(A[1]), A[1], A[0], tint(c, .62)).quad(k(A[1]), k(A[2]), A[2], A[1], tint(c, .7));
      if (q(e, 8) < (env.bare ? .5 : .8)) { const p = top(b + .05, d0 + q(e, 9) * .8, .03), c = env.bare ? tint([.6, .5, .31], .75 + q(e, 10) * .4) : tint([.29, .42, .15], .75 + q(e, 10) * .5); for (let t = 0; t < 2; t++) near.blade(p[0], p[1], p[2], .16 + q(e, 11 + t) * .24, .1, q(e, 13 + t) * 6.3, .1, c); }
      if (!(e % 9)) yield;
    }
    far.mark();
  } else if (kind === 1) { // gabion mattresses: 2 x 1 x 0.5 m baskets of fist to head sized stones, settled unevenly, some gone
    for (let k = 0; k < 19; k++) {
      const e = seed * 40 + k, q = i => hash(e, i, 23); if (q(1) < .06) continue;
      const u = (k + .5) / 19 * LEN, d = .08 + (q(2) - .5) * .2, p = at(u, d), v = at(u + .3, d), top = .24 + (q(3) - .5) * .12, yaw = atan2(-(v[2] - p[2]), v[0] - p[0]) + (q(4) - .5) * .06, c = tint(mix(GREY, TAN, .15), .72 + q(5) * .22), X = .95, Y = .5;
      // the lid runs out into the lawn behind; the water side is the local +z side
      const B = .05 + d * .05, f = tint(c, .5), g = tint(c, .5), Q = [[-X, -.35, Y], [X, -.35, Y], [X, top, Y], [-X, top, Y], [X, B, -.62], [-X, B, -.62], [X, -.35, -.62], [-X, -.35, -.62]];
      far.at(p[0], p[1], p[2], yaw).quad(Q[0], Q[1], Q[2], Q[3], g).quad(Q[3], Q[2], Q[4], Q[5], f).tri(Q[1], Q[4], Q[2], g).tri(Q[1], Q[6], Q[4], g).tri(Q[0], Q[3], Q[5], g).tri(Q[0], Q[5], Q[7], g);
      // the stones: an uneven mosaic of light and dark faces on the lid and the front, with the wires of the basket over it
      const M = 6, pt = (i, j) => { const o = i > 0 && i < M ? (q(10 + i + j * 7) - .5) * .24 : 0, x = -X + 2 * X * i / M + o; return j < 2 ? [x, (j ? top * .62 : B) + .015 + q(30 + i + j * 7) * .07, j ? (q(50 + i) - .5) * .3 : -.6] : j === 2 ? [x, top + .01 + q(60 + i) * .05, Y * .95] : [x, -.12, Y + .02 + q(64 + i) * .06]; };
      near.at(p[0], p[1], p[2], yaw);
      // each stone stands clear of its neighbours, so the dark gaps of the basket show between them
      for (let i = 0; i < M; i++) for (let j = 0; j < 3; j++) { const C = [pt(i, j + 1), pt(i + 1, j + 1), pt(i + 1, j), pt(i, j)], m = [0, 1, 2].map(o => (C[0][o] + C[1][o] + C[2][o] + C[3][o]) / 4), k = .78 + q(70 + i + j * 7) * .1, [a, b, e, h] = C.map((v, r) => v.map((o, t) => m[t] + (o - m[t]) * (k - .12 * q(160 + i * 4 + j * 31 + r)) + (t === 1 ? .02 : 0))), v = tint(mix(GREY, TAN, q(100 + i + j * 7) * .6), .78 + q(130 + i + j * 7) * .34); near.quad(a, b, e, h, v); }
      const w = .01, W = [.24, .25, .25], z = top + .03, y = B + .08; near.quad([-X, z, Y + w], [X, z, Y + w], [X, z, Y - w * 2], [-X, z, Y - w * 2], W); for (const x of [-X, 0]) near.quad([x - w, z, Y], [x + w, z, Y], [x + w, y, -.6], [x - w, y, -.6], W);
      if (!(k % 4)) yield;
    }
  } else { // riprap: a loose row of big stones across the waterline, smaller ones thrown between
    // on natural banks they lie in two or three loose groups
    const n = round((kind ? 9 : 30) * (.35 + .65 * k2)), G = 2 + floor(hash(seed, 3) * 2), U = (e, k, n) => kind ? min(LEN, max(0, (floor(hash(e, 9) * G) + .5) / G * LEN + (hash(e, 1) - .5) * 7)) : (k + hash(e, 1)) / n * LEN;
    for (let k = 0; k < n; k++) { const e = seed * 40 + k, u = U(e, k, n), d = kind ? -.45 + hash(e, 2) * 1.1 : (k & 1 ? -.35 : .4) + (hash(e, 2) - .5) * .6, p = at(u, d), r = (.34 + hash(e, 3) ** 2 * .36 + (k % 3 ? 0 : .14)) * (small ? 1.25 : 1); stone(k % 3 ? near : far, p[0], (d > 0 ? gnd(u, d) - .02 : p[1]), p[2], r, .07 + r * (.16 + hash(e, 4) * .3), e, stoneCol(e), kind || r > .6 ? 5 : 4); if (!(k % 8)) yield; }
    const m = round((kind ? 10 : 14) * k2); for (let k = 0; k < m; k++) { const e = seed * 40 + 100 + k, u = U(e, k, m), d = min(w - .2, -.8 + hash(e, 2) * 2), p = at(u, d), r = .12 + hash(e, 3) ** 2 * .3; stone(near, p[0], d < 0 ? p[1] - .02 : gnd(u, d) + .02, p[2], r, .06 + r * .4, e, tint(stoneCol(e), .95), 4); if (!(k % 8)) yield; }
  }
  yield;
  if (deck || w < 2 || kind === 3 && w < 5) return;
  // reed at the water and silvergrass behind it, in separate stands with open bank between them
  const foot = (u, d) => { d = max(kind === 3 ? 3 : -.25, min(w - .3, d)); const p = at(u, d); p[1] = gnd(u, d) - .05; return p; };
  for (let k = 0; k < (kind === 2 ? 3 : 1); k++) { const e = seed * 40 + 200 + k * 7; if (hash(e, 1) > (kind === 2 ? .85 : .6)) continue; const b = hash(e, 2) < .45 ? 1 : 0, L = 2.6 + hash(e, 3) ** 2 * 2.8; yield* stand(far, near, foot, (k + .2 + hash(e, 4) * .6) / (kind === 2 ? 3 : 1) * LEN, b || kind !== 2 ? 2 + hash(e, 5) : .7, L, 1.3 + hash(e, 6) * .8, e, b, bare, k2); }
  if (w > 3 && kind !== 3 && hash(seed, 5) < (kind === 2 ? .55 : .2)) { const u = 4 + hash(seed, 6) * 30, p = at(u, 1.6); willow(far, near, p[0], gnd(u, 1.6) - .06, p[2], seed, bare); }
}

// ---- single objects: local +z looks at the stream (gates: at the people who come from the levee)
const place = s => { const a = sin(s.yaw), c = cos(s.yaw); return (x, z) => [s.x + c * x + a * z, s.z - a * x + c * z]; };
// letters on a face; y0: height of the foot of the object
function text(out, s, W, y0, str, x, y, z, hw, h, col) { const p = W(x, z); out.text(str, p[0], p[1], sin(s.yaw), cos(s.yaw), hw, y0 + y, h, col); }

// storm water outfall (우수 토구): concrete headwall and wings in the foot of the slope, round pipe with a cast iron flap gate, gutter to the water
function* outfall(s, env, out) {
  const { far, near } = out, W = place(s), H = (x, z) => env.H(...W(x, z)), y0 = H(0, .4), q = i => hash(round(s.x), round(s.z), i), dark = tint(CONC, .78), c = tint(CONC, .88 + q(1) * .14), top = max(1.5, min(1.9, H(0, -1.5) - y0 + .35)), F = (g, x = 0, y = 0, z = 0) => { const p = W(x, z); return g.at(p[0], y0 + y, p[1], s.yaw); };
  F(far).box(0, -.7, -.15, 3, .7 + top, .3, c, { top: tint(c, 1.08) }).box(0, top, -.13, 3.16, .14, .42, tint(c, 1.1));
  for (const k of [-1, 1]) { // wings, falling towards the stream
    const L = [[k * 1.36, 0], [k * 1.62, 0], [k * 2.2, 1.7], [k * 1.96, 1.76]], y = [top - .05, top - .05, .35, .35], lo = L.map(p => [p[0], -.7, p[1]]), hi = L.map((p, i) => [p[0], y[i], p[1]]);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; k > 0 ? far.quad(lo[j], lo[i], hi[i], hi[j], dark) : far.quad(lo[i], lo[j], hi[j], hi[i], dark); }
    k > 0 ? far.quad(hi[3], hi[2], hi[1], hi[0], c) : far.quad(hi[0], hi[1], hi[2], hi[3], c);
  }
  yield; F(near);
  // pipe ring, flap a little open, hinge and water stain
  const ir = [.24, .25, .26], n = 14, r = .52, yc = .82, pt = (i, R, z, y = 0) => [cos(i / n * 2 * PI) * R, yc + sin(i / n * 2 * PI) * R + y, z];
  for (let i = 0; i < n; i++) { far.quad(pt(i, r + .1, .12), pt(i + 1, r + .1, .12), pt(i + 1, r, .12), pt(i, r, .12), tint(ir, 1.35)).quad(pt(i, r + .1, 0), pt(i + 1, r + .1, 0), pt(i + 1, r + .1, .12), pt(i, r + .1, .12), ir).tri([0, yc, .02], pt(i, r, .02), pt(i + 1, r, .02), [.03, .03, .03]); }
  const op = .2 + q(2) * .16, lid = (i, R, o) => { const p = pt(i, R, 0), t = yc + r - p[1]; return [p[0], p[1] + t * (1 - cos(op)), .15 + o + t * sin(op)]; }, fl = tint([.37, .29, .23], .9 + q(3) * .3), mid = [0, lid(0, 0, .05)[1], lid(0, 0, .07)[2]];
  for (let i = 0; i < n; i++) { far.tri(lid(i, r * .97, .03), lid(i + 1, r * .97, .03), mid, fl); near.quad(lid(i, r * .97, 0), lid(i + 1, r * .97, 0), lid(i + 1, r * .97, .03), lid(i, r * .97, .03), tint(fl, .8)); }
  near.box(-.2, yc + r - .02, .14, .09, .24, .14, ir).box(.2, yc + r - .02, .14, .09, .24, .14, ir).bar([-.3, yc + r + .1, .2], [.3, yc + r + .1, .2], .025, .025, 5, tint(STEEL, .8), 2);
  for (let i = 0; i < 5; i++) { const x = -1.3 + q(10 + i) * 2.6, h = .3 + q(20 + i) * .7, w = .025 + q(30 + i) * .06; near.quad([x - w * .4, top - h, .006], [x + w * .4, top - h, .006], [x + w, top, .006], [x - w, top, .006], tint(c, .84)); }
  // gauge strip and handrail on the wall
  for (const x of [-1.4, 0, 1.4]) far.bar([x, top + .1, -.2], [x, top + 1.15, -.2], .024, .024, 5, STEEL, 1);
  for (const y of [.62, 1.13]) far.bar([-1.4, top + y, -.2], [1.4, top + y, -.2], .021, .021, 5, STEEL, 2);
  yield;
  // apron and gutter, following the ground down to the water
  const E = max(2.2, s.e + 1.6), m = max(2, round(E / 1.6)), row = i => { const z = i / m * E, w = z < 1.7 ? 1.35 + z * .36 : .62, y = max(H(-w, z), H(w, z), H(0, z)) - y0; return [z, w, i === m ? y - .3 : i ? y + .05 : .07]; };
  let a = row(0); F(far).mark(1);
  for (let i = 1; i <= m; i++) {
    const b = row(i), w = min(a[1], b[1]), f = tint(CONC, .5 + hash(i, round(s.x)) * .1); far.quad([-a[1], a[2], a[0]], [-b[1], b[2], b[0]], [b[1], b[2], b[0]], [a[1], a[2], a[0]], f); near.mark(1); F(near).quad([-.14, a[2] + .012, a[0]], [-.2, b[2] + .012, b[0]], [.12, b[2] + .012, b[0]], [.2, a[2] + .012, a[0]], tint(f, .55)).mark();
    if (a[0] > 1.5) for (const k of [-1, 1]) { const x = k * (w + .07), lo = k > 0 ? [w, x + .07] : [x - .07, -w], t = .17; far.quad([lo[0], a[2] + t, a[0]], [lo[0], b[2] + t, b[0]], [lo[1], b[2] + t, b[0]], [lo[1], a[2] + t, a[0]], c); const e = k > 0 ? lo[0] : lo[1], u = [e, a[2], a[0]], v = [e, b[2], b[0]]; k > 0 ? far.quad(v, u, [e, a[2] + t, a[0]], [e, b[2] + t, b[0]], dark) : far.quad(u, v, [e, b[2] + t, b[0]], [e, a[2] + t, a[0]], dark); const g = k > 0 ? lo[1] : lo[0]; k > 0 ? far.quad([g, a[2] - .15, a[0]], [g, b[2] - .15, b[0]], [g, b[2] + t, b[0]], [g, a[2] + t, a[0]], dark) : far.quad([g, b[2] - .15, b[0]], [g, a[2] - .15, a[0]], [g, a[2] + t, a[0]], [g, b[2] + t, b[0]], dark); }
    a = b;
  }
  far.mark(); yield;
  for (let i = 0; i < 9; i++) { const k = i & 1 ? 1 : -1, z = 1.8 + q(40 + i) * 1.6, x = k * (1.1 + q(50 + i) * 1.1), p = W(x, z), e = round(s.x) + i * 7; stone(i < 5 ? far : near, p[0], env.H(...p), p[1], .2 + q(60 + i) * .25, .14 + q(70 + i) * .1, e, stoneCol(e)); }
  for (const x of [-1, 0, 1]) { const p = W(x, -.15); out.solid(p[0], p[1], .5, y0 + top); }
}

// steps up the levee: timber (침목 계단) with a low post and rail on one side, or concrete with steel tube rails on both; local -z goes up
function* steps(s, env, { far, near }) {
  const W = place(s), H = (x, z) => env.H(...W(x, z)), y0 = H(0, 0), L = s.e, rise = H(0, -L) - y0, con = hash(round(s.x), round(s.z), 9) < .55, n = max(6, min(46, round(rise / .17))), run = L / n, c = i => tint(con ? CONC : WOOD, .8 + hash(round(s.x), i, round(s.z)) * (con ? .15 : .45)), p0 = W(0, 0); let y = -.02, tops = [];
  far.at(p0[0], y0, p0[1], s.yaw); near.at(p0[0], y0, p0[1], s.yaw);
  for (let i = 0; i < n; i++) { const z = -(i + .5) * run, b = z - run * .5, g = max(H(-.7, b), H(.7, b), H(0, b)) - y0; y = min(max(y + .08, g + .06), y + .26); const j = (hash(i, round(s.x), 3) - .5) * .05; far.box(j, y - .2, z + run / 2 - .08, 1.5, .2, .16, c(i)); far.mark(1).quad([-.72, y - .035, z + run / 2 - .15], [.72, y - .035, z + run / 2 - .15], [.72, y - .02, z - run / 2 - .1], [-.72, y - .02, z - run / 2 - .1], con ? tint(c(i), .9) : tint(GRAVEL, .85 + hash(i, 4) * .15)).mark(); tops.push([z + run / 2 - .08, y]); if (!(i % 6)) yield; }
  for (const k of [-1, 1]) for (let i = 0; i < n; i += 4) { const a = tops[i], b = tops[min(n - 1, i + 4)]; if (a === b) continue; const x = k * .8; far.quad([x - .05, a[1] + .03, a[0]], [x + .05, a[1] + .03, a[0]], [x + .05, b[1] + .03, b[0]], [x - .05, b[1] + .03, b[0]], c(i + 90)); const l = [[x - .05, a[1] - .2, a[0]], [x - .05, b[1] - .2, b[0]], [x - .05, b[1] + .03, b[0]], [x - .05, a[1] + .03, a[0]]], r = l.map(p => [x + .05, p[1], p[2]]); far.quad(l[1], l[0], l[3], l[2], c(i + 50)).quad(r[0], r[1], r[2], r[3], c(i + 50)); }
  yield;
  if (con) { for (const k of [-1, 1]) { let a = null; for (let i = 0; i < n + 3; i += 4) { const [z, h] = tops[min(n - 1, i)], x = k * .9, t = [x, h + .95, z]; if (a && a[2] === z) break; far.bar([x, h - .3, z], t, .024, .024, 5, STEEL, 1); if (a) { far.bar(a, t, .024, .024, 5, STEEL); for (const d of [.32, .62]) near.bar([x, a[1] - d, a[2]], [x, t[1] - d, z], .014, .014, 4, STEEL); } a = t; } } return; }
  let last = null; for (let i = 0; i < n; i += 5) { const [z, h] = tops[min(n - 1, i)], x = .95, t = [x, h + .92, z]; far.bar([x, h - .4, z], [x, h + 1, z], .055, .05, 6, c(i + 20), 1); if (last) far.bar(last, t, .035, .035, 5, c(i + 30)), near.bar([x, last[1] - .42, last[2]], [x, t[1] - .42, z], .028, .028, 4, c(i + 40)); last = t; }
}

// flood warning post (재해 예경보): steel pole with a pair of horns, a lamp, a control box and a notice
function* post(s, env, out) {
  const { far, near } = out, W = place(s), y = env.H(s.x, s.z), p = tint([.72, .74, .74], .95), blue = [.13, .25, .45]; far.at(s.x, y, s.z, s.yaw); near.at(s.x, y, s.z, s.yaw);
  far.box(0, -.3, 0, .6, .36, .6, tint(CONC, .95)).bar([0, 0, 0], [0, 4.3, 0], .085, .06, 8, p, 1);
  far.box(0, 1.15, .17, .38, .62, .2, [.68, .7, .69], { bottom: true }); near.box(0, 1.22, .275, .3, .46, .012, [.6, .62, .61]).box(.1, 1.42, .285, .025, .09, .02, [.15, .15, .15]);
  far.box(0, 2.15, .1, .86, .66, .03, [.93, .93, .9], { bottom: true }).box(0, 2.62, .118, .86, .19, .004, [.75, .12, .1]);
  far.bar([-.5, 3.7, 0], [.5, 3.7, 0], .025, .025, 5, p, 2);
  for (const k of [-1, 1]) { const x = k * .42; far.bar([x, 3.86, -.12], [x, 3.86, .1], .07, .08, 7, tint(STEEL, 1.15), 2).bar([x, 3.86, .1], [x, 3.84, .42], .08, .2, 9, tint(STEEL, 1.25)); const n = 9; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI; far.tri([x, 3.86, .16], [x + cos(a) * .2, 3.84 + sin(a) * .2, .42], [x + cos(b) * .2, 3.84 + sin(b) * .2, .42], [.2, .2, .2]); } }
  yield;
  far.bar([0, 4.3, 0], [0, 4.36, 0], .1, .1, 8, [.2, .2, .2], 1).mark(0, .5).bar([0, 4.36, 0], [0, 4.58, 0], .085, .07, 8, [.78, .16, .07], 1).mark();
  near.box(0, 2.35, .062, .5, .04, .04, STEEL).box(0, 2.6, .062, .5, .04, .04, STEEL).box(0, .06, 0, .3, .02, .3, STEEL); for (const a of [-.11, .11]) for (const b of [-.11, .11]) near.bar([a, .07, b], [a, .12, b], .014, .014, 5, STEEL, 1);
  text(out, s, W, y, '위험', 0, 2.64, .125, .15, .14, [.97, .97, .95]); text(out, s, W, y, '호우 시 출입금지', 0, 2.42, .12, .36, .11, [.1, .1, .1]); text(out, s, W, y, '물이 갑자기 불어날 수 있습니다', 0, 2.25, .12, .38, .065, [.1, .15, .35]);
  out.solid(s.x, s.z, .3, y + 4);
}

// stream name board: two posts and a green panel with the name of the stream
function* board(s, env, out) {
  const { far, near } = out, W = place(s), y = env.H(s.x, s.z), g = [.11, .29, .24]; far.at(s.x, y, s.z, s.yaw); near.at(s.x, y, s.z, s.yaw);
  for (const x of [-.72, .72]) { far.bar([x, -.3, 0], [x, 2.35, 0], .045, .045, 7, STEEL, 1); near.box(x, -.1, 0, .3, .16, .3, CONC); const p = W(x, 0); out.solid(p[0], p[1], .15, y + 2.3); }
  far.box(0, 1.35, .06, 1.7, .88, .035, g, { bottom: true }).box(0, 1.35, .079, 1.7, .2, .004, [.86, .87, .84]);
  near.box(0, 1.55, .08, 1.7, .02, .004, [.9, .9, .88]); for (const v of [1.5, 2.08]) near.box(0, v, .035, 1.5, .05, .025, STEEL);
  yield; text(out, s, W, y, s.name, 0, 1.7, .083, .52, .36, [.97, .97, .95]); text(out, s, W, y, '한강 수계', 0, 1.395, .086, .22, .11, [.1, .15, .14]);
}

// staff gauge (수위표) at the edge of the water: enamel plate with 5 cm bars, a red band for the dangerous level
function* gauge(s, env, out) {
  const { far, near } = out, W = place(s), y = env.H(s.x, s.z) + .1; far.at(s.x, y, s.z, s.yaw); near.at(s.x, y, s.z, s.yaw);
  far.box(0, -.8, -.09, .26, 3.3, .14, tint(CONC, .85)).box(0, .0, -.012, .2, 2.4, .016, [.92, .92, .89]).box(0, 1.96, -.002, .2, .06, .004, [.78, .12, .1]);
  for (let i = 0; i < 24; i++) { const v = i * .1 + .02, w = i % 5 ? .07 : .12; near.quad([-.1, v, -.0005], [-.1 + w, v, -.0005], [-.1 + w, v + .05, -.0005], [-.1, v + .05, -.0005], i % 10 < 5 ? [.09, .09, .1] : [.7, .1, .08]); }
  yield; for (let i = 1; i < 3; i++) text(out, s, W, y, String(i), .05, i - .06, .001, .035, .12, [.1, .1, .1]);
  out.solid(s.x, s.z, .2, y + 2.5);
}

// barrier gate at the head of a path (하천 진출입 차단기): orange housing with a lamp, striped arm standing up in dry weather
function* gate(s, env, out) {
  const { far, near } = out, W = place(s), y = env.H(s.x, s.z), k = s.e < 0 ? -1 : 1, L = abs(s.e) / 10 + .5, or = [.8, .42, .07], a = 1.36, F = g => g.at(s.x, y, s.z, s.yaw); F(far); F(near);
  far.box(0, -.3, 0, .56, .38, .52, tint(CONC, .95)).box(0, .08, 0, .36, 1.02, .32, or, { top: tint(or, .8) }).box(0, 1.1, 0, .4, .05, .36, [.25, .25, .26]);
  near.box(0, .3, .165, .27, .5, .012, tint(or, .88)).box(.09, .55, .175, .025, .08, .02, [.15, .15, .15]).box(0, .92, .166, .3, .07, .006, [.92, .9, .84]);
  far.bar([-.12 * k, 1.15, 0], [-.12 * k, 1.36, 0], .055, .045, 7, [.2, .2, .2], 1).mark(0, .4).bar([-.12 * k, 1.25, 0], [-.12 * k, 1.37, 0], .062, .055, 7, [.76, .14, .07], 1).mark();
  // the arm turns about a pin on the side of the housing
  const c = cos(a) * k, n = sin(a), z = .22, w = .045, y0 = .9, M = 8, q = (t, o, d) => [c * t - n * o * k, y0 + n * t + abs(c) * o, z + d];
  for (let i = 0; i < M; i++) { const t0 = -.25 + (L + .25) * i / M, t1 = -.25 + (L + .25) * (i + 1) / M, col = i & 1 ? [.92, .91, .88] : [.77, .13, .1], P = [q(t0, -w, .02), q(t1, -w, .02), q(t1, w, .02), q(t0, w, .02)], Q = [q(t0, -w, -.02), q(t1, -w, -.02), q(t1, w, -.02), q(t0, w, -.02)], f = (a, b, c, d) => k > 0 ? far.quad(a, b, c, d, col) : far.quad(d, c, b, a, col);
    f(P[0], P[1], P[2], P[3]); f(Q[3], Q[2], Q[1], Q[0]); f(P[3], P[2], Q[2], Q[3]); f(Q[0], Q[1], P[1], P[0]); if (i === M - 1) f(P[1], Q[1], Q[2], P[2]); }
  far.bar([0, y0, .15], [0, y0, .26], .09, .09, 9, [.25, .25, .26], 1);
  yield;
  // rest post and notice on the other side of the path
  const x = k * (L + .25), p = W(x, .22), h = env.H(...p) - y; if (abs(h) < .8) { far.bar([x, h - .3, .22], [x, h + .86, .22], .04, .04, 6, STEEL, 1).box(x, h + .86, .22, .05, .12, .12, or); out.solid(p[0], p[1], .15, y + h + 1); }
  far.bar([-.42 * k, -.3, 0], [-.42 * k, 2.25, 0], .03, .03, 6, STEEL, 1).box(-.42 * k, 1.55, .045, .6, .62, .02, [.95, .8, .12], { bottom: true });
  const n2 = -.42 * k; text(out, s, W, y, '하천 출입통제', n2, 1.96, .062, .26, .1, [.08, .08, .08]); text(out, s, W, y, '호우 시 차단기가', n2, 1.8, .062, .25, .07, [.08, .08, .08]); text(out, s, W, y, '내려옵니다', n2, 1.68, .062, .16, .07, [.08, .08, .08]);
  out.solid(s.x, s.z, .32, y + 1.2);
}
// distance post of the riverside path: a square post with the kilometres to the mouth of the stream on both sides
function* mark(s, env, out) {
  const y = env.H(s.x, s.z), W = place(s), g = [.13, .30, .42]; out.far.at(s.x, y, s.z, s.yaw).box(0, -.3, 0, .2, 1.5, .14, tint(CONC, 1.08)).box(0, 1.2, 0, .24, .06, .18, tint(CONC, .8)).box(0, .62, 0, .205, .5, .146, g);
  yield; const a = s.name[1] + ' 합류부', b = (s.e / 10).toFixed(1) + ' km'; for (const k of [1, -1]) { const p = W(0, .078 * k), f = [sin(s.yaw) * k, cos(s.yaw) * k]; out.text(b, p[0], p[1], f[0], f[1], .085, y + .76, .075, [.97, .97, .95]); out.text(a, p[0], p[1], f[0], f[1], .09, y + .94, .05, [.97, .97, .95]); }
  out.solid(s.x, s.z, .13, y + 1.2);
}

// corner beside the path (+z): e 0 exercise machines on a rubber floor, 1 pergola with benches
function* corner(s, env, out) {
  const { far, near } = out, W = place(s), h = (x, z) => env.H(...W(x, z)), y = max(h(-3, -1.6), h(3, -1.6), h(-3, 1.6), h(3, 1.6), h(0, 0)), F = g => g.at(s.x, y, s.z, s.yaw), q = i => hash(round(s.x), round(s.z), 50 + i), BL = [.15, .33, .52], YL = [.86, .62, .12], DK = [.2, .2, .21], WD = [.47, .33, .22]; F(far); F(near);
  const bench = (x, z, a) => { for (let i = 0; i < 4; i++) far.box(x + sin(a) * (i - 1.5) * .115, .42, z + cos(a) * (i - 1.5) * .115, 1.5, .045, .095, tint(WD, .9 + q(i) * .25), { yaw: a, bottom: true }); for (const k of [-.55, .55]) far.box(x + cos(a) * k, 0, z - sin(a) * k, .07, .42, .4, tint(STEEL, .6), { yaw: a }); const p = W(x, z); out.solid(p[0], p[1], .4, y + .45); };
  if (s.e) {
    far.mark(1).box(0, -.7, 0, 4.6, .76, 3.4, tint(CONC, .93)).mark();
    for (const x of [-1.8, 1.8]) for (const z of [-1.2, 1.2]) { far.box(x, .06, z, .16, 2.4, .16, WD); near.box(x, .06, z, .24, .14, .24, tint(STEEL, .7)); const p = W(x, z); out.solid(p[0], p[1], .15, y + 2.5); }
    for (const z of [-1.2, 1.2]) far.box(0, 2.42, z, 4.7, .18, .1, tint(WD, .9), { bottom: true }); yield;
    for (let i = 0; i < 12; i++) far.box(-2.2 + i * .4, 2.6, 0, .07, .14, 3.4, tint(WD, .92 + q(10 + i) * .2), { bottom: true });
    for (const z of [-.85, -.5, .5, .85]) near.box(0, 2.74, z, 4.5, .04, .05, tint(WD, .8), { bottom: true });
    bench(0, -.95, 0); bench(-1.45, .15, PI / 2); return;
  }
  far.mark(1).box(0, -.7, 0, 6.6, .75, 3.4, tint(CONC, .8), { top: [.42, .24, .19] }).mark(); near.mark(1); for (const x of [-1.1, 1.1]) near.quad([x - .012, .054, 1.7], [x + .012, .054, 1.7], [x + .012, .054, -1.7], [x - .012, .054, -1.7], [.22, .13, .1]); near.mark();
  // air walker: gantry with two swinging foot plates
  for (const x of [-2.75, -1.75]) far.bar([x, 0, -.55], [x, 1.3, 0], .035, .035, 6, BL).bar([x, 0, .55], [x, 1.3, 0], .035, .035, 6, BL); far.bar([-2.8, 1.3, 0], [-1.7, 1.3, 0], .04, .04, 6, BL, 2);
  for (const [x, a] of [[-2.45, .28], [-2.05, -.28]]) { far.bar([x, 1.3, 0], [x, .32, a], .025, .025, 5, YL).box(x, .28, a, .15, .05, .36, DK, { bottom: true }); near.bar([x, 1.3, 0], [x, 1.62, .18], .018, .018, 5, STEEL, 1); }
  yield; // waist twister: post with a ring to hold and three turning plates
  far.bar([0, 0, 0], [0, 1.25, 0], .06, .05, 8, BL, 1); for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI, b = (i + 1) / 10 * 2 * PI; far.bar([cos(a) * .3, 1.25, sin(a) * .3], [cos(b) * .3, 1.25, sin(b) * .3], .018, .018, 4, YL); }
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5, c = cos(a), d = sin(a); far.bar([0, .16, 0], [c * .62, .12, d * .62], .03, .03, 5, BL).bar([c * .62, .05, d * .62], [c * .62, .2, d * .62], .17, .17, 10, DK, 1); near.bar([0, 1.25, 0], [c * .3, 1.25, d * .3], .014, .014, 4, YL); }
  yield; // arm wheels on a post
  far.bar([2.3, 0, 0], [2.3, 1.7, 0], .055, .045, 7, BL, 1); for (const z of [-.12, .12]) { const n = 12, r = .33, p = i => [2.3 + cos(i / n * 2 * PI) * r, 1.35 + sin(i / n * 2 * PI) * r, z]; for (let i = 0; i < n; i++) far.bar(p(i), p(i + 1), .016, .016, 4, YL); for (let i = 0; i < 3; i++) { const a = p(i * 4 + 1); near.bar([2.3, 1.35, z], a, .012, .012, 4, STEEL).bar(a, [a[0], a[1], z * 2], .016, .016, 5, DK, 1); } }
  bench(1.2, -1.35, 0); for (const x of [-2.25, 0, 2.3]) { const p = W(x, 0); out.solid(p[0], p[1], x ? .35 : .5, y + 1.4); }
}
const MAKE = { k: mark, x: corner, t: toe, o: outfall, s: steps, w: post, n: board, m: gauge, g: gate };
export const build = (s, env, out) => MAKE[s.t](s, env, out);
