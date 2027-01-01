// Single things that stand on one or a few tops: a view deck, the transmitter of Moaksan, the worn stele of Gamaksan, the carved rock of Cheonwangbong,
//   the pebbles and hollows in the conglomerate of Cheongnyangsan.
// Facts: decks on Baegunsan (Gwangyang) and Jeoksangsan, the transmitter on Moaksan, the stele on its stone platform on Gamaksan (Forest Service book);
//   the carved rock: 4.2 m wide, 1.9 m high, 392 characters, cut in 1924, right below the summit (korea.kr news 148932598).
// ESTIMATES: the deck of Sinbulsan, all sizes not named here, all places round the top. The characters are drawn as strokes that cannot be read.
import { hash, tint, mix } from '../nature/kit.js';
import { gentle, block, plate } from '../nature/hill-tops.js';
const { sin, cos, PI, max, min, hypot } = Math, WOOD = [.5, .41, .31], RAIL = [.4, .305, .22], STEEL = [.62, .64, .65], RED = [.72, .16, .12], WHITE = [.88, .88, .86];
/** A frame at the top that looks down the gentle side: at(u to the right, v ahead) -> [x, z] */
export function frame(s, H) { const yaw = gentle(H, s.x, s.z); return { yaw, at: (u, v) => [s.x + cos(yaw) * u + sin(yaw) * v, s.z - sin(yaw) * u + cos(yaw) * v] }; }
/** First of these places [u, v] that is free within r, or null */
export function* place(F, env, r, list) { for (const [u, v] of list) { const [x, z] = F.at(u, v); if (env.free(x, z, r)) return { x, z, u, v }; yield; } return null; }

/** View deck, 5 x 3.4 m, level on posts, with a rail on the three open sides and a bench */
export function* deck(s, env, out) {
  const F = frame(s, env.H), S = (s.parts.sheet || 4) + 1.5, p = yield* place(F, env, 2.6, [[S + 2, -1], [-S - 2, -1], [S, -S], [-S, -S], [0, -S - 3], [S + 5, 0], [-S - 5, 0]]); if (!p) return;
  const { far, near } = out, w = 2.5, d = 1.7, yaw = p.u > 0 ? F.yaw + PI / 2 : p.u < 0 ? F.yaw - PI / 2 : F.yaw + PI, c = cos(yaw), q = sin(yaw), W = (a, b) => [p.x + c * a + q * b, p.z - q * a + c * b], C = [[-w, -d], [w, -d], [w, d], [-w, d], [0, -d], [0, d]].map(([a, b]) => env.H(...W(a, b)));
  const y = env.H(...W(0, -d)) + .16, top = max(y, Math.max(...C) + .1); if (top - Math.min(...C) > 4) return; for (const o of [far, near]) o.at(p.x, top, p.z, yaw);
  for (let i = 0; i < 12; i++) far.box(0, -.05, -d + (i + .5) * d / 6, w * 2, .05, d / 6 - .012, tint(WOOD, .85 + .25 * hash(s.seed, i, 1))); yield;
  for (const [a, b] of [[-w, -d], [w, -d], [w, d], [-w, d], [0, -d], [0, d]]) { const [x, z] = W(a, b), g = env.H(x, z) - top - .3; far.box(a * .97, g, b * .95, .12, -g - .05, .12, tint(RAIL, .85)); }
  const post = (a, b) => far.box(a, 0, b, .09, 1.1, .09, RAIL), bar = (a, b, a1, b1, h) => far.bar([a, h, b], [a1, h, b1], .04, .04, 4, RAIL);
  for (const a of [-w, -w / 3, w / 3, w]) post(a, d); for (const e of [-w, w]) { post(e, 0); post(e, -d); bar(e, -d, e, d, 1.08); near.bar([e, .6, -d], [e, .6, d], .025, .025, 4, RAIL); }
  bar(-w, d, w, d, 1.08); for (const h of [.35, .7]) near.bar([-w, h, d], [w, h, d], .025, .025, 4, RAIL);
  near.box(0, .4, d - .55, 1.7, .06, .36, tint(WOOD, 1.1)).box(-.65, 0, d - .55, .08, .4, .3, RAIL).box(.65, 0, d - .55, .08, .4, .3, RAIL);
  out.path(p.x, p.z, top, yaw, [[-w, 0], [0, 0], [w, 0]], d, 0); for (const [a, b] of [[-w, d], [-w / 2, d], [0, d], [w / 2, d], [w, d], [-w, 0], [w, 0]]) out.solid(...W(a, b), .12, top + 1.1);
}
/** Lattice mast of a transmitter: s.parts.mast metres high, red and white by sevenths, with drum aerials and an equipment hut */
export function* mast(s, env, out) {
  const F = frame(s, env.H), p = yield* place(F, env, 3, [[0, -16], [12, -12], [-12, -12], [18, 0], [-18, 0], [0, -24]]); if (!p) return;
  const { far, near } = out, h = s.parts.mast, y = env.H(p.x, p.z) - .3, n = 9, R = t => 2.4 - 1.75 * t; for (const o of [far, near]) o.at(p.x, y, p.z, F.yaw);
  for (let k = 0; k < n; k++) { yield; const a = k / n, b = (k + 1) / n, col = k % 2 ? WHITE : RED; for (const [i, j] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) { const P = (t, u, v) => [u * R(t), t * h, v * R(t)], [i2, j2] = [j, -i]; far.bar(P(a, i, j), P(b, i, j), .1, .09, 4, col).bar(P(a, i, j), P(b, i2, j2), .05, .05, 3, col).bar(P(b, i, j), P(b, i2, j2), .05, .05, 3, col); } }
  far.bar([0, h, 0], [0, h + 6, 0], .09, .04, 5, WHITE); for (const [t, a] of [[.62, 0], [.74, 2.2], [.84, 4]]) { const c = [sin(a) * (R(t) + .4), t * h, cos(a) * (R(t) + .4)]; far.bar(c, [c[0] + sin(a) * .5, c[1], c[2] + cos(a) * .5], .75, .75, 10, WHITE, 2); }
  far.mark(0, .9).box(0, h + 6, 0, .22, .22, .22, [1, .2, .15]).mark(); const g = [[-1, -1], [1, 1]].map(([a, b]) => env.H(p.x + a * 2, p.z + b * 2) - y); far.box(5, min(...g) - .4, 0, 3.4, 3.2, 2.6, [.72, .72, .69], { top: [.45, .47, .48] }); near.box(5, .1, 1.32, .8, 1.9, .03, [.35, .4, .42]);
  for (const [i, j] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) out.solid(p.x + i * 2.3, p.z + j * 2.3, .3, y + 6);
}
/** Gamaksan: a tall stone without any letters left, on a platform of two steps */
export function* oldstele(s, env, out) {
  const F = frame(s, env.H), p = yield* place(F, env, 1.3, [[0, -4.5], [4.5, -3], [-4.5, -3], [6, 0], [-6, 0]]); if (!p) return;
  const { far } = out, y = env.H(p.x, p.z), lo = min(...[-1, 1].flatMap(a => [env.H(p.x + a, p.z + 1), env.H(p.x + a, p.z - 1)])) - y - .2, G = [.6, .59, .56];
  far.at(p.x, y, p.z, F.yaw).box(0, lo, 0, 2.3, .45 - lo, 1.9, tint(G, .92)).box(0, .45, 0, 1.5, .3, 1.05, G); far.at(p.x, y + .75, p.z, F.yaw); plate(far, [[-.37, 0], [.37, 0], [.36, 1.62], [.3, 1.7], [-.3, 1.7], [-.36, 1.6]], .19, tint(G, 1.03), .03); far.box(0, 1.7, 0, 1.0, .2, .5, tint(G, .95), { taper: .86, bottom: true });
  out.solid(p.x, p.z, .9, y + 2.4);
}
/** Cheonwangbong: the rock with the writing of 1924, a few metres below the top */
export function* carving(s, env, out) {
  const F = frame(s, env.H), p = yield* place(F, env, 2.4, [[-13, -4], [13, -4], [-14, 4], [14, 4], [0, -15], [-18, 0]]); if (!p) return;
  const { far, near } = out, y = env.H(p.x, p.z), yaw = F.yaw + (p.u < 0 ? -PI / 2 : PI / 2), B = block(far, p.x, y + .75, p.z, 2.5, 1.55, 1.1, yaw, 415, s.tones[0], { rows: 7, sides: 13, p: 18, lean: .06 }); yield;
  near.at(p.x, y + .75, p.z, yaw); for (let c = 0; c < 28; c++) for (let r = 0; r < 14; r++) { // 28 x 14 = 392 marks on a face of 4.2 x 1.9 m
    const [q, n] = B.on((c / 27 - .5) * -1.9, .52 - r * .075); if (n[2] < .4) continue; const w = .036, o = .012; near.quad([q[0] - w, q[1] - w, q[2] + o], [q[0] + w, q[1] - w, q[2] + o], [q[0] + w * hash(c, r, 1), q[1] + w, q[2] + o], [q[0] - w, q[1] + w * hash(r, c, 2), q[2] + o], tint(s.tones[1], .68)); if (r === 13) yield;
  }
  out.solid(p.x, p.z, 1.5, y + 2.2);
}
/** Conglomerate: pebbles stand out of the bare rock, and hollows (tafoni) show where others fell out */
export function* pebbles(s, env, out) {
  const { far, near } = out, S = s.parts.sheet;
  for (let i = 0; i < 90; i++) { yield; const a = hash(i, 1, s.seed) * 2 * PI, d = S * .85 * Math.sqrt(hash(i, 2, s.seed)), x = s.x + sin(a) * d, z = s.z + cos(a) * d, r = .05 + .13 * hash(i, 3, s.seed) ** 2; near.at(x, env.H(x, z) + .3 * (1 - (d / S) ** 2), z).rock(0, 0, 0, r * 1.2, r, r, mix([.66, .6, .53], [.42, .4, .38], hash(i, 4, s.seed)), { seed: i, rough: .15, sunk: .45, sides: 6, rows: 2, smooth: true }); }
  const F = frame(s, env.H); for (const [k, u, v] of [[0, S * .75, -S * .5], [1, -S * .8, -S * .35], [2, S * .2, -S * .95]]) {
    const [x, z] = F.at(u, v); if (!env.free(x, z, 1.4)) continue; const y = env.H(x, z), r = 1.5 + .5 * hash(k, 8, s.seed), yaw = F.yaw + PI + u / S, B = block(far, x, y + r * .45, z, r * 1.15, r, r, yaw, 60 + k + s.seed, s.tones[0], { p: 9 }); yield;
    near.at(x, y + r * .45, z, yaw); for (let i = 0; i < 9; i++) { const [q, n] = B.hit((hash(i, k, 1) - .5) * 2, hash(i, k, 2) * .9 - .1), e = .1 + .16 * hash(i, k, 3), l = hypot(n[0], n[2]) || 1, sx = n[2] / l, sz = -n[0] / l, c = tint(s.tones[1], .5), P = t => [q[0] + n[0] * .015 + sx * cos(t) * e, q[1] + sin(t) * e * .7, q[2] + n[2] * .015 + sz * cos(t) * e]; for (let j = 1; j < 5; j++) near.tri(P(0), P(j * PI / 3), P((j + 1) * PI / 3), c); }
    out.solid(x, z, r * .8, y + r * 1.4);
  }
}
