// A neighbour's road may cross the tile beyond the colliders used to
// place the grass. Test the actual blade faces in their resting pose.
// Keep a tuft under a bridge, beside a kerb or inside an empty road AABB.
import {Ray,Vector3} from 'three';
import {decodeChunk,RFLAG_BRIDGE,TERRAIN_TILE_SIZE as size} from '../../../src/chunk-format.js';
import {grassTriangles} from './groundcover.mjs';
import {cutPaint,streetChannels} from './road-surface.mjs';

const bin=x=>Math.floor(x/12);
const key=(i,j)=>i*65536+j;

function transformed({item,x,y,z,art}) {
  const theta=-item.yaw*Math.PI/180,c=Math.cos(theta),s=Math.sin(theta);
  const [sz,sx,sy]=item.scale,p=art.pos,vertices=[];
  for(let i=0;i<p.length;i+=3) {
    const dx=p[i]*sx,dz=p[i+2]*sz;
    vertices.push(new Vector3(x+c*dx+s*dz,y+p[i+1]*sy,z-s*dx+c*dz));
  }
  return vertices;
}

export async function clearRoadGrass({tx,tz,cover,owners,neighbours,map,send}) {
  if(!cover.length) return;
  const models=await grassTriangles(),grid=new Map(),bounds=new Map();
  const ox=tx*size,oz=tz*size,culled=new Set();
  let pad=0;
  for(const [id,{pos}] of models) {
    let r=0,min=Infinity,max=-Infinity;
    for(let i=0;i<pos.length;i+=3) {
      r=Math.max(r,Math.hypot(pos[i],pos[i+2]));
      min=Math.min(min,pos[i+1]);max=Math.max(max,pos[i+1]);
    }
    bounds.set(id,{r,min,max});
  }
  for(const item of cover) {
    const b=bounds.get(item.asset);
    if(!b) continue;
    const [n,e,u]=item.location,x=ox+e*.01,y=u*.01,z=oz-n*.01,[sz,sx,sy]=item.scale;
    const r=b.r*Math.max(sx,sz),id=key(bin(x),bin(z));
    pad=Math.max(pad,r);
    let group=grid.get(id);
    if(!group) grid.set(id,group=[]);
    group.push({x,y,z,r,low:y+b.min*sy,high:y+b.max*sy,item,art:models.get(item.asset)});
  }
  if(!grid.size) return;
  function visit(x0,z0,x1,z1,query) {
    if(x1+pad<ox || x0-pad>ox+size || z1+pad<oz || z0-pad>oz+size) return false;
    const right=bin(Math.min(x1+pad,ox+size)),bottom=bin(Math.min(z1+pad,oz+size));
    for(let i=bin(Math.max(x0-pad,ox));i<=right;i++) for(let j=bin(Math.max(z0-pad,oz));j<=bottom;j++) {
      const list=grid.get(key(i,j));
      if(list) for(const p of list) {
        if(p.x+p.r<x0 || p.x-p.r>x1 || p.z+p.r<z0 || p.z-p.r>z1 || culled.has(p.item)) continue;
        if(query(p)) return true;
      }
    }
    return false;
  }
  // Check both edge sets. A narrow kerb can cross a blade without any
  // of its vertices landing on the kerb. A projected hit is not enough.
  const ray=new Ray(),hit=new Vector3(),A=new Vector3(),B=new Vector3(),C=new Vector3();
  function pierces(a,b,u,v,w) {
    ray.origin.copy(a);
    ray.direction.subVectors(b,a).normalize();
    return ray.intersectTriangle(u,v,w,false,hit) && hit.distanceToSquared(a)<=a.distanceToSquared(b);
  }
  function intersects(p) {
    const points=p.points??=transformed(p),idx=p.art.idx;
    for(let i=0;i<idx.length;i+=3) {
      const a=points[idx[i]],b=points[idx[i+1]],c=points[idx[i+2]];
      if(pierces(a,b,A,B,C) || pierces(b,c,A,B,C) || pierces(c,a,A,B,C) ||
         pierces(A,B,a,b,c) || pierces(B,C,a,b,c) || pierces(C,A,a,b,c)) return true;
    }
    return false;
  }
  function sweep({road,local}) {
    if(!road?.idx?.length) return;
    // A projected road can be lowered 25 mm by the paint decode.
    // Reuse the final local vertices whenever possible. Apply the same
    // conversion to an adjacent live owner without touching its collider.
    if(!local && road.detail && road.col) {
      const source=cutPaint(road),pos=source.pos.slice();
      streetChannels(source,true,pos);
      road={pos,idx:source.idx};
    }
    const {pos,idx}=road;
    const origin=local?new Vector3(ox,0,oz):null;
    let low,high;
    const check=p=>{
      if(p.low<=high && p.high>=low && intersects(p)) culled.add(p.item);
    };
    for(let i=0;i<idx.length;i+=3) {
      A.fromArray(pos,idx[i]*3);B.fromArray(pos,idx[i+1]*3);C.fromArray(pos,idx[i+2]*3);
      if(origin) {A.add(origin);B.add(origin);C.add(origin);}
      low=Math.min(A.y,B.y,C.y);high=Math.max(A.y,B.y,C.y);
      visit(Math.min(A.x,B.x,C.x),Math.min(A.z,B.z,C.z),Math.max(A.x,B.x,C.x),Math.max(A.z,B.z,C.z),check);
    }
  }
  // The panorama already holds every visible owner. In a single live
  // tile, use the original 12 neighbours from roadInputs and only ask
  // the game worker for an absent near mesh when a road can reach grass.
  function crosses({pts,w,c,flags}) {
    const r=w*.5+(c<=4 && !(flags&RFLAG_BRIDGE)?14:7);
    for(let i=2;i<pts.length;i+=2) {
      const a=pts[i-2],b=pts[i-1],x=pts[i],z=pts[i+1],dx=x-a,dz=z-b;
      if(visit(Math.min(a,x)-r,Math.min(b,z)-r,Math.max(a,x)+r,Math.max(b,z)+r,p=>{
        const u=p.x-a,v=p.z-b,t=Math.min(1,Math.max(0,(u*dx+v*dz)/(dx*dx+dz*dz||1)));
        return (u-t*dx)**2+(v-t*dz)**2<=(p.r+r)**2;
      })) return true;
    }
    return false;
  }
  const seen=new Set(),ready=new Map();
  for(const page of owners) {
    if(neighbours && page.lod==='mid') continue;
    const id=key(page.tx,page.tz);
    if(neighbours && !page.local && (Math.floor(page.tx/2)!==tx || Math.floor(page.tz/2)!==tz)) {
      ready.set(id,page);
      continue;
    }
    if(seen.has(id)) continue;
    seen.add(id);
    sweep(page);
  }
  for(const bytes of neighbours??[]) {
    const {tx:x,tz:z,roads}=decodeChunk(bytes,true),id=key(x,z);
    if(seen.has(id)) continue;
    seen.add(id);
    if(roads.some(crosses)) sweep(ready.get(id)??await send({id:1,...await map.cell(x,z,'near')},'built'));
  }
  if(culled.size) {
    let count=0;
    for(const p of cover) if(!culled.has(p)) cover[count++]=p;
    cover.length=count;
  }
}
