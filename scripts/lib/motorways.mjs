// Directed regional carriageways and ramps. OSM carries the topology.
// NGII A2 anchors single lane ramps and checks lane counts where available.
// Juso road footprints bound estimates. The Seoul manifest owns its slots.
import {referenceWays,segmentGrid,nodeKey,samplePath,pathLength} from './road-reference.mjs';
import {servicePaths} from './access-paths.mjs';
import {transferGijang} from './surveyed-junctions.mjs';
import {splitApproach} from './clearance.mjs';
import {REGIONAL_ROUTED,REGIONAL_UNDERPASS,RFLAG_BRIDGE,RFLAG_ONEWAY} from '../../src/chunk-decode.js';

const {min,max,abs,round,floor,hypot,ceil}=Math;
const dm=x=>round(10*x)/10;
const tip=(p,e)=>e?p.length-2:0;
const anchor=(p,e)=>nodeKey(p[tip(p,e)],p[tip(p,e)+1]);
const directed=r=>(r.fl&REGIONAL_ROUTED)===REGIONAL_ROUTED;
function append(map,k,item) {
  if(!map.has(k))map.set(k,[]);
  map.get(k).push(item);
}

// Never join a nonincident crossing by nearest distance. Only pull a ramp
// towards a lane running in its direction. The ends stay on their nodes.
function laneAt(survey,x,z,u,v,range) {
  const list=survey(x,z)?.get(floor(x/24)*131072+floor(z/24));
  if(!list)return;
  let lanes=0,offset=0,nearest=Infinity;
  for(const t of list) {
    if(u*t.ux+v*t.uz<.93 || t.lane<1 || t.lane>7)continue;
    const dx=x-t.x,dz=z-t.z,s=dx*t.ux+dz*t.uz,d=dx*t.uz-dz*t.ux;
    if(s<-.35 || s>t.d+.35 || abs(d)>range)continue;
    lanes|=1<<(t.lane-1);
    if(abs(d)<nearest)offset=d,nearest=abs(d);
  }
  if(lanes && !(lanes&(lanes+1)))return {n:Math.log2(lanes+1),offset};
}

function fitLanes(r,survey,stats) {
  const {pts:p,one,link}=r;
  if(!one || !survey || r.tunnel)return;
  const votes=new Float64Array(8);
  const length=samplePath(p,12,(x,z,u,v,h)=>{
    const a=laneAt(survey,x,z,u,v,link?5.2:7.5);
    if(a)votes[a.n]+=h;
  });
  const count=votes.findIndex(h=>h>.7*length);
  if(count>0 && length>15) {
    stats.hdMatch++;
    if(!r.lanes && count<=(link?3:5)) {
      r.lanes=count;
      stats.inferred++;
    }
  }
  if(!link || r.lanes>1 || count!==1 || length<30)return;
  let any=false,travel=0;
  const q=p.slice(0,2);
  for(let i=2;i<p.length;i+=2) {
    const x=p[i-2],z=p[i-1],dx=p[i]-x,dz=p[i+1]-z,d=hypot(dx,dz);
    const k=ceil(d/12);
    for(let j=1;j<=k;j++) {
      const X=x+dx*j/k,Z=z+dz*j/k;
      if(j===k && i+2===p.length) {q.push(p[i],p[i+1]);continue;}
      const h=travel+d*j/k,at=laneAt(survey,X,Z,dx/d,dz/d,5.2);
      const shift=at?.n===1 && abs(at.offset)<3.5 ? at.offset*min(1,h/24,(length-h)/24) : 0;
      any ||= abs(shift)>.15;
      q.push(dm(X-dz/d*shift),dm(Z+dx/d*shift));
    }
    travel+=d;
  }
  if(!any)return;
  // A gap or switched survey at a tile edge cannot introduce a kink.
  for(let i=4;i<q.length;i+=2) {
    const a=q[i-2]-q[i-4],b=q[i-1]-q[i-3],u=q[i]-q[i-2],v=q[i+1]-q[i-1];
    if(a*u+b*v<.945*hypot(a,b)*hypot(u,v) || hypot(a,b)<.5 || hypot(u,v)<.5)return;
  }
  r.pts=q;
  stats.aligned++;
}

function parts(ref,shared) {
  const p=ref.pts,out=[];
  for(let i=2,j=0;i<p.length;i+=2) {
    if(i+2<p.length && !shared.has(ref.ids[i/2]))continue;
    out.push({...ref,pts:p.slice(j,i+2),ids:ref.ids.slice(j/2,i/2+1)});
    j=i;
  }
  return out;
}

export async function motorwayPaths(file,survey) {
  const rows=[],nodes=new Set(),shared=new Set(),aux=[];
  const stats={main:0,links:0,connectedLinks:0,aligned:0,hdMatch:0,inferred:0,tagged:0};
  function push(r) {
    rows.push(r);
    for(const k of r.ids) {
      if(nodes.has(k))shared.add(k);
      nodes.add(k);
    }
  }
  for await(const r of referenceWays(file)) {
    if(!r.ids)throw Error('Re-extract roads with original node IDs');
    if(r.cls===0) {
      stats[r.link?'links':'main']++;
      push(r);
    } else if(r.link && r.cls<=2)aux.push(r);
  }
  // Some exits change road class before reaching the local road.
  for(let i=0;i<4;i++) {
    const adjacent=aux.filter(r=>!r.used && (nodes.has(r.ids[0]) || nodes.has(r.ids.at(-1))));
    if(!adjacent.length)break;
    for(const r of adjacent) {
      push(r);
      r.used=true;
      stats.connectedLinks++;
    }
  }
  const service=await servicePaths(file,rows);
  stats.service=service.stats;
  for(const row of service.ways)push(row);
  const list=[];
  rows.sort((a,b)=>floor(a.pts[1]/2000)-floor(b.pts[1]/2000) ||
    floor(a.pts[0]/2000)-floor(b.pts[0]/2000) || a.id-b.id);
  for(const row of rows)for(const r of parts(row,shared)) {
    if(r.lanes)stats.tagged++;
    if(!r.access)fitLanes(r,survey,stats);
    const lanes=min(7,r.lanes || (r.link?1:2));
    // 3.4 m lanes, outer paint offsets and a shoulder for single-lane
    // exits are estimates. The same width drives paint and traffic.
    const w10=r.access && lanes===1 ? r.one?40:60 :
      r.one ? max(54,10+34*lanes) : min(340,10+34*(lanes+(r.back||lanes)));
    const fl=REGIONAL_ROUTED | (r.one?RFLAG_ONEWAY:0) | (r.tunnel?REGIONAL_UNDERPASS:r.bridge?RFLAG_BRIDGE:0);
    const ends=[service.local.get(r.ids[0]),service.local.get(r.ids.at(-1))];
    list.push({c:r.access?3:r.link?1:0,fl,w10,pts:r.pts,ends,ref:r.id});
  }
  return {list,stats};
}

export function motorwayNodes(list) {
  const nodes=new Map();
  for(const r of list)for(let e=0;e<=1;e++)append(nodes,anchor(r.pts,e),[r,e]);
  return nodes;
}

// Spread the shift back along the access road. A nearest-point snap
// made the final segment run sideways at some arterial approaches.
export function easeEnd(p,e,X,Z) {
  const q=p.slice(),i=tip(p,e),step=e?-2:2;
  const dx=X-p[i],dz=Z-p[i+1],d=hypot(dx,dz);
  const span=min(pathLength(p),max(12,4*d));
  let s=0;
  for(let j=i;j+step>=0 && j+step<p.length && s<span;j+=step) {
    const f=1-s/span,w=f*f*(3-2*f);
    q[j]=dm(p[j]+dx*w);q[j+1]=dm(p[j+1]+dz*w);
    s+=hypot(p[j+step]-p[j],p[j+step+1]-p[j+1]);
  }
  for(let j=2;j<q.length;j+=2) {
    const a=p[j]-p[j-2],b=p[j+1]-p[j-1],u=q[j]-q[j-2],v=q[j+1]-q[j-1];
    if(hypot(u,v)<.25 || a*u+b*v<.74*hypot(a,b)*hypot(u,v))return;
  }
  return q;
}

// Split a crossing of the Seoul coverage mask at the 500 m boundary.
// Do not split an ordinary interior segment just because its tile changes.
export function carriagewayParts(x,z,X,Z,usable) {
  const r=[0,1];
  for(const [a,b] of [[x,X],[z,Z]])if(floor(a/500)!==floor(b/500)) {
    const k=500*floor(max(a,b)/500),t=(k-a)/(b-a);
    if(t>0 && t<1)r.push(t);
  }
  const locate=t=>[dm(x+t*(X-x)),dm(z+t*(Z-z))];
  const out=[];
  let open=-1;
  r.sort((a,b)=>a-b);
  for(let i=1;i<r.length;i++) {
    const [a,b]=locate(r[i-1]),[c,d]=locate(r[i]);
    if(a===c && b===d)continue;
    if(usable(floor((a+c)/1000),floor((b+d)/1000))) {
      if(open<0)open=r[i-1];
    } else if(open>=0) {
      out.push([...locate(open),a,b]);
      open=-1;
    }
  }
  if(open>=0)out.push([...locate(open),X,Z]);
  return out;
}

export function fitMotorways(tiles,list,usable) {
  const gijang=transferGijang(tiles,list);
  const grid=segmentGrid(),local=segmentGrid(),nodes=motorwayNodes(list);
  const stats={gijang,transfers:0,retired:0,retiredKm:0,preserved:0,joins:0,unpaired:0,installed:0};
  for(const r of list)grid.add(r);
  for(const [k,tile] of tiles) {
    tile.roads=tile.roads.filter(r=>{
      if(r.c>2 || r.fl&REGIONAL_UNDERPASS)return true;
      let support=0;
      const surveyed=r.fl&RFLAG_ONEWAY;
      const L=samplePath(r.pts,r.c===0?28:14,(x,z,u,v,h)=>{
        let hit=false;
        grid.near(x,z,r.c===0?70:18,(s,d)=>{
          if(hit || abs(s.u*u+s.v*v)<(r.c===0?.78:surveyed?.81:.93))return;
          if(surveyed) {
            if(s.r.c===1 && d<16)hit=true;
            return;
          }
          if(s.r.c===3)return;
          if(!r.c || d<=min(14,r.w10*(s.r.c?.045:.034)+1) && (r.w10>=115 || s.r.c))hit=true;
        });
        if(hit)support+=h;
      });
      if(L && support>=(r.c===0?.35:surveyed?.46:.81)*L) {
        if(surveyed)stats.transfers++;
        stats.retired++;
        stats.retiredKm+=L/1000;
        return false;
      }
      if(!r.c)stats.preserved+=L/1000;
      return true;
    });
    if(!tile.roads.length)tiles.delete(k);
    else for(const r of tile.roads)if(r.c<=3 && !(r.fl&(RFLAG_BRIDGE|REGIONAL_UNDERPASS)))local.add(r);
  }
  // At the boundary between the two datasets join only unpaired access
  // points. Keep a common decimetre coordinate on both paths.
  const inserts=new Map();
  for(const arms of nodes.values()) {
    const [r,e]=arms[0],p=r.pts,j=tip(p,e),x=p[j],z=p[j+1],i=e?j-2:j+2;
    const contact=r.ends?.[e];
    if(!usable(floor(x/500),floor(z/500)) || arms.some(([q])=>q.fl&(REGIONAL_UNDERPASS|RFLAG_BRIDGE)))continue;
    if(arms.length>1 && (!contact || arms.some(([q])=>q.c===0)))continue;
    if(contact?.tunnel || contact?.bridge || !contact && (r.c===0 || r.c===3))continue;
    const dx=x-p[i],dz=z-p[i+1],L=hypot(dx,dz);
    let best,score=Infinity;
    local.near(x,z,28,(s,d,t)=>{
      if(d>min(contact?26:9,s.r.w10/20+(contact?14:4)) ||
         s.r.c>2 && s.r.w10<55 || !s.r.c && r.c>0)return;
      const X=s.x+t*s.dx,Z=s.z+t*s.dz;
      const toward=((X-x)*dx+(Z-z)*dz)/(L||1);
      if(toward<-.6*L || !contact && d>7 && toward<-.2*d)return;
      const alignment=contact?abs(s.u*contact.u+s.v*contact.v):1;
      if(alignment<.68 && d>3)return;
      const a=d+1.2*s.r.c+.6*max(-toward,0)+(1-alignment)*22;
      if(a<score)score=a,best={s,t,X:dm(X),Z:dm(Z)};
    });
    if(!best) {stats.unpaired++;continue;}
    let {s,t,X,Z}=best;
    if(t*s.L<1.5)X=s.x,Z=s.z;
    else if((1-t)*s.L<1.5)X=s.X,Z=s.Z;
    const changes=arms.map(([q,end])=>easeEnd(q.pts,end,X,Z));
    if(changes.some(p=>!p))continue;
    if(t*s.L>=1.5 && (1-t)*s.L>=1.5)append(inserts,s.r,{k:s.k,t,X,Z});
    for(let i=0;i<arms.length;i++)arms[i][0].pts=changes[i];
    stats.joins++;
  }
  for(const [r,ins] of inserts) {
    ins.sort((a,b)=>b.k-a.k || b.t-a.t);
    for(const {k,X,Z} of ins)if(r.pts[k]!==X || r.pts[k+1]!==Z)r.pts.splice(k,0,X,Z);
  }
  const pieces=[];
  for(const r of list) {
    const p=r.pts;
    let a,b,road;
    for(let i=2;i<p.length;i+=2) {
      const x=p[i-2],z=p[i-1],dx=p[i]-x,dz=p[i+1]-z;
      const n=ceil(hypot(dx,dz)/280);
      for(let j=0;j<n;j++) {
        const ends=[dm(x+j*dx/n),dm(z+j*dz/n),dm(x+(j+1)*dx/n),dm(z+(j+1)*dz/n)];
        for(const [A,B,C,D] of carriagewayParts(...ends,usable)) {
          const tx=floor((A+C)/1000),tz=floor((B+D)/1000);
          if(!road || tx!==a || tz!==b || road.pts.length>=240 || road.pts.at(-2)!==A || road.pts.at(-1)!==B) {
            a=tx;b=tz;
            road={c:r.c,fl:r.fl,w10:r.w10,pts:[A,B],ref:r.ref};
            pieces.push({road,tx,tz});
          }
          road.pts.push(C,D);
        }
      }
    }
  }
  for(const {road,tx,tz} of pieces) {
    const k=tx+','+tz;
    if(!tiles.has(k))tiles.set(k,{tx,tz,roads:[]});
    tiles.get(k).roads.push(road);
  }
  stats.installed=pieces.length;
  return stats;
}
export {directed};

// The outline of a bridge ends at the abutment. Traffic has already
// climbed by that point. Carry enough approach length along each connected
// ramp to preserve clearance, including all branches of a raised fork.
export function motorwayApproaches(tiles) {
  const network=[],length=new Map(),claims=new Map(),queue=[];
  for(const t of tiles.values())for(const r of t.roads)if(directed(r) && !(r.fl&REGIONAL_UNDERPASS)) {
    network.push(r);
    length.set(r,pathLength(r.pts));
  }
  const ends=motorwayNodes(network);
  function reach(r,e,L) {
    if(L<=.5)return;
    const k=anchor(r.pts,e);
    if(L<=(claims.get(k)||0))return;
    claims.set(k,L);
    queue.push(k);
  }
  let crossings=0;
  for(const r of network)if(r.fl&RFLAG_BRIDGE) {
    const p=r.pts,L=length.get(r);
    for(let i=2,d=0;i<p.length;i+=2) {
      const x=p[i-2],z=p[i-1],X=p[i],Z=p[i+1],u=X-x,v=Z-z,h=hypot(u,v);
      if(!h)continue;
      for(let a=floor((min(x,X)-225)/500);a<=floor((max(x,X)+225)/500);a++)
        for(let b=floor((min(z,Z)-225)/500);b<=floor((max(z,Z)+225)/500);b++) {
          for(const s of tiles.get(a+','+b)?.roads||[]) {
            if(s.fl&(RFLAG_BRIDGE|REGIONAL_UNDERPASS) || s.c>4)continue;
            const q=s.pts;
            for(let j=2;j<q.length;j+=2) {
              const A=q[j-2],B=q[j-1],C=q[j],D=q[j+1];
              if(max(A,C)<min(x,X) || min(A,C)>max(x,X) || max(B,D)<min(z,Z) || min(B,D)>max(z,Z))continue;
              const U=C-A,V=D-B,H=hypot(U,V),det=u*V-v*U,dot=abs(det)/(H*h);
              if(!(dot>.24))continue;
              const t=((A-x)*V-(B-z)*U)/det,f=((A-x)*v-(B-z)*u)/det;
              if(t<0 || t>=1 || f<0 || f>=1)continue;
              const dist=d+h*t;
              if((dist<1 || L-dist<1) && (j===2 && f*H<1 || j+2===q.length && H*(1-f)<1))continue;
              const goal=128+min(45,(s.w10/20+1)/dot);
              reach(r,0,goal-dist);
              reach(r,1,goal-L+dist);
              crossings++;
            }
          }
        }
      d+=h;
    }
  }
  while(queue.length) {
    const k=queue.pop();
    for(const [r,e] of ends.get(k))reach(r,1-e,claims.get(k)-length.get(r));
  }
  let raised=0;
  for(const tile of tiles.values())if(tile.roads.some(directed)) {
    tile.roads=tile.roads.flatMap(r=>{
      if(!length.has(r) || r.fl&RFLAG_BRIDGE)return r;
      const d=[0,1].map(e=>claims.get(anchor(r.pts,e))||0);
      if(!d[0] && !d[1])return r;
      raised++;
      return splitApproach(r,d);
    });
  }
  return {crossings,raised};
}
