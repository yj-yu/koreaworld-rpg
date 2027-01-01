// Bank highways are transverse to the Han crossing. A single point inside
// the flat road mask used to remove even a 2.9 km one-way approach.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { HAN_RIVER } from '../scripts/lib/han-river.mjs';
import { HAN_BRIDGE_PROFILES, inHanBridgeWaterCorridor, offsetAt } from '../src/han-geo.js';
import { CHUNK_SIZE, decodeChunk, RFLAG_BRIDGE, RFLAG_ONEWAY } from '../src/chunk-format.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { buildRoadGraph } from '../src/traffic/index.js';

const data = path => new URL('../public/' + path, import.meta.url);
const json = path => JSON.parse(readFileSync(data(path)));
setTrafficMeta(json('data/traffic-meta.json'));
const { mapRoads, places, zones, mapOW, mapW } = json('chunks/manifest.json');
const { edges } = buildRoadGraph(mapRoads, places, zones, mapOW, mapW);
const cache = new Map();
// Check only the short interval where each route clipped the old mask.
// A water cell can carry a viaduct, but only where the chunks contain it.
function supported(x, z, elevated) {
  const tx = Math.floor(x / CHUNK_SIZE), tz = Math.floor(z / CHUNK_SIZE);
  for (let i=tx-1; i<=tx+1; i++) for (let j=tz-1; j<=tz+1; j++) {
    const key = 'chunks/c_' + i + '_' + j + '.bin';
    if (!cache.has(key)) {
      const file = data(key);
      const roads = existsSync(file) ? decodeChunk(new Uint8Array(readFileSync(file)).buffer).roads : [];
      cache.set(key, roads.filter(r => r.c === 0 && (r.flags & RFLAG_ONEWAY)));
    }
    for (const { pts: p, flags } of cache.get(key)) {
      if (!!(flags & RFLAG_BRIDGE) !== elevated) continue;
      for (let k=2; k<p.length; k+=2) {
        const dx=p[k]-p[k-2], dz=p[k+1]-p[k-1], vx=x-p[k-2], vz=z-p[k-1];
        const t=Math.max(0, Math.min(1, (vx*dx+vz*dz)/(dx*dx+dz*dz || 1)));
        if ((vx-dx*t)**2+(vz-dz*t)**2 < 1) return true;
      }
    }
  }
  return false;
}

let length = 0, checked = 0;
for (const [name, route, minS, maxS, elevated] of [
  ['한강대교',10806,65,69,true],
  ['동호대교',1869,970,995,true],
  ['광진교',2937,984,995,true],
  ['당산철교',6818,1036,1040,true],
  ['당산철교',6930,1034,1037,true],
  ['영동대교',12992,80,83,false],
  ['잠실철교',13876,-30,-5,true]
]) {
  const b = HAN_BRIDGE_PROFILES[HAN_RIVER.bridges.findIndex(a => a[0] === name)];
  const label = name + ' mapRoads ' + route;
  const path = mapRoads[route].slice(2);
  const rows = edges.filter(e => e.ri === route);
  assert.equal(rows.length, 1, label + ' missing or duplicated');
  const [e] = rows;
  assert.deepEqual(Array.from(e.pts), path, label + ' route geometry or direction changed');
  assert.equal(e.bridge, false, label + ' routed onto crossing');
  length += e.L;
  let count = 0;
  assert.ok(!inHanBridgeWaterCorridor(path[0],path[1]), label + ' starts inside water mask');
  for (let j=2; j<path.length; j+=2) {
    const dx=path[j]-path[j-2], dz=path[j+1]-path[j-1], n=Math.ceil(Math.hypot(dx,dz));
    for (let i=1; i<=n; i++) {
      const x=path[j-2]+dx*i/n, z=path[j-1]+dz*i/n;
      const s=(x-b.x1)*b.ux+(z-b.z1)*b.uz;
      const l=(z-b.z1)*b.ux-(x-b.x1)*b.uz-offsetAt(b.curve,s);
      assert.ok(!inHanBridgeWaterCorridor(x,z), label + ' still inside water mask');
      if (s<minS || s>maxS || Math.abs(l)>b.w/2+80) continue;
      assert.ok(supported(x,z,elevated), label + ' missing physical road at ' + [x,z]);
      count++;
    }
  }
  assert.ok(count>0, label + ' not sampled');
  checked += count;
  const mid=(b.sw0+b.sw1)/2;
  assert.ok(inHanBridgeWaterCorridor(b.x1+b.ux*mid,b.z1+b.uz*mid), label + ' river mask gone');
}
console.log('[PASS] Han bank one-way routes', Math.round(length), 'm and', checked, 'physical road samples');
