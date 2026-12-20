// Export one Seoul terrain tile and its four near chunks as a local, Y-up
// metric reference. PC materials can change without changing game geometry.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { buildTerrainTileMesh, chunkTerrainOffsets, haloRoadSegs, initTerrainOverview, decodeSurfaceTile } from '../../src/streamer.js';
import { getWorkerBridges } from '../../src/han-geo.js';
import { setHanRiverData } from '../../src/hanriver.js';
import { ROOF_PALETTE, TERRAIN_TILE_SIZE, decodeTerrainOverview } from '../../src/chunk-format.js';
import { WORKER_TABLES } from '../../src/worker-tables.js';

import { shoreChannels } from './surface.mjs';
import { bankArt } from './banks.mjs';
import { beonShore } from './shore.mjs';
import { horizon } from './horizon.mjs';

const root = new URL('../../public/', import.meta.url);
const read = file => Uint8Array.from(readFileSync(new URL(file, root))).buffer;
const json = file => JSON.parse(readFileSync(new URL(file, root)));
const [tx = 5, tz = -8] = process.argv.slice(2, 4).map(Number);
const ring = [], bankRoads = [];
let central;
const context = process.argv[4] === '--context', trees = [];
if (![tx, tz].every(Number.isSafeInteger)) throw Error('expected integer terrain tile x z');
const dem = (x, z) => {
  const name = 'chunks/height_' + x + '_' + z + '.bin';
  return existsSync(new URL(name, root)) ? read(name) : null;
};
const buf = dem(tx, tz);
if (!buf) throw Error('no Seoul terrain tile at this location');
const manifest = json('chunks/manifest.json'), world = json('../world.json');
const anchor = [tx * TERRAIN_TILE_SIZE, 0, tz * TERRAIN_TILE_SIZE];
const meta = { schema: 1, world: world.id, tile: [tx, tz], anchor, origin: manifest.origin,
  axes: ['east', 'up', 'south'], units: 'm', estimated: true, referenceOnly: true,
  credits: 'KO-OP (yj-yu/koreaworld-rpg), see LICENSE-DATA.md and docs/ASSETS.md' };
setHanRiverData(json('data/han-river.json'));
const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene('Seoul').setExtras(meta);
doc.getRoot().setDefaultScene(scene);
const attr = (type, array) => doc.createAccessor().setType(type).setBuffer(buffer).setArray(array);
const materials = new Map();
function add(name, group, part, shore = null) {
  if (!part?.idx.length) return;
  const { pos, idx, col, norm, detail } = part;
  const local = pos.map((v, i) => v - anchor[i % 3]);
  const prim = doc.createPrimitive().setAttribute('POSITION', attr('VEC3', local)).setIndices(attr('SCALAR', idx));
  if (col) {
    const rgb = col.map(v => Math.max(0, Math.min(1, v)));
    // Road ribbons store the junction mask in green. A standard GLB viewer
    // needs asphalt here, otherwise every junction turns green or magenta.
    if (group === 'road' && detail) {
      // Preserve worker ribbon metres, width/lane tags, junction clearance
      // and crossing flags as UV channels for PC road shaders.
      const tags = new Float32Array(detail.length * 2);
      prim.setAttribute('TEXCOORD_0', attr('VEC2', part.uv));
      prim.setAttribute('TEXCOORD_1', attr('VEC2', tags));
      for (let i = 0; i < detail.length; i++) {
        tags[i*2] = detail[i];
        tags[i*2 + 1] = detail[i] === 2 ? col[i*3] * 30 + (col[i*3 + 1] >= .5 ? 32 : 0) +
          (col[i*3 + 2] >= .5 ? 64 : 0) : col[i*3 + 1];
        if (detail[i] >= 10) rgb[i*3 + 1] = (rgb[i*3] + rgb[i*3 + 2]) / 2;
        // Crossing pads encode half-width, lanes and stop flags as RGB.
        if (detail[i] === 2) rgb.set([.17, .175, .18], i * 3);
      }
    }
    prim.setAttribute('COLOR_0', attr('VEC3', rgb));
  }
  if (shore) prim.setAttribute('TEXCOORD_0', attr('VEC2', shore));
  if (norm) prim.setAttribute('NORMAL', attr('VEC3', norm));
  if (!materials.has(group)) {
    const mat = doc.createMaterial(group).setMetallicFactor(0).setRoughnessFactor(.8);
    if (group === 'water') mat.setBaseColorFactor([.035, .16, .18, 1]).setRoughnessFactor(.19);
    materials.set(group, mat);
  }
  prim.setMaterial(materials.get(group));
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)));
}

// Use the real geometry worker in this isolated CLI process.
let reply;
const worker = new URL('../../src/chunk-worker.js', import.meta.url);
globalThis.self = { postMessage: m => { reply = m; }, location: { href: worker.href } };
globalThis.postMessage = self.postMessage;
await import(worker.href);
async function send(data, expected) {
  reply = null;
  await self.onmessage({ data });
  if (reply?.type !== expected) throw Error(reply?.message || 'worker did not return ' + expected);
  return reply;
}
await send({ type: 'init', grid: manifest.grid, overview: decodeTerrainOverview(read(manifest.terrain.overview)),
  hanBridges: getWorkerBridges(), roofPalette: ROOF_PALETTE, tables: WORKER_TABLES,
  haloRoads: haloRoadSegs(manifest.mapRoads), structs: read('data/road-structures.bin'),
  sm: new URL('structs/road-structs.js', root).href }, 'ready');
// Keep the surrounding mid-LOD ring optional and in the same local coordinate frame.
for (let cx = tx - 1; cx <= tx + 1; cx++) for (let cz = tz - 1; cz <= tz + 1; cz++) {
  if ((cx === tx && cz === tz) === context) continue;
  const source = context ? dem(cx, cz) : buf;
  if (!source) continue;
  const suffix = context ? '_' + cx + '_' + cz : '';
  const terrain = await buildTerrainTileMesh(source, true, true);
  if (context) ring.push(terrain);
  else if (tx === 5 && tz === -8) {
    central = terrain;
    meta.shore = beonShore(terrain, decodeSurfaceTile(source), anchor);
    scene.setExtras(meta);
  }
  const { land, stream } = shoreChannels(terrain);
  add('terrain' + suffix, 'terrain', terrain, land);
  add('water' + suffix, 'water', terrain.lake, stream);
  for (const x of [cx * 2, cx * 2 + 1]) for (const z of [cz * 2, cz * 2 + 1]) {
    const key = x + ',' + z, cell = manifest.chunks[key];
    if (!cell) continue;
    const [demBuf, ...extra] = chunkTerrainOffsets(x, z).map(([i, j]) => dem(cx + i, cz + j));
    const chunk = await send({ type: 'build', id: 1, key, lod: context ? 'mid' : 'near',
      buffer: read('chunks/' + cell.file), demBuf, extraDemBufs: extra.filter(Boolean) }, 'built');
    for (const group of ['road', 'wall', 'glass', 'shop', 'det']) add(group + '_' + x + '_' + z, group, chunk[group]);
    if (context) continue;
    if (central && chunk.road) bankRoads.push(chunk.road);
    const deciduous = (x * 31 + z * 17) & 1 ? 'ginkgo' : 'zelkova';
    for (const [species, m] of [['pine', chunk.trees0Mats], [deciduous, chunk.trees1Mats]]) {
      for (let k = 0; k < (m?.length || 0); k += 16) {
        trees.push({ asset: 'models/tree-' + species, scale: [m[k+5], m[k+5], m[k+5]],
          location: [(anchor[2] - m[k+14]) * 100, (m[k+12] - anchor[0]) * 100, m[k+13] * 100],
          yaw: -Math.atan2(m[k+8], m[k]) * 180 / Math.PI });
      }
    }
  }
}
if (context && ring.length === 8 && manifest.hlod) {
  initTerrainOverview(manifest.grid, read(manifest.terrain.overview));
  const { ground, city } = horizon(anchor, ring, read(manifest.hlod.file));
  add('terrain_horizon', 'terrain', ground);
  add('wall_horizon', 'wall', city);
}
const out = new URL('../../out/pc/tiles/', import.meta.url);
mkdirSync(out, { recursive: true });
const name = 'seoul_' + tx + '_' + tz + (context ? '_context' : '');
if (central) writeFileSync(new URL(name + '_banks.glb', out), await bankArt(central, anchor, bankRoads));
if (!context) writeFileSync(new URL(name + '_trees.json', out), JSON.stringify(trees) + '\n');
const bytes = await new NodeIO().writeBinary(doc);
writeFileSync(new URL(name + '.glb', out), bytes);
writeFileSync(new URL(name + '.json', out), JSON.stringify(meta, null, 2) + '\n');
console.log(name, scene.listChildren().length, 'nodes,', bytes.length, 'bytes');
