// One definition of placement for the cooker, asset comparisons and live visits.
import { usesSourceHeight } from '../../../src/landmarks/ground-reference.js';
import { schedule } from './landmark-light.mjs';
import { parkSites } from './park-sites.mjs';
import { TERRAIN_TILE_SIZE as size } from '../../../src/chunk-format.js';

export function resolveSites({meta,skyline},world,origin) {
  const sites=new Map(world.heroLandmarks.map(site=>[site.id,site]));
  const rows=[],names=new Set();
  for (const m of parkSites(meta,world,sites,origin)) {
    const site = m.inline ? m : { ...sites.get(m.id), ...m };
    if (m.park) delete site.glb;
    const { id,lat,lon,glb,ry=0,yOff=0,scale=1 } = site;
    const key=glb??site.previousGlb;
    const y = world.landmarkDemY[id], x = (lon-origin.lon)*origin.kx, z = (origin.lat-lat)*origin.kz;
    if (typeof id!=='string' || !/^[\w-]+$/.test(id) || names.has(id) ||
        (key!==undefined && (typeof key!=='string' || !/^models\/[\w/-]+\.glb$/.test(key))) ||
        ![x,y,z,ry,yOff,scale].every(Number.isFinite) || scale <= 0) throw Error('Invalid site ' + id);
    names.add(id);
    const tile = [Math.floor(x/size), Math.floor(z/size)];
    // The game also assembles landmarks on approach, without a source GLB.
    const asset=key ? key.slice(0,-4) : 'models/procedural/'+id;
    const row = { id, asset, tile, x,y,z, ry,yOff,scale, height:site.h, radius:site.r,
      fixed:usesSourceHeight(site), light:schedule(site,skyline),
      approxPosition:!!site.approxPosition, approxDims:!!site.approxDims, approxFacade:!!site.approxFacade };
    if (site.groundOffset!==undefined) {
      const p=site.groundOffset;
      if (!Array.isArray(p) || ![2,3].includes(p.length) || !p.every(Number.isFinite))
        throw Error('Invalid landmark entrance '+id);
      row.groundOffset=p;
    }
    rows.push({site,row});
  }
  return rows;
}
