// Static scenery from public/props-ext/power-lines.js. The source owns
// every tower, lattice, ground anchor, cross-arm and curve. No changes to
// the game's colliders, clock, camera or streaming state are needed.
import * as THREE from 'three';
import {TERRAIN_TILE_SIZE as size} from '../../../src/chunk-format.js';
import {roadModel,TOWER} from '../../../public/app-ext/road-models.js';
import {reach} from '../../../public/app-ext/prop-levels.js';
import {lay,cuts,strands,weight,frame as outline,FINE,SEEN,MOST,MOVE,TRIANGLES} from '../../../public/props-ext/power-lines.js';
import {siteStreams} from './site-geometry.mjs';
import {powerGrid,powerInterval} from './power-grid.mjs';

const steel=30,wire=29,frame=4;
const lineColor=new THREE.Color(0x575b60).toArray();
const meshes=[];
const segments=cuts(0),wires=strands(0).length;
const coarseBars=outline(false).length,fineBars=outline(true).length;

export function hasPowerSites(tx,tz) {
  const {towers,spans}=powerGrid(tx,tz);
  return !!(towers.size || spans.length);
}

function run(placement) {
  let result;
  do { result=placement.next(); } while(!result.done);
  return result.value;
}

// Pose is the exact instance transform from stand(). Select a source
// lattice level with the same 60 m approach allowance used by weight().
function lattice(list,px,pz,ox,oz) {
  let vertices=0,triangles=0;
  const rows=[];
  for(const [x,y,z,s,yaw,,extra] of list) {
    const d=extra?SEEN:Math.hypot(px-x,pz-z),dist=Math.max(0,d-MOVE/2),r=reach(TOWER.H*s*1.06);
    const level=dist<r.hi?0:dist<r.far?1:2;
    const mesh=meshes[level]??=roadModel(THREE,'tower',level);
    if(mesh.index.count!==3*weight(d,s*TOWER.H)) throw Error('Tower mesh budget changed');
    rows.push({mesh,x:x-ox,y,z:z-oz,s,c:Math.cos(yaw),q:Math.sin(yaw),level});
    vertices+=mesh.attributes.position.count;
    triangles+=mesh.index.count/3;
  }
  if(triangles>TRIANGLES) throw Error('Tower mesh budget exceeded');
  const part=siteStreams(vertices,triangles);
  let v=0,t=0;
  for(const {mesh,x,y,z,s,c,q,level} of rows) {
    const {position,normal,color}=mesh.attributes;
    for(const index of mesh.index.array) part.idx[t++]=v+index;
    for(let i=0;i<position.count;i++,v++) {
      const a=position.getX(i),b=position.getZ(i),u=normal.getX(i),w=normal.getZ(i);
      part.pos[v*3]=x+(a*c+b*q)*s;part.pos[v*3+1]=y+position.getY(i)*s;
      part.pos[v*3+2]=z+(b*c-a*q)*s;
      part.norm[v*3]=u*c+w*q;part.norm[v*3+1]=normal.getY(i);part.norm[v*3+2]=w*c-u*q;
      part.col[v*3]=color.getX(i);part.col[v*3+1]=color.getY(i);part.col[v*3+2]=color.getZ(i);
      part.finish[v*2]=steel;part.finish[v*2+1]=level;
    }
  }
  return {key:'power-towers',part};
}

// Static tiles remain visible while the player approaches their far edge.
// Preserve the near selection exactly. Replace a whole remaining frame
// with the source's cheapest solid model when both budgets permit it.
function stands(towers,px,pz,ground,paths) {
  const bars=[];
  const solid=run(lay(towers,[],px,pz,ground,(...p)=>bars.push(p)));
  const near=new Set(solid.map(p=>p[5]));
  let left=TRIANGLES;
  for(const [x,,z,s] of solid) left-=weight(Math.hypot(px-x,pz-z),s*TOWER.H);
  const rest=[];
  for(const [id,t] of towers) if(!near.has(id))
    rest.push({id,t,d:Math.hypot(px-t[0],pz-t[1])});
  let first=0;
  for(const {id,t,d} of rest.sort((a,b)=>a.d-b.d)) {
    const count=d<FINE?fineBars:coarseBars,cost=weight(SEEN,t[2]);
    if(solid.length<MOST && left>=cost) {
      const [pose]=run(lay(new Map([[id,t]]),[],t[0],t[1],ground,()=>{}));
      solid.push([...pose,true]);
      left-=cost;
    } else {
      for(let i=first;i<first+count;i++)
        paths.push({points:[bars[i].slice(0,3),bars[i].slice(3)],times:[0,1],pair:frame});
    }
    first+=count;
  }
  if(first!==bars.length) throw Error('Incomplete lattice frames');
  return solid;
}

// Bake all eight strand paths from the original near rule. At run time
// the material fades pairs by distance. Using the same subdivisions at
// either end makes an outgoing wire meet its neighbour on the same curve.
function connect({a,b,A,B},tx,tz,heightAt,paths) {
  const raw=[];
  const mx=(A[0]+B[0])/2,mz=(A[1]+B[1])/2;
  run(lay(new Map([[a,A],[b,B]]),[[a,b]],mx,mz,heightAt,(...p)=>raw.push(p)));
  // lay emits any distant lattice frames first. Their only owner is the
  // tile at the base, so retain just the final source strand segments.
  const first=raw.length-segments*wires;
  if(first<0) throw Error('Incomplete overhead span');
  for(let i=0;i<wires;i++) {
    const k=first+i*segments,points=[raw[k].slice(0,3)];
    for(let j=0;j<segments;j++) points.push(raw[k+j].slice(3));
    const interval=powerInterval(tx,tz,points[0],points[segments]);
    if(!interval) continue;
    const [lo,hi]=interval;
    const times=[lo];
    for(let j=1;j<segments;j++)
      if(j/segments>lo+1e-10 && j/segments<hi-1e-10) times.push(j/segments);
    times.push(hi);
    paths.push({points,times,pair:i>>1});
  }
}

// The two sides start +/-2 cm above the centreline. In UE the dedicated
// material turns each ribbon towards the viewer, using the normal channel
// as its tangent and UV0.x as its side. Shared endpoints keep the same
// tangent even when the segment was split between separate region files.
function ribbons(paths,ox,oz) {
  const n=paths.reduce((count,p)=>count+p.times.length,0);
  const part=siteStreams(n*2,(n-paths.length)*2);
  let v=0,t=0;
  for(const {points,times,pair} of paths) {
    const m=points.length-1;
    for(let j=0;j<times.length;j++) {
      const u=times[j],f=u*m,i=Math.min(m-1,Math.floor(f)),r=f-i;
      const a=points[i],b=points[i+1];
      const x=a[0]+r*(b[0]-a[0])-ox,y=a[1]+r*(b[1]-a[1]),z=a[2]+r*(b[2]-a[2])-oz;
      const dx=b[0]-a[0],dz=b[2]-a[2];
      // First differences of the original parabolic span change linearly.
      const slope=b[1]-a[1];
      const change=m===1?0:i?slope-a[1]+points[i-1][1]:points[2][1]-b[1]-slope;
      const dy=slope+(r-.5)*change,inv=1/Math.hypot(dx,dy,dz);
      if(!Number.isFinite(inv)) throw Error('Degenerate power line');
      for(const side of [-1,1]) {
        part.pos[v*3]=x;part.pos[v*3+1]=y+.02*side;part.pos[v*3+2]=z;
        part.norm[v*3]=dx*inv;part.norm[v*3+1]=dy*inv;part.norm[v*3+2]=dz*inv;
        part.col.set(lineColor,v*3);
        part.uv[v*2]=side;part.uv[v*2+1]=u;
        part.finish[v*2]=wire;part.finish[v*2+1]=pair;
        v++;
      }
      if(!j) continue;
      part.idx[t++]=v-4;part.idx[t++]=v-3;part.idx[t++]=v-2;
      part.idx[t++]=v-2;part.idx[t++]=v-3;part.idx[t++]=v-1;
    }
  }
  return {key:'power-wires',part};
}

export function powerSites({tx,tz,heightAt,focus}) {
  const {towers,spans}=powerGrid(tx,tz);
  if(!towers.size && !spans.length) return [];
  const ox=tx*size,oz=tz*size,paths=[],out=[];
  const local=focus && focus.x>=ox && focus.x<ox+size && focus.z>=oz && focus.z<oz+size;
  const px=local?focus.x:ox+size/2,pz=local?focus.z:oz+size/2;
  const heights=new Map();
  function ground(x,z) {
    const k=x+','+z;
    if(!heights.has(k)) heights.set(k,heightAt(x,z));
    return heights.get(k);
  }
  const solid=stands(towers,px,pz,ground,paths);
  for(const span of spans) connect(span,tx,tz,ground,paths);
  if(solid.length) out.push(lattice(solid,px,pz,ox,oz));
  if(paths.length) out.push(ribbons(paths,ox,oz));
  return out;
}
