// A surviving regional lot and a vector-map addition can describe one
// building despite different centroids. Keep both simulation records and
// their full outside envelope. Only the KWR visual surface is eligible.
import { BFLAG_FILL,RFLAG_BRIDGE,RFLAG_LAYER_MASK } from '../../../src/chunk-format.js';
import { isBldg,pip } from '../../../src/street-props.js';
import { buildingSources,REGIONAL,VECTOR } from './building-source.mjs';
import { insideCompound,occupancy,precinct,serviceBuildings } from './building-service.mjs';
import { footprint,overlapArea,exposedFaces } from './building-surfaces.mjs';

export { buildingStreamer } from './building-source.mjs';

const boxArea=c=>(c.x1-c.x0)*(c.z1-c.z0);
function intersect(a,b) {
  return Math.max(0,Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0))*
    Math.max(0,Math.min(a.z1,b.z1)-Math.max(a.z0,b.z0));
}

// Original grade-level road axes. A bridge or an underground segment
// over the two polygons is not evidence that they are separate lots.
function crossed(a,b,roads) {
  const x0=Math.max(a.x0,b.x0),z0=Math.max(a.z0,b.z0);
  const x1=Math.min(a.x1,b.x1),z1=Math.min(a.z1,b.z1);
  for(const {c,flags,pts} of roads) {
    if(c>4 || flags&(RFLAG_BRIDGE|RFLAG_LAYER_MASK)) continue;
    for(let i=2;i<pts.length;i+=2) {
      const x=pts[i-2],z=pts[i-1],u=pts[i],v=pts[i+1];
      if(Math.max(x,u)<x0 || Math.min(x,u)>x1 || Math.max(z,v)<z0 || Math.min(z,v)>z1) continue;
      const n=Math.max(1,Math.ceil(Math.hypot(x-u,z-v)));
      for(let j=0;j<=n;j++) {
        const px=x+(u-x)*j/n,pz=z+(v-z)*j/n;
        if(pip(px,pz,a.pts) && pip(px,pz,b.pts)) return true;
      }
    }
  }
  return false;
}

function paired(a,b,roads,site,occupied) {
  const A=a.c,B=b.c,box=intersect(A,B);
  if(box<16 || box<.12*Math.max(boxArea(A),boxArea(B))) return;
  const height=Math.min(A.top,B.top)-Math.max(A.top-a.b.h,B.top-b.b.h);
  if(height<1.4 || occupied(A) || occupied(B)) return;
  const bothMeasured=!a.b.hEst && !b.b.hEst;
  if(bothMeasured && Math.abs(A.top-B.top)>.25) return;
  const one=a.ring??=footprint(A.pts),two=b.ring??=footprint(B.pts);
  if(!one || !two) return;
  const overlap=overlapArea(one,two);
  const small=overlap/Math.min(one.area,two.area),large=overlap/Math.max(one.area,two.area);
  // Partial penetration on a small lighthouse site is an overlap only,
  // not sufficient evidence that the two records represent one building.
  const duplicate=small>=.85 && large>=.60;
  if(!duplicate && !(small>=.26 && large>=.22 && insideCompound(site,A) &&
       insideCompound(site,B) && !bothMeasured)) return;
  if(crossed(A,B,roads)) return;
  // Measured height outranks a generated height at an equal-depth face.
  // Otherwise use the original stream's regional-first precedence.
  const primary=a.b.hEst && !b.b.hEst ? b : a;
  return {a,b,overlap,small,large,duplicate,primary};
}

export function buildingPairs(records,roads,site,occupied) {
  const pairs=[],base=records.filter(r=>r.source===REGIONAL);
  for(const b of records) if(b.source===VECTOR) for(const a of base) {
    if(a.c.x1<=b.c.x0 || a.c.x0>=b.c.x1 || a.c.z1<=b.c.z0 || a.c.z0>=b.c.z1) continue;
    const p=paired(a,b,roads,site,occupied);
    if(p) pairs.push(p);
  }
  return pairs;
}

export async function buildingPicture(input) {
  const {job,chunk,stats}=input;
  const origins=buildingSources(job.buffer),source=job.ch;
  if(job.lod!=='near' || !origins || !source || origins.length!==source.buildings.length || job.walls) return chunk;
  const site=precinct(source.tx,source.tz);
  if(!site && (!origins.includes(REGIONAL) || !origins.includes(VECTOR))) return chunk;
  // Never guess ownership by the nearest centre. The ordinary generated
  // worker collider retains the exact points array of its source record.
  const byPoints=new Map();
  for(const c of chunk.coll??[]) if(isBldg(c)) byPoints.set(c.pts,c);
  const records=[];
  for(let i=0;i<origins.length;i++) {
    const b=source.buildings[i],c=byPoints.get(b.pts);
    if(!origins[i] || !c || b.k!==c.k || b.q!=null || b.mid || job.roofParts?.[i] || job.caps?.[i] ||
       b.flags&BFLAG_FILL || c.gw || c.ridge || c.pil || c.proceduralFacade ||
       ![2,3,4,6].includes(b.k) || b.h<2.8 || b.h>60 || b.pts.length>192) continue;
    records.push({i,b,c,source:origins[i]});
  }
  if(!records.length) return chunk;
  const occupied=occupancy(input);
  const visual=await serviceBuildings(input,site,records,occupied,stats);
  const pairs=buildingPairs(records,source.roads,site,occupied);
  if(stats) stats.pairs=pairs.map(({a,b,primary,overlap,small,large,duplicate})=>
    ({regional:a.i,vector:b.i,primary:primary.i,overlap,small,large,duplicate}));
  return pairs.length?exposedFaces(visual,pairs,stats):visual;
}
