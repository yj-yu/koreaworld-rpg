// Only used for offline inspection scenes. The actual bake always
// consumes the complete source. Never narrow the atlas or the live loader.
import { TERRAIN_TILE_SIZE as size } from '../../../src/chunk-format.js';
import { SEOUL_ORIGIN,heroLandmarkExclusion } from '../../../src/districts.js';
import { resolveSites } from './landmark-rows.mjs';

export const maps=['public/data/world-static.json','public/data/landmarks-meta.json',
  'public/data/landmark-tree-clear.json'];

export function projectMaps(world,models,trees,manifest) {
  const {origin}=manifest;
  if (!origin || !Object.keys(SEOUL_ORIGIN).every(k=>origin[k]===SEOUL_ORIGIN[k]) ||
      !Array.isArray(trees.circles) || !trees.circles.length) return;
  const x=lon=>(lon-origin.lon)*origin.kx,z=lat=>(origin.lat-lat)*origin.kz;
  const circles=trees.circles.map(c=>[x(c[1]),z(c[0]),c[2]]);
  if (!circles.every(c=>c.every(Number.isFinite) && c[2]>=0)) return;
  const assets=resolveSites(models,world,origin);
  const placements=new Map(assets.map(({row})=>[row.id,row]));
  const sources=new Set(),eligible=[];
  for (const site of world.heroLandmarks) {
    const {id}=site;
    if (sources.has(id)) return;
    sources.add(id);
    const row=placements.get(id);
    // Retain Seoul seeds and all complex exclusions globally. For a simple
    // regional landmark the engine uses two different centres, one for
    // exclusions and one for the model. An override may move only one.
    if (!site.kr || !row || site.exclusionPoly || site.exclusionOutline || site.excludeYards) continue;
    const e=heroLandmarkExclusion(site,x,z);
    if (![e.x,e.z,e.r,e.margin,row.x,row.z].every(Number.isFinite) || e.r<0) continue;
    eligible.push({id,e,row});
  }
  return (stem,reach=2)=>{
    if (!/^-?\d+_-?\d+$/.test(stem)) return;
    const [tx,tz]=stem.split('_').map(Number);
    if (![tx,tz].every(Number.isSafeInteger)) return;
    // One whole extra tile outside the panorama covers neighbouring road
    // and lamp queries. Preserve tangencies, including on negative tiles.
    const far=(px,pz,r)=>px<(tx-reach)*size-r || px>(tx+reach+1)*size+r ||
      pz<(tz-reach)*size-r || pz>(tz+reach+1)*size+r;
    const remote=new Set();
    for (const {id,e,row} of eligible) {
      if (far(e.x,e.z,e.r+Math.abs(e.margin)) && far(row.x,row.z,0)) remote.add(id);
    }
    const local=site=>!remote.has(site.id);
    const heights=Object.fromEntries(Object.entries(world.landmarkDemY).filter(([id])=>!remote.has(id)));
    return [
      {...world,heroLandmarks:world.heroLandmarks.filter(local),landmarkDemY:heights},
      {...models,meta:models.meta.filter(local)},
      {...trees,circles:trees.circles.filter((_,i)=>!far(...circles[i]))},
    ];
  };
}
