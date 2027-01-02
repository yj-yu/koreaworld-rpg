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
import { fitStreetTrees,treeClearance } from './world/tree-clearance.mjs';
import { localWorker } from './world/local-worker.mjs';
import { shopRooms } from './world/shop-rooms.mjs';
import { shoreChannels } from './surface.mjs';
import { crossingMarks } from './world/markings.mjs';
import { inspectionStreets } from './world/street-reach.mjs';
import { bankArt } from './banks.mjs';
import { beonShore } from './shore.mjs';
import { horizon } from './horizon.mjs';

const root = new URL('../../public/', import.meta.url);
const read = file => Uint8Array.from(readFileSync(new URL(file, root))).buffer;
const json = file => JSON.parse(readFileSync(new URL(file, root)));
const context = process.argv[4] === '--context', panorama = process.argv[4] === '--visit';
const live = !!workerData?.stream;
const national = live || panorama || process.argv[4] === '--korea';
const pictures = national && parentPort ? await import('./world/building-overlap.mjs') : null;
const walks = pictures ? await import('./world/water-walks.mjs') : null;
const region = national ? await (await import('./world/terrain.mjs')).openMap(undefined,pictures?.buildingStreamer) : null;
const manifest = json('chunks/manifest.json'), world = json('../world.json');
let send,signBook;

// Reuse source indexes and the game's geometry worker within one live
// session. Keep the document, placements and lights local to each request.
async function exportTile(tx=5,tz=-8,utc=workerData?.utc) {
  if (![tx, tz].every(Number.isSafeInteger)) throw Error('expected integer terrain tile x z');
  const ring=[],bankRoads=[],trees=[],landmarks=[];
  const coastGrids=new Map();
  const nearby=new Map();
  let coastline=false;
  const signs=national && parentPort ? [] : null;
  let central,lake;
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
  if (region?.survey) meta.mapSource=region.survey.identity;
  if (!region) setHanRiverData(json('data/han-river.json'));
  const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene(national ? 'Korea' : 'Seoul').setExtras(meta);
  doc.getRoot().setDefaultScene(scene);
  const add = tileGeometry(doc,buffer,scene,anchor,national);

  const stands=[],clearance=national ? treeClearance() : null;
  function plant(species,m) {
    if (!m?.length) return;
    stands.push([species,m]);
    clearance?.stand(m);
  }
  function publishTrees(species, m) {
    for (let k = 0; k < (m?.length || 0); k += 16) {
      if (clearance?.hidden(m,k)) continue;
      // The source prunes a crown horizontally without shortening its trunk.
      const width=Math.hypot(m[k],m[k+2]);
      const span=clearance && width<m[k+5]-.00001 ? width : m[k+5];
      trees.push({ asset: 'models/tree-' + species, scale: [span,span,m[k+5]],
        location: [(anchor[2] - m[k+14]) * 100, (m[k+12] - anchor[0]) * 100, m[k+13] * 100],
        yaw: -Math.atan2(m[k+8], m[k]) * 180 / Math.PI });
    }
  }
  send ??= await localWorker(manifest);
  const lighting = national ? (await import('./world/lamps.mjs')).roadLighting(
    manifest,region,tx,tz,await region.ground(tx,tz)) : null;
  const detailed=inspectionStreets(tx,tz,panorama && workerData?.focus);
  const supports=new Map();
  const roadNeighbours=new Set(),bridgeClearings=[],paving=[];
  // Keep the surrounding mid-LOD ring optional and in the same local coordinate frame.
  for (let cx = tx - 1; cx <= tx + 1; cx++) for (let cz = tz - 1; cz <= tz + 1; cz++) {
    const adjacent = cx !== tx || cz !== tz;
    if (!panorama && adjacent !== context) continue;
    const source = region ? await region.ground(cx,cz) : context ? dem(cx, cz) : buf;
    if (!source) continue;
    const suffix = adjacent ? '_' + cx + '_' + cz : '';
    const terrain = region ? await region.mesh(cx, cz) : await buildTerrainTileMesh(source, true, true);
    if (national) {
      if (parentPort) {
        if (terrain.coast?.some((v,i)=>i%2 && v>0)) coastline=true;
        coastGrids.set(cx+','+cz,source);
      }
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
    if (!adjacent) lake=terrain.lake;
    add('terrain' + suffix, 'terrain', terrain, land);
    add('water' + suffix, 'water', terrain.lake, stream);
    for (const x of [cx * 2, cx * 2 + 1]) for (const z of [cz * 2, cz * 2 + 1]) {
      const key = x + ',' + z, cell = manifest.chunks[key];
      if (!cell && !region) continue;
      const near=detailed(x,z);
      const fronts = region && near ? {} : null;
      const geometry = region ? await region.cell(x, z, near ? 'near' : 'mid',fronts) : (() => {
        const [demBuf, ...extra] = chunkTerrainOffsets(x, z).map(([i, j]) => dem(cx + i, cz + j));
        return chunkTask(manifest,null,x,z,{key,lod:adjacent?'mid':'near',
          buffer:read('chunks/' + cell.file),demBuf,extraDemBufs:extra.filter(Boolean),
          xw:adjacent ? undefined : crossingMarks(x,z),low:lowTiles([demBuf,...extra])});
      })();
      const job={id:1,...geometry};
      if(national && !adjacent) for(const bytes of job.nbBufs??[]) roadNeighbours.add(bytes);
      const chunk = await send(job,'built');
      // Fitted bays can cross the inspection rim. The lettering sheet and
      // fixture list remain local to their owning kilometre.
      const fitted=adjacent?(pictures && near && !cell?[]:null):signs,first=fitted?.length;
      if (fronts && chunk.shop) chunk.shop.rooms=shopRooms(chunk,geometry,manifest,send,fronts.rows,fitted);
      // Only the KWR mesh and its shop-mounted visuals use the adjusted
      // skin. Keep the original collision, road, tree and sign data.
      const picture=pictures && near && !cell ? await pictures.buildingPicture({
        job,chunk,send,rows:fronts.rows,signs:fitted,first}) : chunk;
      region?.clearTrees(chunk);
      if (clearance && near) fitStreetTrees(chunk);
      clearance?.chunk(chunk,job.ch);
      if (!adjacent) lighting?.include(key,picture);
      else if (near && lighting) {
        // Reuse the exact inspection ring for site placement and farm
        // orientation. Release unrelated wall and glass arrays as before.
        const {coll,bounds,road,roadSegs,roadCells,shop}=picture;
        nearby.set(key,{coll,bounds,road,roadSegs,roadCells,shop});
      }
      if(national && !adjacent && near && picture.wall) supports.set(key,picture.wall);
      // Edge fittings belong only to the visible road copy. The physical
      // strip still feeds bank clearance, lights and nearby site placement.
      const finishRoad=walks && near && !cell ? walks.roadFittings(job,chunk,adjacent?null:bridgeClearings) : null;
      const visibleRoad=add('road_' + x + '_' + z,'road',chunk.road,null,anchor,null,finishRoad);
      if(national) paving.push({tx:x,tz:z,road:visibleRoad,local:true});
      for (const group of ['wall', 'glass', 'shop', 'det']) add(group + '_' + x + '_' + z, group, picture[group]);
      if (context) continue;
      if (central && chunk.road) bankRoads.push(chunk.road);
      const deciduous = chunkSpecies(x, z, chunk.trees1Mats, !near);
      plant('pine', chunk.trees0Mats);
      plant(deciduous, chunk.trees1Mats);
    }
    for (const [kind, m] of planted) plant({ pine: 'pine', zelk: 'zelkova', gink: 'ginkgo' }[kind], m);
  }
  await clearance?.finish(panorama ? null : {tx,tz,map:region,send,lod:'near'});
  for (const [species,m] of stands) publishTrees(species,m);
  if (context && ring.length === 8 && manifest.hlod) {
    initTerrainOverview(manifest.grid, read(manifest.terrain.overview));
    const { ground, city } = horizon(anchor, ring, read(manifest.hlod.file));
    add('terrain_horizon', 'terrain', ground);
    add('wall_horizon', 'wall', city);
  }
  if (national && parentPort) {
    const { packageRegion,publishRegion } = await import('./world/region.mjs');
    const {sampleSites}=await import('./world/site-surfaces.mjs');
    const {precincts,hasPrecincts}=await import('./world/precincts.mjs');
    const {hanokStreet,hasHanokStreet}=await import('./world/hanok-street.mjs');
    const {maritime,hasMaritime,hasMaritimeNeighbours}=await import('./world/maritime.mjs');
    const {marketSites,hasMarketSites}=await import('./world/market-sites.mjs');
    const {stationSites,hasStationSites}=await import('./world/station-sites.mjs');
    const {shopfrontSites,hasShopfrontSites}=await import('./world/shopfront-sites.mjs');
    const {pedStreets,hasPedStreets,pedNeighbours}=await import('./world/ped-streets.mjs');
    const {farmProvider}=await import('./world/farmland.mjs');
    const {hasPowerSites,powerSites}=await import('./world/power-lines.mjs');
    const {railSites}=await import('./world/rail-sites.mjs');
    const {yardOwners,yardTracks,yardProviders}=await import('./world/block-yards.mjs');
    const {laneLampProvider}=await import('./world/lane-lamps.mjs');
    const {hasParkSites,parkSites,parkNeighbours,clearParkGrass}=await import('./world/park-fixtures.mjs');
    const {roadCovers}=await import('./world/road-covers.mjs');
    const {hasPathLights,pathLights}=await import('./world/path-lights.mjs');
    const lamps=lighting.finish();
    const {street,props,cover,turf:field}=await lighting.furnish(lamps.instances,trees,signs);
    const {wallFixtures}=await import('./world/wall-units.mjs');
    const {tradeBoards}=await import('./world/trade-boards.mjs');
    let wallEquipment=[],trades=[];
    const owners=yardOwners(tx,tz,manifest,lighting.coll),yardTrees=[],parkTrees=[],parkSeats=[],parkClear=[];
    const parkRuns=[];
    const {segments,inspect}=yardTracks(owners);
    // An adjacent owner may already have been built for a local site.
    // Keep only the road until the last test of the static grass.
    if(!panorama) paving.push(...clearance.owners);
    const siteSend=panorama || (!cover.length && !hasParkSites(tx,tz)) ? send : async(job,reply)=>{
      const page=await send(job,reply);
      if(page.lod==='near') paving.push({tx:page.tx,tz:page.tz,lod:page.lod,road:page.road});
      return page;
    };
    const tracks=await railSites({tx,tz,map:region,coll:lighting.coll,
      roadsByChunk:lighting.roadsByChunk,utc,nearby,send:siteSend,inspect});
    const localSites=await sampleSites({tx,tz,map:region,send:siteSend,utc,coll:lighting.coll,roads:lighting.roads,
      roadsByChunk:lighting.roadsByChunk,shops:lighting.shops,signs,nearby},
      [[hasPrecincts,precincts],[hasHanokStreet,hanokStreet],[hasMaritime,maritime,hasMaritimeNeighbours],
        [hasMarketSites,marketSites,hasMarketSites],[hasStationSites,stationSites,hasStationSites],
        [()=>hasShopfrontSites(tx,tz,lighting.shops),ctx=>shopfrontSites(ctx,signs?
          clear=>{trades=tradeBoards(ctx,clear,[...street,...props]);}:undefined)],
        [hasPedStreets,pedStreets,pedNeighbours],
        [hasPathLights,ctx=>pathLights(ctx,props)],
        [hasParkSites,ctx=>parkSites({...ctx,trees,street,props,lamps:lamps.instances,landmarks,parkTrees,parkSeats,parkClear,parkRuns}),parkNeighbours],
        ...yardProviders({tx,tz,owners,manifest,hanok:region.korea.atlas?.cfg?.hanok,segments,trees,yardTrees,bridgeClearings,
          street,props,lamps:lamps.instances,landmarks}),
        laneLampProvider({tx,tz,manifest,coll:lighting.coll,trees,yardTrees,parkTrees,parkSeats,street,props,
          lamps:lamps.instances,lights:lamps.lights,landmarks,bridgeClearings}),
        [()=>supports.size>0,ctx=>{
          wallEquipment=wallFixtures({...ctx,trades},supports,[...street,...props]);
          return [];
        }],
        farmProvider(tx,tz,buf,trees),
        [hasPowerSites,ctx=>powerSites({...ctx,focus:workerData?.focus})]]);
    clearParkGrass(tx,tz,cover,field,parkClear);
    const {clearRoadGrass}=await import('./world/grass-road.mjs');
    await clearRoadGrass({tx,tz,cover,owners:paving,neighbours:panorama?null:roadNeighbours,map:region,send});
    trees.push(...parkTrees,...yardTrees);
    supports.clear();
    street.push(...parkSeats);
    const {hasNorthSeats,northSeats}=await import('./world/north-seats.mjs');
    if (hasNorthSeats(tx,tz)) props.push(...await northSeats(tx,tz,[...props,...street]));
    localSites.push(...tracks);
    localSites.push(...roadCovers({tx,tz,coll:lighting.coll,roadsByChunk:lighting.roadsByChunk,
      korea:region.korea,utc,roadNeighbours,existing:localSites}));
    const labels=localSites.flatMap(item=>item.labels??[]);
    for(const {key,part} of localSites) {
      add('Site_'+key,'prop',part,null,[0,0,0]);
      (meta.localSites??=[]).push({key,triangles:part.idx.length/3});
    }
    const packed = await packageRegion(doc,meta);
    const {bankInstances}=await import('./world/riparian.mjs');
    const {publishTurf}=await import('./world/turf.mjs');
    const turf=await publishTurf(field,tx,tz,region,lake);
    const lawn=parkRuns.length?(await import('./world/park-lawn.mjs')).parkLawn({tx,tz,runs:parkRuns,
      clear:parkClear,trees,street,lamps:lamps.instances,sites:localSites,paving}):undefined;
    const banks=bankInstances(scene,[...trees,...landmarks,...lamps.instances,...street,...props]);
    // Wall-mounted details occupy no ground and must never move bank plants.
    for(const item of wallEquipment) street.push(item);
    let lettering;
    if ((signs?.length || labels.length || trades.length) && workerData?.signBook!==null) {
      const source=workerData?.signBook;
      if (signBook===undefined) {
        const {readSignBook}=await import('./world/sign-book.mjs');
        signBook=readSignBook(source?.path,source?.digest);
      }
      if (signBook) {
        const {shopSigns}=await import('./world/shop-signs.mjs');
        lettering=shopSigns(tx,tz,signs??[],signBook,!!source,labels,trades);
      }
    }
    let ocean;
    if (coastline) {
      for (const [key,raw] of coastGrids) coastGrids.set(key,decodeSurfaceTile(raw));
      ocean=region.sea(tx,tz,panorama,coastGrids);
    }
    const {tileSeaLights}=await import('./world/sea-lights.mjs');
    const seaLights=await tileSeaLights(tx,tz,coastGrids,manifest.origin,landmarks);
    const {tileWindFarms}=await import('./world/wind-farms.mjs');
    const windFarms=tileWindFarms(tx,tz,coastGrids,region.korea,manifest.origin);
    const result={packed,trees,landmarks,windFarms,banks,street,props,cover,turf,lawn,meta,inputs:recipe(),lighting:lamps,lettering,ocean,seaLights};
    // Avoid sending thousands of placements and a second copy of the
    // terrain to the frame loop. Only its small completion record crosses.
    if (live) parentPort.postMessage(publishRegion(tx,tz,workerData.folder,result,utc));
    else parentPort.postMessage(result,lettering ? [packed.buffer,lettering.buffer] : [packed.buffer]);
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
