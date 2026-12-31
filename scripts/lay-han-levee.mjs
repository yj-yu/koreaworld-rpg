#!/usr/bin/env node
/**
 * lay-han-levee.mjs: the surveyed roads on the Han levee in the 1 m survey patches (terrain data, runtime JS 0 B).
 *
 * The riverbank survey (scripts/han_bank.py, HBM1 patches and HTM1 transition vertices behind the 10 m plane of a height tile) hides the 10 m
 * ground. Its roads were laid on the 10 m plane of that time by regrade-han-roads.mjs, before fit-han-levee.mjs put Gangbyeonbuk-ro and
 * Olympic-daero at their surveyed lane heights (NGII HD road map, KOGL Type 1). So the roads came out metres too high, with a pit at every spot
 * height on a carriageway. This step lays them on the plane as it is now, with the weights of regrade-han-roads.mjs: full on the mapped width
 * + 2 m, fading out over 16 m, nothing at the spot heights and in the outer rim. Off the roads the survey stays, and so does Yeouido (YDM1).
 * Then the paths that add-river-paths.mjs marked or added (class 7, 3.1, 3, 2.7 and 2.1 m wide) get a bed of at most GRADE along and level across,
 * where the survey has a step or a bank under them: the crossings of those with the terraces are estimates. Heights move by MOST at most.
 * The patches as surveyed come from --from=<commit>, so a second run changes nothing. Run after anything that moves the 10 m plane under those roads.
 * Usage: node scripts/lay-han-levee.mjs [--from=<commit>] [--check]
 */
import { onYeouidoFloor } from './lib/yeouido-floor.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { levelRoads } from './lib/level-roads.mjs';
import { laneSpots } from './lib/lane-spots.mjs';
import { leveeCrossings } from './lib/levee-crossings.mjs';
import { HAN_RIVER } from './lib/han-river.mjs';
import { setHanRiverData } from '../src/hanriver.js';
import { decodeSurfaceTile } from '../src/streamer.js';
import { decodeTerrainTile, decodeChunk, quadH, quadFlip } from '../src/chunk-decode.js';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks'), CHECK = process.argv.includes('--check'), HEAD = 33091;
// The park survey of Yeouido grew at its western bend later: that tile as surveyed is in main of this commit.
const LATER = { 'height_-7_3.bin': '81ef10b61ca1266168624898953dee86fd6afede' };
const FROM = process.argv.find(a => a.startsWith('--from='))?.slice(7) || '2372e58151fcc3063a533f7f21548f0073aa1440';
// Fitted to the ground of the survey: x, z, X, Z, radius, fade. The Yeouiharyu interchange and the entrances of the Caelitus towers
const MOUTH = [-12316, -1222]; // the walls at the mouth of Magok underpass are fitted to the bank of the survey (tests/road-structures.mjs)
const KEPT = [[-6090, 3700, -6060, 3860, 130, 60], [149, 5524, 215, 5445, 45, 20]];
// Foot of the ramps west of Seongsu Bridge: the decks were fitted to the levee
const ROOM = [[4795, 2734, 4797, 2775, 10]];
const { floor, max, min, round, hypot } = Math, id = (i, j) => i * 2048 + j, json = n => JSON.parse(fs.readFileSync(path.join(ROOT, `tests/han-bank-${n}.json`)));
setHanRiverData(HAN_RIVER);

const ways = [], tiles = [], masks = new Map(), blocks = new Set();
for (const file of fs.readdirSync(DIR).filter(f => /^height_-?\d+_-?\d+\.bin$/.test(f))) {
  const b = fs.readFileSync(path.join(DIR, file)); if (b.length <= HEAD) continue;
  const old = execFileSync('git', ['-C', ROOT, 'show', `${LATER[file] || FROM}:public/chunks/${file}`], { maxBuffer: 1 << 28 }), t = decodeTerrainTile(b, 1), o = decodeTerrainTile(old, 1);
  tiles.push({ file, b, old, t, o });
  for (const [k, h] of o.fine) { masks.set(k, new Uint8Array(2500)); if (h.length > 2601) blocks.add(k); }
  for (let i = t.tx * 20 - 1; i <= t.tx * 20 + 20; i++) for (let j = t.tz * 20 - 1; j <= t.tz * 20 + 20; j++) if (!masks.has(id(i, j))) masks.set(id(i, j), new Uint8Array(2500));
}
/** weight 255 within r of the line, fading out over fade; lock: the other way round, 0 within r */
function paint(x, z, X, Z, r, fade, lock = false) {
  const dx = X - x, dz = Z - z, s = 1 / (dx * dx + dz * dz || 1), l = floor(min(x, X) - r - fade), u = max(x, X) + r + fade, a = floor(min(z, Z) - r - fade), b = max(z, Z) + r + fade;
  for (let i = floor(l / 50); i <= floor(u / 50); i++) for (let j = floor(a / 50); j <= floor(b / 50); j++) {
    const m = masks.get(id(i, j)); if (!m) continue; const right = min(u, i * 50 + 49), bottom = min(b, j * 50 + 49);
    for (let v = max(a, j * 50); v <= bottom; v++) for (let h = max(l, i * 50); h <= right; h++) {
      const k = (v - j * 50) * 50 + h - i * 50; if (!lock && m[k] === 255) continue;
      const t = max(0, min(1, ((h - x) * dx + (v - z) * dz) * s)), f = max(0, min(1, (hypot(h - x - t * dx, v - z - t * dz) - r) / fade)), q = round(255 * f * f * (3 - 2 * f));
      m[k] = lock ? min(m[k], q) : max(m[k], 255 - q);
    }
  }
}
for (const file of fs.readdirSync(DIR).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f))) {
  const [, i, j] = file.split('.')[0].split('_').map(Number); if (!masks.has(id(i * 10, j * 10)) && !masks.has(id(i * 10 + 9, j * 10 + 9))) continue;
  const { roads } = decodeChunk(fs.readFileSync(path.join(DIR, file)), true); ways.push([file, roads]);
  for (const { pts: p, w, c, flags } of roads) if (c <= 4 && !(flags & 1)) for (let i = 2; i < p.length; i += 2) paint(p[i - 2], p[i - 1], p[i], p[i + 1], w / 2 + 2, 16);
}
const spots = [...json('anchors'), ...json('extension')].filter(([x, z]) => !laneSpots.some(s => hypot(s.x - x, s.z - z) < 1)); // the survey, but for three spots on lanes
for (const [x, z] of spots) paint(x, z, x, z, 2, 12, true);
for (const [i, j] of json('rim')) paint(i * 50 + 25, j * 50 + 25, i * 50 + 25, j * 50 + 25, 52, 15, true);
for (const [x, z, X, Z, r] of ROOM) paint(x, z, X, Z, r, 16);
for (const [x, z, X, Z, r, fade] of KEPT) paint(x, z, X, Z, r, fade, true);
/** 0 where the ground is fitted to something (KEPT), 1 away from it */
const loose = (x, z) => KEPT.reduce((m, [a, b, c, d, r, fade]) => { const u = c - a, v = d - b, s = max(0, min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))); return min(m, max(0, (hypot(x - a - u * s, z - b - v * s) - r) / fade)); }, 1);
const weight = (x, z) => { const i = floor(x / 50), j = floor(z / 50); return (masks.get(id(i, j))?.[(z - j * 50) * 50 + x - i * 50] || 0) / 255; };
const level = (t, x, z) => { const u = (x - t.x0) / 10, v = (z - t.z0) / 10, a = floor(u), b = floor(v), { heights: h, n } = t, k = b * n + a; return quadH(h[k], h[k + 1], h[k + n], h[k + n + 1], u - a, v - b, quadFlip(h, t.cover, k, n)); };

// The bus piers (step 3): height of the ground dug out under and beside a pontoon
const piers = JSON.parse(fs.readFileSync(path.join(DIR, '../data/hangang-water.json'), 'utf8')).piers.filter(q => /한강버스/.test(q.name) && !/여의도/.test(q.name)).map(q => [...q.c, ...q.u, q.hl + 4, q.hw + 4]);
const basin = ([cx, cz, ux, uz, a, b], x, z) => hypot(x - cx, z - cz) > a + b + 26 ? Infinity : 2.4 + hypot(max(0, Math.abs((x - cx) * ux + (z - cz) * uz) - a), max(0, Math.abs((z - cz) * ux - (x - cx) * uz) - b)) / 2;
const fresh = [], ground = new Map(), rimmed = [], outer = new Set(); let points = 0, files = 0, most = 0; const stale = [];
for (const { file, b, old, t, o } of tiles) {
  const out = Buffer.concat([b.subarray(0, HEAD), old.subarray(HEAD)]), ranges = []; let p = HEAD;
  for (let k = 0; k < t.n * t.n; k++) { const x = t.x0 + k % t.n * 10, z = t.z0 + floor(k / t.n) * 10; for (const q of piers) if (basin(q, x, z) < 2.41 && t.heights[k] > 3.4) out.writeInt16LE(24, 16 + k * 2); } // step 3 on the 10 m ground, only right under the pontoon
  for (const tag of ['YDM1', 'HBM1']) { if (out.toString('ascii', p, p + 4) !== tag) continue; const n = out.readUInt16LE(p + 4); p += 6; for (let k = 0; k < n; k++) { ranges.push([out.readInt16LE(p), out.readInt16LE(p + 2), p + 4]); p += tag === 'HBM1' ? 5858 : 5206; } }
  if (out.toString('ascii', p, p + 4) === 'HTM1') for (p += 6; p < out.length; p += 4) { const k = out.readUInt16LE(p), x = t.x0 + k % t.n * 10, z = t.z0 + floor(k / t.n) * 10; const was = out.readInt16LE(p + 2), d = LATER[file] && x > -6320 && z > 3370 ? 0 : (t.heights[k] - o.heights[k]) * 100 * max(weight(x, z), hypot(x - MOUTH[0], z - MOUTH[1]) < 30 ? 0 : loose(x, z)), y = t.heights[k] * 100; out.writeInt16LE(round(d < 0 ? max(was + d, min(was, y)) : min(was + d, max(was, y))), p + 2); if (out.readInt16LE(p + 2) > 340 && piers.some(q => basin(q, x, z) < 2.41)) out.writeInt16LE(240, p + 2); }
  const now = decodeSurfaceTile(out); fresh.push({ file, b, out, ranges, now });
  for (const [i, j, at] of ranges) {
    const h = Int16Array.from(o.fine.get(id(i, j)).subarray(0, 2601)); if (!blocks.has(id(i, j))) { ground.set(id(i, j), h); continue; }
    for (let k = 0; k < 2601; k++) {
      const u = k % 51, v = floor(k / 51), x = i * 50 + u, z = j * 50 + v, di = u === 50 ? 1 : u === 0 ? -1 : 0, dj = v === 50 ? 1 : v === 0 ? -1 : 0, a = h[k];
      const edge = (di || dj) && (!blocks.has(id(i + di, j)) || !blocks.has(id(i, j + dj)) || !blocks.has(id(i + di, j + dj))), f = weight(x, z);
      if (edge) { outer.add(x * 65536 + z); h[k] = round(level(now, x, z) * 100); rimmed.push([x, z, Math.abs(h[k] - a) > 15 ? (h[k] - a) / 100 : 0, x - di, z - dj, (a - o.fine.get(id(i, j))[k - di - dj * 51]) / 100, h[k]]); } else if (f) h[k] = round(a + (level(t, x, z) - level(o, x, z)) * 100 * f);
      if (a !== h[k]) { points++; most = max(most, Math.abs(a - h[k])); }
    }
    ground.set(id(i, j), h);
  }
}
const GRADE = .07, MOST = 4, WIDE = 1.2, FADE = 5, at = (x, z) => { const h = ground.get(id(floor(x / 50), floor(z / 50))); return h ? h[(z - floor(z / 50) * 50) * 51 + x - floor(x / 50) * 50] / 100 : NaN; };
const spot = (x, z) => { const a = floor(x), b = floor(z), u = x - a, v = z - b; return (at(a, b) * (1 - u) + at(a + 1, b) * u) * (1 - v) + (at(a, b + 1) * (1 - u) + at(a + 1, b + 1) * u) * v; };
// spot heights and the outer edge stay as surveyed
const fixed = spots, still = new Map(); for (const [x, z] of fixed) for (let a = floor(x) - 6; a <= x + 6; a++) for (let b = floor(z) - 6; b <= z + 6; b++) { const f = max(0, min(1, (hypot(a - x, b - z) - 1.5) / 4)), k = a * 65536 + b; still.set(k, min(f, still.get(k) ?? 1)); }
const onLane = new Set(); // vertices held by a spot height that itself lies on a road, and those right beside any spot
{
  const roads = ways.flatMap(([, l]) => l.filter(r => r.c <= 4 && !(r.flags & 1))), near = new Map(); for (const r of roads) for (let i = 2; i < r.pts.length; i += 2) { const [a, b, c, d] = r.pts.slice(i - 2, i + 2), n = Math.ceil(hypot(c - a, d - b) / 25) || 1; for (let s = 0; s <= n; s++) { const k = id(floor((a + (c - a) * s / n) / 50), floor((b + (d - b) * s / n) / 50)); (near.get(k) || near.set(k, new Set()).get(k)).add([a, b, c, d, r.w / 2]); } }
  for (const [x, z] of spots) { let on = false; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const [a, b, c, d, h] of near.get(id(floor(x / 50) + i, floor(z / 50) + j)) || []) { const u = c - a, v = d - b, s = max(0, min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); if (hypot(x - a - u * s, z - b - v * s) < h) on = true; }
    for (let a = floor(x) - 6; a <= x + 6; a++) for (let b = floor(z) - 6; b <= z + 6; b++) if (on || hypot(a - x, b - z) < 1.6) onLane.add(a * 65536 + b); }
}
const rim = new Set(json('rim').map(([i, j]) => id(i, j))), inland = (x, z) => { // 0 at the outer edge of the patches and in the rim, 1 from 6 m in
  if (rim.has(id(floor(x / 50), floor(z / 50)))) return 0; const u = x - floor(x / 50) * 50, v = z - floor(z / 50) * 50; if (min(u, v) > 6 && max(u, v) < 44) return 1;
  for (let d = 0; d < 7; d++) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const k = id(floor((x + a * (d + .5)) / 50), floor((z + b * (d + .5)) / 50)); if (!ground.has(k) || rim.has(k)) return max(0, d - 1) / 5; }
  return 1;
};
const set = (x, z, v) => { for (const [i, u] of x % 50 ? [[floor(x / 50), x - floor(x / 50) * 50]] : [[x / 50, 0], [x / 50 - 1, 50]]) for (const [j, w] of z % 50 ? [[floor(z / 50), z - floor(z / 50) * 50]] : [[z / 50, 0], [z / 50 - 1, 50]]) { const h = ground.get(id(i, j)); if (h) h[w * 51 + u] = v; } };
// 0. The survey was eased into the 10 m ground of its time at the outer edge. Where that ground has moved since, the bank inside follows over JOIN metres,
// so that no wall stands on the edge. The ground under the roads and the spot heights stay. ESTIMATE: the shape of the bank in that strip.
{
  const JOIN = 48, SHORE = 430, tileOf = new Map(tiles.map(({ t }) => [t.tx + ',' + t.tz, t])), dry = (x, z) => { const t = tileOf.get(floor(x / 1000) + ',' + floor(z / 1000)); return !t || t.cover[round((z - t.z0) / 10) * t.n + round((x - t.x0) / 10)] !== 3; }; // land of the map stays above the water
  const cells = new Map(), move = new Map(); for (const e of rimmed) { const k = id(floor(e[0] / JOIN), floor(e[1] / JOIN)); (cells.get(k) || cells.set(k, []).get(k)).push(e); }
  for (const [k, h] of ground) if (blocks.has(k)) {
    const i = floor((k + 1024) / 2048), j = k - i * 2048, L = []; for (let a = floor(i * 50 / JOIN) - 1; a <= floor((i * 50 + 50) / JOIN) + 1; a++) for (let b = floor(j * 50 / JOIN) - 1; b <= floor((j * 50 + 50) / JOIN) + 1; b++) L.push(...cells.get(id(a, b)) || []);
    if (!L.some(e => e[2])) continue; // points of the edge that stayed count too: the bank beside them stays
    for (let q = 0; q < 2601; q++) {
      const x = i * 50 + q % 51, z = j * 50 + floor(q / 51); let near = JOIN * JOIN, sum = 0, rise = 0, all = 0; // the nearest part of the edge counts most
      for (const [X, Z, e, , , , y] of L) { const d = (X - x) ** 2 + (Z - z) ** 2; if (d < near) near = d; if (d < JOIN * JOIN) { const w = 1 / (d + .01) ** 2; sum += w * e; rise += w * y; all += w; } }
      if (!all || outer.has(x * 65536 + z)) continue; const s = 1 - Math.sqrt(near) / JOIN, f = s * s * (3 - 2 * s) * (1 - weight(x, z)) * loose(x, z) * (still.get(x * 65536 + z) ?? 1), d = round(sum / all * f * 100); if (!d) continue; const y = rise / all; // not below or above both the edge and the survey: no pit and no hump between them
      move.set(x * 65536 + z, round(d < 0 ? max(h[q] + d, min(h[q], y), dry(x, z) ? min(h[q], SHORE) : -1e4) : min(h[q] + d, max(h[q], y))));
    }
  }
  for (const [k, d] of move) { const x = round(k / 65536), z = k - x * 65536; set(x, z, d); }
  console.log(`[lay-han-levee] ${move.size} points beside the outer edge follow the 10 m ground`);
}
// 1. The corner of the Yeouido survey at the railway bridge keeps the old height of Olympic-daero, up to 4 m above the surveyed lanes beside it:
// it comes down to them over JOIN metres.
{
  const JOIN = 48, rows = [], outer = (x, z) => { const { now } = fresh.find(({ now: n }) => x >= n.x0 && z >= n.z0 && x < n.x0 + 1000 && z < n.z0 + 1000); return level(now, x, z); };
  const y0 = (x, z) => { const i = Math.ceil(x / 50) - 1, j = Math.ceil(z / 50) - 1; return ground.get(id(i, j))[(z - j * 50) * 51 + x - i * 50] / 100; }; // from the inner side of the edge
  for (let x = -2950; x <= -2800; x++) rows.push([x, 5450]); for (let z = 5400; z < 5450; z++) rows.push([-2800, z]);
  const off = rows.map(([x, z]) => [x, z, outer(x, z) - y0(x, z)]).filter(q => q[2] < -.05), want = [];
  for (let x = -3000; x <= -2800; x++) for (let z = 5401; z <= 5450; z++) { let d = 0; for (const [a, b, e] of off) d = min(d, e * (1 - hypot(a - x, b - z) / JOIN)); if (d < 0) want.push([x, z, round((y0(x, z) + d) * 100)]); }
  for (const w of want) set(...w); console.log(`[lay-han-levee] ${want.length} points at the corner of the Yeouido survey joined to the levee`);
}
// 1a. the roads the levee changed, level across their lanes (scripts/lib/level-roads.mjs)
{
  const { lines } = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hangang/han-levee.json'), 'utf8')), roads = [], FADE = 6, from = new Map(tiles.flatMap(({ o }) => [...o.fine]));
  for (const [, list] of ways) for (const { pts, w, c, flags } of list) if (c <= 2) roads.push({ half: w / 2, pts, ramp: c > 0, bridge: !!(flags & 1) });
  const away = ([x, z, X, Z, r, fade], px, pz) => { const u = X - x, v = Z - z, s = max(0, min(1, ((px - x) * u + (pz - z) * v) / (u * u + v * v || 1))); return min(1, max(0, 1 - (hypot(px - x - u * s, pz - z - v * s) - r) / fade)); };
  const own = [[-7480, -7020, 860, 1420], [-900, -780, 5180, 5270], [-785, -715, 5255, 5345], [-2030, -1950, 4660, 4720], [-10670, -10530, 10, 80]], inYeouido = (x, z) => !blocks.has(id(floor(x / 50), floor(z / 50))) && ground.has(id(floor(x / 50), floor(z / 50)));
  // the ground at the ends of decks, which were fitted to it, and nothing higher than before under a deck
  const ends = new Map(), decks = new Map(), file = (m, x, z, o) => { const k = floor(x / 40) + ',' + floor(z / 40); (m.get(k) || m.set(k, []).get(k)).push(o); }, close = (m, x, z) => { const o = [], i = floor(x / 40), j = floor(z / 40); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) o.push(...m.get((i + a) + ',' + (j + b)) || []); return o; };
  for (const [, list] of ways) for (const { pts: p, w, c, flags } of list) if (c <= 5 && flags & 1) { for (const i of [0, p.length - 2]) file(ends, p[i], p[i + 1], [p[i], p[i + 1], w / 2]);
    for (let i = 2; i < p.length; i += 2) { const L = hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]), n = Math.ceil(L / 6) || 1; for (let s = 0; s <= n; s++) file(decks, p[i - 2] + (p[i] - p[i - 2]) * s / n, p[i - 1] + (p[i + 1] - p[i - 1]) * s / n, [p[i - 2] + (p[i] - p[i - 2]) * s / n, p[i - 1] + (p[i + 1] - p[i - 1]) * s / n, w / 2 + 4]); } }
  // Ends of decks in a pit of the old ground: a deck follows the ground at its ends, so these go along with the road
  const pits = [[15128, -2], [15141, 8], [7646, 5280], [10505, 3426]], inPit = (x, z, r) => pits.some(([a, b]) => hypot(a - x, b - z) < r);
  for (const [k, l] of ends) ends.set(k, l.filter(([x, z]) => !inPit(x, z, 3)));
  const under = (x, z) => close(decks, x, z).some(([a, b, r]) => hypot(a - x, b - z) < r), landing = (x, z) => close(ends, x, z).reduce((m, [a, b]) => max(m, min(1, 1 - (hypot(a - x, b - z) - 2) / 6)), 0);
  const held = (x, z) => own.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d) || inYeouido(x, z) || inland(x, z) < .5 ? 1 : max(landing(x, z), ...KEPT.slice(0, 1).map(k => away(k, x, z)), ...ROOM.map(k => away([...k, 10], x, z)));
  const was = (x, z) => { const i = floor(x / 50), j = floor(z / 50), h = from.get(id(i, j)); return h ? h[(z - j * 50) * 51 + x - i * 50] / 100 : NaN; };
  // no road is raised where that leaves a step along its middle more than .8 m higher than before
  // (the places found so far come first, that saves the search)
  const apart = [[-8431, 2012], [11257, 4407], [11280, 4360], [3380, 2423], [3425, 2413], [3406, 2424]], steps = f => roads.flatMap(({ pts: p, bridge }) => { const out = []; if (!bridge) for (let i = 2; i < p.length; i += 2) { const L = hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]), n = floor(L / 4); let last = NaN; for (let s = 0; s <= n; s++) { const x = p[i - 2] + (p[i] - p[i - 2]) * s * 4 / (L || 1), z = p[i - 1] + (p[i + 1] - p[i - 1]) * s * 4 / (L || 1), y = f(x, z); if (Number.isFinite(y - last)) out.push([x, z, Math.abs(y - last)]); last = y; } } return out; });
  const level1 = () => levelRoads(roads, lines, (x, z) => { const y = spot(x, z); return Number.isFinite(y) ? y : NaN; }, held, FADE, (x, z) => { const s = laneSpots.find(s => hypot(s.x - x, s.z - z) < 22); return s ? hypot(s.x - x, s.z - z) < 4 ? s.y : true : false; }, (x, z) => x > -1140 && x < -780 && z > 5100 && z < 5270 || laneSpots.some(s => hypot(s.x - x, s.z - z) < 60) || apart.some(([a, b]) => hypot(a - x, b - z) < 60)); let laid = 0;
  const moved = new Map(), shift = (x, z) => { const k = floor(x / 10) * 65536 + floor(z / 10); if (!moved.has(k)) { let m = 0; for (let a = -10; a <= 20; a += 5) for (let b = -10; b <= 20; b += 5) { const X = floor(x / 10) * 10 + a, Z = floor(z / 10) * 10 + b, d = Math.abs(at(X, Z) - was(X, Z)); if (d > m) m = d; } moved.set(k, m); } return moved.get(k); };
  const lay = bed => { const wants = [];
  for (const [k, [y, e, high]] of bed) { const x = round(k / 65536), z = k - x * 65536, old = at(x, z); if (!Number.isFinite(old) || y > old && under(x, z) && !inPit(x, z, 20) && !laneSpots.some(s => hypot(s.x - x, s.z - z) < 25)) continue; const g = e <= 0 ? 1 : 1 - (away(KEPT[1], x, z) ? max(0, e - 3) / 3 : e / FADE), hold = max(held(x, z), e > 3 ? away(KEPT[1], x, z) * min(1, (e - 3) / 3) : 0); // beside the lanes the entrances of the towers keep their ground
    const near = spots.length ? still.get(k) ?? 1 : 1, f = g * g * (3 - 2 * g) * min(1, max(0, (shift(x, z) - .1) / .3, high / .3, away(KEPT[1], x, z) ? 1 : 0)) * (1 - hold) * (e <= 0 && !onLane.has(k) ? 1 : near) * inland(x, z); if (f > 0) wants.push([x, z, round((old + (y - old) * f) * 100)]); }
  return wants; };
  const old = steps(spot); let wants;
  for (let n = 0; n < 6; n++) { const bed = level1(); wants = lay(bed); const now = new Map(wants.map(([x, z, h]) => [x * 65536 + z, h / 100])), y = (x, z) => now.get(x * 65536 + z) ?? at(x, z), near = (x, z) => { const a = floor(x), b = floor(z), u = x - a, v = z - b; return (y(a, b) * (1 - u) + y(a + 1, b) * u) * (1 - v) + (y(a, b + 1) * (1 - u) + y(a + 1, b + 1) * u) * v; };
    const bad = steps(near).filter(([x, z, d], i) => d > old[i][2] + .8 && [-6, 0, 6].some(a => [-6, 0, 6].some(b => bed.get(round(x + a) * 65536 + round(z + b))?.[2] > .3)) && !apart.some(([a, b]) => hypot(a - x, b - z) < 20)); if (!bad.length) break; for (const [x, z] of bad) if (!apart.some(([a, b]) => hypot(a - x, b - z) < 20)) apart.push([x, z]); }
  if (apart.length) console.log(`[lay-han-levee] roads not raised near ${apart.map(p => p.map(v => round(v))).join(' | ')}`);
  for (const w of wants) { if (w[2] !== round(at(w[0], w[1]) * 100)) laid++; set(...w); }
  console.log(`[lay-han-levee] ${laid} points of the levee roads laid level across the lanes`);
}
// 1b. two levee roads one above the other, without an underpass in the game: the upper one stays level and the lower one climbs to it (scripts/lib/levee-crossings.mjs)
{
  const { lines } = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hangang/han-levee.json'), 'utf8')), close = new Set(), roads = [], own = [[-7480, -7020, 860, 1420], [1740, 1940, 6100, 6440], [-1140, -850, 5120, 5260], [-10670, -10530, 10, 80], [5450, 5640, 2980, 3180]]; // underpasses that exist: KEPT of fit-han-levee.mjs
  for (const l of lines) for (let i = 1; i < l.length; i += 3) close.add(`c_${floor(l[i] / 500)}_${floor(l[i + 1] / 500)}.bin`);
  for (const [file, list] of ways) if (close.has(file)) for (const { pts, w, c, flags } of list) if (c <= 5 && !(flags & 1)) roads.push([w / 2, ...pts]);
  const { rows, crossings } = leveeCrossings(lines, roads, (x, z) => { const y = spot(x, z); return Number.isFinite(y) ? y : 0; }, (x, z) => !Number.isFinite(spot(x, z)) || own.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d)), want = new Map();
  for (const { a, b, hw, ya, yb, upper } of rows) { const u = b[0] - a[0], v = b[1] - a[1], L = u * u + v * v || 1, R = hw + 9;
    for (let x = Math.ceil(min(a[0], b[0]) - R); x <= max(a[0], b[0]) + R; x++) for (let z = Math.ceil(min(a[1], b[1]) - R); z <= max(a[1], b[1]) + R; z++) {
      const s = max(0, min(1, ((x - a[0]) * u + (z - a[1]) * v) / L)), e = hypot(x - a[0] - u * s, z - a[1] - v * s) - hw - 1; if (e > 8) continue;
      const k = x * 65536 + z, rank = e > 0 ? e : upper ? -2 : -1, o = want.get(k); if (!o || rank < o[0] || rank === o[0] && e < o[2]) want.set(k, [rank, ya + (yb - ya) * s, e]); } }
  for (const [k, [rank, y]] of want) { const x = round(k / 65536), z = k - x * 65536, old = at(x, z); if (!Number.isFinite(old)) continue; const g = rank <= 0 ? 1 : 1 - rank / 8, f = g * g * (3 - 2 * g) * (still.get(k) ?? 1) * inland(x, z); if (f) set(x, z, round((old + (y - old) * f) * 100)); }
  console.log(`[lay-han-levee] ${crossings} points of levee roads under another one, ${want.size} points laid again there`);
}
// 2. beds of the added paths
// Streets keep their bed, and in Yeouido the mapped paths too: only the added ones (3 and 2.7 m) are graded there.
const kerb = new Map(), park = (x, z) => !blocks.has(id(floor(x / 50), floor(z / 50))), added = (w, p) => Math.abs(w - 3) < .01 || Math.abs(w - 2.7) < .01 || hypot(p[0] + 3231.5, p[1] - 4868.3) < 4; // the last: both ways off the gangway of a floating restaurant
for (const [, roads] of ways) for (const { pts: p, w, c, flags } of roads) if (c < 8 && !(flags & 1) && !(c === 7 && added(w, p))) for (let i = 2; i < p.length; i += 2) {
  const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], L2 = dx * dx + dz * dz || 1, R = w / 2 + 1.5 + 3;
  if (!ground.has(id(floor(p[i] / 50), floor(p[i + 1] / 50))) && !ground.has(id(floor(p[i - 2] / 50), floor(p[i - 1] / 50)))) continue;
  for (let x = Math.ceil(min(p[i], p[i - 2]) - R); x <= max(p[i], p[i - 2]) + R; x++) for (let z = Math.ceil(min(p[i + 1], p[i - 1]) - R); z <= max(p[i + 1], p[i - 1]) + R; z++) {
    if (c > 4 && !park(x, z)) continue;
    const s = max(0, min(1, ((x - p[i - 2]) * dx + (z - p[i - 1]) * dz) / L2)), f = max(0, min(1, (hypot(x - p[i - 2] - s * dx, z - p[i - 1] - s * dz) - R + 3) / 3)), k = x * 65536 + z; if (f < (kerb.get(k) ?? 1)) kerb.set(k, f);
  }
}
// So do the stretches of the riverbank path that were smoothed by hand in Yeouido (tests/yeouido-grade-samples.json).
for (const [x, z, u, v, n] of JSON.parse(fs.readFileSync(new URL('../tests/yeouido-grade-samples.json', import.meta.url), 'utf8')).riverbank) for (let i = 0; i < n; i++) for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) {
  const X = round(x + i * u) + a, Z = round(z + i * v) + b, k = X * 65536 + Z, f = max(0, min(1, (hypot(X - x - i * u, Z - z - i * v) - 2.1) / 3)); if (f < (kerb.get(k) ?? 1)) kerb.set(k, f);
}
// 1c. Where the levee took the inside of a patch further down or up than its outer edge, the rest of that step runs out over EASE metres. The roads stay.
{
  const EASE = 16, cells = new Map(), move = new Map(); let n = 0;
  for (const [x, z, , X, Z, was] of rimmed) { const k = id(floor(x / EASE), floor(z / EASE)), e = at(x, z) - at(X, Z) - was; (cells.get(k) || cells.set(k, []).get(k)).push([x, z, Math.abs(e) > .3 ? e : 0]); if (Math.abs(e) > .3) n++; }
  for (const [k, L] of cells) if (L.some(e => e[2])) {
    const i = floor((k + 1024) / 2048), j = k - i * 2048;
    for (let x = (i - 1) * EASE; x < (i + 2) * EASE; x++) for (let z = (j - 1) * EASE; z < (j + 2) * EASE; z++) {
      const q = x * 65536 + z; if (move.has(q) || outer.has(q) || !Number.isFinite(at(x, z))) continue; let near = EASE * EASE, sum = 0, all = 0;
      for (let a = floor(x / EASE) - 1; a < floor(x / EASE) + 2; a++) for (let b = floor(z / EASE) - 1; b < floor(z / EASE) + 2; b++) for (const [X, Z, e] of cells.get(id(a, b)) || []) { const d = (X - x) ** 2 + (Z - z) ** 2; if (d < near) near = d; if (d < EASE * EASE) { const w = 1 / (d + .01) ** 2; sum += w * e; all += w; } }
      if (!all) { move.set(q, 0); continue; } const s = 1 - (Math.sqrt(near) - 1) / EASE, d = round(sum / all * s * (still.get(q) ?? 1) * (kerb.get(q) ?? 1) * 100); move.set(q, d ? round(at(x, z) * 100) + d : 0);
    }
  }
  for (const [q, y] of move) if (y) { const x = round(q / 65536); set(x, q - x * 65536, y); }
  console.log(`[lay-han-levee] ${n} points of the outer edge had a step left`);
}
const held = (x, z) => kerb.get(round(x) * 65536 + round(z)) ?? 1;
const nodes = new Map(), pairs = [], node = (x, z, w) => { const k = round(x * 2) + ',' + round(z * 2); if (!nodes.has(k)) { const y = spot(x, z); nodes.set(k, { x, z, y, was: y, w, pin: held(x, z) < .5 }); } return nodes.get(k); };
for (const [file, roads] of ways) for (const { pts: p, w, c, flags } of roads) if (c === 7 && !(flags & 1) && (added(w, p) || !park(p[0], p[1]) && [3.1, 2.1].some(v => Math.abs(w - v) < .01))) for (let i = 2; i < p.length; i += 2) {
  const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], L = hypot(dx, dz), n = max(1, Math.ceil(L)); let last = null;
  for (let s = 0; s <= n; s++) { const q = node(p[i - 2] + dx * s / n, p[i - 1] + dz * s / n, w); if (!Number.isFinite(q.y)) { last = null; continue; } if (last && last !== q) pairs.push([last, q, hypot(q.x - last.x, q.z - last.z) * GRADE]); last = q; }
}
for (let n = 0; n < 600; n++) { let left = 0; for (const [a, b, m] of n & 1 ? pairs.toReversed() : pairs) { const d = a.y - b.y, o = Math.abs(d) - m; if (o > .004) { left++; if (a.pin && b.pin) continue; const e = Math.sign(d) * o * (a.pin || b.pin ? 1 : .5); if (!a.pin) a.y -= e; if (!b.pin) b.y += e; } } if (!left) break; }
const shoulder = (x, z) => hypot(x + 1640, z - 5015) < 60 ? 12 : FADE; // wider at the mound of Ichon, or its side becomes too steep for grass
const bed = new Map(); // vertex -> [distance beyond the bed, height]
const cross = q => { let g = 0; for (const [a, b] of [[1, 0], [0, 1]]) g = max(g, Math.abs(spot(q.x + a, q.z + b) - spot(q.x - a, q.z - b)) / 2); return g; };
const bent = new Set([...nodes.values()].filter(q => !q.pin && Number.isFinite(q.y) && (Math.abs(q.y - q.was) > .03 || cross(q) > GRADE)));
for (const q of bent) {
  const y = max(q.was - MOST, min(q.was + MOST, q.y)), r = q.w / 2 + WIDE, F = shoulder(q.x, q.z);
  for (let x = Math.ceil(q.x - r - F); x <= q.x + r + F; x++) for (let z = Math.ceil(q.z - r - F); z <= q.z + r + F; z++) { const d = hypot(x - q.x, z - q.z), k = x * 65536 + z, o = bed.get(k); if (d < r + F && (!o || d < o[0])) bed.set(k, [d, y, r]); }
}
// The surveyed floor of the Yeouido park follows the ground only every 2 to 5 m: the ground under it stays, or it would come through.
const offFloor = (x, z) => { for (let d = 0; d < 6; d++) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (onYeouidoFloor(x + a * d, z + b * d)) return d / 6; return 1; };
let paths = 0;
for (const [k, [d, y, r]] of bed) {
  const x = round(k / 65536), z = k - x * 65536, f0 = max(0, min(1, 1 - (d - r) / shoulder(x, z))), f = f0 * f0 * (3 - 2 * f0) * (still.get(k) ?? 1) * inland(x, z) * (kerb.get(k) ?? 1) * offFloor(x, z), old = at(x, z); if (!(f > 0) || !Number.isFinite(old)) continue;
  const v = round((old + (y - old) * f) * 100); if (v === round(old * 100)) continue; paths++;
  for (const [i, u] of x % 50 ? [[floor(x / 50), x - floor(x / 50) * 50]] : [[x / 50, 0], [x / 50 - 1, 50]]) for (const [j, w] of z % 50 ? [[floor(z / 50), z - floor(z / 50) * 50]] : [[z / 50, 0], [z / 50 - 1, 50]]) { const h = ground.get(id(i, j)); if (h) h[w * 51 + u] = v; }
}
// 3. The bus piers opened after the survey of the bank: the river bed under their pontoons, and a slope of 1 in 2 up to the surveyed ground.
let dug = 0;
for (const q of piers) {
  const [cx, cz, , , a0, b0] = q, R = a0 + b0 + 26;
  for (let x = Math.ceil(cx - R); x <= cx + R; x++) for (let z = Math.ceil(cz - R); z <= cz + R; z++) {
    const top = basin(q, x, z), old = at(x, z);
    if (!Number.isFinite(old) || still.get(x * 65536 + z) < 1) continue;
    const near = [-1, 0].flatMap(a => [-1, 0].map(b => id(floor((x + a) / 50), floor((z + b) / 50)))); if (near.some(k => rim.has(k))) continue;
    const edge = near.some(k => !ground.has(k)), tile = edge && fresh.find(({ now: n }) => x >= n.x0 && z >= n.z0 && x < n.x0 + 1000 && z < n.z0 + 1000); // the outer edge meets the 10 m ground
    const v = round((edge ? level(tile.now, x, z) : min(old, top)) * 100); if (v === round(old * 100)) continue; dug++;
    for (const [i, a] of x % 50 ? [[floor(x / 50), x - floor(x / 50) * 50]] : [[x / 50, 0], [x / 50 - 1, 50]]) for (const [j, w] of z % 50 ? [[floor(z / 50), z - floor(z / 50) * 50]] : [[z / 50, 0], [z / 50 - 1, 50]]) { const h = ground.get(id(i, j)); if (h) h[w * 51 + a] = v; }
  }
}
console.log(`[lay-han-levee] ${dug} points dug out under the pontoons of the bus piers`);
// 4. The yard of the insect house in Seoul Forest was levelled after the survey (fit-seoul-forest.mjs, the last ground of RELAY): it stays as that script left it, with the 10 m it joins over.
const YARD = [[5384.8, 2713.1], [5470.5, 2754.1], [5429.1, 2840.7], [5343.4, 2799.7]];
const inYard = (x, z) => { let c = false, d = Infinity; for (let i = 0, j = 3; i < 4; j = i++) { const [a, b] = YARD[j], [e, f] = YARD[i], u = e - a, v = f - b, s = max(0, min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))); d = min(d, hypot(x - a - u * s, z - b - v * s)); if (f > z !== b > z && x < (a - e) * (z - f) / (b - f) + e) c = !c; } return c || d <= 10; };
for (const { t: { fine } } of tiles) for (const [k, was] of fine) { const h = ground.get(k), i = floor((k + 1024) / 2048), j = k - i * 2048; if (h && i >= 105 && i <= 110 && j >= 53 && j <= 57) for (let q = 0; q < 2601; q++) if (inYard(i * 50 + q % 51, j * 50 + floor(q / 51))) h[q] = was[q]; }
for (const { b, out, t } of tiles.map((q, i) => ({ ...q, out: fresh[i].out }))) for (let p = out.lastIndexOf('HTM1') + 6; p > 6 && p + 4 <= out.length; p += 4) { const q = out.readUInt16LE(p); if (inYard(t.x0 + q % t.n * 10, t.z0 + floor(q / t.n) * 10)) out.writeInt16LE(b.readInt16LE(p + 2), p + 2); }
for (const { file, b, out, ranges } of fresh) {
  for (const [i, j, p] of ranges) { const h = ground.get(id(i, j)); for (let k = 0; k < 2601; k++) { const d = h[k] - (k ? h[k % 51 ? k - 1 : k - 51] : 0); out[p + k] = d & 255; out[p + 2601 + k] = d >> 8; } }
  if (!out.equals(b)) { files++; stale.push(file); if (!CHECK) fs.writeFileSync(path.join(DIR, file), out); }
}
console.log(`[lay-han-levee] ${paths} points graded under added paths`);
console.log(`[lay-han-levee] ${points} points of the 1 m patches on the levee roads differ from the survey, by at most ${(most / 100).toFixed(1)} m; ${files} tiles ${CHECK ? 'to write: ' + stale.slice(0, 6) : 'written'}`);
if (CHECK && files) process.exit(1);
