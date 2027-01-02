#!/usr/bin/env node
// Spots of the Hangang park fittings drawn by public/nature/han-park.js.
// Source: the waterline and revetment width of public/data/han-bank.bin, the paths, roads and buildings of the chunks (OpenStreetMap,
//   ODbL), the terrain as the game draws it (no spot in the water, the game would leave it out), the bench, pergola and kiosk spots of public/data/hanriver-parks.json (kept clear).
// Estimates, not a survey: the west and east end of each park (PARKS), every spot and spacing. The spots follow what the parks look like:
//   rescue gear at the top of the bank, signs beside the paths, seats on the lawn facing the river.
// The two gate spots with a name of their own (뚝섬나들목, 망원 한강공원입구) come from public/data/seoul-intersections-raw.json.
// Output: public/data/nature/han-park.json { parks: [[name, x, z]], spots: [[kind, park, x*10, z*10, yaw*100, seed, a, b]] }
//   kinds: 0 lifebuoy, 1 deep water sign, 2 cycle sign, 3 direction post, 4 park pillar, 5 lounger pair, 6 swing, 7 deck, 8 delivery board, 9 cycle rack
//   a of a delivery board: its number in the park. a, b of a direction post: next park down and up the river (index), yaw looks along the path towards a.
//   courts: [[kind, park, x*10, z*10, yaw*1000, length*10, width*10, a, b, c, look]], kinds 10 sand field, 11 tennis, 12 basketball, 13 small turf pitches,
//   14 skate yard (a, b, c, look: see court() of han-park.js); yard: { o: outline, r: [[x, z, width, depth, height, sort]] } of the skate yard.
//   The outlines are the pitches of public/data/han-parks.json (OpenStreetMap, ODbL). COURTS says what they are: read off a satellite picture, never stored.
//   One sand field (Jamsil, north of the car park) is missing from that map: place and size measured on four Sentinel-2 pictures of 2026 (10 m a pixel, so about 5 m either way).
//   balls: [[park, x*10, z*10, yaw*1000, outline [x, z, ...] in metres]]: baseball grounds (BALLS), x, z the home plate, yaw from there to the middle of the outfield.
//   lots: [[park, tone, outline [x, z, ...] in metres, rows [[x, z, yaw*1000, bays], ...]]]: car parks (LOTS), outlines of the same map; bays of 2.5 x 5 m lie along the
//   service ways of the chunks where the map has them, else along aisles of the direction a satellite picture shows. How many bays there are is an estimate.
//   plazas: [[park, x, z, r, [op, ...]]]: squares and rinks (PLAZAS), shapes measured on a satellite picture (half a metre a pixel); the ops are listed at plaza() of han-park.js.
// Also takes car park models off these grounds (public/chunks/bake.json and its tiles) and keeps trees off them (landmark-tree-clear.json).
// Usage: node scripts/nature/han-park.mjs
import { OUTLINES } from '../../public/sights/seoulham-ships.js';
import { PARK_HOUSES } from '../lib/park-houses.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../../src/chunk-format.js';
import { inSeoraeChannel } from '../lib/seorae-grade.mjs';
import { hanGround } from '../lib/han-ground.mjs';
import { decodeBanks } from '../../public/hanriver/banks.js';
import { hash } from '../../public/nature/kit.js';
import { inSquare as inMulbit } from '../fit-mulbit.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..'), CH = path.join(ROOT, 'public/chunks'), { hypot, floor, round, min, max, atan2, abs } = Math;
const buf = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }, J = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const O = J('public/chunks/manifest.json').origin, xz = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
// name, bank (land lies: 1 south, -1 north), west, east, gate [lat, lon] or null. West to east = up the river.
const PARKS = [
  ['강서', 1, 126.806, 126.834], ['난지', -1, 126.860, 126.887], ['양화', 1, 126.880, 126.911], ['망원', -1, 126.889, 126.911, [37.556119, 126.898973]], ['여의도', 1, 126.9135, 126.950],
  ['이촌', -1, 126.946, 126.990], ['반포', 1, 126.983, 127.0055], ['잠원', 1, 127.0065, 127.030], ['뚝섬', -1, 127.044, 127.082, [37.531077, 127.067013]], ['잠실', 1, 127.067, 127.103], ['광나루', 1, 127.106, 127.135],
];
const ZONES = ['여의도', '반포', '뚝섬']; // parks with a 배달존 (their number and spots here are estimates)
const ISLES = [[126.918, 126.936, 37.5352, 37.543], [126.8935, 126.906, 37.541, 37.5455], [126.953, 126.963, 37.5155, 37.5195]]; // Bamseom, Seonyudo, Nodeul
const isle = (x, z) => { const lo = O.lon + x / O.kx, la = O.lat - z / O.kz; return ISLES.some(b => lo > b[0] && lo < b[1] && la > b[2] && la < b[3]); };

// kind, park, [lat, lon] of the outline, a, b, c, look, and { L, W } where the outline is not the whole slab
const COURTS = [
  [10, '여의도', [37.53417, 126.91678], 1], [10, '여의도', [37.53386, 126.91794], 1], [10, '뚝섬', [37.52837, 127.07538], 1, 2], [10, '뚝섬', [37.52803, 127.07635], 1, 2], [10, '양화', [37.54397, 126.89346], 1],
  [10, '망원', [37.55152, 126.90035], 1], [10, '망원', [37.55193, 126.89979], 0], [10, '망원', [37.55295, 126.89839], 0, 0, 1], [10, '이촌', [37.51796, 126.96959], 1], [10, '광나루', [37.54069, 127.1159], 1], [10, '광나루', [37.55118, 127.12225], 1], [10, '잠원', [37.52567, 127.0167], 1], [10, '잠실', [37.51749, 127.08323], 0, 0, 0, 0, { at: [37.51793, 127.08348], L: 122, W: 48 }],
  [11, '뚝섬', [37.5273, 127.07783], 4, 160, 2, 5 + 16 * 8], [11, '망원', [37.55252, 126.89903], 6, 146, 2, 0, { at: [37.55248, 126.89909], L: 90, W: 35 }], [11, '이촌', [37.51568, 126.98531], 8, 139, 3, 0], [11, '광나루', [37.54995, 127.1218], 8, 143, 3, 0], [11, '잠원', [37.52028, 127.01106], 5, 150, 3, 16 * 4],
  [12, '뚝섬', [37.5286, 127.07274], 2, 1, 0, 1], [12, '뚝섬', [37.52782, 127.07691], 2, 1, 1, 0], [12, '망원', [37.55114, 126.90095], 1, 2, 1, 0, { at: [37.55107, 126.90105], L: 32.5, W: 34 }], [12, '이촌', [37.51988, 126.96476], 2, 2, 1, 0], [12, '잠원', [37.52606, 127.01733], 2, 2, 1, 0],
  [12, '광나루', [37.55276, 127.12284], 2, 1, 0, 2], [12, '반포', [37.51417, 127.00411], 1, 1, 1, 3], [12, '반포', [37.51402, 127.00426], 1, 1, 1, 3],
  [13, '뚝섬', [37.52845, 127.07323], 2, 2, 0, 0], [13, '뚝섬', [37.52761, 127.07718], 1, 1, 0, 0], [13, '이촌', [37.51827, 126.96829], 1, 1, 0, 0], [13, '이촌', [37.5186, 126.9686], 1, 1, 0, 0], [13, '이촌', [37.51833, 126.9689], 1, 1, 0, 0], [13, '이촌', [37.51812, 126.96864], 1, 1, 0, 0], [13, '광나루', [37.55312, 127.12294], 1, 1, 0, 2],
];
// baseball grounds: [lat, lon] of the outline, middle of the infield and the way it opens [east, south]. The bare infield shows on Sentinel-2 pictures of 2026
//   (10 m a pixel); the home plate is put behind it, in the corner of the outline that is nearly square, which is an estimate
const BALLS = [['광나루', [37.53854, 127.11317], [11944.5, 3105], [-.853, -.522]]];
// the skate yard: outline by its middle; ramps [metres east, metres south of 37.52985, 127.0716 (measured, a quarter of a metre a pixel), width, depth, height, sort]
const YARD = [37.52974, 127.07149], YARD_AT = [37.52985, 127.0716], YARD_YAW = -.27, RAMPS = [[-26.3, 3.3, 6.5, 22, 1.7, 1], [-26.8, 14.2, 13, 7, .9, 0], [-10.2, 7.1, 6, 6, .9, 0], [-12.1, 19.4, 9, 8, 1, 0], [4.7, 16.3, 6.5, 25, 1.5, 0], [21.8, 18.2, 13, 9, 1.1, 0], [26.5, 11.1, 5, 5, .6, 2], [33.2, 24.2, 4.5, 20, 1.5, 1], [49, 25.3, 4, 4, .5, 2], [10.4, 24.9, 6, 4.5, .6, 2], [22.3, 28.9, 4, 5, .5, 2]];
const HP = J('public/data/han-parks.json').parks.flatMap(p => p.h.map(h => { const P = []; for (let i = 0; i < h.length - 2; i += 2) P.push(xz(h[i], h[i + 1])); return { n: p.n, P, c: P.reduce((a, q) => [a[0] + q[0] / P.length, a[1] + q[1] / P.length], [0, 0]) }; }));
const outline = at => { const [x, z] = xz(...at), b = HP.reduce((a, q) => hypot(q.c[0] - x, q.c[1] - z) < hypot(a.c[0] - x, a.c[1] - z) ? q : a); if (hypot(b.c[0] - x, b.c[1] - z) > 12) throw new Error('no outline at ' + at); return b; };
const courts = COURTS.map(([kind, name, at, a = 0, b = 0, c = 0, look = 0, own]) => {
  const { P } = outline(at), l = i => hypot(P[(i + 1) % 4][0] - P[i][0], P[(i + 1) % 4][1] - P[i][1]), i = l(0) + l(2) > l(1) + l(3) ? 0 : 1; if (P.length !== 4) throw new Error('not a rectangle: ' + at);
  const [x, z] = own ? xz(...own.at) : outline(at).c; let yaw = atan2(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); if (own && kind === 11) yaw += Math.PI / 2; if (yaw < 0) yaw += Math.PI; if (yaw >= Math.PI) yaw -= Math.PI;
  return [kind, PARKS.findIndex(p => p[0] === name), x, z, yaw, own?.L || (l(i) + l(i + 2)) / 2, own?.W || (l(1 - i) + l((3 - i) % 4)) / 2, a, b, c, look];
});
{ const o = outline(YARD), [x, z] = xz(...YARD_AT); courts.push([14, 8, ...o.c, YARD_YAW, 130, 30, 0, 0, 0, 0]); var yard = { o: o.P.map(p => p.map(round)), r: RAMPS.map(([a, b, ...r]) => [round((x + a) * 10) / 10, round((z + b) * 10) / 10, ...r]) }; }
const court = (x, z, r) => courts.some(([, , cx, cz, yaw, L, W]) => { const u = x - cx, v = z - cz; return abs(Math.sin(yaw) * u + Math.cos(yaw) * v) < L / 2 + r && abs(Math.cos(yaw) * u - Math.sin(yaw) * v) < W / 2 + r; });

// car parks: park, [lat, lon] of the outline, tone (0 dark, 1 grey, 2 green grey), degrees of the aisles (clockwise from east) where the map has none, own outline in metres round the point
const LOTS = [
  ['뚝섬', [37.52899, 127.07348], 0, 14], ['뚝섬', [37.52871, 127.07449], 0, 14, [[-12.8, -38.4], [12.8, -30], [-3.4, 31], [-35, 20.5]]], ['망원', [37.55436, 126.89645], 0, 40], ['망원', [37.55401, 126.89703], 0, 40],
  ['이촌', [37.51746, 126.97029], 1], ['반포', [37.51361, 127.00314], 1], ['반포', [37.51005, 126.99606], 1], ['난지', [37.56153, 126.88707], 1], ['광나루', [37.54667, 127.12057], 0], ['잠실', [37.51771, 127.08114], 1, 3], ['잠실', [37.51749, 127.08323], 0, 177], ['잠원', [37.52672, 127.01816], 0], ['잠원', [37.51846, 127.00896], 2, 48],
];
// squares and rinks: [px, py] of a satellite picture of 768 px round `at`, zoom 18
const PALE = 0, GREY = 1, DARK = 2, BEIGE = 3, RED = 4, BLUE = 5, ICE = 6, ORANGE = 7, TEAL = 8, STONE = 9;
const PX = 156543.03392 / 2 ** 18, sq = (at, fn) => { const [ox, oz] = xz(...at), m = PX * Math.cos(at[0] * Math.PI / 180); return fn(([a, b]) => [ox + (a - 384) * m, oz + (b - 384) * m], m); };
const arc = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
const oval = (x, z, yaw, L, W) => { const r = W / 2, h = L / 2 - r, c = Math.cos(yaw), s = Math.sin(yaw); return [...arc(h, 0, r, -90, 90, 8), ...arc(-h, 0, r, 90, 270, 8)].map(([a, b]) => [x + a * c - b * s, z + a * s + b * c]); };
const PLAZAS = [
  ['뚝섬', sq([37.529, 127.0705], w => { // paving and riverside stage. The fountain, five stepped arcs and shade sails are in public/nature/ttukseom.js
    const ops = [['P', GREY, 0, [[133, 142], [328, 142], [352, 250], [335, 312], [313, 425], [150, 405], [147, 287]].map(w)], ['P', STONE, 0, [[150, 404], [313, 424], [318, 470], [360, 497], [385, 565], [300, 553], [200, 527], [105, 480], [152, 452]].map(w)]];
    const S = w([238, 527]);
    ops.push(['P', PALE, 1, [[160, 178], [199, 178], [199, 206], [160, 206]].map(w)], ['P', BEIGE, 2, [[165, 184], [194, 184], [194, 200], [165, 200]].map(w)], ['P', RED, 1, arc(287, 190, 14, 0, 324, 9).map(w)]);
    ops.push(['R', PALE, 1, ...S, 27, 33, 180, 360, 16], ['R', DARK, 1, ...S, 14, 27, 180, 360, 14], ['R', PALE, 2, ...S, 10.5, 13, 170, 370, 14], ['R', PALE, 2, ...S, 6.5, 8.5, 170, 370, 10]);
    return ops; })],
  ['반포', sq([37.5115, 126.9965], (w, m) => { // Dalbit square west of the bridge: a sand coloured square at the water, seat steps in a double bend behind it, a round stage
    const B = [[245, 520], [285, 522], [318, 505], [333, 470], [338, 430], [352, 402], [385, 382], [440, 372], [476, 345], [492, 300]], ops = [];
    const off = d => B.map((p, i) => { const a = B[max(0, i - 1)], b = B[min(B.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]); return w([p[0] - (b[1] - a[1]) / l * d / m, p[1] + (b[0] - a[0]) / l * d / m]); });
    for (const q of [[[233, 497], [290, 440], [345, 470], [318, 505], [285, 522], [245, 520]], [[290, 440], [352, 382], [352, 402], [338, 430], [333, 470], [318, 480]], [[352, 382], [480, 247], [500, 250], [492, 300], [476, 345], [440, 372], [385, 382], [352, 402]]]) ops.push(['P', BEIGE, 0, q.map(w)]);
    for (let i = 0; i < 4; i++) { const a = off(i * 2.4), b = off(i * 2.4 + 2.4); for (let j = 0; j + 1 < a.length; j++) ops.push(['P', i % 2 ? GREY : PALE, 1, [a[j], a[j + 1], b[j + 1], b[j]]]); ops.push(['W', PALE, .38, .4, off(i * 2.4 + .3)]); }
    const S = w([432, 328]); ops.push(['R', STONE, 1, ...S, 0, 11.4, 0, 360, 18], ['R', PALE, 2, ...S, 11.4, 12.6, 0, 360, 18]); return ops; })],
  ['이촌', (() => { const [x, z] = xz(37.51655, 126.97332), y = 24 * Math.PI / 180; return [['P', BLUE, 0, oval(x, z, y, 97, 44)], ['P', ICE, 1, oval(x, z, y, 82, 29)], ['O', PALE, 2, .12, oval(x, z, y, 82, 29)], ['O', PALE, 1, .1, oval(x, z, y, 89, 36)], ['O', PALE, 1, .1, oval(x, z, y, 96.4, 43.4)]]; })()], // the roller rink
  ['광나루', (() => { const c = xz(37.54305, 127.1178), x = c[0] - 15, z = c[1] - 8, y = 26 * Math.PI / 180; return [['P', ORANGE, 0, oval(x, z, y, 100, 29)], ['P', TEAL, 1, oval(x, z, y, 88, 18)], ['O', PALE, 2, .12, oval(x, z, y, 88, 18)], ['O', PALE, 1, .1, oval(x, z, y, 94, 23.5)], ['O', PALE, 1, .1, oval(x, z, y, 99.4, 28.4)]]; })()],
].map(([name, ops]) => { const Q = ops.flatMap(o => o[0] === 'P' ? o[3] : []), x = Q.map(q => q[0]), z = Q.map(q => q[1]), c = [(min(...x) + max(...x)) / 2, (min(...z) + max(...z)) / 2]; return { p: PARKS.findIndex(p => p[0] === name), ops, Q, c, r: max(...Q.map(q => hypot(q[0] - c[0], q[1] - c[1]))) }; });
const hull = L => { const s = L.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = S => { const h = []; for (const p of S) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(p); } h.pop(); return h; }; return [...half(s), ...half(s.reverse())]; };
const within = (P, x, z, r = 0) => P.every((a, i) => { const b = P[(i + 1) % P.length], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return ((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])) / l > r; }); // outline in the order hull() gives
const lots = LOTS.map(([name, at, tone, deg, own]) => { const o = outline(at); return { p: PARKS.findIndex(p => p[0] === name), tone, deg, P: hull(own ? own.map(q => [o.c[0] + q[0], o.c[1] + q[1]]) : o.P), c: o.c }; });
const balls = BALLS.map(([name, at, [x, z], [u, v]]) => ({ p: PARKS.findIndex(p => p[0] === name), x: x - u * 19.4, z: z - v * 19.4, yaw: atan2(u, v), P: hull(outline(at).P) }));
const paved = (x, z, r) => balls.some(l => within(l.P, x, z, -r)) || lots.some(l => within(l.P, x, z, -r)) || PLAZAS.some(l => l.ops.some(o => o[0] === 'P' && o[2] === 0 && within(hull(o[3]), x, z, -r)));

const G = new Map(), ways = new Map(), put = (s, m) => { for (let i = floor((min(s[0], s[2]) - m) / 25); i <= floor((max(s[0], s[2]) + m) / 25); i++) for (let j = floor((min(s[1], s[3]) - m) / 25); j <= floor((max(s[1], s[3]) + m) / 25); j++) { const k = i + ',' + j; (G.get(k) || G.set(k, []).get(k)).push(s); } };
const chunks = new Set();
function loadAt(x, z) {
  for (let i = floor((x - 160) / 500); i <= floor((x + 160) / 500); i++) for (let j = floor((z - 160) / 500); j <= floor((z + 160) / 500); j++) {
    const k = i + '_' + j; if (chunks.has(k)) continue; chunks.add(k); const f = path.join(CH, `c_${k}.bin`); if (!fs.existsSync(f)) continue;
    const d = decodeChunk(buf(f));
    for (const r of d.roads) { if (r.c < 8) for (let q = 2; q < r.pts.length; q += 2) put([r.pts[q - 2], r.pts[q - 1], r.pts[q], r.pts[q + 1], r.w / 2, 0], 16); if ((r.c === 6 || r.c === 7) && r.w < 4 && !(r.flags & 2)) ways.set(r.pts.slice(0, 4).join(), r.pts); }
    for (const p of [...d.buildings.map(b => b.pts), ...OUTLINES, ...PARK_HOUSES]) for (let a = 0, b = p.length - 2; a < p.length; b = a, a += 2) put([p[b], p[b + 1], p[a], p[a + 1], 0, 1], 16);
  }
}
const clear = (x, z, kind) => { let best = 14; for (const [ax, az, bx, bz, hw, k] of G.get(floor(x / 25) + ',' + floor(z / 25)) || []) { if (k !== kind) continue; const dx = bx - ax, dz = bz - az, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); best = min(best, hypot(x - ax - dx * t, z - az - dz * t) - hw); } return best; };

const taken = J('public/data/hanriver-parks.json').flatMap(p => [...p.r, ...p.g, ...p.k].map(([la, lo]) => [...xz(la, lo), 4])).concat([[7850.5, 4107.3, 3]]), spots = [], parks = [], count = {};
const { dry, ground } = hanGround(ROOT); // a spot stands above the water with its whole foot
const open = (x, z, r, road = .4) => dry(round(x * 10) / 10, round(z * 10) / 10, r) && // as stored, to 0.1 m
  !court(x, z, r + .8) && !paved(x, z, r + .8) && clear(x, z, 0) > r + road && clear(x, z, 1) > r + 1 && !taken.some(t => hypot(t[0] - x, t[1] - z) < t[2] + r + 1);
// On Seorae the coarse contour can run down the middle of the channel.
// On open banks look inland, then to either side. A concrete bank fixes
// the offset at the top of the steps. Check the last sample in both cases.
function safetySpot(s, sign = false) {
  const radius = sign ? .4 : .5, channel = inSeoraeChannel(s.x, s.z);
  if (sign && !s.w && !channel) return;
  const first = s.w ? s.w + (sign ? .7 : 1.1) : 3;
  const last = s.w ? first : channel ? 24 : 15;
  const yaw = atan2(s.nx, s.nz);
  for (const turn of s.w ? [0] : [0, -.35, .35, -.6, .6]) {
    const a = yaw + turn, nx = turn ? Math.sin(a) : s.nx, nz = turn ? Math.cos(a) : s.nz;
    for (let d = first; d <= last; d += .5) {
      const x = s.x + nx * d, z = s.z + nz * d;
      if (!open(x, z, radius)) continue;
      if (channel) {
        const X = round(x * 10) / 10, Z = round(z * 10) / 10;
        const h = [ground(X, Z), ground(X + radius, Z), ground(X - radius, Z), ground(X, Z + radius), ground(X, Z - radius)];
        if (max(...h) - min(...h) >= .45) continue;
      }
      return [x, z, a];
    }
  }
}
const add = (kind, p, x, z, yaw, r, a = 0, b = 0) => { taken.push([x, z, r]); count[kind] = (count[kind] || 0) + 1; spots.push([kind, p, round(x * 10), round(z * 10), round(atan2(Math.sin(yaw), Math.cos(yaw)) * 100), floor(hash(round(x), round(z), kind) * 1000), a, b]); };

const runs = decodeBanks(buf(path.join(ROOT, 'public/data/han-bank.bin'))), banks = PARKS.map(([, side, w, e]) => {
  const st = [], a = xz(0, w)[0], b = xz(0, e)[0];
  for (const r of runs) { if (r.n < 60) continue; for (let i = 3; i < r.n - 3; i++) if (r.x[i] > a && r.x[i] < b && r.nz[i] * side > .25 && !isle(r.x[i], r.z[i])) st.push({ x: r.x[i], z: r.z[i], w: r.w[i], nx: r.nx[i], nz: r.nz[i], kind: r.kind[i], i, r }); }
  return st;
});
banks.forEach((st, p) => { for (const s of st) loadAt(s.x, s.z); const m = st.slice().sort((a, b) => a.x - b.x)[st.length >> 1]; parks.push([PARKS[p][0], round(m.x), round(m.z)]); });

// next park on the same bank, down (west) and up (east) the river
const next = (p, d) => { for (let q = p + d; q >= 0 && q < PARKS.length; q += d) if (PARKS[q][1] === PARKS[p][1]) return q; return -1; };
banks.forEach((st, p) => {
  let last = -99, lr = null, n = 0;
  for (const s of st) { // rescue gear, about every 110 m of bank
    if (s.r === lr && s.i - last < 20) continue; 
    const stand = safetySpot(s);
    if (!stand) continue;
    last = s.i + floor(hash(s.i, p) * 5); lr = s.r; n++;
    add(0, p, ...stand, 1);
    if (n % 2) continue; // a warning sign 9 to 17 m further on
    const o = s.i + 2 + floor(hash(s.i, p, 3) * 2), q = st.find(t => t.r === s.r && t.i === o);
    const sign = q && safetySpot(q, true);
    if (sign) add(1, p, sign[0], sign[1], sign[2] + (hash(s.i, 9) - .5) * .5, .7);
  }
  // samples along the paths with the distance to the water
  const grid = new Map(); for (const s of st) { const k = floor(s.x / 150) + ',' + floor(s.z / 150); (grid.get(k) || grid.set(k, []).get(k)).push(s); }
  const water = (x, z) => { let b = null, bd = 150; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const s of grid.get((floor(x / 150) + i) + ',' + (floor(z / 150) + j)) || []) { const d = hypot(s.x - x, s.z - z); if (d < bd) { bd = d; b = s; } } return b && { s: b, d: bd }; };
  const P = [];
  for (const w of [...ways.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1])) for (let i = 2, c = 0; i < w.length; i += 2) { const dx = w[i] - w[i - 2], dz = w[i + 1] - w[i - 1], l = hypot(dx, dz); for (; c < l; c += 9) { const x = w[i - 2] + dx / l * c, z = w[i - 1] + dz / l * c, q = water(x, z); if (q) P.push({ x, z, tx: dx / l, tz: dz / l, ...q }); } c -= l; }
  const far = (kind, x, z, r) => !spots.some(s => s[0] === kind && hypot(s[2] / 10 - x, s[3] / 10 - z) < r);
  const side = (q, off) => [1, -1].map(k => [q.x - q.tz * off * k, q.z + q.tx * off * k]); // both edges of a path
  const down = next(p, -1), up = next(p, 1);
  const beside = (kind, r, gap, off, fn) => { let c = 0; for (const q of P) for (const [x, z] of side(q, off)) if (far(kind, x, z, gap) && [2, 3, 4].every(k => far(k, x, z, 30)) && open(x, z, r, .15)) { fn(q, x, z); c++; break; } return c; };
  // pillar: at the named gate, else at the path nearest to the middle of the park and far from the water
  const KP = J('public/data/hanriver-parks.json').find(k => k.name === PARKS[p][0] + ' 한강공원'), [mx, mz] = KP ? xz(...KP.c) : parks[p].slice(1), g = PARKS[p][4] && xz(...PARKS[p][4]), H = P.slice().sort((a, b) => (g ? hypot(a.x - g[0], a.z - g[1]) - hypot(b.x - g[0], b.z - g[1]) : hypot(a.x - mx, a.z - mz) - a.d * 2 - hypot(b.x - mx, b.z - mz) + b.d * 2));
  let pil = 0; for (const q of H) { if (pil >= 3) break; for (const [x, z] of side(q, 2.4)) if (far(4, x, z, 420) && open(x, z, .7)) { add(4, p, x, z, atan2(q.tx, q.tz), 2); pil++; break; } }
  beside(3, .4, 520, 2.1, (q, x, z) => { const s = q.tx < 0 ? 1 : -1; add(3, p, x, z, atan2(q.tx * s, q.tz * s), 1.2, down, up); });
  beside(2, .4, 210, 1.95, (q, x, z) => { const s = hash(round(x), round(z)) < .5 ? 1 : -1; add(2, p, x, z, atan2(q.tx * s, q.tz * s), 1); });
  const lawn = []; for (const s of st) if (s.i % 4 === 0) for (let d = 16; d < 72; d += 7) lawn.push({ x: s.x + s.nx * d, z: s.z + s.nz * d, tx: s.nz, tz: -s.nx, d });
  // seats on the lawn, looking at the water. [kind, radius, gap to the next one, at most, distance to the water]
  for (const [kind, r, gap, most0, d0, d1] of [[6, 1.9, 200, 6, 14, 75], [7, 2.4, 260, 5, 16, 90], [5, 1.8, 110, 12, 11, 55], [8, 1.2, 700, 2, 25, 150], [9, 1.6, 420, 4, 15, 150]]) {
    const most = kind === 8 && !ZONES.includes(PARKS[p][0]) ? 0 : most0; let c = 0; const Q = (kind < 8 ? [...P, ...lawn] : P).filter(q => q.d < 150).sort((a, b) => hypot(a.x - mx, a.z - mz) - hypot(b.x - mx, b.z - mz));
    for (const q of Q) { if (c >= most) break; for (const [x, z] of side(q, kind > 7 ? kind === 9 ? 4.3 : 3.3 : 2.6 + r + hash(round(q.x), round(q.z), kind) * 3)) {
      const v = water(x, z); if (!v || v.d < max(d0, v.s.w + 3 + r) || v.d > d1 || !far(kind, x, z, gap) || !open(x, z, r, .5)) continue;
      const yaw = kind > 7 ? atan2(q.x - x, q.z - z) : atan2(-v.s.nx, -v.s.nz) + (hash(round(x), round(z), 7) - .5) * .3; add(kind, p, x, z, yaw, r + 1, c + 1); c++; break;
    } }
  }
});
// bays of the car parks: both sides of every aisle, inside the outline, off every way and building, none on another
for (const l of lots) {
  for (const q of l.P) loadAt(...q); const A = [], seen = new Set(), used = []; l.rows = [];
  for (const L of G.values()) for (const s of L) if (!s[5] && s[4] > 2.2 && s[4] < 2.7 && !seen.has(s)) { seen.add(s); if (hypot(s[2] - s[0], s[3] - s[1]) > 6 && [.3, .7].some(t => within(l.P, s[0] + (s[2] - s[0]) * t, s[1] + (s[3] - s[1]) * t))) A.push([...s.slice(0, 4), s[4]]); }
  A.sort((a, b) => hypot(b[2] - b[0], b[3] - b[1]) - hypot(a[2] - a[0], a[3] - a[1]) || a[0] - b[0]); const real = A.length;
  if (l.deg !== undefined) { const a = l.deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), v = l.P.map(p => -s * p[0] + c * p[1]), u = l.P.map(p => c * p[0] + s * p[1]); for (let k = min(...v) + 8.6; k < max(...v) - 5; k += 16.4) A.push([c * min(...u) - s * k, s * min(...u) + c * k, c * max(...u) - s * k, s * max(...u) + c * k, 3]); }
  for (const [ax, az, bx, bz, hw] of A) for (const k of [1, -1]) {
    const len = hypot(bx - ax, bz - az), tx = (bx - ax) / len * k, tz = (bz - az) / len * k, nx = -tz, nz = tx, [x0, z0] = k > 0 ? [ax, az] : [bx, bz], p = (t, d) => [x0 + tx * t + nx * (hw + .15 + d), z0 + tz * t + nz * (hw + .15 + d)]; let run = null;
    for (let t = 0; t + 2.5 < len + .01; t += 2.5) {
      const C = [p(t, .3), p(t + 2.5, .3), p(t + 2.5, 5), p(t, 5), p(t + 1.25, 2.5), p(t + 1.25, .4), p(t + 1.25, 5)], hit = C.slice(4).some(q => used.some(b => { const u = q[0] - b[0], v = q[1] - b[1]; return abs(u * b[2] + v * b[3]) < 1.25 && abs(-u * b[3] + v * b[2]) < 2.5; })) || used.some(b => C.some(q => { const u = q[0] - b[0], v = q[1] - b[1]; return abs(u * b[2] + v * b[3]) < 1.15 && abs(-u * b[3] + v * b[2]) < 2.4; }));
      if (hit || !C.every(q => within(l.P, q[0], q[1], .2) && clear(q[0], q[1], 0) > .05 && clear(q[0], q[1], 1) > .6)) { run = null; continue; }
      if (run) run[3]++; else { const q = p(t, 0); l.rows.push(run = [round(q[0] * 10) / 10, round(q[1] * 10) / 10, round(atan2(tx, tz) * 1000), 1]); } used.push([...p(t + 1.25, 2.5), tx, tz]);
    }
  }
  l.rows = l.rows.filter(r => r[3] > 1); console.log('car park', PARKS[l.p][0], l.c.map(round).join(), 'aisles of the map', real, 'bays', l.rows.reduce((n, r) => n + r[3], 0), 'rows', l.rows.length);
}
// Mulbit's basins, deck and steps have dedicated fittings. Use the same footprint as fit-mulbit
// after spacing the estimated spots, so none of the other parks or approaches move.
for (let i = spots.length - 1; i >= 0; i--) {
  const [kind, , x, z] = spots[i];
  if (!inMulbit(x / 10, z / 10)) continue;
  count[kind]--;
  spots.splice(i, 1);
}
// The model of a car park that is laid on every mapped car park (bake-parking-lots.mjs) does not belong on a field, nor on a car park drawn here
{
  const at = f => path.join(CH, f), bake = J('public/chunks/bake.json'), slot = J('public/chunks/bake-meta.json').names.indexOf('parking-lot'), out = bake.filter(([s, x, , z]) => s === slot && (court(x, z, 8) || paved(x, z, 8)));
  if (out.length) {
    const gone = new Set(out), kept = bake.filter(r => !gone.has(r)), tiles = new Map(out.map(([, x, , z]) => [floor(x / 1e3) + '_' + floor(z / 1e3), []])); for (const r of kept) tiles.get(floor(r[1] / 1e3) + '_' + floor(r[3] / 1e3))?.push(typeof r.at(-1) === 'string' ? r.slice(0, -1) : r);
    fs.writeFileSync(at('bake.json'), JSON.stringify(kept)); for (const [k, rows] of tiles) fs.writeFileSync(at(`bake_${k}.json`), JSON.stringify(rows));
  }
  console.log('car park models taken out', out.map(([, x, , z]) => [round(x), round(z)].join()).join(' ') || 0);
}
const dm = v => Array.isArray(v) ? v.map(dm) : typeof v === 'number' ? round(v * 10) / 10 : v;
const out = JSON.stringify({ version: 1, estimated: true, source: 'scripts/nature/han-park.mjs: spots estimated from han-bank.bin and the paths, roads and buildings of the chunks (OpenStreetMap contributors, ODbL)', parks, spots, courts: courts.map(([k, p, x, z, y, L, W, ...r]) => [k, p, round(x * 10), round(z * 10), round(y * 1000), round(L * 10), round(W * 10), ...r]), yard, balls: balls.map(b => [b.p, round(b.x * 10), round(b.z * 10), round(b.yaw * 1000), b.P.flat().map(round)]), lots: lots.map(l => [l.p, l.tone, l.P.flat().map(round), l.rows]), plazas: PLAZAS.map(l => [l.p, ...dm([...l.c, l.r]), l.ops.map(o => [...o.slice(0, 3), ...(o[0] === 'P' ? dm(o.slice(3)) : o.slice(3).map((v, i) => typeof v === 'number' ? round(v * 100) / 100 : dm(v)))])]) });
// no tree of the chunks grows on a court or a car park: circles along the long side of each, a few metres over the edge (a quarter of the width apart)
{
  const box = P => { let b = null; P.forEach((p, i) => { const q = P[(i + 1) % P.length], l = hypot(q[0] - p[0], q[1] - p[1]); if (l < 1) return; const u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], a = P.map(c => c[0] * u[0] + c[1] * u[1]), d = P.map(c => c[1] * u[0] - c[0] * u[1]), a0 = min(...a), a1 = max(...a), d0 = min(...d), d1 = max(...d), A = (a1 - a0) * (d1 - d0); if (!b || A < b.A) { const x = (a0 + a1) / 2, y = (d0 + d1) / 2; b = { A, x: x * u[0] - y * u[1], z: x * u[1] + y * u[0], yaw: atan2(u[0], u[1]), L: a1 - a0, W: d1 - d0 }; } }); return b; };
  const TC = path.join(ROOT, 'public/data/landmark-tree-clear.json'), TAG = '한강공원 운동장과 주차장 (scripts/nature/han-park.mjs)', j = JSON.parse(fs.readFileSync(TC, 'utf8')), mine = [];
  for (const b of [...courts.filter(c => c[0] !== 14).map(([, , x, z, yaw, L, W]) => ({ x, z, yaw, L, W })), box(hull(yard.o)), ...lots.map(l => box(l.P)), ...balls.map(l => box(l.P))]) {
    const [L, W, yaw] = b.L >= b.W ? [b.L, b.W, b.yaw] : [b.W, b.L, b.yaw + Math.PI / 2], n = max(1, Math.ceil(L / (W / 2))), r = hypot(L / n / 2, W / 2) + 1;
    for (let i = 0; i < n; i++) { const t = ((i + .5) / n - .5) * L, x = b.x + Math.sin(yaw) * t, z = b.z + Math.cos(yaw) * t; mine.push([+(O.lat - z / O.kz).toFixed(6), +(O.lon + x / O.kx).toFixed(6), Math.ceil(r * 10) / 10, TAG]); }
  }
  if (JSON.stringify(j.circles.filter(c => c[3] === TAG)) !== JSON.stringify(mine)) { j.circles = j.circles.filter(c => c[3] !== TAG).concat(mine); fs.writeFileSync(TC, JSON.stringify(j, null, 2)); } console.log('tree circles', mine.length);
}
fs.mkdirSync(path.join(ROOT, 'public/data/nature'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'public/data/nature/han-park.json'), out);
for (let k = 0; k < 10; k++) console.log(k, parks.map((p, i) => p[0] + spots.filter(s => s[0] === k && s[1] === i).length).join(' '));
console.log(out.length, 'bytes', count, parks.map((p, i) => p[0] + ' ' + banks[i].length + '/' + spots.filter(s => s[1] === i).length).join(', '));
