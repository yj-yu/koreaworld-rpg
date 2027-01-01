// Jamsu Bridge since it closed to cars: a line of plastic barriers down the deck, people and bicycles on its west half, the works for the footbridge on
//   the east half, and a closing row with boards at both ends.
// Facts: closed to all cars since 26 October 2026, 0:00; works until August 2027, open again as a bridge for people only in the second half of 2027;
//   people and bicycles go on crossing, kept apart from the works; cars and buses 405 and 740 go over Banpo Bridge (mediahub.seoul.go.kr/archives/2019683,
//   ytn.co.kr/_ln/0115_202610261138330579, hankookilbo.com/news/article/A2026102510050001582). Plastic barriers mark off the works.
// ESTIMATES: which half is open, where barriers, boards, the white line and the light tubes are, and what lies behind the barriers. Nobody works on it here, everything is parked.
// Axis and heights repeat the lower deck of bridge 13 in data/han-river.json (packed) and src/han-geo.js.
import { hash, tint } from './kit.js';
export const id = 'jamsu', R = 150, FINE = 45;
const { atan2, hypot, min, max, round, PI, cos, sin } = Math;
export const AXIS = { x: 1831.8, z: 6288.6, ux: -.35637, uz: -.93434 }, HALF = 11; // clear half width between the parapets
/** heights [s, y] of the road and of Banpo Bridge above it, the rows 13 of src/han-survey.js: near the north bank the road rises for boats */
export const ROAD = [[192, 4.5], [250, 7], [655, 7], [675, 7.45], [695, 8.3], [715, 9.4], [770, 12.6], [785, 13.3], [800, 13.7], [825, 13.7], [840, 13.2], [860, 12.1], [905, 9.4], [930, 8.2], [950, 7.3], [965, 7], [1069, 7], [1107, 7.5]], ABOVE = [[129, 24.3], [330, 20.95], [600, 22.45], [1000, 24.6], [1100, 25.2], [1142, 25.45]];
const along = (row, s) => { let i = 1; while (i < row.length - 1 && s > row[i][0]) i++; const [a, p] = row[i - 1], [b, q] = row[i]; return p + (q - p) * max(0, min(1, (s - a) / (b - a))); };
/** height of the road s metres from the south end of the axis, and of the bridge above it */
export const levelAt = s => along(ROAD, s), aboveAt = s => along(ABOVE, s);
/** s metres along, l metres to the east: [x, z] */
export const at = (s, l = 0) => [AXIS.x + AXIS.ux * s - AXIS.uz * l, AXIS.z + AXIS.uz * s + AXIS.ux * l];
export const LINE = 2.7, SOUTH = 199, NORTH = 1088, GATE = [-5.2, 1.5]; // barrier line, closing rows, their opening
const BAY = 29.8, FIRST = 210.9, BAYS = 29, UNIT = 2.05, YAW = atan2(-AXIS.uz, AXIS.ux);
const ORANGE = [.88, .33, .08], WHITE = [.84, .84, .81], STEEL = [.5, .52, .53], DARK = [.13, .14, .15], TARP = [.12, .27, .5], SACK = [.78, .77, .72], TIMBER = [.6, .48, .32], YELLOW = [.86, .62, .08], MILLED = [.2, .195, .19], AMBER = [1, .62, .16];
// what stands behind the barriers, bay by bay
const KINDS = ['stack', 'sacks', 'milled', 'pipes', 'cabin', 'milled', 'stack', 'digger', 'milled', 'sacks'];
export const kindOf = i => (i < 3 ? 'empty' : KINDS[(i * 7 + 1) % KINDS.length]);
const SITES = [...Array.from({ length: BAYS }, (_, i) => { const s = FIRST + BAY * (i + .5), [x, z] = at(s); return { k: 'bay' + i, i, s, x, z, r: 19 }; }), ...[SOUTH, NORTH].map((s, i) => { const [x, z] = at(s); return { k: i ? 'north' : 'south', s, e: i ? 1 : -1, x, z, r: 13 }; })];
export const sites = (_, x, z, r) => (hypot(x - 1620, z - 5735) > 700 + r ? [] : SITES.filter(s => hypot(s.x - x, s.z - z) - s.r < r));

const TUBES = [-10, 0, 10], TUBE = -3.4, TOWER = -10.4, slopedAt = s => s < 250 + BAY / 2 || s > 655 - BAY / 2 && s < 965 + BAY / 2 || s > 1069 - BAY / 2;
/** light of the tubes on the deck, people and barriers, rows for streetlights.areaFronts (../app-ext/street-glow.js). The map keeps one height for a spot and the bridge above
 *  stands 10 to 17 m higher, so the tubes shine on a narrow strip, their own half of the road, and the lamps of the bridge have the rest. ESTIMATE: strength, no lighting plan of the works was found */
export const lightRows = () => [...SITES.filter(q => q.i !== undefined).flatMap(q => [-12.4, -7.4, -2.5, 2.5, 7.4, 12.4].map(u => [q.s + u, TUBE, 7.6, 1.06])), [SOUTH - .4, TOWER, 2, 2.4], [NORTH + .4, TOWER, 3, 3.4]].map(([s, l, k, wide]) => { const [x, z] = at(s, l); return [x, z, levelAt(s) + 2.9, '', 0, 0, 0, 1, k, wide, true]; });

// solid box on the deck, half sizes a along the bridge and b across it
const block = (out, s, l, a, b, top) => { if (!out.coll) return; const P = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => at(s + u, l + v)), X = P.map(p => p[0]), Z = P.map(p => p[1]); out.coll.push({ pts: new Float32Array(P.flat()), x0: min(...X), z0: min(...Z), x1: max(...X), z1: max(...Z), low: levelAt(s) - .3, top }); };
// one water filled barrier, long side along local x (turn: across it)
function barrier(F, N, x, y, z, i, turn = 0, first = true, last = true) {
  const c = tint(i & 1 ? WHITE : ORANGE, .9 + hash(i, z, 3) * .16), yaw = turn + (hash(i, 5) - .5) * .05;
  // The ends between neighbours show through centimetre-wide seams. Keep them up close.
  // Both exposed ends of every bay stay closed even when the next bay is out of range.
  const a = (UNIT - .06) / 2, C = cos(yaw), S = sin(yaw);
  const rim = (h, b, t = 1) => [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) =>
    [x + C * (u * t) + S * (v * t), h, z - S * (u * t) + C * (v * t)]);
  const shell = (lo, hi) => {
    F.quad(lo[1], lo[0], hi[0], hi[1], c);
    (last ? F : N).quad(lo[2], lo[1], hi[1], hi[2], c);
    F.quad(lo[3], lo[2], hi[2], hi[3], c);
    (first ? F : N).quad(lo[0], lo[3], hi[3], hi[0], c);
    F.quad(hi[3], hi[2], hi[1], hi[0], c);
  };
  shell(rim(y, .25), rim(y + .42, .25));
  shell(rim(y + .42, .15), rim(y + .42 + .6, .15, .97));
  // Forklift openings lie in the long faces. Inset marks follow the small turn of each
  // barrier, with three millimetres of depth bias instead of a block protruding on both sides.
  const at = (u, h, v) => [x + C * u + S * v, y + h, z - S * u + C * v], dark = tint(DARK, 1.2);
  for (const e of [-1, 1]) for (const u of [-.45, .45]) {
    const a = u - e * .17, b = u + e * .17, v = e * .253;
    N.quad(at(a, .08, v), at(b, .08, v), at(b, .2, v), at(a, .2, v), dark);
  }
  N.box(x, y + 1.02, z, .16, .04, .16, tint(c, .7));
}
const lamp = (N, x, y, z) => { N.box(x, y, z, .16, .07, .1, DARK); N.mark(0, 1); N.bar([x, y + .07, z], [x, y + .24, z], .07, .055, 6, AMBER, 1); N.mark(); };
const cone = (N, x, y, z) => { N.box(x, y, z, .36, .035, .36, DARK); N.bar([x, y + .03, z], [x, y + .36, z], .14, .085, 7, ORANGE); N.bar([x, y + .36, z], [x, y + .5, z], .085, .06, 7, WHITE); N.bar([x, y + .5, z], [x, y + .7, z], .06, .025, 7, ORANGE, 1); };

const goods = {
  empty() {},
  stack(F, N, i) { for (const [x, l, n] of [[-7, 9, 4], [-4.6, 9, 3], [6, 5.2, 4]]) { for (const q of [-.8, 0, .8]) F.box(x + q, 0, l, .12, .12, 1.5, tint(TIMBER, .8)); for (let k = 0; k < n; k++) F.box(x + (hash(i, k) - .5) * .08, .12 + k * .24, l, 2, .21, 1.4, tint(k & 1 ? TIMBER : [.56, .55, .52], .9 + hash(i, k, 2) * .2)); if (n === 4) F.box(x, .13 + n * .24, l, 2.1, .1, 1.5, TARP, { taper: .96 }); } },
  sacks(F, N, i, out) { for (let k = 0; k < 7; k++) { const x = -8 + (k % 4) * 1.15 + (k > 3 ? .5 : 0), l = 8.9 + (k > 3 ? -1.2 : 0); const c = tint(SACK, .92 + hash(i, k) * .14), yaw = hash(i, k, 7) * .5; F.box(x, 0, l, .92, .5, .92, c, { yaw, taper: 1.07 }); F.box(x, .5, l, .98, .4, .98, c, { yaw, taper: .78, top: tint(SACK, .8) }); for (const e of [-.3, .3]) N.bar([x + e, .85, l - .2], [x + e * .6, 1.16, l], .02, .02, 3, [.2, .3, .6]); } },
  milled(F, N, i) { F.quad([-12, .022, 9.9], [11, .022, 9.9], [11, .022, 4.3], [-12, .022, 4.3], tint(MILLED, .9 + hash(i, 1) * .25)); for (let k = 0; k < 13; k++) N.quad([-12, .027, 9.5 - k * .4], [11, .027, 9.5 - k * .4], [11, .027, 9.42 - k * .4], [-12, .027, 9.42 - k * .4], tint(MILLED, .72)); for (const x of [-12.4, -4, 4, 11.4]) cone(N, x, 0, 4); },
  pipes(F, N) { for (let r = 0; r < 3; r++) for (let k = 0; k < 6 - r; k++) F.bar([-5, .3 + r * .2, 7.9 + k * .24 + r * .12], [3, .3 + r * .2, 7.9 + k * .24 + r * .12], .11, .11, 6, tint(STEEL, 1 + r * .08), 2); for (const x of [-4, -1, 2]) F.box(x, 0, 8.5, .14, .19, 1.8, tint(TIMBER, .7)); for (let k = 0; k < 9; k++) F.box(7.2 + k * .1, 0, 9.3, .05, 1.7, 1.9, tint(STEEL, .8 + (k & 1) * .2)); },
  cabin(F, N) { const l = 9.1; for (const x of [-2.6, 2.6]) F.box(x, 0, l, .3, .16, 2.2, STEEL); F.box(0, .16, l, 6, 2.5, 2.35, [.8, .81, .8], { top: [.62, .64, .64] }); F.box(0, .16, l, 6.04, .16, 2.39, TARP); F.quad([1.2, .36, l - 1.19], [.3, .36, l - 1.19], [.3, 2.3, l - 1.19], [1.2, 2.3, l - 1.19], tint(STEEL, .9)); for (const x of [-1.3, 2.2]) F.quad([x + .7, 1.2, l - 1.19], [x - .7, 1.2, l - 1.19], [x - .7, 2.1, l - 1.19], [x + .7, 2.1, l - 1.19], [.12, .16, .19]); for (let k = 0; k < 9; k++) N.box(-2.8 + k * .7, .34, l - 1.18, .03, 2.25, .03, [.68, .69, .68]);
    F.box(-6.6, 0, 9.3, 1.1, 2.25, 1.15, [.14, .4, .42], { taper: .97 }); F.box(-6.6, 2.25, 9.3, 1.15, .16, 1.2, WHITE, { taper: .8 }); },
  digger(F, N) { const Y = tint(YELLOW, 1), l = 7.6; for (const e of [-.95, .95]) { F.box(0, .02, l + e, 2.7, .55, .42, DARK, { taper: .86 }); for (let k = 0; k < 5; k++) N.bar([-.9 + k * .45, .27, l + e - .23], [-.9 + k * .45, .27, l + e + .23], .15, .15, 7, STEEL, 2); } // small tracked digger, its bucket set down
    F.box(0, .5, l, 1.3, .22, 1.3, DARK); F.box(-.45, .72, l, 1.7, .85, 1.75, Y, { taper: .94 }); F.box(.5, .72, l - .4, 1.05, 1.65, .9, [.1, .12, .14], { taper: .92 }); F.box(.5, 2.36, l - .4, 1.05, .07, .92, Y);
    F.bar([.9, 1.1, l + .35], [2.6, 2.75, l + .35], .17, .15, 6, Y, 2); F.bar([2.6, 2.75, l + .35], [3.5, 1, l + .35], .13, .11, 6, Y, 2); N.bar([1.2, 1, l + .35], [2, 1.9, l + .35], .06, .06, 5, STEEL); F.box(3.35, .05, l + .35, .65, .95, .7, tint(DARK, 1.5), { taper: .8 }); },
};
const SOLID = { stack: [[-5.8, 9, 2.3, .8], [6, 5.2, 1.1, .8]], sacks: [[-6, 8.4, 2.9, 1.4]], milled: [], pipes: [[-1, 8.5, 4.1, .9], [7.6, 9.3, .6, 1]], cabin: [[0, 9.1, 3, 1.2], [-6.6, 9.3, .6, .6]], digger: [[.4, 7.6, 1.8, 1.2]], empty: [] };

function* bay(q, out) {
  const [x, z] = at(q.s), y = levelAt(q.s), F = out.far.at(x, y, z, YAW), N = out.near.at(x, y, z, YAW), n = round(BAY / UNIT), step = BAY / n, sloped = slopedAt(q.s);
  for (let i = 0; i < n; i++) { const u = -BAY / 2 + step * (i + .5), h = levelAt(q.s + u) - y; barrier(F, N, u, h, LINE, i + q.i * n, 0, !i, i === n - 1); if (i % 5 === 2) lamp(N, u, h + 1.04, LINE); if (i === 7) yield; }
  // At a shallow angle along a ramp the higher neighbour can expose the joint.
  // Back the two rows of steps just inside their shoulders, following the deck grade.
  if (sloped) {
    const p = (e, h, b) => { const u = e * (BAY / 2 - .08); return [u, levelAt(q.s + u) - y + h, LINE + b]; };
    for (const [h, b] of [[.37, .223], [.97, .119]])
      F.quad(p(-1, h, b), p(1, h, b), p(1, h, -b), p(-1, h, -b), tint(ORANGE, .72));
  }
  if (sloped) for (let i = 0; i < 4; i++) { const m = q.s - BAY / 2 + BAY / 4 * (i + .5); block(out, m, LINE, BAY / 8, .25, levelAt(m) + 1.05); } else block(out, q.s, LINE, BAY / 2, .25, y + 1.05);
  // white line between walkers and bicycles, light tubes under the upper deck over their half
  if (q.s > SOUTH + 16 && q.s < NORTH - 16) { const h = [-1, 1].map(e => levelAt(q.s + e * BAY / 2) - y + .02), b = BAY / 2; N.mark(1).quad([-b, h[0], -2.28], [b, h[1], -2.28], [b, h[1], -2.4], [-b, h[0], -2.4], WHITE).mark(); }
  for (const u of TUBES) { const h = levelAt(q.s + u) - y; F.box(u, h + 4.62, TUBE, 1.5, .09, .16, DARK); for (const e of [-.6, .6]) N.bar([u + e, h + 4.7, TUBE], [u + e, aboveAt(q.s + u) - 2.2 - y, TUBE], .015, .015, 3, STEEL); F.mark(0, 1); F.box(u, h + 4.56, TUBE, 1.4, .06, .12, [1, .95, .84], { bottom: true }); F.mark(); }
  yield; const kind = sloped ? 'empty' : kindOf(q.i); goods[kind](F, N, q.i, out); for (const [u, l, a, b] of SOLID[kind]) block(out, q.s + u, l, a, b, y + 1.4);
}
/** boards of an end: middle l, half width, height, lines from the top, colours */
export const SIGNS = [{ l: -7.9, w: 1.9, h: 1.9, lines: ['잠수교 보행교 공사 중', '걷는 사람과 자전거는', '지나갈 수 있어요'], back: [.9, .9, .87], ink: [.1, .16, .3] }, { l: 5.6, w: 2.3, h: 1.9, lines: ['차량 통행금지', '반포대교로 돌아가세요'], back: [.93, .72, .08], ink: [.08, .08, .09] }];
function* end(q, out) { // e: 1 looks north, -1 looks south
  const [x, z] = at(q.s), y = levelAt(q.s), F = out.far.at(x, y, z, YAW), N = out.near.at(x, y, z, YAW); let i = 0;
  for (let l = -HALF + UNIT / 2 + .1; l < HALF; l += UNIT) { i++; if (l + UNIT / 2 > GATE[0] && l - UNIT / 2 < GATE[1]) continue; barrier(F, N, 0, 0, l, i, PI / 2); block(out, q.s, l, .28, UNIT / 2, y + 1.05); if (i % 2) lamp(N, 0, 1.04, l); }
  for (const l of [GATE[0] + 1.6, GATE[0] + 3.2]) { F.bar([0, -.1, l], [0, .82, l], .05, .05, 7, ORANGE, 1); N.bar([0, .5, l], [0, .62, l], .054, .054, 7, WHITE); out.solid(...at(q.s, l), .06, y + .8); } // posts that keep cars out
  // work light on a stand beside the boards, turned to the opening
  { const o = q.e * .4; for (const a of [0, 2.1, 4.2]) N.bar([o, 1, TOWER], [o + cos(a) * .55, 0, TOWER + sin(a) * .55], .025, .025, 4, YELLOW); F.bar([o, .9, TOWER], [o, 4.3, TOWER], .035, .03, 5, STEEL); F.box(o, 4.3, TOWER + .12, .7, .34, .12, DARK); F.mark(0, 1); F.box(o, 4.34, TOWER + .2, .6, .26, .05, [1, .97, .9]); F.mark(); out.solid(...at(q.s + o, TOWER), .3, y + 4); }
  yield;
  for (const g of SIGNS) {
    const o = q.e * .75, w = g.w, y0 = 1.15; for (const e of [-1, 1]) { F.bar([o, -.1, g.l + e * (w - .3)], [o, y0 + g.h, g.l + e * (w - .3)], .045, .045, 6, STEEL); N.box(o, 0, g.l + e * (w - .3), .9, .08, .3, DARK); }
    F.box(o + q.e * .07, y0, g.l, .06, g.h, w * 2, g.back, { bottom: true }); block(out, q.s + o, g.l, .15, w, y + y0 + g.h); const f = o + q.e * .115, H = g.h / g.lines.length;
    g.lines.forEach((t, k) => { const [tx, tz] = at(q.s + f, g.l); out.text(t, tx, tz, AXIS.ux * q.e, AXIS.uz * q.e, w * (k ? .82 : .92), y + y0 + g.h - H * (k + .82), H * (k ? .5 : .62), g.ink); });
  }
}
/** the way of bicycles over the bridge for bike-paths-seoul.json, from the river path at its south end to the one at its north end: { p, y } */
export function bikeWay() {
  const S = [170, 191, 200, ...ROAD.slice(1, -1).map(r => r[0]), 1086], r = v => round(v * 10) / 10, L = S.map(s => at(s, -.6)).concat(); L[0] = [1780.1, 6171.7]; L[L.length - 1] = [1444.6, 5273]; // both ends: OpenStreetMap
  return { p: L.flat().map(r), y: S.map((s, i) => (i ? r(levelAt(s)) : 0)) };
}
/** lane of walker k at s metres: beside the bicycles, narrowed to the opening at both ends */
export const laneOf = (s, l) => { const k = min(1, max(0, (min(s - SOUTH, NORTH - s) - 3) / 14)); return -4.5 + (l + 4.5) * k; };
export function* build(s, env, out) { yield* s.i === undefined ? end(s, out) : bay(s, out); }
