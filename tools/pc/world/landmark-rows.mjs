// One definition of placement for the cooker, asset comparisons and live visits.
import { usesSourceHeight } from '../../../src/landmarks/ground-reference.js';
import { schedule } from './landmark-light.mjs';
import { parkSites } from './park-sites.mjs';
import { TERRAIN_TILE_SIZE as size } from '../../../src/chunk-format.js';

// Source lines already follow each facade, including the rotation of LG
// Twin Towers. The renderer adds only the far mesh's live translation.
function trimLines(site,skyline) {
  if (!site.far || !Object.hasOwn(skyline?.trim?.lines??{},site.id)) return;
  const lines=skyline.trim.lines[site.id];
  if (!Array.isArray(lines) || lines.length>256 || lines.some(a=>
    !Array.isArray(a) || a.length!==8 || !a.every(Number.isFinite) ||
    a.slice(0,6).some(x=>Math.abs(x)>1024) || !Number.isInteger(a[6]) || a[6]<0 || a[6]>0xffffff ||
    a[7]<.01 || a[7]>4 || Math.hypot(a[0]-a[3],a[1]-a[4],a[2]-a[5])<.01))
    throw Error('Invalid skyline lights for '+site.id);
  if (lines.length) return lines;
}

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
    const trim=trimLines(site,skyline);
    if (trim) row.skyline=trim;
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
