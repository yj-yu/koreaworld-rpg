// The surveyed arrows and lines of one 500 m chunk outside Seoul, from the RMK1 packs in public/data/road-marks.
// Seoul has the survey of its city (lane-arrows, seoul-lines). Its chunks do not carry the mark kr, and load nothing here.
import {CELL,LINES,isKerb,openPack,packOf,readCell} from './format.js';
const {abs,ceil,cos,floor,hypot,max,min,sin}=Math;
const HALO=40;   // roads run on a little past their chunk
const PIECE=20;  // a line is laid in pieces, so that one misfit does not lose all of it

export function markSource({get,catalogue,missing},keep=4) {
  const index=catalogue('../road-marks/index.json','index'),cache=new Map();
  function pack(id,rev) {
    let job=cache.get(id);
    if(job)cache.delete(id);
    else job=get('../road-marks/'+id+'.bin?v='+rev).then(openPack)
      .catch(()=>{if(cache.get(id)===job)cache.delete(id);});
    cache.set(id,job);
    if(cache.size>keep)cache.delete(cache.keys().next().value);
    return job;
  }
  return async function marks({tx,tz,kr},defer) {
    if(!kr)return;
    const x=tx*CELL+CELL/2,z=tz*CELL+CELL/2,reach=CELL/2+HALO;
    const ids=await index();
    if(!ids){missing(defer,index);return;}
    const wanted=new Map();
    for(let i=tx-1;i<=tx+1;i++)for(let j=tz-1;j<=tz+1;j++) {
      const id=packOf(i,j);
      if(ids[id])wanted.has(id)?wanted.get(id).push([i,j]):wanted.set(id,[[i,j]]);
    }
    // The last number has hd-paint.js check an arrow against the side of the road it lands on. The arrows of Seoul go without.
    const arrows=[],solids=[],kerbs=[];
    const near=(a,b,A,B)=>max(a,A)>=x-reach && min(a,A)<=x+reach && max(b,B)>=z-reach && min(b,B)<=z+reach;
    // Ask for all of them before waiting for the first.
    const packs=[...wanted].map(([id,cells])=>[id,cells,pack(id,ids[id])]);
    for(const [id,cells,job] of packs) {
      const pages=await job;
      if(!pages){missing(defer,()=>pack(id,ids[id]));continue;}
      for(const [i,j] of cells)readCell(pages,i,j,(a,b,turn,kind)=>{
        if(abs(a-x)>reach || abs(b-z)>reach)return;
        const angle=turn*Math.PI/2048;
        arrows.push([a,b,cos(angle),sin(angle),kind,1]);
      },(code,points)=>{
        const [kind,type]=LINES[code];
        for(let k=1;k<points.length;k++) {
          const [a,b]=points[k-1],[A,B]=points[k];
          if(!near(a,b,A,B))continue;
          if(isKerb(code)){kerbs.push([a,b,A,B,type]);continue;}
          const n=ceil(hypot(A-a,B-b)/PIECE);
          for(let q=0;q<n;q++) {
            const s=q/n,t=(q+1)/n,row=[a+(A-a)*s,b+(B-b)*s,a+(A-a)*t,b+(B-b)*t,kind,type];
            if(near(...row))solids.push(row);
          }
        }
      });
    }
    if(arrows.length || solids.length || kerbs.length)return {arrows,solids,kerbs};
  };
}
