// Magic Island stands in Seokchon Lake: water in the moat, a flat promenade people can walk, bridges that
// meet the bank, no second set of park buildings, and the shipped Blender model behind it all, in metres.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync as read } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { decodeChunk } from '../src/chunk-decode.js';
import { decodeTerrainTile } from '../src/chunk-format.js';
import { hasFixedGround } from '../src/landmarks/ground-reference.js';
import { pointInPoly, sampleTri } from '../src/streamer.js';

const json = p => JSON.parse(read(p + '.json'));
const id = 'magic-island', cid = 'magic-castle';
const registry = json('public/data/landmarks-meta'), world = json('public/data/world-static');
const source = json('scripts/blender/data/a79-magic-island-osm'), site = json('scripts/blender/data/a79-magic-island-site');
const { origin: o } = json('public/chunks/manifest');
const [m, ...others] = registry.meta.filter(k => k.id === id);
const castle = world.heroLandmarks.find(k => k.id === cid);
assert.ok(m?.inline && m.approxDims && m.far && !others.length);
assert.ok(registry.meta.some(k => k.id === cid && k.glb === 'models/heroes/magic-castle.glb'));
assert.deepEqual(json('contributions/assets/magic-island').files, [m.glb]);
assert.deepEqual([m.lon, m.lat], [source.origin.lon, source.origin.lat]);
const inside = (p, ring) => pointInPoly(...p, ring.flat());
const xy = [(castle.lon - m.lon) * o.kx, (m.lat - castle.lat) * o.kz];
assert.ok(inside(xy, source.buildings.find(b => b.osm === 'w714737958').pts));
const end = source.bridgeLine.at(-1);
assert.ok(Math.hypot(xy[0] - end[0], xy[1] - end[1]) < 24, 'castle at the island end of the bridge');

// terrain, chunk and registry are what the installer makes of the generator's site file
execFileSync(process.execPath, ['scripts/fit-magic-island.mjs']);
assert.equal(JSON.stringify([m.plat, m.coll, m.treePts]), JSON.stringify([site.plat, site.coll, site.treePts]));

const Y = world.landmarkDemY[id], cx = (m.lon - o.lon) * o.kx, cz = (o.lat - m.lat) * o.kz;
const d = decodeTerrainTile(read('public/chunks/height_10_6.bin'), 1);
const ground = ([x, z]) => sampleTri(d.heights, d.n, d.n, d.x0, d.z0, d.cell, cx + x, cz + z, d.cover) - Y;
const floor = ([x, z], near) => {
  let best = -Infinity;
  for (const p of m.plat) {
    if (!inside([x, z], p.pts)) continue;
    const s = p.slope, y = s ? s[0] + (z + s[2]) * s[1] + (x + s[4]) * s[3] : p.h;
    if (y < near + .6 && y > best) best = y;
  }
  return Math.max(best, ground([x, z]));
};
// Both keep their own level; a seat on the lake bed would sink them.
for (const k of [id, cid]) assert.ok(hasFixedGround(k), k);
assert.ok(ground([0, 0]) < -1, 'lake bed below the island');
for (const [x, z] of source.southVillage) assert.ok(ground([x, z]) < .8, 'terrain through the promenade');

// On foot from the bank over each park bridge, down the main bridge and onto the promenade, without a step.
const walk = (a, b, y) => {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .5);
  for (let i = 0; i <= n; i++) {
    const p = [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n], h = floor(p, y);
    assert.ok(Math.abs(h - y) < .55, `step of ${(h - y).toFixed(2)} m at ${p.map(v => v.toFixed(1))}`);
    assert.ok(!m.coll.some(c => c.pts ? h < c.h - .3 && h + 1.7 > (c.low ?? -9) && inside(p, c.pts)
      : h < c[4] - .3 && p[0] > c[0] && p[0] < c[1] && p[1] > c[2] && p[1] < c[3]), 'wall across the way at ' + p);
    y = h;
  }
  return y;
};
for (const [a, b] of source.parkBridges) assert.ok(Math.abs(walk(a, b, floor(a, 3)) - 1) < .3, 'bridge ends on the promenade');
let y = 9.4;
source.bridgeLine.slice(1).forEach((b, i) => { if (i) y = walk(source.bridgeLine[i], b, y); else y = floor(b, 9); });
assert.ok(Math.abs(y - 1) < .3, 'main bridge comes down to the promenade');

const chunk = decodeChunk(read('public/chunks/c_21_12.bin'));
const [doorX, doorZ] = source.bridgeLine[0];
const hall = registry.meta.find(k => k.id === 'lotte-adventure'), hx = (hall.lon - m.lon) * o.kx, hz = (m.lat - hall.lat) * o.kz;
assert.ok(hall.coll.some(b => b.h > 30 && inside([doorX - hx - 1, doorZ - hz - 2], b.pts)), 'bridge meets the indoor park');
assert.ok(!chunk.buildings.some(b => pointInPoly(cx + xy[0], cz + xy[1], b.pts)), 'generic shell inside castle');
assert.ok(m.coll.some(b => b.pts && inside([35, 75], b.pts)), 'missing southern village');

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const bytes = read('public/' + m.glb), root = (await io.readBinary(bytes)).getRoot();
let triangles = 0, draws = 0, top = -Infinity, bottom = Infinity;
const v = [];
for (const node of root.listNodes()) for (const prim of node.getMesh()?.listPrimitives() || []) {
  const pos = prim.getAttribute('POSITION'), mat = node.getWorldMatrix();
  triangles += prim.getIndices().getCount() / 3;
  draws++;
  for (let i = 0; i < pos.getCount(); i++) {
    const p = pos.getElement(i, []), at = k => mat[k] * p[0] + mat[k + 4] * p[1] + mat[k + 8] * p[2] + mat[k + 12];
    v.push([at(0), at(1), at(2)]);
    top = Math.max(top, at(1));
    bottom = Math.min(bottom, at(1));
  }
}
const highest = ([u, w], r) => v.reduce((h, [x, q, z]) => Math.hypot(x - u, z - w) < r && q > h ? q : h, -Infinity);
const ride = osm => source.rides.find(b => b.osm === osm).pos;
assert.ok(highest(ride('n2676374361'), 6) > 70, 'drop tower');
assert.ok(highest(ride('n4681289893'), 9) > 20, 'dome on its rock');
assert.ok(bottom < -2, 'banks reach below the water');
for (const p of source.monorail) assert.ok(v.some(([x, , z]) => Math.hypot(x - p[0], z - p[1]) < 1.5), 'broken monorail at ' + p);
const names = root.listMaterials().map(k => k.getName());
assert.ok(names.some(n => n.startsWith('Night_Glow')), 'lamps and windows light up at night');
assert.ok(root.listTextures().length <= 2 && draws <= 3 && triangles < 31500 && bytes.length < 1500 * 1024);
console.log(id, triangles, 'triangles', draws, 'draws', bytes.length, 'bytes, gzip', gzipSync(bytes).length, 'top', top.toFixed(1));
