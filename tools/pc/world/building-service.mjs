// A regional k=3 can come from lot area alone. On small lighthouse
// compounds use the original k=4 public-service finish for those unlet
// facades. This is an estimate, not a change of use, height or ownership.
import { BFLAG_GLASS,decodeChunk,encodeChunk } from '../../../src/chunk-format.js';
import { shopRows } from '../../../src/worker-init-data.js';
import { pip,segD } from '../../../src/street-props.js';
import { landmarks } from './landmarks.mjs';
import { VECTOR } from './building-source.mjs';

// Original lighthouse placements only. Town centres, commercial quays
// and the large mainland headlands are deliberately not selected.
const islandIds=new Set([
  'ulleung-dokdo','seogwipo-marado','wando-dangsa-old','incheon-palmido-old',
  'taean-ongdo','tongyeong-somaemuldo','geoje-jisimdo','sinan-gageodo',
  'sinan-hongdo','yeosu-sorido','ongjin-socheongdo','jeju-biyangdo'
].map(id=>id+'-lighthouse'));
export const islandLights=landmarks.filter(r=>islandIds.has(r.id));

function distance(x,z,p) {
  let d=Infinity;
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)
    d=Math.min(d,segD(x,z,p[j],p[j+1],p[i],p[i+1]));
  return d;
}

export function precinct(tx,tz) {
  return islandLights.find(s=>Math.abs(s.x-500*tx-250)<=330 && Math.abs(s.z-500*tz-250)<=330);
}

export function insideCompound(site,c) {
  if(!site || c.x1-c.x0>70 || c.z1-c.z0>70) return false;
  const x=(c.x0+c.x1)*.5,z=(c.z0+c.z1)*.5;
  return Math.hypot(x-site.x,z-site.z)<=58 && distance(site.x,site.z,c.pts)<=37;
}

// Keep even an unplaced public name. An occupied packed bay, a registered
// frontage (including unnamed openings) or an original sign on another
// storey is independently sufficient to protect the whole building.
export function occupancy({chunk,job,send,rows,signs,first=0}) {
  const points=Array.from(shopRows(send.commSigns?.get(job.key),rows)??[],s=>[s[0],s[1],2]);
  for(const [x,z] of send.signFaces?.get(job.key)??[]) points.push([x,z,2]);
  for(let i=first;i<(signs?.length??0);i++) {
    const [f,t]=signs[i];
    points.push([f[0]+f[8]*t,f[1]+f[9]*t,.65]);
  }
  const {pos,rooms}=chunk.shop??{};
  if(rooms) for(let i=0;i<rooms.length;i+=12) {
    if(rooms[i]<-.5 || rooms[i+1] || rooms[i+2])
      points.push([(pos[i]+pos[i+3])*.5,(pos[i+2]+pos[i+5])*.5,.25]);
  }
  return c=>c.open || c.est || points.some(([x,z,r])=>
    x>=c.x0-r && x<=c.x1+r && z>=c.z0-r && z<=c.z1+r &&
    (pip(x,z,c.pts) || distance(x,z,c.pts)<=r));
}

function sameQuad(a,b,i,j) {
  for(let k=0;k<12;k++) if(a.pos[i+k]!==b.pos[j+k]) return false;
  for(let k=0;k<8;k++) if(a.uv[i/12*8+k]!==b.uv[j/12*8+k]) return false;
  return true;
}
// Match the unchanged worker quads in source order. Never plan a second
// set of tenants or move an unassigned room to a different face.
function keepRooms(old,next) {
  if(!old) return !next;
  const rooms=old.rooms && next && new Float32Array(next.pos.length);
  let j=0;
  for(let i=0;i<old.pos.length;i+=12) {
    if(next && j<next.pos.length && sameQuad(old,next,i,j)) {
      if(rooms) rooms.set(old.rooms.subarray(i,i+12),j);
      j+=12;
    } else if(old.rooms && (old.rooms[i]<-.5 || old.rooms[i+1] || old.rooms[i+2])) return false;
  }
  if(j!==(next?.pos.length??0)) return false;
  if(rooms) next.rooms=rooms;
  return true;
}

export async function serviceBuildings(input,site,records,occupied,stats) {
  const {job,chunk,send}=input;
  if(!site || job.lod!=='near') return chunk;
  const ids=[];
  for(const {i,b,c,source} of records) {
    if(b.k!==3 || b.h>32 || b.flags&BFLAG_GLASS || (source===VECTOR && !b.hEst) ||
       !insideCompound(site,c) || occupied(c)) continue;
    // Do not turn a road-facing shop in a busy centre into public equipment.
    const arterial=job.ch.roads.some(r=>{
      if(r.c>2) return false;
      const x=(c.x0+c.x1)*.5,z=(c.z0+c.z1)*.5,p=r.pts;
      for(let j=2;j<p.length;j+=2)
        if(segD(x,z,p[j-2],p[j-1],p[j],p[j+1])<20+r.w*.5) return true;
      return false;
    });
    if(!arterial) ids.push(i);
  }
  if(!ids.length) return chunk;
  // Only these rare active chunks receive a second, private worker pass.
  // Keep the source flags, heights, seed, roof, roads, building ids and
  // every game collider. The source public-building generator supplies
  // its floor spacing, wall/end finishes and non-retail window rates.
  const {tx,tz,buildings,roads}=decodeChunk(job.buffer);
  for(const i of ids) buildings[i].k=4;
  const buffer=encodeChunk(tx,tz,buildings,roads);
  const visual=await send({...job,buffer},'built');
  if(visual.coll.length!==chunk.coll.length || visual.coll.some((c,i)=>{
    const original=chunk.coll[i];
    return c.top!==original.top || c.x0!==original.x0 || c.x1!==original.x1 ||
      c.z0!==original.z0 || c.z1!==original.z1;
  }) || !keepRooms(chunk.shop,visual.shop)) return chunk;
  if(stats) stats.service=ids;
  const {wall,glass,shop,det}=visual;
  return {...chunk,wall,glass,shop,det};
}
