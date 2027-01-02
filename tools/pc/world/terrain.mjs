// Local, offline source for native map builds. Use inside a dedicated Node
// process, since the game's regional provider fetches URL-based resources.
import { realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { readFileSync,observe } from './build-inputs.mjs';
import { landmarkTerrain } from './landmarks.mjs';
import { installSurvey } from './map-tiles.mjs';
import { crossingMarks } from './markings.mjs';
import { roadInputs } from './streets.mjs';
import { coastReader,coastField,sharedCoast,oceanPatch } from './coast.mjs';
import { sharedLandcover,surveyCover,campusChannels } from './landcover.mjs';
import { inflateRawSync } from 'node:zlib';
import { runAll } from '../../../src/frame-work.js';
import { grade } from '../../../public/airports/layout.js';
import { COVER_COL, decodeChunk, decodeTerrainOverview, decodeTerrainTile, encodeTerrainTile, TERRAIN_TILE_SIZE, CHUNK_SIZE } from '../../../src/chunk-format.js';
import { SEOUL_DISTRICT_BOUNDARIES_URL,setSeoulDistrictBoundaries } from '../../../src/districts.js';
import { groundOf,onTrees } from '../../../public/app-ext/campus-ground.js';
import { plantGroves } from '../../../src/landmarks/groves.js';
import { boundary } from '../../../public/app-ext/crossing.js';
import { possible } from '../../../src/region-travel.js';
import { createKoreaStreamer } from '../../../src/korea-stream.js';
import { setHanRiverData } from '../../../src/hanriver.js';
import { buildTerrainTileMesh, chunkTerrainOffsets, chunkTask, clearChunkTrees, decodeSurfaceTile, lowTiles, sampleTerrainTile } from '../../../src/streamer.js';
import { WORLD_STATIC } from '../../../scripts/lib/world-static.mjs';
import '../../../scripts/lib/han-river.mjs';

const root = new URL('../../../public/', import.meta.url);
const data = name => readFileSync(new URL(name, root));
const bytes = name => {
  const b = data(name);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
};
const atlas = JSON.parse(data('data/korea-atlas.json'));
export const manifest = JSON.parse(data('chunks/manifest.json'));
const local = new Set(manifest.terrain.tiles);
let isNorthern;
function north(x,z) {
  if (!possible(x,z)) return false;
  if (!isNorthern) {
    const b = inflateRawSync(data('data/frontier.bin'));
    isNorthern = boundary(b.buffer.slice(b.byteOffset,b.byteOffset + b.byteLength));
  }
  return isNorthern(x,z);
}
export function northernTile(tx,tz) {
  // The game indexes these destination cells at 250 m. This is a map
  // export only. In-game crossing still uses the original confirmation.
  for (let i = 125; i < 1000; i += 250) for (let j = 125; j < 1000; j += 250)
    if (north(tx*1000+i,tz*1000+j)) return true;
  return false;
}
export function validTile(tx,tz) {
  if (![tx,tz].every(Number.isSafeInteger)) return false;
  const { x0,x1,z0,z1 } = atlas.bounds, s = TERRAIN_TILE_SIZE;
  return (tx*s < x1 && tz*s < z1 && (tx+1)*s > x0 && (tz+1)*s > z0) || northernTile(tx,tz);
}
export const targets = [
  ...WORLD_STATIC.districts.map(({ name, lat, lon }) => ['서울', name, lat, lon]),
  ...atlas.regions.map(row => row.slice(0, 4)),
].map(([province, name, lat, lon]) => ({ province, name, lat, lon }));

export function locate(lat, lon) {
  const b = atlas.bounds, o = manifest.origin;
  const x = (lon-o.lon)*o.kx, z = (o.lat-lat)*o.kz;
  if (![lat,lon].every(Number.isFinite) || (!north(x,z) &&
      (lat < b.latMin || lat > b.latMax || lon < b.lonMin || lon > b.lonMax)))
    throw Error('coordinates outside the Korea atlas');
  const tile = [Math.floor(x/TERRAIN_TILE_SIZE), Math.floor(z/TERRAIN_TILE_SIZE)];
  return { lat, lon, x, z, tile, chunk: [Math.floor(x/CHUNK_SIZE), Math.floor(z/CHUNK_SIZE)] };
}

const localRoot = pathToFileURL(realpathSync(root)).href+'/';
let activeSurvey;
export async function localAsset(url,options) {
  return activeSurvey ? activeSurvey.lookup(url,options) : localFile(url);
}
async function localFile(url) {
  const name=String(url);
  const relative = name.startsWith(localRoot) ? name.slice(localRoot.length).split('?')[0] : name;
  // Permit original game data only. Never follow a link out of the verified
  // public directory or pass through a URL to a live account / external host.
  if (!/^(?:korea|data|north|models)\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-][a-zA-Z0-9_.-]*\.(?:json|bin|glb|fmb)$/.test(relative) &&
      !/^props\/rest-survey\/tiles\/(?:index\.json|-?\d+_-?\d+\.bin)$/.test(relative))
    return new Response(null, { status: 404 });
  try {
    const path = realpathSync(new URL(relative,root));
    if (!pathToFileURL(path).href.startsWith(localRoot)) return new Response(null,{status:404});
    return new Response(readFileSync(path));
  } catch (e) {
    if (e.code === 'ENOENT') {
      // An offline atlas built without this file must be rebuilt when it
      // appears. Only record a name that passed the local allowlist above.
      observe(new URL(relative,root));
      return new Response(null, { status: 404 });
    }
    throw e;
  }
}

export async function openMap(pack=process.env.KOOP_MAP_PACK,createStreamer=createKoreaStreamer) {
  setHanRiverData(JSON.parse(data('data/han-river.json')));
  const previous = globalThis.fetch;
  const previousSurvey=activeSurvey;
  const survey=pack ? installSurvey(pack,localFile) : undefined;
  activeSurvey=survey;
  globalThis.fetch = localAsset;
  const restore = () => {
    survey?.restore();
    activeSurvey=previousSurvey;
    globalThis.fetch = previous;
  };
  try {
    const cache = new Map();
    // Match enableKorea in the web streamer. On a regional arrival the
    // Seoul overview supplies the local fallback. Native neighbours set
    // the shared edge before either side of the boundary is displayed.
    const kr = createStreamer({ scene: null, manifest, assetUrl: path => path,
      seoulOv: decodeTerrainOverview(bytes(manifest.terrain.overview)),
      seoulTile: (tx,tz) => local.has(tx+','+tz) && decodeSurfaceTile(ground(tx,tz)) });
    await kr.readyP;
    const ocean=coastReader(atlas,(x,z)=>kr.macroCoverAt(x,z)),coasts=new WeakMap();
    // Tie the distance field to the actual ground buffer. A missing DEM
    // retry or region switch replaces the key, and eviction releases it.
    const grids=new WeakMap();
    function surface(source,seoul) {
      if(!grids.has(source)) grids.set(source,seoul?decodeSurfaceTile(source):decodeTerrainTile(source,1));
      return grids.get(source);
    }
    function coast(source) {
      if (!coasts.has(source)) coasts.set(source,coastField(surface(source,false)));
      return coasts.get(source);
    }
    async function prepare(tx,tz) {
      if (!kr.north && northernTile(tx,tz)) {
        await kr.enableNorth();
        cache.clear();
      }
    }
    function ground(tx, tz) {
      const key=tx+','+tz,prior=cache.get(key);
      // A fallback is valid until the source provider releases its retry.
      // Keep the same in-flight promise for concurrent neighbours. Local
      // Seoul buffers must also stay synchronous for bank tree sampling.
      if (prior && (prior.pending || local.has(key) ||
          !kr.demMissed(tx,tz) || kr.demWait(tx,tz))) return prior.value;
      if (!prior && cache.size>=32) cache.delete(cache.keys().next().value);
      const entry={pending:!local.has(key)};
      const fit=buf=>{
        survey?.check();
        return buf && grade(buf,tx,tz,decodeTerrainTile,encodeTerrainTile);
      };
      entry.value=entry.pending ? kr.buildTerrain(tx,tz).then(fit)
        : fit(bytes(manifest.terrain.template.replace('{tx}',tx).replace('{tz}',tz)));
      cache.set(key,entry);
      if (entry.pending) entry.value.then(()=>{entry.pending=false;},()=>{
        if (cache.get(key)===entry) cache.delete(key);
      });
      return entry.value;
    }
    async function readMesh(tx, tz) {
      await prepare(tx,tz);
      const seoul = local.has(tx + ',' + tz);
      const source = await ground(tx,tz);
      const grid=surface(source,seoul);
      const tile = await buildTerrainTileMesh(source, true, seoul, null, seoul?grid:undefined);
      const cover=await sharedLandcover(grid,async(dx,dz)=>{
        const x=tx+dx,z=tz+dz;
        if(!validTile(x,z) || (!kr.north && northernTile(x,z))) return;
        return surface(await ground(x,z),local.has(x+','+z));
      });
      tile.landcover=surveyCover(grid,tile.pos,cover);
      if (!seoul && !tile.lake) tile.lake = kr.getLakeData(tx,tz);
      // Seoul streams have an independent water mesh and depth in UV0.
      if (!seoul) tile.coast=await sharedCoast(tile,coast(source),ocean,manifest.origin,async (dx,dz)=>{
        const x=tx+dx,z=tz+dz;
        if (!validTile(x,z) || local.has(x+','+z) || (!kr.north && northernTile(x,z))) return;
        return coast(await ground(x,z)) ?? null;
      });
      return tile;
    }
    const mesh=(tx,tz)=>landmarkTerrain(tx,tz,readMesh);
    // Lawns, paths and trees of a mapped campus, as the game lays them on a finished tile. Only for the near ground:
    // the distant tier merges triangles, and the pieces lie a few centimetres apart.
    async function dress(tile) {
      if (local.has(tile.tx+','+tile.tz)) return [];
      const base={pos:tile.pos,norm:tile.norm,idx:tile.idx};
      await kr.dressTile(tile,COVER_COL);
      if(tile.landcover && base.pos!==tile.pos)
        Object.assign(tile,campusChannels(await groundOf(tile.tx,tile.tz),base,tile));
      const stands=[];
      onTrees((key,treePts)=>{
        if (key===tile.tx+','+tile.tz) plantGroves({x:0,z:0,treePts},{addTrees:(kind,mats)=>{ stands.push([kind,mats]);return {}; }});
      })();
      return stands;
    }
    const originals=new Map();
    let districtsLoaded=false;
    function seoulCell(entry) {
      // The web boot loader supplies exact administrative polygons to
      // patchChunk. Its emergency rectangle cuts neighbouring cities off
      // at empty corners. Track the file only if a Seoul chunk needs it.
      if (!districtsLoaded) {
        setSeoulDistrictBoundaries(JSON.parse(data(SEOUL_DISTRICT_BOUNDARIES_URL)));
        districtsLoaded=true;
      }
      if (!originals.has(entry.file)) {
        if (originals.size>=40) originals.delete(originals.keys().next().value);
        originals.set(entry.file,bytes('chunks/'+entry.file));
      }
      return originals.get(entry.file);
    }
    async function neighbour(x,z) {
      const entry=manifest.chunks[x+','+z];
      if (entry) return seoulCell(entry);
      if (kr.hasLandChunk(x,z)) {
        const {raw}=await kr.buildChunk(x,z);
        survey?.check();
        return raw;
      }
    }
    async function cell(x, z, lod='near',fronts) {
      const key = x + ',' + z, entry = manifest.chunks[key];
      const tx = Math.floor(x/2), tz = Math.floor(z/2);
      await prepare(tx,tz);
      const { raw, reach, signs, missing } = entry ? { raw: await kr.patchChunk(x,z,seoulCell(entry)),reach:entry.reach }
        : await kr.buildChunk(x, z);
      if (fronts && !entry && !missing && lod==='near') fronts.rows=kr.krSigns(signs);
      const [demBuf, ...extraDemBufs] = await Promise.all(chunkTerrainOffsets(x, z, reach)
        .map(([i,j]) => ground(tx+i, tz+j)));
      const stripes=!entry && lod==='near' ? await kr.crossings(x,z) : null;
      const {nbBufs,hd}=await roadInputs(x,z,lod,!entry,neighbour);
      survey?.check();
      return chunkTask(manifest,kr,x,z,{key,lod,buffer:raw,demBuf,extraDemBufs,arch:undefined,
        nbBufs,xw:lod==='near' ? crossingMarks(x,z,stripes) : undefined,hd,
        low:entry ? lowTiles([demBuf,...extraDemBufs],new Set(manifest.terrain.tiles)) : null});
    }
    let districts;
    async function buildings(tx,tz,close) {
      if (!kr.north?.sites?.length) return [];
      const {openLandmarks}=await import('./north.mjs');
      districts??=openLandmarks(kr.north.sites);
      return districts.buildings(tx,tz,close);
    }
    // The worker starts from the raw DEM. Replay the source bank pass on
    // its corrected tile before publishing either street or district trees.
    let bank;
    function hasTile(x,z) {
      const tx=Math.floor(x/TERRAIN_TILE_SIZE),tz=Math.floor(z/TERRAIN_TILE_SIZE);
      if (!local.has(tx+','+tz)) return false;
      if (!bank || bank.tx!==tx || bank.tz!==tz) bank=decodeSurfaceTile(ground(tx,tz));
      return true;
    }
    function height(x,z) {
      return sampleTerrainTile(bank,x,z);
    }
    function cover(x,z) {
      const i=Math.round((x-bank.x0)/bank.cell),j=Math.round((z-bank.z0)/bank.cell);
      return bank.cover[j*bank.n+i];
    }
    function clearTrees(chunk) {
      runAll(clearChunkTrees(kr,chunk,hasTile,height,cover));
    }
    const sea=(x,z,ring,grids)=>oceanPatch(x,z,ring,grids,ocean,manifest.origin);
    return { mesh, dress, ground, cell, neighbour, prepare, restore, buildings, korea:kr, clearTrees, sea, survey };
  } catch (e) {
    restore();
    throw e;
  }
}

export async function inspectPlace(map, place) {
  const point = locate(place.lat, place.lon);
  const terrain = await map.mesh(...point.tile);
  const details = decodeChunk((await map.cell(...point.chunk)).buffer);
  if (!terrain?.idx?.length || !terrain.pos.every(Number.isFinite)) throw Error('invalid terrain');
  return { ...place, ...point, faces: terrain.idx.length/3, roads: details.roads.length,
    buildings: details.buildings.length };
}
