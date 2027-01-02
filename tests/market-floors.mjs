// The covered markets (public/props-ext/market-lanes.js) have one flat paved floor: no asphalt, no kerb and no lane paint under the
// roof, but for the streets that cross. Built from the real tiles, as the game does.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { getWorkerBridges, setHanBridgePacked } from '../src/han-geo.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { hdChunk } from '../public/traffic-ext/hd-roads.js';
import { LANES, joints } from '../public/props-ext/market-lanes.js';

execFileSync(process.execPath, ['scripts/pave-market-lanes.mjs', '--check'], { stdio: 'pipe' });
const url = f => new URL('../public/' + f, import.meta.url), ab = f => new Uint8Array(fs.readFileSync(url(f))).buffer, json = f => JSON.parse(fs.readFileSync(url(f)));
const man = json('chunks/manifest.json'), river = json('data/han-river.json');
let msg;
globalThis.self = { postMessage: m => { msg = m; } };
await import('../src/chunk-worker.js');
setHanBridgePacked(river.packed, river.rail);
await self.onmessage({ data: { type: 'init', grid: man.grid, tables: WORKER_TABLES, overview: decodeTerrainOverview(ab(man.terrain.overview)), hanBridges: getWorkerBridges(), roofPalette: ROOF_PALETTE, structs: ab('data/road-structures.bin'), sm: url('structs/road-structs.js').href } });
assert.equal(msg.type, 'ready', msg.message);

const built = new Map(), chunk = (x, z) => man.chunks[x + ',' + z] && ab('chunks/' + man.chunks[x + ',' + z].file);
async function near(tx, tz) {
  const key = tx + ',' + tz;
  if (built.has(key)) return built.get(key);
  const nbBufs = [];
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (i || j) { const b = chunk(tx + i, tz + j); if (b) nbBufs.push(b); }
  await self.onmessage({ data: { type: 'build', key, lod: 'near', buffer: chunk(tx, tz), nbBufs, hd: await hdChunk({ tx, tz }), demBuf: ab(`chunks/height_${tx >> 1}_${tz >> 1}.bin`) } });
  assert.equal(msg.type, 'built', msg.message);
  built.set(key, msg.road);
  return msg.road;
}
// What a walker sees at x, z: the detail code of the highest road face there (1 paving, -1 kerb, 10 and more a carriageway)
function top({ pos: p, idx, detail }, x, z) {
  let best = -1e9, code = null;
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [3 * idx[i], 3 * idx[i + 1], 3 * idx[i + 2]], ux = p[b] - p[a], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vz = p[c + 2] - p[a + 2], det = ux * vz - uz * vx;
    if (Math.abs(det) < 1e-9) continue;
    const s = ((x - p[a]) * vz - (z - p[a + 2]) * vx) / det, t = (ux * (z - p[a + 2]) - uz * (x - p[a])) / det;
    if (s < 0 || t < 0 || s + t > 1) continue;
    const y = p[a + 1] + s * (p[b + 1] - p[a + 1]) + t * (p[c + 1] - p[a + 1]);
    if (y > best) { best = y; code = detail[idx[i]]; }
  }
  return code;
}
// a street is drawn by one tile, also where it runs a little way into the next
async function seen(x, z) {
  for (const [a, b] of [[0, 0], [-9, 0], [9, 0], [0, -9], [0, 9], [-40, 0], [40, 0], [0, -40], [0, 40]]) {
    const code = top(await near(Math.floor((x + a) / 500), Math.floor((z + b) / 500)), x, z);
    if (code !== null) return code;
  }
  return null;
}
const CROSSED = { mangwon: 1, tongin: 1, 'mangwon-worldcup': 1, 'gyeongdong-ew': 1, 'gyeongdong-s': 1, jungang: 2, yongmun: 1, 'yongmun-open': 1, 'majang-w': 2, 'majang-e': 1, 'majang-ns': 1, jungbu: 2, 'jungbu-curve': 1, yeongcheon: 1, yeongdeungpo: 1, 'yeongdeungpo-x': 1, sinchang: 4, inheon: 1, nammun: 3, dongwon: 2, 'dongwon-s': 1 };
for (const { id, w, line } of LANES) {
  let paved = 0, open = 0, all = 0;
  const J = joints(line, 6);
  for (let i = 1; i < J.length; i++) {
    const [ax, az] = J[i - 1], [bx, bz] = J[i], l = Math.hypot(bx - ax, bz - az), x = (ax + bx) / 2, z = (az + bz) / 2;
    for (const side of [-.36, -.18, 0, .18, .36]) {
      const px = x - (bz - az) / l * w * side, pz = z + (bx - ax) / l * w * side, code = await seen(px, pz);
      all++; if (code === 1) paved++; else if (code === null) open++;
    }
  }
  console.log(`${id}: ${paved} of ${all} points are paving, ${open} lie beside it at a bend`);
  assert.ok(open <= .12 * all, id + ' floor reaches from side to side');
  // streets of cars that cross a market: five points each
  assert.ok(all - paved - open <= 5 * (CROSSED[id] || 0), id + ' has asphalt or a kerb in its floor');
}

// The same urban path renderer crosses the east square of Seoul Station.
// The granite already drawn there needs no extra ribbon. Keep the two
// drop-off lanes, the short pedestrian link between them and its far end.
const station = await near(-2, 2);
for (const [x,z] of [[-566,1312],[-561,1299],[-549,1298.6],[-536,1298.3],[-531,1298]]) {
  assert.equal(top(station,x,z), null, 'footpath over station paving at ' + [x,z]);
}
for (const x of [-527.4, -519.7]) assert.equal(top(station,x,1298), 0, 'station pickup road');
for (const x of [-524, -507]) assert.ok(top(station,x,1298) > 0, 'station crossing');
