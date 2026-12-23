// Taekwondowon, Muju: the round T1 Arena (4,571 seats) with its three-lobed
// pinwheel roof, and south of it the parking terrace with a planted deck and the
// white service block with a drum. Plan, roof pattern, solar panels and colours
// follow a view from above; heights come from the shadow and the mapped height,
// and the glass drum, doors and parking front are estimates.
// Two draws. Pivot at the arena centre, ground there is y = 8, front (+z) faces
// the plaza and the deck.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, HUE, addBox, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';

const b = startModel(4571, [.5, .47, .4]), id = 'muju-taekwondowon', mix = (a, c, t) => a + (c - a) * t;
const G = 8, L = G + 6.2, RIM = G + 23.5, R = 50.3, RAD = Math.PI / 180;
const white = 0xc9c7bf, cream = 0xc6bfb0, glass = 0x3d5a69, stone = 0x8d8779, slab = 0x9d988c, metal = 0x868d90, trim = 0x5f676b;
function edge(p, q) {
  const dx = q[0] - p[0], dz = q[1] - p[1], len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
  return { len, f: (u, y, d = 0) => [p[0] + ux * u - uz * d, y, p[1] + uz * u + ux * d] };
}
const pol = (a, r, y) => [r * Math.cos(a * RAD), y, r * Math.sin(a * RAD)], p2 = (a, r) => [r * Math.cos(a * RAD), r * Math.sin(a * RAD)];

// Roof: three spiral edges from the centre to the rim. Each lobe is high along
// its own edge and falls towards the next one, so every edge is a glazed step.
const TAB = [[0, -24], [.15, -15], [.29, -6], [.42, 5], [.54, 15], [.66, 23], [.76, 32], [.875, 45], [.945, 66], [.985, 92], [1, 128]];
const TURN = -37; // bearing of the model against north
const arc = r => { for (let i = 1; i < TAB.length; i++) if (r <= TAB[i][0]) return mix(TAB[i - 1][1], TAB[i][1], (r - TAB[i - 1][0]) / (TAB[i][0] - TAB[i - 1][0])); return 128; };
const rise = r => 5.4 * Math.min(1, r / .24) * (r > .9 ? 1 - .85 * ((r - .9) / .1) ** 1.6 : 1);
const roofY = (r, s) => RIM + 1.4 + 1.8 * (1 - r * r) + rise(r) * (1 - s) ** 1.15;
const inv = d => { let lo = 0, hi = 1; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; arc(m) < d ? lo = m : hi = m; } return hi; };
// Rings close up towards the rim, where the spiral runs almost along it.
const ring = [0, .08, .16, .29, .42, .54, .66, .76, ...[41, 48, 55, 62, 69, 76, 83, 90, 97, 104, 111, 119].map(inv), 1], K = 13;
for (let l = 0; l < 3; l++) {
  const v = (r, s) => pol(arc(r) + TURN + 120 * (l + s), r * (R - .9), roofY(r, s)), sk = k => (k / K) ** 1.25;
  for (let i = 1; i < ring.length; i++) for (let k = 0; k < K; k++) {
    const a = v(ring[i - 1], sk(k)), c = v(ring[i], sk(k)), d = v(ring[i], sk(k + 1)), e = v(ring[i - 1], sk(k + 1)), h = jitter(b, cream, .025);
    if (i > 1) addQuad(b, e, d, c, a, h); else addTri(b, a, d, c, h);
  }
  // Glazed step under the raised edge, with a white lip.
  const N = 22; for (let i = 0; i < N; i++) {
    const r0 = .02 + .98 * i / N, r1 = .02 + .98 * (i + 1) / N, hi0 = v(r0, 0), hi1 = v(r1, 0), lo = (p, r) => { const o = Math.hypot(p[0], p[2]) || 1; return [p[0], roofY(r, 1) - .3, p[2]]; }, w = (p, y) => [p[0], p[1] + y, p[2]];
    addQuad(b, lo(hi0, r0), w(hi0, -.6), w(hi1, -.6), lo(hi1, r1), jitter(b, i % 2 ? 0x46636f : 0x527280, .08), i % 3 === 1 ? GLOW : 0);
    addQuad(b, w(hi0, -.62), w(hi0, .28), w(hi1, .28), w(hi1, -.62), white); addQuad(b, w(hi1, .28), w(hi1, -.1), w(hi0, -.1), w(hi0, .28), white);
  }
  // Solar panels in a band inside the raised edge.
  const pt = []; for (let d = 6; d <= 124; d += 2) { let r = .4; while (r < 1 && arc(r) < d) r += .002; pt.push(p2(d + TURN + 120 * l, Math.min(r, .955) * R)); }
  const len = [0]; for (let i = 1; i < pt.length; i++) len.push(len[i - 1] + Math.hypot(pt[i][0] - pt[i - 1][0], pt[i][1] - pt[i - 1][1]));
  const on = (s, d) => { let i = 1; while (i < len.length - 1 && len[i] < s) i++; const t = (s - len[i - 1]) / (len[i] - len[i - 1]), p = pt[i - 1], q = pt[i], n = Math.hypot(q[0] - p[0], q[1] - p[1]), x = mix(p[0], q[0], t) - (q[1] - p[1]) / n * d, z = mix(p[1], q[1], t) + (q[0] - p[0]) / n * d;
    const r = Math.min(1, Math.hypot(x, z) / (R - .9)); let a = Math.atan2(z, x) / RAD - TURN - 120 * l - arc(r); a = ((a % 360) + 360) % 360; return [x, roofY(r, Math.min(1, a / 120)) + .24, z]; };
  const total = len[len.length - 1], cols = 26, w = total / cols;
  for (let i = 0; i < cols; i++) for (let j = 0; j < 4; j++) {
    const t = i / cols, wide = 9.6 * Math.min(1, .45 + t * 2.4, .3 + (1 - t) * 4), d0 = 1.9 + j * wide / 4, d1 = d0 + wide / 4 - .42, a = i * w + .12, c = (i + 1) * w - .12;
    addQuad(b, on(a, d1), on(c, d1), on(c, d0), on(a, d0), jitter(b, 0x5d6670, .08));
  }
}
// Rim: white fascia, gutter and soffit.
const M = 72;
for (let i = 0; i < M; i++) {
  const a = i * 5, c = a + 5, q = (r0, y0, r1, y1, hex) => addQuad(b, pol(c, r0, y0), pol(a, r0, y0), pol(a, r1, y1), pol(c, r1, y1), hex);
  q(R + .5, RIM - .9, R + .5, RIM + .9, white); q(R - .9, RIM + .35, R - .9, RIM + 2.4, 0x7d8482); addQuad(b, pol(a, R + .5, RIM + .9), pol(a, R - .4, RIM + .9), pol(c, R - .4, RIM + .9), pol(c, R + .5, RIM + .9), white);
  addQuad(b, pol(a, R - .4, RIM + .5), pol(a, R - 1, RIM + .5), pol(c, R - 1, RIM + .5), pol(c, R - .4, RIM + .5), 0x6f7674);
  addQuad(b, pol(a, 46.8, RIM - .85), pol(a, R + .5, RIM - .85), pol(c, R + .5, RIM - .85), pol(c, 46.8, RIM - .85), i % 6 === 2 ? 0xb3ada0 : 0x9b968c, i % 6 === 2 ? GLOW : 0);
}
// Glass drum with white fins on a stone base; the lower floor shows on the pond side.
const DOOR = i => i >= 16 && i < 20;
for (let i = 0; i < M; i++) {
  const e = edge(p2((i + 1) * 5, 47.2), p2(i * 5, 47.2)), n = e.len, front = i > 6 && i < 29, low = edge(p2((i + 1) * 5, 48.4), p2(i * 5, 48.4));
  panel(b, low.f, 0, low.len, 0, L, 0, jitter(b, stone, .05));
  if (!front) { const on = b.rng() < .3; panel(b, low.f, .35, low.len - .35, G + 1, G + 4.6, .05, on ? shade(HUE.glassPale, .9) : jitter(b, glass, .12), on ? GLOW : 0); }
  addQuad(b, low.f(0, L, 0), low.f(low.len, L, 0), e.f(n, L, 0), e.f(0, L, 0), slab);
  const ys = [L, L + 4.6, L + 9, L + 13.2, RIM - .8];
  for (let j = 0; j < 4; j++) { if (j === 0 && DOOR(i)) continue; const on = b.rng() < (j ? .16 : .5); panel(b, e.f, 0, n, ys[j], ys[j + 1], 0, on ? shade(HUE.glassPale, .85 + b.rng() * .3) : jitter(b, glass, .13), on ? GLOW : 0); if (j) panel(b, e.f, 0, n, ys[j] - .45, ys[j] + .45, .08, j === 1 ? white : metal); }
  if (!DOOR(i)) for (const u of [0, n / 2]) panel(b, e.f, u - .06, u + .06, L, L + 4.6, .06, metal);
  const f = (u, y, d) => e.f(u, y, d); panel(b, f, -.17, .17, L + 4.6, RIM - .8, .95, white); addQuad(b, f(-.17, L + 4.6, 0), f(-.17, L + 4.6, .95), f(-.17, RIM - .8, .95), f(-.17, RIM - .8, 0), shade(white, .85)); addQuad(b, f(.17, L + 4.6, .95), f(.17, L + 4.6, 0), f(.17, RIM - .8, 0), f(.17, RIM - .8, .95), shade(white, .85));
  if (front && (i < 13 || i > 22)) handrail(b, [low.f(0, L, -.1), low.f(low.len, L, -.1)], { h: 1.1, step: 4.2, rails: 2 });
}
// Entrance: terrace on the slope, steps at both ends, canopy, doors and name.
{
  const W = 21, Z = 60, P = []; for (let a = 64; a <= 116; a += 13) P.push(p2(a, 48.3)); const top = [[W, Z], [W, P[0][1]], ...P, [-W, P[4][1]], [-W, Z]];
  for (let i = 1; i < top.length - 1; i++) addTri(b, [top[0][0], L, top[0][1]], [top[i][0], L, top[i][1]], [top[i + 1][0], L, top[i + 1][1]], slab);
  panel(b, edge([-W, Z], [W, Z]).f, 0, 2 * W, 0, L, 0, stone); for (let i = 0; i < 13; i++) for (const z of [51.5, 55.7]) addQuad(b, [-W + .6 + i * 3.08, L + .03, z + 3.8], [-W + 3.4 + i * 3.08, L + .03, z + 3.8], [-W + 3.4 + i * 3.08, L + .03, z], [-W + .6 + i * 3.08, L + .03, z], jitter(b, slab, .1));
  for (const s of BOTH) { const n = 18, x = i => s * (W + i * .42), z0 = 48, z1 = Z; for (let i = 0; i < n; i++) { const y = L - i * .17, a = [x(i), y, z1], c = [x(i), y, z0], d = [x(i + 1), y, z0], e = [x(i + 1), y, z1], lo = p => [p[0], p[1] - .17, p[2]], h = jitter(b, slab, .05); if (s > 0) { addQuad(b, a, e, d, c, h); addQuad(b, lo(e), lo(d), d, e, shade(slab, .75)); } else { addQuad(b, e, a, c, d, h); addQuad(b, lo(d), lo(e), e, d, shade(slab, .75)); } addQuad(b, ...(s > 0 ? [[a[0], 0, z1], [e[0], 0, z1], e, a] : [[e[0], 0, z1], [a[0], 0, z1], a, e]), stone); } handrail(b, [[x(0), L, 54], [x(n), L - n * .17, 54]], { h: 1, step: 2.6, rails: 2 }); }
  addBox(b, -14, 14, L + 4.7, L + 6.5, 45, 54.6, white, 0, { bottom: true }); for (const x of [-12.5, -4.2, 4.2, 12.5]) addStrut(b, [x, L, 53.4], [x, L + 4.7, 53.4], .26, metal);
  const f = edge([-14, 54.6], [14, 54.6]).f, s = 1.25, by = L + 4.98, c = 0x2f4a72, d = .06, q = (u0, u1, v0, v1) => panel(b, f, 14 + u0, 14 + u1, by + v0 * s, by + v1 * s, d, c);
  signText(b, f, '태권도원', 14 - 5.4, by, s, { d, hex: c, w: .13, gap: .2 }); q(-1.05, -.05, .84, 1); q(-.65, -.45, 0, .84); q(.5, .7, 0, 1); q(.25, .5, .72, .86); signText(b, f, '경기장', 14 + 4, by, s, { d, hex: c, w: .13, gap: .2 });
  for (let i = 16; i < 20; i++) { const e = edge(p2((i + 1) * 5, 47.2), p2(i * 5, 47.2)); panel(b, e.f, 0, e.len, L + 3, L + 4.6, 0, 0x8fa0a0, GLOW); for (let k = 0; k < 2; k++) { const u = .1 + k * 2.03; panel(b, e.f, u, u + 1.9, L, L + 2.9, 0, 0x9fa99c, GLOW); panel(b, e.f, u + .92, u + .98, L, L + 2.9, .05, trim); bar(b, e.f, u + 1.05, u + 1.12, L + .8, L + 1.8, .02, .14, HUE.steel); } bar(b, e.f, 0, e.len, L + 2.9, L + 3.06, 0, .15, trim); }
}
// Landing over the pond on the far side and the ramped yard in the west.
{ const a = edge(p2(-52, 47), p2(-58, 47)); const P = [p2(-65, 48), p2(-62.5, 56), p2(-44, 56.5), p2(-42, 48)], y = G + .6; for (const [i, j] of [[0, 1], [1, 2], [2, 3]]) panel(b, edge(P[i], P[j]).f, 0, edge(P[i], P[j]).len, 0, y, 0, stone); addQuad(b, ...[P[3], P[2], P[1], P[0]].map(p => [p[0], y, p[1]]), slab); handrail(b, [P[0], P[1], P[2], P[3]].map(p => [p[0], y, p[1]]), { h: 1.1, step: 3.5, rails: 2 }); }

// Parking terrace: planted rows and brick bays on a deck, open bays towards the plaza.
const D = [[-38.6, 116.4], [-39.9, 167], [84.6, 164], [105, 152], [117.3, 129], [112.4, 98.8], [99.8, 92], [81.9, 105.5], [82.6, 112.4]], T = G + 16;
const z0 = u => mix(116.4, 112.4, (u + 38.6) / 121.2);
{
  const face = [...D].map((p, i) => [p, D[(i + 1) % D.length]]);
  face.forEach(([p, q], i) => { const e = edge(p, q); panel(b, e.f, 0, e.len, 0, T + .5, 0, i === 8 ? 0x8a857a : stone); bar(b, e.f, 0, e.len, T - .3, T + .9, -.35, .3, 0xa19c90); addQuad(b, e.f(e.len, T, -.35), e.f(0, T, -.35), e.f(0, T + .9, -.35), e.f(e.len, T + .9, -.35), 0x908b80); if (i === 8 || i === 7) return; });
  const f = edge(D[8], D[0]).f; for (let i = 0; i < 14; i++) if (i > 7) { const u = 3 + i * 8.4; for (const y of [T - 3.2, T - 6]) { panel(b, f, u, u + 7, y, y + 1.9, .05, 0x34393a); panel(b, f, u + 3.3, u + 3.7, y, y + 1.9, .1, 0x9b968b); } }
  for (const i of [3, 4, 5, 6, 7, 8, 0]) { const o = D[2], p = D[i], q = D[(i + 1) % D.length]; addTri(b, [o[0], T - .06, o[1]], [q[0], T - .06, q[1]], [p[0], T - .06, p[1]], 0x74744f); addTri(b, [o[0], T - .06, o[1]], [p[0], T - .06, p[1]], [q[0], T - .06, q[1]], 0x74744f); }
  // Deck surface in strips parallel to the plaza edge.
  const X = z => z < 130 ? [-38.9, 116] : z < 152 ? [-39.4, mix(116.7, 105, (z - 130) / 22)] : [-39.7, mix(105, 84.6, (z - 152) / 12)], grass = 0x74744f, brick = 0x8d735b, tan = 0x8f8763;
  const Q = [[0, grass], [6, 0x6d6a4c], [13, brick], [16.8, 0x555b38], [17.8, tan], [22, brick], [31, 0x555b38], [32, brick], [36, tan], [42, grass], [50.2, grass]];
  for (let k = 0; k < Q.length - 1; k++) for (let i = 0; i < 10; i++) {
    const at = (o, t) => { const z = 116.4 + o, x = X(z), u = mix(x[0], Math.min(x[1], o < 1 ? 82 : 116.5), t); return [u, T + .02, Math.max(z - 4 * (u + 38.6) / 121 * (1 - o / 70), 0)]; };
    const a = at(Q[k][0], i / 10), c = at(Q[k + 1][0], i / 10), d = at(Q[k + 1][0], (i + 1) / 10), e = at(Q[k][0], (i + 1) / 10), hedge = Q[k][1] === 0x555b38, h = jitter(b, Q[k][1], .06);
    if (!hedge) addQuad(b, c, d, e, a, h);
    else { addQuad(b, c, d, e, a, 0x8a8062); if (i !== 3) { const y = T + .75, m = 1.2, n = Math.min(c[2], d[2]); addBox(b, a[0] + m, e[0] - m, T, y, n - .9, n - .1, jitter(b, 0x4e5535, .08)); } }
  }
  addTri(b, [82, T + .02, 112.6], [111, T + .02, 112], [112, T + .02, 99.2], tan); addTri(b, [82, T + .02, 112.6], [112, T + .02, 99.2], [99.8, T + .02, 92.4], tan); addTri(b, [82, T + .02, 112.6], [99.8, T + .02, 92.4], [82.2, T + .02, 105.6], tan);
  // Paved crossing between the two stair houses.
  addBox(b, 6.6, 10.4, T, T + .08, 118, 164.5, 0xaaa79c); for (const [x, z] of [[2.5, 118.6], [11.9, 163.8]]) { addBox(b, x - 4.4, x + 4.4, T, T + 3.2, z - 2, z + 2, white); addBox(b, x - 4.8, x + 4.8, T + 3.2, T + 3.55, z - 2.4, z + 2.4, 0xbdbbb4); const s = z < 140 ? edge([x - 4.4, z + 2], [x + 4.4, z + 2]) : edge([x + 4.4, z - 2], [x - 4.4, z - 2]); panel(b, s.f, .8, 8, T + .1, T + 2.7, .04, glass); for (const u of [3.2, 5.6]) panel(b, s.f, u - .06, u + .06, T + .1, T + 2.7, .07, metal); }
}
// White service block with a drum and a stair tower towards the plaza.
{
  const y = T + 1.8, P = [[15.2, 93.4], [15.6, 112.6], [69.9, 113.1], [68.4, 93.4]]; P.forEach((p, i) => { const e = edge(p, P[(i + 1) % 4]); panel(b, e.f, 0, e.len, 0, y, 0, i % 2 ? jitter(b, white, .02) : shade(white, .97)); bar(b, e.f, 0, e.len, y, y + .7, -.4, .08, white); });
  addQuad(b, [15.6, y, 112.6], [69.9, y, 113.1], [68.4, y, 93.4], [15.2, y, 93.4], 0xbdbcb6);
  const f = edge([68.4, 93.4], [15.2, 93.4]), n = 13, w = 4; for (let i = 0; i < n; i++) for (const h of [T - 7.4, T - 3.2]) { const on = b.rng() < .35; panel(b, f.f, .6 + i * w, .6 + i * w + 3.7, h, h + 3, .05, on ? HUE.glassPale : jitter(b, glass, .1), on ? GLOW : 0); panel(b, f.f, 2.4 + i * w, 2.5 + i * w, h, h + 3, .1, metal); }
  { const e = edge(P[0], P[1]); for (const u of [2.4, 7.8, 13.2]) for (const h of [T - 7.4, T - 3.2]) { panel(b, e.f, u, u + 3.6, h, h + 2.6, .05, h < T - 5 ? glass : shade(HUE.glassPale, .8)); panel(b, e.f, u + 1.75, u + 1.85, h, h + 2.6, .09, metal); } }
  addBox(b, 32.6, 42.8, y, y + 2.6, 99.4, 104.4, 0xa9aba7); addBox(b, 33.4, 42, y + 2.6, y + 2.75, 100.2, 103.6, 0x596064); addBox(b, 45, 47.4, y, y + 1.4, 98.6, 101, 0x8d9290);
  const N = 24, C = [59.4, 103.2], q = i => [C[0] + 8.4 * Math.cos(i / N * 2 * Math.PI), C[1] + 8.4 * Math.sin(i / N * 2 * Math.PI)], h = y + 3.4;
  for (let i = 0; i < N; i++) { const e = edge(q(i + 1), q(i)); panel(b, e.f, 0, e.len, y, h, 0, white); addTri(b, [C[0], h + .25, C[1]], [q(i + 1)[0], h, q(i + 1)[1]], [q(i)[0], h, q(i)[1]], shade(white, 1.04)); if (i % 2) panel(b, e.f, .3, e.len - .3, y + 1.6, y + 2.4, .05, glass); }
  addBox(b, 12.6, 15.2, 0, T + .6, 80.5, 93.4, white); panel(b, edge([12.6, 80.5], [12.6, 93.4]).f, 1, 12, T - 3.2, T - 1, .04, glass); addBox(b, 12.4, 15.4, T + .6, T + .9, 80.3, 93.4, 0xbdbbb4);
}
await finishModel(b, id, { fine: 1, quantum: .0055 });
