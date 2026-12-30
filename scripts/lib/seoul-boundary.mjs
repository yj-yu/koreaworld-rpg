// Inspect the exact boundary of the 500 m Seoul chunk set. Regional
// carriageways can be owned by an adjacent slot. Their centre lines are
// the only link targets, never the projection of a different road level.
import fs from 'node:fs';
import {decodeChunk,RFLAG_BRIDGE,RFLAG_ONEWAY,REGIONAL_ROUTED,REGIONAL_UNDERPASS} from '../../src/chunk-decode.js';
import {referenceWays,segmentGrid,nodeKey,pathLength} from './road-reference.mjs';

import {carriagewayParts,easeEnd} from './motorways.mjs';

const {floor,round,hypot,min,max,abs,ceil}=Math;
const dm=x=>round(x*10)/10;
const key=(x,z)=>floor(x/500)+','+floor(z/500);
const tip=(p,e)=>e?p.length-2:0;
const append=(m,k,v)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(v);};
const level=RFLAG_BRIDGE|REGIONAL_UNDERPASS;
const routed=r=>(r.fl&REGIONAL_ROUTED)===REGIONAL_ROUTED;

export function seoulEnds(chunks) {
  const out=[],seoul=new Map();
  for(const {tx,tz,file} of Object.values(chunks)) {
    if([[-1,0],[1,0],[0,-1],[0,1],[1,1],[-1,1],[1,-1],[-1,-1]].every(([a,b])=>chunks[tx+a+','+(tz+b)]))continue;
    const data=fs.readFileSync(new URL('../../public/chunks/'+file,import.meta.url));
    for(const r of decodeChunk(Uint8Array.from(data).buffer,true).roads) {
      if(r.c>4 || r.flags&RFLAG_BRIDGE)continue;
      const p=r.pts;
      for(const e of [0,1]) {
        const j=tip(p,e),x=dm(p[j]),z=dm(p[j+1]),step=e?-2:2;
        let i=j+step;
        while(i>=0 && i<p.length && hypot(p[i]-x,p[i+1]-z)<.15)i+=step;
        if(i<0 || i>=p.length)continue;
        const dx=x-dm(p[i]),dz=z-dm(p[i+1]),L=hypot(dx,dz);
        const end={x,z,c:r.c,one:!!(r.flags&RFLAG_ONEWAY),w10:round(r.w*10),e,u:dx/L,v:dz/L};
        append(seoul,nodeKey(x,z),end);
        const next=(v,t)=>v%500===0?t+(v>500*t+250?1:-1):t;
        const a=next(x,tx),b=next(z,tz);
        if(chunks[a+','+b])continue;
        end.tx=a;end.tz=b;
        out.push(end);
      }
    }
  }
  // At a corner the next segment can already be in the diagonal
  // Seoul slot. It must not acquire a second route along the border.
  for(const o of out)o.through=seoul.get(nodeKey(o.x,o.z)).some(r=>r!==o &&
    (!o.one || !r.one || o.e!==r.e) && r.u*o.u+r.v*o.v<-.8);
  return out;
}

// A sample of identical coordinates on two layers is not a connection.
// At a classified abutment allow an actual shared end, not a nearby deck.
export function supported(o,grid) {
  if(o.through)return true;
  let joined=false;
  grid.near(o.x,o.z,25,(s,d,t)=>{
    if(joined || s.r.c>5)return;
    const p=s.r.pts;
    if(t<1e-6 && s.k===2 || t>1-1e-6 && s.k===p.length-2) {
      if(d<.25 && (!o.one || !(s.r.fl&RFLAG_ONEWAY) || round(t)!==o.e))joined=true;
    }
    if(s.r.fl&level)return;
    const dot=(s.u*o.u+s.v*o.v)*(o.e?1:-1);
    if(s.r.fl&RFLAG_ONEWAY && o.one && dot<.65)return;
    if((o.c===0 && s.r.c>1 || o.c>=3 && routed(s.r)) && d>1)return;
    // Surveyed lanes made some through roads 27.5 m wide (PR 2401). A carriageway
    // of 11 m can then meet one 8.4 m beside its centre and still lie on it.
    if(d<=min(s.r.w10/20+1.2,8.5))joined=true;
  });
  return joined;
}

// Match a real source segment, with its traffic direction, at each open
// end. Small changes to the Seoul measurement affect only the first bend.
function match(o,g) {
  let best;
  g.near(o.x,o.z,9,(s,d,t)=>{
    const r=s.r;
    if(r.bridge || r.tunnel || (o.c===0 && r.cls>1) || (o.c>=3 && r.cls<2))return;
    let sign=o.e?1:-1,cos=sign*(o.u*s.u+o.v*s.v);
    if(!r.one && cos<0)cos=-cos,sign=-sign;
    if(cos<.88 || d>min(9,o.w10*.085+1))return;
    const dist=sign>0?(1-t)*s.L:t*s.L;
    if(dist<.1 && (sign<0?s.k===2:s.k===r.pts.length-2))return;
    const cost=d+8*(1-cos)+(!!r.one===o.one?0:1.5);
    if(!best || cost<best.cost)best={s,t,sign,cost};
  });
  return best;
}

// A border may cut a directed motorway between two source nodes.
// Move the last few metres laterally to meet the actual Seoul endpoint.
// Only the same source way, approached in the correct direction, qualifies.
function align(o,m,tiles,used) {
  if(!m)return;
  const {s,sign}=m;
  let best=10,road,j;
  for(let tx=o.tx-1;tx<=o.tx+1;tx++)for(let tz=o.tz-1;tz<=o.tz+1;tz++)
    for(const r of tiles.get(tx+','+tz)?.roads || []) {
      if(r.ref!==s.r.id || used[sign>0?0:1].has(r))continue;
      const p=r.pts,i=tip(p,sign<0),d=hypot(p[i]-o.x,p[i+1]-o.z);
      if(d<best)best=d,road=r,j=i;
    }
  if(!road)return;
  if(best<.05) {
    used[sign>0?0:1].add(road);
    return true;
  }
  const p=road.pts, step=j?-2:2;
  const dx=o.x-p[j],dz=o.z-p[j+1],q=p.slice(),span=max(16,best*5);
  let dist=0;
  for(let k=j;k+step>=0 && k+step<p.length && dist<span;k+=step) {
    const t=1-dist/span,ease=t*t*(3-2*t);
    q[k]=dm(p[k]+dx*ease);
    q[k+1]=dm(p[k+1]+dz*ease);
    dist+=hypot(p[k+step]-p[k],p[k+step+1]-p[k+1]);
  }
  for(let k=2;k<q.length;k+=2) {
    const a=p[k]-p[k-2],b=p[k+1]-p[k-1],u=q[k]-q[k-2],v=q[k+1]-q[k-1];
    if(hypot(u,v)<.2 || a*u+b*v<.925*hypot(a,b)*hypot(u,v))return;
  }
  road.pts=q;
  used[sign>0?0:1].add(road);
  return true;
}

export async function boundarySource(file,ends) {
  const cells=new Set();
  for(const {tx,tz} of ends)for(let x=tx-2;x<=tx+2;x++)for(let z=tz-2;z<=tz+2;z++)cells.add(x+','+z);
  const ways=[];
  for await(const r of referenceWays(file)) {
    for(let i=0;i<r.pts.length;i+=2) {
      if(abs(r.pts[i])>25000 || abs(r.pts[i+1])>20000)continue;
      if(cells.has(key(r.pts[i],r.pts[i+1]))) {ways.push(r);break;}
    }
  }
  return ways;
}

// Follow the matching way to its first contact with ground roads. A
// cross street qualifies only at a node shared in the source network.
// Do not snap a local street sideways onto a through carriageway.
function trace(o,m,exits,usable,grid,incident) {
  const {s,t,sign}=m,p=s.r.pts;
  let q=[o.x,o.z],x=s.x+t*s.dx,z=s.z+t*s.dz;
  const sx=o.x-x,sz=o.z-z,span=max(20,6*hypot(sx,sz));
  let L=0;
  const finish=(X,Z)=>{
    if(q.length===2)return;
    if(hypot(X-q.at(-2),Z-q.at(-1))<.05)return q;
    return easeEnd(q,1,dm(X),dm(Z));
  };
  for(let j=s.k+(sign<0?-2:0);j>=0 && j<p.length;j+=sign*2) {
    const dx=p[j]-x,dz=p[j+1]-z,len=hypot(dx,dz);
    const n=ceil(len/12);
    for(let i=1;i<=n;i++) {
      const a=max(0,1-(L+len*i/n)/span),w=a*a*(3-2*a);
      const X=dm(x+dx*i/n+sx*w),Z=dm(z+dz*i/n+sz*w);
      const prev=q.at(-2),last=q.at(-1),d=hypot(X-prev,Z-last);
      if(d<.25)continue;
      const u=(X-prev)/d,v=(Z-last)/d;
      if(q.length===2 && u*o.u+v*o.v<.78)return;
      const part=carriagewayParts(prev,last,X,Z,usable)[0];
      if(!part || part[0]!==prev || part[1]!==last || part[2]!==X || part[3]!==Z) {
        let exit,delta=10;
        const A=part?.[2]??prev,B=part?.[3]??last;
        for(const e of exits) {
          const h=hypot(e.x-A,e.z-B);
          if(e!==o && h<delta && e.u*u+e.v*v<-.78)delta=h,exit=e;
        }
        if(!exit)return;
        if(hypot(exit.x-prev,exit.z-last)>max(1,delta*3))q.push(exit.x,exit.z);
        const path=finish(exit.x,exit.z);
        if(path)return {path,exit};
        return;
      }
      q.push(X,Z);
      const cross=i===n && incident.has(s.r.ids[j/2]);
      let best;
      grid.near(X,Z,10,(b,d,t)=>{
        const r=b.r;
        if(r.c>5 || r.fl&level || routed(r) && !cross)return;
        if(r.fl&RFLAG_ONEWAY && !o.one)return;
        let dot=(b.u*u+b.v*v)*(o.e?1:-1);
        if(!(r.fl&RFLAG_ONEWAY))dot=abs(dot);
        if((dot<.91 && !cross) || (dot<-.25 && r.fl&RFLAG_ONEWAY))return;
        if(d>min(6,r.w10/20+(cross?1:.35),.28*(L+len*i/n)))return;
        const score=d+1.6*(1-dot);
        if(!best || score<best.score)best={b,t,score};
      });
      if(best) {
        const {b,t}=best;
        const a=t*b.L<.8?0:(1-t)*b.L<.8?1:t;
        const A=dm(b.x+a*b.dx),B=dm(b.z+a*b.dz),path=finish(A,B);
        if(path)return {path,insert:{r:b.r,k:b.k,t:a,X:A,Z:B}};
      }
    }
    x=p[j];z=p[j+1];L+=len;
  }
  if(q.length>=4)return {path:q};
}

function install(tiles,o,path) {
  const p=[];
  if(o.one && !o.e) {
    for(let i=path.length-2;i>=0;i-=2)p.push(path[i],path[i+1]);
  } else p.push(...path);
  let road,a,b;
  for(let i=2;i<p.length;i+=2) {
    const tx=floor((p[i-2]+p[i])/1000),tz=floor((p[i-1]+p[i+1])/1000);
    if(!road || a!==tx || b!==tz || road.pts.length>=240) {
      a=tx;b=tz;
      const k=a+','+b;
      if(!tiles.has(k))tiles.set(k,{tx,tz,roads:[]});
      road={c:o.c,w10:o.w10,fl:o.one?RFLAG_ONEWAY:0,pts:[p[i-2],p[i-1]]};
      tiles.get(k).roads.push(road);
    }
    road.pts.push(p[i],p[i+1]);
  }
}

export function fitBoundary(tiles,ends,ways,usable) {
  const stats={ends:ends.length,aligned:0,ground:0,reenter:0,sourceEnd:0,unknown:0,metres:0};
  const source=segmentGrid(),grid=segmentGrid(),seen=new Set(),incident=new Set();
  for(const r of ways) {
    source.add(r);
    for(const k of r.ids) {
      if(seen.has(k))incident.add(k);
      seen.add(k);
    }
  }
  const cells=new Set(),matches=new Map(),exits=new Map(),used=[new Set(),new Set()],done=new Set();
  for(const o of ends) {
    for(let x=o.tx-3;x<=o.tx+3;x++)for(let z=o.tz-3;z<=o.tz+3;z++)cells.add(x+','+z);
    const m=match(o,source);
    if(!m)continue;
    matches.set(o,m);
    append(exits,m.s.r,o);
    if(align(o,m,tiles,used))stats.aligned++,done.add(o);
  }
  for(const k of cells)for(const r of tiles.get(k)?.roads || [])grid.add(r);
  const inserts=new Map();
  for(const o of ends) {
    if(done.has(o) || supported(o,grid))continue;
    const m=matches.get(o);
    const result=m && trace(o,m,exits.get(m.s.r),usable,grid,incident);
    if(!result) {stats.unknown++;continue;}
    const {path,exit,insert}=result;
    if(exit) {
      if(done.has(exit))continue;
      done.add(exit);
      stats.reenter++;
    } else if(insert) {
      if(insert.t>0 && insert.t<1)append(inserts,insert.r,insert);
      stats.ground++;
    } else stats.sourceEnd++;
    done.add(o);
    install(tiles,o,path);
    stats.metres+=pathLength(path);
  }
  for(const [r,changes] of inserts) {
    changes.sort((a,b)=>b.k-a.k || b.t-a.t);
    for(const {k,X,Z} of changes)if(r.pts[k]!==X || r.pts[k+1]!==Z)r.pts.splice(k,0,X,Z);
  }
  return stats;
}
