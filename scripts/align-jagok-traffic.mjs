// After align-jagok-approach.mjs. Keep road IDs and the two existing junctions.
// The OSM lane count is absent. Derive the usable through lanes from local HD links.
// Do not classify turning path 91 as a through lane or overwrite the OSM lane table.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { decodeChunk } from '../src/chunk-decode.js';
import { hdNear } from '../public/traffic-ext/hd-roads.js';
import { prepareRoadData } from './lib/map-road-data.mjs';

const file = fileURLToPath(new URL('../public/chunks/manifest.json',import.meta.url));
const raw = fs.readFileSync(file,'utf8'), before = JSON.parse(raw), map = JSON.parse(raw);
const id = 12173, road = map.mapRoads[id];
assert.equal(map.worldId, 'seoul-world');
assert.equal(map.mapOW[id], '1');
assert.equal(map.mapW[id], 9);
assert.ok([10331,10334].includes(road[4]));
assert.deepEqual(road, [2,14,10266,11038,road[4],11208,10346,11241,10353,11251]);
const body = decodeChunk(fs.readFileSync(new URL('../public/chunks/c_20_22.bin',import.meta.url))).roads[22];
const x = Math.round(body.pts[4]);
assert.ok(body.flags === 131 && body.w === 9 && x === 10331 && Math.round(body.pts[5]) === road[5],
  'Align the rendered lanes before updating the traffic path');
// buildRoadGraph splits links at shared 4 m cells. Neither cell may introduce a junction.
const cells = new Set([10334,x].map(q => Math.round(q/4)));
map.mapRoads.forEach((r,i) => {
  if (i === id || r[0] > 4) return;
  for (let j=2; j<r.length; j+=2) {
    assert.ok(Math.round(r[j+1]/4) !== Math.round(road[5]/4) || !cells.has(Math.round(r[j]/4)), 'Check junction ' + i);
  }
});
road[4] = x;

const saved = globalThis.fetch;
globalThis.fetch = async uri => {
  assert.equal(uri.protocol, 'file:');
  return new Response(fs.readFileSync(uri));
};
const { links } = await hdNear(10314,11148,190).finally(() => { globalThis.fetch = saved; });
const widths = [], offsets = [];
// Sample every metre beyond the north turn pockets and before the stream exit fan.
// Positive offsets lie to the right looking south. Project each pair normal to the road.
for (let z=11060; z<=11226; z++) {
  const i = z < road[5] ? 2 : 4;
  const slope = (road[i+2]-road[i]) / (road[i+3]-road[i+1]);
  const mid = road[i] + (z-road[i+1]) * slope;
  const pair = [];
  for (const [a,b,u,v,l] of links) {
    if ((l !== 1 && l !== 2) || !(b<=z && z<v)) continue;
    const dx = mid - (a + (u-a)*(z-b)/(v-b));
    if (Math.abs(dx) >= 8) continue;
    assert.equal(pair[l], undefined, 'Ambiguous lane at ' + z);
    pair[l] = dx / Math.hypot(1,slope);
  }
  const width = pair[2]-pair[1];
  assert.ok(width > 2.8 && width < 3.6, 'Check HD lane pair at ' + z);
  widths.push(width);
  offsets.push((pair[1]+pair[2])*.5);
}
const median = a => a.sort((x,y) => x-y)[a.length>>1], dm = x => Math.round(x*10)/10;
const half = median(widths), centre = median(offsets);
const sides = [dm(half-centre), dm(half+centre)];
const bounds = map.laneBounds ??= {};
if (bounds[id]) assert.deepEqual(bounds[id], sides);
bounds[id] = sides;
assert.deepEqual(sides, [2.4,3.9]);

// The single changed x falls between the signature samples. Still recompute bus
// matches and verify every table. Fail closed if another edit requires resigning.
const {changed, stale} = prepareRoadData(before,map);
assert.deepEqual(changed, before.mapRoads[id][4] === x ? [] : [id]);
assert.deepEqual(stale, []);
const end = raw.endsWith('\n') ? '\n' : '';
assert.equal(raw, JSON.stringify(before)+end);
const out = JSON.stringify(map)+end;
if (out !== raw && process.argv.includes('--write')) {
  assert.equal(fs.realpathSync(file), file, 'Stage a regular manifest copy');
  assert.equal(fs.readFileSync(file,'utf8'), raw);
  fs.writeFileSync(file,out);
}
console.log('Jagok-ro', id, widths.length, 'HD lane pairs, effective sides', sides, 'new map bytes', out.length-raw.length);
