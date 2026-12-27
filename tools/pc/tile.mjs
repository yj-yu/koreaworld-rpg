// Export one terrain tile and its four near chunks as a local, Y-up
// metric reference. PC materials can change without changing game geometry.
import { mkdirSync, writeFileSync } from 'node:fs';
import { existsSync,readFileSync,recipe } from './world/build-inputs.mjs';
import { parentPort,workerData } from 'node:worker_threads';
import { on } from 'node:events';
import { Document, NodeIO } from '@gltf-transform/core';
import { buildTerrainTileMesh, chunkTerrainOffsets, chunkTask, initTerrainOverview, decodeSurfaceTile, lowTiles } from '../../src/streamer.js';
import { chunkSpecies } from '../../src/tree-species.js';
import { setHanRiverData } from '../../src/hanriver.js';
import { TERRAIN_TILE_SIZE } from '../../src/chunk-format.js';

import { tileGeometry } from './world/tile-geometry.mjs';
import { localWorker } from './world/local-worker.mjs';
import { shoreChannels } from './surface.mjs';
import { crossingMarks } from './world/markings.mjs';
import { bankArt } from './banks.mjs';
import { beonShore } from './shore.mjs';
import { horizon } from './horizon.mjs';

const root = new URL('../../public/', import.meta.url);
const read = file => Uint8Array.from(readFileSync(new URL(file, root))).buffer;
const json = file => JSON.parse(readFileSync(new URL(file, root)));
const context = process.argv[4] === '--context', panorama = process.argv[4] === '--visit';
const live = !!workerData?.stream;
const national = live || panorama || process.argv[4] === '--korea';
const region = national ? await (await import('./world/terrain.mjs')).openMap() : null;
const manifest = json('chunks/manifest.json'), world = json('../world.json');
let send;

// Reuse source indexes and the game's geometry worker within one live
// session. Keep the document, placements and lights local to each request.
async function exportTile(tx=5,tz=-8) {
  if (![tx, tz].every(Number.isSafeInteger)) throw Error('expected integer terrain tile x z');
  const ring=[],bankRoads=[],trees=[],landmarks=[];
  let central;
  if (region) await region.prepare(tx,tz);
  const dem = (x, z) => {
    const name = 'chunks/height_' + x + '_' + z + '.bin';
    return existsSync(new URL(name, root)) ? read(name) : null;
  };
  const buf = region ? await region.ground(tx, tz) : dem(tx, tz);
  if (!buf) throw Error('no Seoul terrain tile at this location');
  const anchor = [tx * TERRAIN_TILE_SIZE, 0, tz * TERRAIN_TILE_SIZE];
  const meta = { schema: 1, world: world.id, tile: [tx, tz], anchor, origin: manifest.origin,
    axes: ['east', 'up', 'south'], units: 'm', estimated: true, referenceOnly: true,
    credits: 'KO-OP (yj-yu/koreaworld-rpg), see LICENSE-DATA.md and docs/ASSETS.md' };
  if (panorama) meta.neighbours = 1;
  if (!region) setHanRiverData(json('data/han-river.json'));
  const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene(national ? 'Korea' : 'Seoul').setExtras(meta);
  doc.getRoot().setDefaultScene(scene);
  const add = tileGeometry(doc,buffer,scene,anchor,national);

  function plant(species, m) {
    for (let k = 0; k < (m?.length || 0); k += 16) {
      trees.push({ asset: 'models/tree-' + species, scale: [m[k+5], m[k+5], m[k+5]],
        location: [(anchor[2] - m[k+14]) * 100, (m[k+12] - anchor[0]) * 100, m[k+13] * 100],
        yaw: -Math.atan2(m[k+8], m[k]) * 180 / Math.PI });
    }
  }
  send ??= await localWorker(manifest);
  const lighting = national ? (await import('./world/lamps.mjs')).roadLighting(
    manifest,region,tx,tz,await region.ground(tx,tz)) : null;
  // Keep the surrounding mid-LOD ring optional and in the same local coordinate frame.
  for (let cx = tx - 1; cx <= tx + 1; cx++) for (let cz = tz - 1; cz <= tz + 1; cz++) {
    const adjacent = cx !== tx || cz !== tz;
    if (!panorama && adjacent !== context) continue;
    const source = region ? await region.ground(cx,cz) : context ? dem(cx, cz) : buf;
    if (!source) continue;
    const suffix = adjacent ? '_' + cx + '_' + cz : '';
    const terrain = region ? await region.mesh(cx, cz) : await buildTerrainTileMesh(source, true, true);
    if (national) {
      const sites = (await import('./world/landmarks.mjs')).placements(cx,cz,terrain);
      for (const site of sites) {
        site.location[0] += (tz-cz)*TERRAIN_TILE_SIZE*100;
        site.location[1] += (cx-tx)*TERRAIN_TILE_SIZE*100;
        landmarks.push(site);
      }
      // One owner per landmark even if a facade spans a tile boundary.
      // The district decoder uses tile-relative metres, including at large
      // distances from Seoul. Keep its original vertex colour and atlas UV.
      for (const {part,...site} of await region.buildings(cx,cz,!adjacent)) {
        const name='KP_'+site.key;
        add(name,'prop',part,null,[(tx-cx)*TERRAIN_TILE_SIZE,0,(tz-cz)*TERRAIN_TILE_SIZE],site);
        (meta.districts??=[]).push({...site,name,triangles:part.idx.length/3,tile:[cx,cz]});
      }
    }
    const planted = await region?.dress(terrain) ?? [];
    if (context) ring.push(terrain);
    else if (!national && tx === 5 && tz === -8) {
      central = terrain;
      meta.shore = beonShore(terrain, decodeSurfaceTile(source), anchor);
      scene.setExtras(meta);
    }
    const { land, stream } = shoreChannels(terrain);
    add('terrain' + suffix, 'terrain', terrain, land);
    add('water' + suffix, 'water', terrain.lake, stream);
    for (const x of [cx * 2, cx * 2 + 1]) for (const z of [cz * 2, cz * 2 + 1]) {
      const key = x + ',' + z, cell = manifest.chunks[key];
      if (!cell && !region) continue;
      const geometry = region ? await region.cell(x, z, adjacent ? 'mid' : 'near') : (() => {
        const [demBuf, ...extra] = chunkTerrainOffsets(x, z).map(([i, j]) => dem(cx + i, cz + j));
        return chunkTask(manifest,null,x,z,{key,lod:adjacent?'mid':'near',
          buffer:read('chunks/' + cell.file),demBuf,extraDemBufs:extra.filter(Boolean),
          xw:adjacent ? undefined : crossingMarks(x,z),low:lowTiles([demBuf,...extra])});
      })();
      const chunk = await send({id:1,...geometry},'built');
      region?.clearTrees(chunk);
      if (!adjacent) lighting?.include(key,chunk);
      for (const group of ['road', 'wall', 'glass', 'shop', 'det']) add(group + '_' + x + '_' + z, group, chunk[group]);
      if (context) continue;
      if (central && chunk.road) bankRoads.push(chunk.road);
      const deciduous = chunkSpecies(x, z, chunk.trees1Mats, adjacent);
      plant('pine', chunk.trees0Mats);
      plant(deciduous, chunk.trees1Mats);
    }
    for (const [kind, m] of planted) plant({ pine: 'pine', zelk: 'zelkova', gink: 'ginkgo' }[kind], m);
  }
  if (context && ring.length === 8 && manifest.hlod) {
    initTerrainOverview(manifest.grid, read(manifest.terrain.overview));
    const { ground, city } = horizon(anchor, ring, read(manifest.hlod.file));
    add('terrain_horizon', 'terrain', ground);
    add('wall_horizon', 'wall', city);
  }
  if (national && parentPort) {
    const { packageRegion,publishRegion } = await import('./world/region.mjs');
    const packed = await packageRegion(doc,meta);
    const result={packed,trees,landmarks,meta,inputs:recipe(),lighting:lighting.finish()};
    // Avoid sending thousands of placements and a second copy of the
    // terrain to the frame loop. Only its small completion record crosses.
    if (live) parentPort.postMessage(publishRegion(tx,tz,workerData.folder,result));
    else parentPort.postMessage(result,[packed.buffer]);
    return;
  }
  const bytes = await new NodeIO().writeBinary(doc);
  const out = new URL('../../out/pc/tiles/', import.meta.url);
  mkdirSync(out, { recursive: true });
  const name = (national ? 'korea_' : 'seoul_') + tx + '_' + tz + (context ? '_context' : '');
  if (central) writeFileSync(new URL(name + '_banks.glb', out), await bankArt(central, anchor, bankRoads));
  if (!context) writeFileSync(new URL(name + '_trees.json', out), JSON.stringify(trees) + '\n');
  writeFileSync(new URL(name + '.glb', out), bytes);
  writeFileSync(new URL(name + '.json', out), JSON.stringify(meta, null, 2) + '\n');
  console.log(name, scene.listChildren().length, 'nodes,', bytes.length, 'bytes');
}

try {
  if (live) {
    for await (const [tile] of on(parentPort,'message')) await exportTile(...tile);
  } else await exportTile(...process.argv.slice(2,4).map(Number));
} finally {
  region?.restore();
}
