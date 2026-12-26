// OSM ways 361724779, 226702950 and 361724790, © OpenStreetMap contributors
// (ODbL, https://www.openstreetmap.org/copyright). Coordinates quantized to
// the regional chunk's 0.1 m grid. A flat estuary makes any extra floor visible.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { encodeChunk, encodeTerrainTile, RFLAG_BRIDGE } from '../src/chunk-format.js';
import { decodeRoadStructures } from '../public/lib/road-structures.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { streetGraph, findWay } from '../public/nav/street-graph.js';

const north = [-21113.8, 18801], south = [-21063.2, 18933.9];
const path = pts => ({ c: 7, w: 2.6, flags: 0, pts });
const bridge = { ...path([...north, ...south]), flags: RFLAG_BRIDGE };
const ramps = [path([...north, -21154.2, 18701.3]), path([...south, -21032.4, 18998.7])];
const demBuf = encodeTerrainTile({ tx: -22, tz: 18, heights: new Float32Array(105*105), cover: new Uint8Array(105*105).fill(3) });
let reply;
globalThis.self = { postMessage: m => { reply = m; } };
globalThis.postMessage = self.postMessage;
await import('../src/chunk-worker.js');
async function build(way,terrain=demBuf, approaches=ramps) {
  const tx = -43;
  const roads = way ? [...approaches, way] : approaches;
  const buffer = encodeChunk(tx, 37, [], roads);
  await self.onmessage({ data: { type: 'build', lod: 'near', key: tx+',37', buffer, demBuf:terrain } });
  assert.equal(reply.type, 'built', reply.message);
  return reply;
}
const root = new URL('../public/', import.meta.url);
const sm = new URL('structs/road-structs.js', root).href;
const structs = decodeRoadStructures(Uint8Array.from(readFileSync(new URL('data/road-structures.bin', root))).buffer);
await self.onmessage({ data: { type: 'init', tables: WORKER_TABLES, structs, sm } });
assert.equal(reply.type, 'ready');
const control = await build();
const world = new ChunkCollider();
for (const pts of [bridge.pts, [...south, ...north]]) {
  const { road, roadSegs } = await build({ ...bridge, pts });
  world.setRoad('-43,37', road, roadSegs);
  assert.equal(world.roadAt(-21088.5, 18867.45), -Infinity, 'A ground strip crosses the water');
  assert.deepEqual(road, control.road, 'Both approach meshes must be unchanged');
  assert.deepEqual(roadSegs.slice(0, 2), control.roadSegs);
  assert.equal(roadSegs.length, 3);
  assert.equal(roadSegs[2].f, RFLAG_BRIDGE);
  const roads = roadSegs.map(r => [r.c, r.w, ...r.pts.flat()]);
  const G = streetGraph([{ roads }]);
  const a = ramps[0].pts.slice(2), b = ramps[1].pts.slice(2);
  for (const [from, to] of [[a, b], [b, a]]) {
    const route = findWay(G, from, to, { mode: 'walk' });
    assert.ok(route?.len > 320 && route.len < 323 && route.end < .1, 'Missing walking directions');
    assert.equal(findWay(G, from, to, { mode: 'drive' }), null);
  }
}
for (const change of [{ flags: 0 }, { w: 2.5 }, { c: 6 }, { pts: [...north, -21088.5, 18867.5, ...south] },
  ...bridge.pts.map((_, i) => ({ pts: bridge.pts.map((v, j) => v + (i === j ? .1 : 0)) }))]) {
  const { road, roadSegs } = await build({ ...bridge, ...change });
  world.setRoad('-43,37', road, roadSegs);
  assert.ok(Number.isFinite(world.roadAt(-21088.5, 18867.45)), 'Changed way lost its floor');
}
console.log('Sorae footway retains both approaches and pedestrian routing');

// Coarse terrain sometimes extends the water mask under the Wolgot ramp.
const shore = new Uint8Array(105*105).fill(3);
shore.fill(8,97*105);
const mixed = encodeTerrainTile({tx:-22,tz:18,heights:new Float32Array(105*105),cover:shore});
const change = await build(bridge,mixed);
world.setRoad('-43,37',change.road,change.roadSegs);
const onRamp = t => world.roadAt(south[0]+30.8*t,south[1]+64.8*t);
assert.equal(onRamp(.03),-Infinity);
assert.ok(Number.isFinite(onRamp(.8)), 'keep the dry end of the ramp');

// Both ways on the dry north bank occupy the same strip. Keep one
// at every elevation quality, in either order. Keep the route graph.
const duplicate = path([-21121.9,18781.2,-21154.3,18701.2]);
for (const reverse of [true,false]) {
  const local = [duplicate,...ramps].map(r => reverse ? path([...r.pts.slice(2), ...r.pts.slice(0,2)]) : r);
  const dry = encodeTerrainTile({ tx:-22, tz:18, heights:new Float32Array(105*105), cover:new Uint8Array(105*105).fill(8) });
  const { road,roadSegs } = await build(bridge,dry,local);
  world.setRoad('-43,37',road,roadSegs);
  assert.equal(roadSegs.length,4);
  assert.equal(world.roadAt(-21117.84,18791.03),-Infinity,'A second path starts below the north deck');
  assert.equal(world.roadAt(-21047.8,18966.3),-Infinity,'A second path starts under the south deck');
  for (let i=1; i<100; i++) {
    const t=i/100;
    assert.ok(Number.isFinite(world.roadAt(-21121.9-32.4*t,18781.2-80*t)),'Missing Sorae approach');
    assert.ok(Number.isFinite(onRamp(.8+.2*t)),'Missing Wolgot approach');
  }
  const one = await build(bridge,dry,[local[0],local[2]]);
  assert.deepEqual(road,one.road,'There must be exactly one north approach');
  const single = await build(bridge,dry,local.slice(1));
  assert.ok(road.idx.length < single.road.idx.length, 'Overlapping dry footways were both rendered');
}
// One changed endpoint means it is no longer known to be a duplicate.
const edited = await build(bridge,mixed,[path([-21122,18781.2,-21154.3,18701.2]),...ramps]);
world.setRoad('-43,37',edited.road,edited.roadSegs);
assert.ok(Number.isFinite(world.roadAt(-21117.84,18791.03)));

// The built-in map lacks this footpath. A route worker is only alive
// for the current request. A drive must never inherit the walking link.
await import('../public/nav/street-route-worker.js');
const a = [-21126.8,18769.8], b = [-21035.8,18991.9];
async function route(mode,from,to,paths=[]) {
  const flat = [], ends = [];
  for (const r of paths) {
    flat.push(r.c,r.w,...r.pts);
    ends.push(flat.length);
  }
  const local = { flat:Float32Array.from(flat), ends:Uint32Array.from(ends), flags:Uint8Array.from(paths,r=>r.flags) };
  await self.onmessage({data:{id:1,options:{mode},from,to,tiles:[],local}});
  return reply.way;
}
for (const [from,to] of [[a,b],[b,a]]) {
  const way = await route('walk',from,to);
  assert.ok(way && way.len > 239 && way.len < 242 && way.end < .5, 'A walking link across the inlet');
  assert.equal(await route('drive',from,to),null);
}
assert.equal(await route('walk',[0,0],[1,0]),null);
console.log('Sorae walking directions with the built-in map passed');

// In the detailed tiles the crossing is already present. Both approaches
// end at the kerb. A trip between streets still needs the short end links.
const aam = [-21162.112,18681.828], wolgot = [-21025.327,19010.373];
const later = { ...bridge, pts:[...south,...north] };
const bend = [-21134,18750.6];
for (const paths of [[...ramps,bridge], [
  later,ramps[1],path([...bend,...north]),path([...ramps[0].pts.slice(2),...bend])
]]) {
  for (const [from,to] of [[aam,wolgot],[wolgot,aam]]) {
    const way = await route('walk',from,to,paths);
    assert.ok(way && way.len > 355 && way.len < 357 && way.end < .1,'connect both kerbs');
    for (const [x,z] of [north,south,...(paths.includes(later)?[bend]:[])])
      assert.ok(way.pts.some(([u,v])=>Math.hypot(x-u,z-v)<.01),'retain the measured path');
    assert.equal(await route('drive',from,to,paths),null);
  }
}
console.log('Sorae street connections with clipped and reversed paths passed');
