// The places manager owns the locations and visit ranges. Do not create
// a second marker at the nearby temple, museum or station.
import { chunkTerrainOffsets } from '../../../src/streamer.js';
import { authoredFootprints } from '../../../src/landmarks/palace-grounds.js';
import { SITES } from '../../../public/places/sites.js';
import { CHUNK_SIZE,TERRAIN_TILE_SIZE as size } from '../../../src/chunk-format.js';

const kinds=new Map([
  ['bongeunsa-yard',['art','yard-tools']],
  ['forest-park',['plan']],
  ['hyochang-park',['art','yard-tools']]
]);
export const yards=SITES.filter(site=>kinds.has(site.id));
if (new Set(yards.map(p=>p.id)).size!==kinds.size || yards.length!==kinds.size)
  throw Error('Outdoor place moved or missing in public/places/sites.js');

export function yardFiles(id) {
  const stem='public/places/';
  return [id,id+'-build','shapes',...kinds.get(id).map(f=>f==='yard-tools'?f:id+'-'+f)]
    .map(k=>stem+k+'.js');
}

// The original builders put vertices on the sampled ground. Rebase X
// and Z only. A second floor lookup at the pin would lift every tread.
export function yardRows(origin,scripts) {
  return yards.filter(s=>!scripts || scripts.has('public/places/'+s.id+'.js')).map(({id,lat,lon,r})=>{
    const x=(lon-origin.lon)*origin.kx,z=(origin.lat-lat)*origin.kz;
    if (![x,z,r].every(Number.isFinite) || r<=0) throw Error('Invalid outdoor place '+id);
    const row={id,asset:'models/procedural/'+id,tile:[Math.floor(x/size),Math.floor(z/size)],
      x,y:0,z,ry:0,yOff:0,scale:1,radius:r,fixed:true,light:{ramp:[0,.45,1]},
      approxPosition:true,approxDims:true,approxFacade:true};
    return {site:{id,lat,lon,yard:true},row};
  });
}

// The places manager queries the collider after the authored halls have
// joined it. Keep the real wall tests, including elevated openings. An edit
// to a nearby monument must also invalidate the affected yard's receipt.
export function yardWalls({id,x,z,radius},locations) {
  if (id==='hyochang-park') return []; // reads only roads and elevation
  const walls=[];
  for (const {site,row} of locations) if (site.coll) {
    const owner={...site,x:row.x,z:row.z};
    for (const wall of authoredFootprints(owner,row.y)) {
      if (wall.x1<x-radius || wall.x0>x+radius || wall.z1<z-radius || wall.z0>z+radius) continue;
      walls.push(wall);
    }
  }
  return walls;
}

// Mirror openGround's 3x3 collider window. The names in a local report
// are never opened as paths. Only original atlas entries are admissible.
export function yardTiles({x,z},manifest) {
  const files=new Set(),cx=Math.floor(x/CHUNK_SIZE),cz=Math.floor(z/CHUNK_SIZE);
  for (let i=cx-1;i<=cx+1;i++) for (let j=cz-1;j<=cz+1;j++) {
    const {file:cell,reach}=manifest.chunks?.[i+','+j]??{};
    if (cell!==undefined) {
      if (!/^c_-?\d+_-?\d+\.bin$/.test(cell)) throw Error('Unexpected collision cell');
      files.add('public/chunks/'+cell);
    }
    const a=Math.floor(i*CHUNK_SIZE/size),b=Math.floor(j*CHUNK_SIZE/size);
    for (const [dx,dz] of chunkTerrainOffsets(i,j,reach)) {
      const elevation=manifest.terrain.template.replace('{tx}',a+dx).replace('{tz}',b+dz);
      if (!/^chunks\/height_-?\d+_-?\d+\.bin$/.test(elevation)) throw Error('Unexpected height cell');
      files.add('public/'+elevation);
    }
  }
  return [...files].sort();
}
