// A road can start hundreds of metres inside the next chunk. Resolve all
// owners before publishing trees. This display mask never changes the
// player's physics, route queries or object identities.
import {decodeChunk} from '../../../src/chunk-format.js';
import {pointInPoly,quadsOf,segProj,triHitY} from '../../../src/streamer.js';
import {fitTreesToWalls} from '../../../src/tree-walls.js';

// Follow the same near-only pass and order as assemble in src/streamer.js.
// Work only on matrices owned by this PC rendering job.
export function fitStreetTrees(chunk) {
  for (const key of ['trees0Mats','trees1Mats']) {
    if (!chunk[key]?.length || !chunk.coll?.length) continue;
    const fit=fitTreesToWalls(chunk[key],chunk.coll);
    let step;
    do {step=fit.next();} while (!step.done);
    chunk[key]=step.value;
  }
}

const bin=x=>Math.floor(x/20);
const cell=(x,z)=>x*65536+z;
export function treeClearance() {
  const roots=new Map(),excluded=new WeakMap();
  const owners=[];
  // Keep the original matrices and species runs intact, including the
  // density test that chooses the broadleaf model for each whole chunk.
  function stand(m) {
    if (!m?.length || excluded.has(m)) return;
    const mask=new Uint8Array(m.length/16);
    excluded.set(m,mask);
    for (let k=0;k<m.length;k+=16) {
      const x=m[k+12],z=m[k+14],id=cell(bin(x),bin(z));
      let group=roots.get(id);
      if (!group) roots.set(id,group=[]);
      group.push({x,z,y:m[k+13],mask,i:k/16,deck:-Infinity,pavement:-Infinity});
    }
  }
  function chunk(built,source) {
    // Mid chunks omit the near collision payload. The worker has already
    // decoded their original outlines when generating the visible walls.
    owners.push({tx:built.tx,tz:built.tz,lod:built.lod,road:built.road,buildings:built.coll??source?.buildings});
  }
  function visit(x0,z0,x1,z1,hit) {
    for (let x=bin(x0);x<=bin(x1);x++) for (let z=bin(z0);z<=bin(z1);z++) {
      const group=roots.get(cell(x,z));
      if (group) for (const p of group)
        if (p.x>=x0 && p.x<=x1 && p.z>=z0 && p.z<=z1 && hit(p)) return true;
    }
    return false;
  }
  function footprints(rows) {
    for (const b of rows??[]) {
      const a=b.pts;
      if (!a || a.length<6 || b.tank || b.ledge || b.bx!==undefined) continue;
      let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
      for (let i=0;i<a.length;i+=2) {
        x0=Math.min(x0,a[i]);x1=Math.max(x1,a[i]);
        z0=Math.min(z0,a[i+1]);z1=Math.max(z1,a[i+1]);
      }
      visit(x0,z0,x1,z1,p=>{
        for (const wall of quadsOf(b)) if (pointInPoly(p.x,p.z,wall.pts)) p.mask[p.i]=1;
      });
    }
  }
  // Same surface classes, height band and pavement precedence as
  // ChunkCollider.inTrafficLane. Mid chunks have no roadSegs to register
  // the owner's overhang, so index the sparse roots and visit actual faces.
  function streets({pos,idx,detail}) {
    for (let i=0;i<idx.length;i+=3) {
      const tag=detail[idx[i]];
      if (tag<10 && tag!==1) continue;
      const a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2];
      const x0=Math.min(pos[a],pos[b],pos[c]),z0=Math.min(pos[a+2],pos[b+2],pos[c+2]);
      const x1=Math.max(pos[a],pos[b],pos[c]),z1=Math.max(pos[a+2],pos[b+2],pos[c+2]);
      visit(x0,z0,x1,z1,p=>{
        const y=triHitY(pos,a,b,c,p.x,p.z);
        if (!(Math.abs(y-p.y)<=1.4)) return;
        if (tag===1) p.pavement=Math.max(p.pavement,y);
        else p.deck=Math.max(p.deck,y);
      });
    }
  }
  // Raw segments are only a cheap prefilter. A bridge, underpass or
  // adjoining pavement must survive the real worker's height and lane test.
  function crossingDetail(roads,lod) {
    let result;
    for (const {pts:a,w,c,flags} of roads) {
      // chunk-worker.js emits lane tags for classes 0 through 4 at
      // least five metres wide. Plain main roads keep them at mid LOD.
      if (c>4 || w<5) continue;
      const d=w*.5+1;
      for (let i=2;i<a.length;i+=2) {
        const x=a[i-2],z=a[i-1],u=a[i],v=a[i+1];
        if (!visit(Math.min(x,u)-d,Math.min(z,v)-d,Math.max(x,u)+d,Math.max(z,v)+d,
          p=>segProj(p.x,p.z,x,z,u,v)[3]<d*d)) continue;
        if (lod==='mid') return 'mid';
        if (c>=3 || flags) return 'near';
        result='mid';
      }
    }
    return result;
  }
  async function finish(outer) {
    if (!roots.size) return;
    if (outer) {
      const {tx,tz,map,send,lod}=outer;
      // Inspection panoramas already contain this ring. Live tiles and
      // the separate district stream can arrive in either order.
      for (let x=2*tx-1;x<=2*tx+2;x++) for (let z=2*tz-1;z<=2*tz+2;z++) {
        if (Math.floor(x/2)===tx && Math.floor(z/2)===tz) continue;
        const raw=await map.neighbour(x,z);
        if (!raw) continue;
        const source=decodeChunk(raw);
        footprints(source.buildings);
        const detail=crossingDetail(source.roads,lod);
        if (!detail) continue;
        const job={id:1,...await map.cell(x,z,detail)};
        chunk(await send(job,'built'),job.ch);
      }
    }
    for (const owner of owners) {
      footprints(owner.buildings);
      if (owner.road?.detail) streets(owner.road);
    }
    for (const group of roots.values()) for (const p of group) {
      if (p.pavement<p.deck+.05) p.mask[p.i]=1;
    }
  }
  return {chunk,stand,finish,owners,hidden:(m,k)=>!!excluded.get(m)?.[k/16]};
}
