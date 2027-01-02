// Walks and cycle paths along the rivers of Seoul, the grass of their terraces and the water between terrain tiles
// (scripts/add-river-paths.mjs, scripts/ease-cycle-climbs.mjs, scripts/level-false-mounds.mjs, scripts/mark-korea-river-paths.mjs, scripts/paint-stream-terraces.mjs, RIVER_CORNERS in src/streamer.js)
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { decodeChunk } from '../src/chunk-format.js';
import { setHanRiverData } from '../src/hanriver.js';
import { buildTerrainTileMesh, decodeSurfaceTile } from '../src/streamer.js';
import { stationSignature } from '../public/structs/road-paint.js';
import { readPacks } from '../scripts/lib/regional-packs.mjs';
import { hanGround } from '../scripts/lib/han-ground.mjs';
import { workerFor } from '../scripts/lib/regional-worker.mjs';

const root = new URL('../', import.meta.url), read = p => readFileSync(new URL(p, root)), { abs, hypot, round } = Math;
const checks = ['paint-stream-terraces', 'add-river-paths', 'ease-cycle-climbs', 'level-false-mounds', 'clear-path-edges', 'mark-korea-river-paths'].map(s => new Promise((ok, no) => execFile('node', [`scripts/${s}.mjs`, '--check'], { cwd: root }, (e, out, err) => e ? no(new Error(s + ': ' + err + out)) : ok())));

// Water surfaces of neighbouring tiles meet. 0.4 m is the step a weir on the shared edge may leave.
setHanRiverData(JSON.parse(read('public/data/han-river.json')));
const edge = new Map();
for (const name of ['8_0', '8_1', '7_0', '7_1', '8_-1', '8_-5', '8_-4', '-9_9', '-10_8', '-8_4', '4_1', '5_2']) {
  const [tx, tz] = name.split('_').map(Number), buf = read(`public/chunks/height_${name}.bin`), lake = (await buildTerrainTileMesh(buf, true, true, null, decodeSurfaceTile(buf))).lake;
  if (lake) for (let i = 0; i < lake.pos.length; i += 3) {
    const [x, y, z] = lake.pos.slice(i, i + 3);
    if (x !== tx * 1000 && x !== tx * 1000 + 1000 && z !== tz * 1000 && z !== tz * 1000 + 1000) continue;
    const k = round(x) + ',' + round(z), e = edge.get(k) || edge.set(k, {}).get(k); (e[name] ||= []).push(y);
  }
}
let met = 0;
for (const [k, e] of edge) { const [a, b] = Object.values(e); if (!b) continue; met++; assert.ok(abs(a[0] - b[0]) < .4, `water step of ${abs(a[0] - b[0]).toFixed(2)} m at ${k}`); }
assert.ok(met > 20, met + ' shared points of water');

// Cycle paths are 3 m (added) or 3.1 m (known as footpaths before), added walks 2.7 m
let cycle = 0, walk = 0, single = 0; const ways = [], cells = new Map();
for (const f of readdirSync(new URL('public/chunks', root))) if (/^c_/.test(f)) for (const r of decodeChunk(read('public/chunks/' + f)).roads) {
  if (r.c === 7 && !(r.flags & 1)) ways.push(r);
  if (r.c !== 7 || (r.w < 2.65 || r.w > 3.15) && Math.abs(r.w - 2.1) > .01) continue;
  let l = 0; for (let i = 2; i < r.pts.length; i += 2) l += hypot(r.pts[i] - r.pts[i - 2], r.pts[i + 1] - r.pts[i - 1]);
  if (Math.abs(r.w - 2.1) < .01) single += l; else if (r.w > 2.95) cycle += l; else if (r.w < 2.75) walk += l;
}
assert.ok(cycle > 262e3 && cycle < 282e3, `${(cycle / 1e3).toFixed(1)} km of cycle paths`);
assert.ok(walk > 18e3 && walk < 26e3, `${(walk / 1e3).toFixed(1)} km of added walks`);
assert.ok(single > 14e3 && single < 25e3, `${(single / 1e3).toFixed(1)} km of one-way cycle paths (a pair of them beside each other, not a plain walk)`);

// A walk beside a cycle path does not lie on it: two surfaces at one height show as a sawtooth edge. A few metres stay where paths part and meet.
for (const r of ways) for (let i = 2; i < r.pts.length; i += 2) { const s = [...r.pts.slice(i - 2, i + 2), r]; for (let a = Math.floor((Math.min(s[0], s[2]) - 3) / 10); a <= (Math.max(s[0], s[2]) + 3) / 10; a++) for (let b = Math.floor((Math.min(s[1], s[3]) - 3) / 10); b <= (Math.max(s[1], s[3]) + 3) / 10; b++) { const k = a * 1e5 + b; (cells.get(k) || cells.set(k, []).get(k)).push(s); } }
let doubled = 0;
for (const r of ways) if (r.w > 2.95) for (let i = 2; i < r.pts.length; i += 2) {
  const [a, b, c, d] = r.pts.slice(i - 2, i + 2), L = hypot(c - a, d - b), n = Math.ceil(L / 3);
  for (let k = 0; k < n; k++) { const x = a + (c - a) * (k + .5) / n, z = b + (d - b) * (k + .5) / n;
    if ((cells.get(Math.floor(x / 10) * 1e5 + Math.floor(z / 10)) || []).some(([e, f, g, h, o]) => { const u = g - e, v = h - f, l = hypot(u, v), t = ((x - e) * u + (z - f) * v) / (l * l); return o !== r && t > 0 && t < 1 && abs(u * (c - a) + v * (d - b)) > .95 * l * L && abs((x - e) * v - (z - f) * u) / l < (o.w + r.w) / 2 - .2; })) doubled += L / n; }
}
assert.ok(doubled < 3e3, `${(doubled / 1e3).toFixed(1)} km of cycle path lie under another path`);

// Added paths leave the surveyed crossings of a tile as they are
const some = { stops: [], crossings: [] }, roads = [{ c: 2, w: 12, flags: 0, pts: [0, 0, 50, 0] }];
for (const w of [2.7, 3]) assert.equal(stationSignature({ roads: [...roads, { c: 7, w, flags: 0, pts: [5, 9, 5, 20] }] }, some), stationSignature({ roads }, some));
await Promise.all(checks);
// Just outside the Seoul chunks (Gangseo) the cycle path lies on the bank as it is drawn, not up to 9 m above it on the stored ground.
{
  setHanRiverData(JSON.parse(read('public/data/han-river.json')));
  const tile = readPacks('public/korea', [-1, -1]).get('-26,-4'), roads = tile.roads.map(r => ({ c: r.c, flags: r.fl, w: r.w10 / 10, pts: r.pts }));
  assert.ok(roads.some(r => r.c === 7) && !roads.some(r => r.c === 4), 'the path is no street');
  const { pos } = (await workerFor({ tx: -26, tz: -4, roads: roads.filter(r => r.c === 7) })).run(null, true).road, { ground } = hanGround('.'); let high = 0, n = 0;
  for (let i = 0; i < pos.length; i += 3) { high = Math.max(high, pos[i + 1] - ground(pos[i], pos[i + 2])); n++; }
  // The marks the shader reads (road.1.1.glsl): .31 a cycle path, over .4 a one-way one, below .25 a walk.
  const near = decodeChunk(read('public/chunks/c_4_10.bin')), marks = (await workerFor({ tx: 4, tz: 10, roads: near.roads })).run(null, true).road.detail;
  assert.ok(near.roads.some(r => Math.abs(r.w - 2.1) < .01) && marks.some(v => v > .4 && v < .5), 'one-way cycle paths have no lines');
  assert.ok(n > 40 && high < 1, `cycle path ${high.toFixed(1)} m over the bank`);
}
console.log(`river paths ok: ${(cycle / 1e3).toFixed(1)} km cycle, ${(single / 1e3).toFixed(1)} km one way, ${(walk / 1e3).toFixed(1)} km walks added, ${met} water points between tiles, ${(doubled / 1e3).toFixed(1)} km doubled`);
