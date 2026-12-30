// The last stretch of trail below a summit, dressed by the hill trail works of Seoul (public/nature/hill-trails.js): stone steps with cable rails where it
//   is steep, sleeper steps, coir matting on gentle ground, roots and stones, one national point number plate. It needs a way of class 7 with its line; the
//   regional road files hold none, so the line is worked out from the terrain (top-rule.js wayDown). Own parts: the trodden soil under it, a
//   guide post with the distances the parks publish, ribbons of hiking clubs in the bushes, the board of the ranger.
import { hash, tint, mix } from '../nature/kit.js';
import * as trails from '../nature/hill-trails.js';
import { gentle } from '../nature/hill-tops.js';
import { ridgeLine, HALF, STEP } from './ridge-line.js';
import { wayDown } from './top-rule.js';
import { guidePost, ribbons, seasonBoard } from './signs.js';
export const id = 'mountain-trail', R = trails.R, FINE = trails.FINE, RUN = 12;
const { hypot, abs, max, min, floor, round } = Math;
const SOIL = [.45, .38, .295], GRIT = [.55, .5, .425];

/** Runs of a way for hill-trails: which work a stretch of RUN m gets from its grade and its side slope. rocky: bare rock tops get hewn stone, earthen ones sleepers */
export function runs(way, H, seed, rocky) {
  const L = (way.ridgeLine || trails.lineOf)(way.pts, H), n = max(1, round(L.len / RUN)), st = L.len / n, out = [];
  for (let k = 0; k < n; k++) {
    const a = k * st, b = a + st, [x, , z, ux, uz] = L.at(a + st / 2); let g = 0;
    for (let q = 0; q < 4; q++) g += abs(L.at(a + st * (q + 1) / 4)[1] - L.at(a + st * q / 4)[1]) / st;
    const cr = (H(x - uz * 5, z + ux * 5) - H(x + uz * 5, z - ux * 5)) / 10, h = hash(seed, k, 5);
    const t = g > .165 ? (rocky || g > .4 ? 'g' : h < .7 ? 's' : 't') : g < .115 && abs(cr) < .2 && !rocky ? 'm' : 'r';
    out.push({ k: t + k, t, x, z, r: st / 2 + 2, ways: [way], wi: 0, a, b, g, cr, seed: floor(hash(seed, k, 9) * 1e6), bench: g < .13 && k > 2 && h > .8, plate: k === min(3, n - 1) });
  }
  return out;
}
/** All sites of the approach to one summit: s { p: row of peaks.js, x, z: its top in the game }. to: guide post words (facts.js), notice: what the ranger's board says */
export function approach(s, env, to, notice, reserveBoard = false) {
  const { H } = env, seed = s.p.i * 37 + 11, g = globalThis.__game, c = g?.streamer?.collider;
  const ok = (x, z) => env.cover(x, z) !== 3 && !c?.kindAt?.(x, z) && !c?.hits?.({ x, z }, 1.6) && !env.road(x, z, 2);
  const pts = wayDown(H, s.x, s.z, gentle(H, s.x, s.z), { ok, step: STEP, from: 6 + (s.p.parts.sheet || 0) * .4 }); if (pts.length < 4) return [];
  const way = { c: 7, w: 2.6, pts, ridgeLine, edgeSeed: seed }, rocky = 'gvc'.includes(s.p.rock) && s.p.parts.tor > 1.5, out = runs(way, H, seed, rocky);
  const len = (pts.length - 1) * STEP, mark = (k, t, i, o) => { const [x, z] = pts[min(i, pts.length - 1)], [u, v] = pts[max(0, min(i, pts.length - 1) - 1)], l = hypot(x - u, z - v) || 1; out.push({ k, t, x, z, r: 4, dx: (x - u) / l, dz: (z - v) / l, seed, ...o }); };
  for (let i = 0; i < len / RUN; i++) { const [x, z] = pts[min(pts.length - 1, round(i * RUN / STEP))]; out.push({ k: 'soil' + i, t: 'soil', x, z, r: RUN, way, a: i * RUN, b: min(len, (i + 1) * RUN), seed: seed + i }); }
  if (to) mark('post', 'post', 1, { to, p: s.p }); mark('ribbon', 'ribbon', 9, {}); if (notice || reserveBoard) mark('board', 'board', pts.length - 2, { notice });
  return out;
}
const OWN = { soil, post: guidePost, ribbon: ribbons, board: seasonBoard };
export function* build(s, env, out) { yield* (OWN[s.t] || trails.build)(s, env, out); }

// trodden ground: a band whose edges wander, pressed a little into the grass, darker in the middle where most feet go
function* soil(s, env, out) {
  const L = ridgeLine(s.way.pts, env.H), y0 = env.H(s.x, s.z), n = 8, o = out.far, rows = []; o.at(s.x, y0, s.z).mark(1);
  // The width is keyed to distance on the whole trail, not the run's colour seed.
  for (let i = 0; i <= n; i++) {
    yield; const a = s.a + (s.b - s.a) * i / n, w = d => HALF * (1 + .28 * (hash(s.way.edgeSeed + floor((a + .01) * 2), d, 3) - .5)), row = [];
    for (const d of [-w(1), -.3, .3, w(2)]) { const q = L.at(a, d); row.push([q[0] - s.x, q[1] - y0, q[2] - s.z]); }
    rows.push(row);
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) {
    const c = tint(mix(SOIL, GRIT, hash(s.seed * 9 + i, j, 4) * .3 + (j === 1 ? .1 : .3)), .96 + .06 * hash(i, j, s.seed)), Q = [rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]], up = [0, 1, 0];
    const turn = (Q[1][2] - Q[0][2]) * (Q[2][0] - Q[0][0]) - (Q[1][0] - Q[0][0]) * (Q[2][2] - Q[0][2]) > 0;
    turn ? o.quad(...Q, c, [up, up, up, up]) : o.quad(...Q.reverse(), c, [up, up, up, up]);
  }
  o.mark();
}
