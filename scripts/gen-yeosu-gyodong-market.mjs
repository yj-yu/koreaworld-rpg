// Gyodong Market, Yeosu: the long white arcade along the Yeondeung stream.
// Aerial views show about 300 m of white membrane roof in short swelling
// bays, bent twice, with a round dome near the first bridge and another
// half way, a lower white strip on the stream side and the market houses on the other. The model
// follows the mapped lane, whose carriageway stays open under the roof, and
// keeps the mapped houses. Published: fish, dried fish, vegetables and fruit
// by day, cart bars in the evening. Heights, posts, stalls and signs are
// estimated. World axes: +X east, +Z south; ground at the pivot is y = 4.26.
import { BOTH, GLOW, addBox, addQuad, addStrut, finishModel, jitter, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(59734, [.72, .62, .46]), id = 'yeosu-gyodong-market', G0 = 4.26, lerp = (a, c, t) => a + (c - a) * t;
const WHITE = 0xcfd2d0, UNDER = 0xb7bab4, STEEL = 0x8f9698, DARK = 0x3b4042, STONE = 0x858076;
// Lane axis and ground (terrain samples, metres from the pivot level).
const path = [[-48.3, -124], [-25.1, -23.7], [-22, -17.9], [68.7, 114], [72, 115.6], [113.5, 118.2]];
const cum = [0]; for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
const LEN = cum.at(-1), raw = s => { s = Math.max(0, Math.min(LEN, s)); let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const t = (s - cum[i - 1]) / (cum[i] - cum[i - 1]); return [lerp(path[i - 1][0], path[i][0], t), lerp(path[i - 1][1], path[i][1], t)]; };
const dir = s => { const p = raw(s - 5), q = raw(s + 5), l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
const LEVEL = [[0, .1], [10, -.3], [24, .4], [40, 1], [55, 1.3], [110, 1.3], [122, .8], [132, 0], [160, -.8], [180, -1.5], [205, -2.1], [225, -2.6], [245, -2.3], [268, -2.1], [290, -1.4], [312, -.2]];
const lv = s => { let i = 1; while (i < LEVEL.length - 1 && LEVEL[i][0] < s) i++; const [a, c] = [LEVEL[i - 1], LEVEL[i]]; return G0 + lerp(a[1], c[1], Math.max(0, Math.min(1, (s - a[0]) / (c[0] - a[0])))); };
// Point at s along the lane, o metres to the house side, y above the lane.
const P = (s, o, y) => { const c = raw(s), d = dir(s); return [c[0] + d[1] * o, lv(s) + y, c[1] - d[0] * o]; };
const normalY = (a, c, d) => (c[2] - a[2]) * (d[0] - a[0]) - (c[0] - a[0]) * (d[2] - a[2]);
const up = (q, hex, k = 0) => addQuad(b, ...(normalY(q[0], q[1], q[2]) > 0 ? q : q.slice().reverse()), hex, k);
const down = (q, hex, k = 0) => addQuad(b, ...(normalY(q[0], q[1], q[2]) > 0 ? q.slice().reverse() : q), hex, k);
// Block in lane coordinates. The two long sides, the ends and the top.
const block = (s0, s1, o0, o1, y0, y1, hex, k = 0, side = hex) => {
  up([P(s0, o0, y1), P(s1, o0, y1), P(s1, o1, y1), P(s0, o1, y1)], hex, k);
  addQuad(b, P(s1, o1, y0), P(s0, o1, y0), P(s0, o1, y1), P(s1, o1, y1), side, k); addQuad(b, P(s0, o0, y0), P(s1, o0, y0), P(s1, o0, y1), P(s0, o0, y1), side, k);
  const e = typeof side === 'number' ? shade(side, .85) : side; addQuad(b, P(s0, o1, y0), P(s0, o0, y0), P(s0, o0, y1), P(s0, o1, y1), e, k); addQuad(b, P(s1, o0, y0), P(s1, o1, y0), P(s1, o1, y1), P(s1, o0, y1), e, k);
};

// ---- Membrane roof in swelling bays.
const N = Math.round(LEN / 5.4), W = LEN / N, A0 = -5.2, A1 = 3.6, OUT = -8.9, SEG = 6, EAVE = 5;
const near = s => Math.min(1, Math.max(0, (s - 214) / 8)) * Math.min(1, Math.max(0, (276 - s) / 10)); // the house corner at the second bend
const east = s => A1 - 1.3 * near(s);
const arch = (s, j, bulge) => { const t = j / SEG, h = Math.sin(t * Math.PI) ** .75; return P(s, lerp(A0, east(s), t), EAVE + h * 2.1 + bulge * (.25 + .75 * h)); };
for (let i = 0; i < N; i++) {
  const s0 = i * W, s1 = s0 + W, m = (s0 + s1) / 2, hex = jitter(b, WHITE, .035);
  for (let j = 0; j < SEG; j++) {
    up([arch(s0, j, 0), arch(m, j, .62), arch(m, j + 1, .62), arch(s0, j + 1, 0)], hex); up([arch(m, j, .62), arch(s1, j, 0), arch(s1, j + 1, 0), arch(m, j + 1, .62)], shade(WHITE, .95));
    down([arch(s0, j, -.06), arch(s1, j, -.06), arch(s1, j + 1, -.06), arch(s0, j + 1, -.06)], jitter(b, UNDER, .04));
    // Steel arch under the valley.
    const d = dir(s0), w = .11, off = (v, k, y) => [v[0] + d[0] * k, v[1] + y, v[2] + d[1] * k];
    const a = arch(s0, j, -.1), e = arch(s0, j + 1, -.1); down([off(a, -w, -.12), off(a, w, -.12), off(e, w, -.12), off(e, -w, -.12)], STEEL);
    addQuad(b, off(a, w, -.12), off(e, w, -.12), off(e, w, .05), off(a, w, .05), STEEL);
  }
  // Lower strip over the stall row on the stream side, with a scalloped edge.
  const strip = (s, o, y) => P(s, o, y);
  up([strip(s0, OUT, 4.05), strip(m, OUT, 4.3), strip(m, A0, 5.05), strip(s0, A0, 4.95)], shade(WHITE, .97)); up([strip(m, OUT, 4.3), strip(s1, OUT, 4.05), strip(s1, A0, 4.95), strip(m, A0, 5.05)], WHITE);
  down([strip(s0, OUT, 4), strip(s1, OUT, 4), strip(s1, A0, 4.9), strip(s0, A0, 4.9)], UNDER);
  addQuad(b, P(s0, OUT, 3.75), P(s1, OUT, 3.75), P(s1, OUT, 4.1), P(s0, OUT, 4.1), i % 2 ? 0x4c7f93 : 0x5c8ea0); addQuad(b, P(s1, OUT + .02, 3.75), P(s0, OUT + .02, 3.75), P(s0, OUT + .02, 4.1), P(s1, OUT + .02, 4.1), 0x86979b);
  // Posts and an eaves beam.
  for (const [o, y] of [[OUT + .25, 4.05], [A0, 5], ...(i % 2 ? [] : [[east(s0), 5]])]) addStrut(b, P(s0, o, -1.4), P(s0, o, y), .1, o > 0 ? STEEL : 0xaeb3b2);
  if (i % 2 === 0) { const w = Math.min(2 * W, LEN - s0); for (const o of [A0, null]) addStrut(b, P(s0, o ?? east(s0), EAVE - .06), P(s0 + w, o ?? east(s0 + w), EAVE - .06), .08, STEEL); down([P(m - .5, -1, 6.2), P(m + .5, -1, 6.2), P(m + .5, -.7, 6.2), P(m - .5, -.7, 6.2)], 0xfff0d0, GLOW); }
}
for (const o of [OUT + .25, A0, A1]) addStrut(b, P(LEN, o, -1.4), P(LEN, o, o === OUT + .25 ? 4.05 : 5), .1, STEEL);

// Domes: one by the first bridge, one half way along the straight part.
for (const s of [98.5, 201.5]) {
  const c = P(s, -.8, 0), M = 14, R = 5, r = (i, q, y) => { const a = i / M * Math.PI * 2; return [c[0] + Math.cos(a) * q, c[1] + y, c[2] + Math.sin(a) * q]; };
  const prof = [[R, 5.3], [R, 7], [R * .86, 8.3], [R * .5, 9.25], [.01, 9.6]];
  for (let i = 0; i < M; i++) { for (let k = 0; k < 4; k++) addQuad(b, r(i + 1, ...prof[k]), r(i, ...prof[k]), r(i, ...prof[k + 1]), r(i + 1, ...prof[k + 1]), k ? jitter(b, WHITE, .03) : 0x9db3b9); addStrut(b, r(i, R + .02, 7), r(i + 1, R + .02, 7), .12, STEEL); }
}

// ---- Stream side: quay wall and the row of open pitches.
for (let i = 0; i < N; i++) { const s0 = i * W, s1 = s0 + W; up([P(s0, OUT - .2, .1), P(s1, OUT - .2, .1), P(s1, -4.4, .1), P(s0, -4.4, .1)], jitter(b, 0x86827a, .06)); addQuad(b, P(s0, OUT - .2, -1.7), P(s1, OUT - .2, -1.7), P(s1, OUT - .2, .22), P(s0, OUT - .2, .22), jitter(b, STONE, .08)); addQuad(b, P(s1, -4.4, -.5), P(s0, -4.4, -.5), P(s0, -4.4, .1), P(s1, -4.4, .1), 0x9d978b); addStrut(b, P(s0, OUT + .1, 1.1), P(s1, OUT + .1, 1.1), .04, STEEL); }
const CLOTH = [0x4c7f93, 0x8a4a3a, 0x4f6d62, 0x9a8a5a, 0x46607a], heap = (s, o, y, r, h, hex) => { const M = 6, c = P(s, o, y), q = i => [c[0] + Math.cos(i / M * 6.2832) * r, c[1], c[2] + Math.sin(i / M * 6.2832) * r]; for (let i = 0; i < M; i++) addQuad(b, q(i + 1), q(i), [c[0], c[1] + h, c[2]], [c[0], c[1] + h, c[2]], hex); };
const basin = (s, o, y, r, hex, fill) => { const M = 6, c = P(s, o, y), q = (i, w, h) => [c[0] + Math.cos(i / M * 6.2832) * w, c[1] + h, c[2] + Math.sin(i / M * 6.2832) * w]; for (let i = 0; i < M; i++) addQuad(b, q(i + 1, r * .8, 0), q(i, r * .8, 0), q(i, r, .24), q(i + 1, r, .24), hex); heap(s, o, y + .17, r * .95, .16, fill); };
const pitches = [];
for (let i = 0; i < N; i++) {
  if ([8, 17, 18, 41].includes(i) || i % 11 === 6) continue; // gaps at the footbridges and lanes
  const a = i * W + .55, e = a + W - 1.1, kind = i % 5, c = CLOTH[(i * 3) % 5]; pitches.push([a, e]);
  if (kind === 0 || kind === 3) { // fish on ice
    block(a, e, -7, -5.7, .1, .82, 0xc0cacb, 0, c);
    for (let k = 0; k < 9; k++) { const s = a + .3 + k * (e - a - .6) / 8, o = -6.35 + (k % 2) * .5 - .25, h = jitter(b, [0x5e737d, 0x9a5f4e, 0x86908e][(i + (k >> 2)) % 3], .12); up([P(s - .02, o - .24, .9), P(s + .1, o, .93), P(s + .02, o + .24, .9), P(s - .1, o, .93)], h); }
    block(a + .3, a + 1.2, -8.3, -7.7, .1, .7, 0xb9beb9);
  } else if (kind === 1) { // rubber basins of shellfish
    for (let k = 0; k < 5; k++) basin(a + .4 + k * .82, -5.75 - (k % 2) * .72, .1, .36, k % 2 ? 0x40657a : 0x7d3a30, jitter(b, [0x35393b, 0x9c8b6b, 0x7f6f55][k % 3], .15));
    block(a + 1.2, a + 2.2, -8, -7.4, .1, .55, 0x77878b);
  } else if (kind === 2) { // vegetables and fruit in crates on two steps
    for (let r = 0; r < 2; r++) { block(a, e, -6.5 - r * .8, -5.7 - r * .8, .1, .5 + r * .32, 0x7d6850); for (let k = 0; k < 5; k++) heap(a + .45 + k * (e - a - .9) / 4, -6.1 - r * .8, .5 + r * .32, .38, .28, jitter(b, [0x6f8050, 0xb06a2c, 0xc4c1a8, 0x9a4a2c, 0x55693f][(k + r * 2 + i) % 5], .1)); }
  } else { // dried fish: racks of hanging pieces over a low table
    block(a, e, -7, -5.9, .1, .75, 0xb39c72, 0, 0x7d6850); for (const s of [a, e]) addStrut(b, P(s, -6.9, .1), P(s, -6.9, 2.3), .035, DARK); addStrut(b, P(a, -6.9, 2.3), P(e, -6.9, 2.3), .03, DARK);
    for (let k = 0; k < 8; k++) { const s = a + .3 + k * (e - a - .6) / 7, h = jitter(b, k % 3 ? 0xa58d62 : 0x8b6f58, .12), q = [P(s - .13, -6.88, 1.5), P(s + .13, -6.88, 1.5), P(s + .05, -6.88, 2.28), P(s - .05, -6.88, 2.28)]; addQuad(b, ...q, h); addQuad(b, ...q.slice().reverse(), h); }
    for (let k = 0; k < 4; k++) heap(a + .5 + k * (e - a - 1) / 3, -6.4, .75, .36, .2, jitter(b, 0x8f8066, .15));
  }
}

// ---- Names: gates at both ends and boards on the stream side.
const face = (s, o, y, out) => { const c = P(s, o, 0); return (u, h, d = 0) => [c[0] + out[1] * u + out[0] * d, c[1] + h, c[2] - out[0] * u + out[1] * d]; };
const board = (f, w, y, h, text, size) => { const q = (u, v, d) => f(u, v, d); addQuad(b, q(-w, y, .2), q(w, y, .2), q(w, y + h, .2), q(-w, y + h, .2), 0x24505f); addQuad(b, q(w, y, 0), q(-w, y, 0), q(-w, y + h, 0), q(w, y + h, 0), 0x3f4d50); addQuad(b, q(-w, y + h, .2), q(w, y + h, .2), q(w, y + h, 0), q(-w, y + h, 0), 0x3f4d50); addQuad(b, q(-w, y, 0), q(w, y, 0), q(w, y, .2), q(-w, y, .2), 0x3f4d50); for (const s of BOTH) { const x = s > 0 ? [q(w, y, .2), q(w, y, 0), q(w, y + h, 0), q(w, y + h, .2)] : [q(-w, y, 0), q(-w, y, .2), q(-w, y + h, .2), q(-w, y + h, 0)]; addQuad(b, ...x, 0x3f4d50); } signText(b, f, text, 0, y + (h - size) / 2, size, { d: .23, bucket: GLOW, hex: 0xf0e8d2, gap: .3, w: .13 }); };
{ const d0 = dir(0), d1 = dir(LEN);
  for (const [s, out] of [[0, [-d0[0], -d0[1]]], [LEN, d1]]) { const f = face(s, -.8, 0, out); board(f, 4.6, 5.15, 1.5, '여수 교동시장', 1); for (const u of [-4.4, 4.4]) for (const d of [.05]) addStrut(b, f(u, -1.4, d), f(u, 6.6, d), .16, 0x4c7f93); }
  for (const s of [60, 150, 232]) { const d = dir(s); board(face(s, OUT, 0, [-d[1], d[0]]), 4.4, 4.2, 1.35, '교동시장', .95); }
}
await finishModel(b, id, { quantum: .004, slack: .012, fine: 1 });
// Lane coordinates for the collision list.
if (process.env.COLL) { const at = (s, o) => { const p = P(s, o, 0); return [+p[0].toFixed(2), +p[2].toFixed(2)]; }, c = [];
  for (const [a, e] of pitches) c.push({ pts: [at(a, -7), at(e, -7), at(e, -5.6), at(a, -5.6)], h: +(lv((a + e) / 2) + .85).toFixed(2), low: +(lv((a + e) / 2) - 1).toFixed(2) });
  for (let i = 0; i < 24; i++) { const s0 = LEN * i / 24, s1 = LEN * (i + 1) / 24, y = lv((s0 + s1) / 2); c.push({ pts: [at(s0, A0), at(s1, A0), at(s1, east(s1)), at(s0, east(s0))], h: +(y + 7).toFixed(2), low: +(y + 5).toFixed(2) }, { pts: [at(s0, OUT), at(s1, OUT), at(s1, A0), at(s0, A0)], h: +(y + 4.6).toFixed(2), low: +(y + 4).toFixed(2) }); }
  (await import('node:fs')).writeFileSync(process.env.COLL, JSON.stringify(c)); }
