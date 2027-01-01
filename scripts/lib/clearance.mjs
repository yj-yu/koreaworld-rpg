// Crossing and approach distances are horizontal metres. A007 has no
// elevations. Keep this offline and preserve the original XY path.
import {RFLAG_BRIDGE, RFLAG_ONEWAY, RFLAG_EXPLICIT, REGIONAL_UNDERPASS, REGIONAL_VIADUCT} from '../../src/chunk-decode.js';
import {fitDeckRun} from './fit-regional.mjs';

const {abs,min,max,hypot,round,floor}=Math;
const dm=x=>round(10*x)/10;
function length(p) {
  let d=0;
  for(let i=2;i<p.length;i+=2)d+=hypot(p[i]-p[i-2],p[i+1]-p[i-1]);
  return d;
}
function contains({rings},x,z) {
  let inside=false;
  for(const p of rings)for(let i=2;i<p.length;i+=2) {
    const a=p[i-2],b=p[i-1],c=p[i],d=p[i+1];
    if((b>z)!==(d>z) && a+(c-a)*(z-b)/(d-b)>x)inside=!inside;
  }
  return inside;
}

// Apply only to a transverse crossing within the actual road deck. A
// connecting ramp, a road beside the structure and an underpass named in
// the address file do not establish the height of an elevated road.
export function* deckCrossings(tiles,grid) {
  for(const tile of tiles.values())for(const r of tile.roads) {
    if(!(r.fl&RFLAG_BRIDGE) || r.fl&RFLAG_EXPLICIT || r.c>3 || r.w10<50)continue;
    const p=r.pts;
    for(let i=2,l=0;i<p.length;i+=2) {
      const x=p[i-2],z=p[i-1],X=p[i],Z=p[i+1],u=X-x,v=Z-z,L=hypot(u,v);
      if(!L)continue;
      const candidates=[];
      grid.near(x,z,X,Z,0,b=>{
        if(abs(b.u*u+b.v*v)>.87*L && b.length>=10)candidates.push(b);
      });
      if(candidates.length)for(let a=floor((min(x,X)-200)/500);a<=floor((max(x,X)+200)/500);a++)
        for(let b=floor((min(z,Z)-200)/500);b<=floor((max(z,Z)+200)/500);b++) {
          for(const s of tiles.get(a+','+b)?.roads||[]) {
            if(s.fl&(RFLAG_BRIDGE|REGIONAL_UNDERPASS) || s.c>4)continue;
            const q=s.pts;
            for(let j=2;j<q.length;j+=2) {
              const A=q[j-2],B=q[j-1],C=q[j],D=q[j+1];
              if(max(A,C)<min(x,X) || min(A,C)>max(x,X) || max(B,D)<min(z,Z) || min(B,D)>max(z,Z))continue;
              const dx=A-x,dz=B-z,du=C-A,dv=D-B,M=u*dv-v*du;
              const cross=abs(M)/(L*hypot(du,dv));
              if(!(cross>.45))continue;
              const h=(dx*dv-dz*du)/M,k=(dx*v-dz*u)/M;
              if(h<0 || h>=1 || k<0 || k>=1)continue;
              const px=x+u*h,pz=z+v*h;
              if(!candidates.some(o=>contains(o,px,pz) && abs(o.u*du+o.v*dv)<.9*hypot(du,dv)))continue;
              const d=l+h*L,margin=(s.w10/20+1)/cross;
              // Ignore dangling and cut-off lines that do not cross the
              // carriageway. Keep tile cuts if the road continues there.
              if((j===2 && k*hypot(du,dv)<1) || (j+2===q.length && (1-k)*hypot(du,dv)<1))continue;
              yield {r,s,d,margin,x:px,z:pz};
            }
          }
        }
      l+=L;
    }
  }
}

function neighbour(tiles,r,e) {
  const p=r.pts,i=e?p.length-2:0,j=e?i-2:2;
  const x=p[i],z=p[i+1],dx=x-p[j],dz=z-p[j+1],L=hypot(dx,dz);
  let found;
  for(let a=floor((x-200)/500);a<=floor((x+200)/500);a++)
    for(let b=floor((z-200)/500);b<=floor((z+200)/500);b++)
      for(const s of tiles.get(a+','+b)?.roads||[]) {
        if(s===r || s.fl&(RFLAG_EXPLICIT|REGIONAL_UNDERPASS))continue;
        const q=s.pts;
        const f=q[0]===x && q[1]===z?0:q.at(-2)===x && q.at(-1)===z?1:-1;
        if(f<0)continue;
        const m=f?q.length-4:2,u=q[m]-x,v=q[m+1]-z;
        if(found || r.c!==s.c || r.w10!==s.w10 || (r.fl^s.fl)&RFLAG_ONEWAY ||
           (r.fl&RFLAG_ONEWAY && f===e) || !(dx*u+dz*v>.86*L*hypot(u,v)))return;
        found={road:s,entry:f};
      }
  return found;
}

// A surface stretch can be needed from either or both ends. Split once
// after every crossing has made its claim, independent of iteration order.
export function splitApproach(r,[start,end]) {
  const p=r.pts,L=length(p),high=r.fl|RFLAG_BRIDGE|REGIONAL_VIADUCT;
  if(start+end>=L-16)return [{...r,fl:high}];
  const cuts=[],out=[];
  if(start)cuts.push(start);
  if(end)cuts.push(L-end);
  let run=p.slice(0,2),deck=!!start;
  function emit() {
    if(run.length>=4)out.push({...r,fl:deck?high:r.fl,pts:run});
    run=run.slice(-2);
    deck=!deck;
  }
  function add(x,z) {
    if(run.at(-2)!==x || run.at(-1)!==z)run.push(x,z);
  }
  for(let i=2,d=0;i<p.length;i+=2) {
    const x=p[i-2],z=p[i-1],dx=p[i]-x,dz=p[i+1]-z,l=hypot(dx,dz);
    while(cuts.length && cuts[0]<=d+l) {
      const a=cuts.shift()-d;
      if(l-a<.5)add(p[i],p[i+1]);
      else if(a>.5)add(dm(x+a*dx/l),dm(z+a*dz/l));
      emit();
    }
    add(p[i],p[i+1]);
    d+=l;
  }
  emit();
  return out;
}

function extend(tiles,grid) {
  const requests=new Map(),stats={crossings:0,short:0,blocked:0,raised:0};
  for(const {r,d,margin} of deckCrossings(tiles,grid)) {
    const L=length(r.pts);
    stats.crossings++;
    // Give the simulated deck room for the 5 percent approach plus a
    // shoulder at each side of the lower road. Do not touch the XY route.
    const goal=(r.c===0?160:144)+margin;
    for(const e of [0,1]) {
      let left=goal-(e?L-d:d),next=r,exit=e,short=false;
      const seen=new Set([r]),needed=[];
      while(left>.5) {
        const n=neighbour(tiles,next,exit);
        if(!n || seen.has(n.road))break;
        next=n.road;
        seen.add(next);
        exit=1-n.entry;
        const len=length(next.pts);
        if(!(next.fl&RFLAG_BRIDGE)) {
          short=true;
          needed.push([next,n.entry,min(left,len)]);
        }
        left-=len;
      }
      if(short)stats.short++;
      if(left>.5)stats.blocked++;
      for(const [road,i,len] of needed) {
        if(!requests.has(road))requests.set(road,[0,0]);
        const a=requests.get(road);
        a[i]=max(a[i],len);
      }
    }
  }
  function fit(piece) {
    const a=fitDeckRun(piece,grid);
    return a[0]===piece ? a : a.flatMap(fit);
  }
  for(const tile of tiles.values())if(tile.roads.some(r=>requests.has(r))) {
    tile.roads=tile.roads.flatMap(r=>requests.has(r)?splitApproach(r,requests.get(r)).flatMap(fit):r);
  }
  stats.raised=requests.size;
  return stats;
}

// A ramp beside the next bridge can expose another crossing once the
// first split is made. Resolve it in the same bake, then verify a replay.
export function extendApproaches(tiles,grid) {
  let raised=0,short=0;
  for(let i=0;i<10;i++) {
    const stats=extend(tiles,grid);
    if(!stats.raised)return {...stats,raised,short};
    raised+=stats.raised;
    short+=stats.short;
  }
  throw Error('Bridge approaches did not converge');
}
