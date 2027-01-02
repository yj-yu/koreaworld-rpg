// Inputs read before a live viewport can reuse fitted hero meshes. Match
// the cooker selection without opening the map, GLBs or a player session.
import { lstatSync,readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FIT_ID } from '../../../public/props/landmark-ground.js';
import { TERRAIN_TILE_SIZE as size } from '../../../src/chunk-format.js';
import { resolveSites } from './landmark-rows.mjs';
import { gyeongjuAsset } from './gyeongju-base.mjs';

// The source controller also recognises early Haenggung art without the flag.
export const tilt=site=>site.fitTilt || site.id==='palace-kr-hwaseong-haenggung';
export function fitsLandmark(site) {
  return !!(site.glb && (site.fitProps || tilt(site) || FIT_ID.test(site.id)));
}

const files=['public/data/landmarks-meta.json','public/data/world-static.json','public/chunks/manifest.json'];
const common=['public/props/landmark-ground.js','src/chunk-format.js','src/streamer.js','src/hanriver.js',
  'public/app-ext/beach-ground.js',
  'public/app-ext/campus-ground.js','public/app-ext/plaza-ground.js','public/airports',
  'public/chunks/terrain_overview.bin','public/data/han-river.json',
  'public/data/korea-overview.bin','public/data/korea-tunnels.bin','public/data/regional-roundabouts.bin'];

export function landmarkFitInputs(folder) {
  const paths=files.map(name=>join(folder,name));
  for(const path of paths) {
    const stat=lstatSync(path,{throwIfNoEntry:false});
    if (!stat) return [];
    if (!stat.isFile()) throw Error('Invalid ground fitting input');
  }
  const [meta,world,{origin,terrain}]=paths.map(file=>JSON.parse(readFileSync(file)));
  // The tower uses a separate per-tier cook. Keep it out of the original
  // fitter and include its source terrain even without optional art.
  const entries=resolveSites(meta,world,origin).filter(({site,row})=>
    fitsLandmark(site) || row.asset===gyeongjuAsset);
  if (!entries.length) return [];
  const local=new Set(terrain.tiles),inputs=new Set(common);
  for (const {site,row} of entries) {
    if (site.collF) {
      const key=site.collG || site.id;
      if (!/^[a-z0-9_-]+$/.test(key)) throw Error('Invalid landmark outline '+key);
      inputs.add('public/data/lm-coll/'+key+'.json');
    }
    // The placement mesh reads the owner's neighbours. Homes and fixtures
    // can cross a tile edge in any direction, even on opposite sides of a
    // 16 km regional cell. Track absent inputs as well as present ones.
    const r=Math.max(size,(row.radius??0)*Math.max(1,row.scale));
    if (!Number.isFinite(r)) throw Error('Invalid fitting radius '+row.id);
    for(let x=Math.floor((row.x-r)/size);x<=Math.floor((row.x+r)/size);x++)
      for(let z=Math.floor((row.z-r)/size);z<=Math.floor((row.z+r)/size);z++) {
        if (local.has(x+','+z)) {
          inputs.add('public/chunks/height_'+x+'_'+z+'.bin');
          continue;
        }
        // The ground halo and shoreline filter read beyond the tile. A
        // full extra kilometre covers both. frontageInputs tracks m_*.
        const cell=t=>Math.floor(t*size/16000);
        for(let i=cell(x-1);i<=cell(x+2);i++) for(let j=cell(z-1);j<=cell(z+2);j++)
          for(const layer of ['lc','r','sg']) inputs.add('public/korea/'+layer+'_'+i+'_'+j+'.bin');
      }
  }
  return [...inputs].sort();
}
