// Local PC bake only. Original Korea street modules decide where objects
// belong. Their 500 m owners stay intact, even across a 1 km tile edge.
import * as THREE from 'three';
import { decodeTerrainOverview } from '../../../src/chunk-format.js';
import { hash,isBldg,pip,run } from '../../../src/street-props.js';
import { make as makePort } from '../../../public/props/ports.js';
import { make as makeHarbour } from '../../../public/props/jeju-harbour.js';
import { make as makeWalls } from '../../../public/props/jeju-walls.js';
import { make as makePromenades } from '../../../public/props/promenades.js';
import { make as makeShore,SLIPS } from '../../../public/props/sea-walls.js';
import { make as makeBeach,BEACHES,ROCK } from '../../../public/props/beaches.js';
import { make as makeBridge,SEA_BRIDGES } from '../../../public/props/sea-bridges.js';
import { JEJU_HARBOUR } from '../../../public/props/jeju-harbour-data.js';
import { BEACH_KEEP } from '../../../public/props/beach-keep.js';
import { PORTS } from '../../../public/harbours/ports.js';
import { manifest,northernTile,validTile } from './terrain.mjs';
import { readFileSync } from './build-inputs.mjs';
import { sitePlacement,siteRoads,siteStreams,solidSite } from './site-geometry.mjs';

const {BoxGeometry,CylinderGeometry}=THREE;
const read=path=>readFileSync(new URL('../../../public/'+path,import.meta.url));
const json=name=>JSON.parse(read('props/'+name+'.json'));
const deps={run,hash,pip,isBldg};
const portData=json('ports'),port=makePort(deps),quays=port.quaysOf(portData);
const portSamples=port.samplesOf(quays),walk=makePromenades(deps);
const lines=walk.linesOf(json('promenades'),JSON.parse(read('traffic-ext/bike-paths.json')),
  json('seafronts'),json('hill-walks'),json('river-walks'));
const seafront=({kind})=>kind==='beach' || kind==='sea';
const pathSamples=walk.samplesOf(lines.filter(seafront));
const towns=makeWalls(deps).zonesOf(manifest.origin);
const blockedQuays=[...portData.quays.map(q=>q.p.slice(0,4)),
  ...Object.values(PORTS).map(({at:[x,z],ship})=>[x,z,x,z,ship?125:34])];
const addresses=new Map(),exclusions=new Map(),beaches=new Map(),bridges=new Map();
const QUAY=1,HARBOUR=2,TOWN=4,PATH=8,SAND=16,BRIDGE=32;
const id=(x,z)=>x*4096+z;
const tile=(x,z)=>id(Math.floor(x/1000),Math.floor(z/1000));
function mark(x,z,flag,data,entry) {
  const at=tile(x,z);
  addresses.set(at,(addresses.get(at)||0)|flag);
  if (data) {
    if (!data.has(at)) data.set(at,[]);
    data.get(at).push(entry);
  }
}
function bounds(left,top,right,bottom,flag) {
  for (let i=Math.floor(left/1000);i<=Math.floor(right/1000);i++)
    for (let j=Math.floor(top/1000);j<=Math.floor(bottom/1000);j++) mark(i*1000,j*1000,flag);
}
for (const {ox,oz,ux,uz,nx,nz,len,yard} of quays) {
  const x=ox+ux*len,z=oz+uz*len;
  const a=ox-nx*yard,b=oz-nz*yard,c=x-nx*yard,d=z-nz*yard;
  bounds(Math.min(ox,x,a,c)-10,Math.min(oz,z,b,d)-10,Math.max(ox,x,a,c)+10,Math.max(oz,z,b,d)+10,QUAY);
}
for (const [x,z] of [...JEJU_HARBOUR.berths,...JEJU_HARBOUR.terms]) mark(x,z,HARBOUR);
for (const {x,z,r} of towns) bounds(x-r,z-r,x+r,z+r,TOWN);
for (const site of BEACHES) mark(...site[1],SAND,beaches,{site,probes:beachProbes(site)});
for (const route of SEA_BRIDGES) {
  const bridge=makeBridge(deps).build(route,manifest.origin);
  mark(...bridge.c,BRIDGE,bridges,{route,centre:bridge.c});
}

// The original sea-wall exclusion also follows river and hill paths near
// the coast. Index segments, keeping the 4 m samples local to a wet chunk.
function avoid(point,end) {
  const [x,z]=point,[u,v]=end??point;
  for (let i=Math.floor((Math.min(x,u)-30)/500);i<=Math.floor((Math.max(x,u)+30)/500);i++)
    for (let j=Math.floor((Math.min(z,v)-30)/500);j<=Math.floor((Math.max(z,v)+30)/500);j++) {
      const k=id(i,j);
      if (!exclusions.has(k)) exclusions.set(k,{points:[],segments:[]});
      const cell=exclusions.get(k);
      if (end) cell.segments.push([point,end]);
      else cell.points.push(point);
    }
}
for (const point of [...BEACH_KEEP,...SLIPS]) avoid(point);
for (const line of lines) for (let k=1;k<line.P.length;k++) {
  const a=line.P[k-1],b=line.P[k],[x,z]=a,[u,v]=b;
  if (seafront(line)) bounds(Math.min(x,u)-12,Math.min(z,v)-12,Math.max(x,u)+12,Math.max(z,v)+12,PATH);
  avoid(a,b);
}
function shoreExclusions(tx,tz) {
  const cell=exclusions.get(id(tx,tz));
  if (!cell) return [];
  const out=cell.points.slice();
  for (const [[x,z],[u,v]] of cell.segments) {
    const n=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)/4));
    for (let i=0;i<=n;i++) out.push([x+(u-x)*i/n,z+(v-z)*i/n]);
  }
  return out;
}

// A coarse, shared 2 km cover lookup bounds the procedural sea-wall pass.
// It never calls the per-tile DEM loader. Authored anchors take priority,
// including small islands and inland Jeju streets absent at this scale.
const overview=(()=>{
  const bytes=read('data/korea-overview.bin');
  const {cover,nx,nz,x0,z0,cell}=decodeTerrainOverview(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
  return {cover,nx,nz,x0,z0,cell};
})();
function coastal(x,z) {
  const {cover,nx,nz,x0,z0,cell}=overview;
  const u=Math.round((x*1000+500-x0)/cell),v=Math.round((z*1000+500-z0)/cell);
  let sea=false,land=false;
  for (let j=v-2;j<=v+2;j++) for (let i=u-2;i<=u+2;i++) {
    if (i<0 || j<0 || i>=nx || j>=nz || cover[j*nx+i]===3) sea=true;
    else land=true;
    if (sea && land) return true;
  }
  return false;
}
export function hasMaritime(tx,tz) {
  if (!validTile(tx,tz) || northernTile(tx,tz)) return false;
  if (addresses.has(id(tx,tz))) return true;
  for (let j=0;j<2;j++) for (let i=0;i<2;i++) {
    if (!manifest.chunks[(2*tx+i)+','+(2*tz+j)]) return coastal(tx,tz);
  }
  return false;
}
export function hasMaritimeNeighbours(tx,tz) {
  return !!(addresses.get(id(tx,tz))&(QUAY|HARBOUR|TOWN|PATH|SAND)) && hasMaritime(tx,tz);
}

const box=new BoxGeometry(1,1,1),round=new CylinderGeometry(.5,.5,1,10);
function style(key,item) {
  if (key==='jeju-walls' || (key==='sea-walls' && item.y-item.s[1]/2<0)) return 1;
  if (key==='promenades' && (item.rise!=null || (item.s[0]===1.6 && item.s[2]<=.45))) return 6;
  if (key==='bridge-leds') return 9;
  return 0;
}
function finish(key,item) {
  const kd=style(key,item);
  return [kd,kd===9?7:item.lh || item.fh?9:0];
}

// Prefetch one point per touched DEM, including the long edge of the rock
// grid. A clipping box corner alone is not a coast. Only request its cell
// when an actual shore vertex is within two 8-cell blocks plus the source
// search margin. Missing surfaces beyond that still follow normal retries.
function beachProbes([,[x,z],,basalt,sand,land,rocks,box]) {
  const samples=new Map(),corners=new Map(),near=new Set(),reach=2*8*ROCK+12;
  for (const rings of basalt?[sand,rocks,land]:[sand,rocks]) for (const ring of rings)
    for (let j=0;j<ring.length;j+=2) {
      const u=x+ring[j],v=z+ring[j+1],cell=tile(u,v);
      if (rings===land) {
        if ((ring[j]-box[0]<.3 || box[2]-ring[j]<.3) && (ring[j+1]-box[1]<.3 || box[3]-ring[j+1]<.3)) {
          corners.set(cell,[u,v]);
          continue;
        }
        for (const a of [u-reach,u+reach]) for (const b of [v-reach,v+reach]) near.add(tile(a,b));
      }
      if (!samples.has(cell)) samples.set(cell,[u,v]);
    }
  for (const [cell,point] of corners) if (!samples.has(cell) && near.has(cell)) samples.set(cell,point);
  return [...samples.values()];
}

// Most basalt candidates are outside every small rock ring. Reject them
// by the exact ring bounds before invoking the source polygon test.
function boundedPip() {
  const rectangles=new Map();
  return (x,z,ring)=>{
    let box=rectangles.get(ring);
    if (!box) {
      box=[Infinity,Infinity,-Infinity,-Infinity];
      for (let i=0;i<ring.length;i+=2) {
        box[0]=Math.min(box[0],ring[i]);box[1]=Math.min(box[1],ring[i+1]);
        box[2]=Math.max(box[2],ring[i]);box[3]=Math.max(box[3],ring[i+1]);
      }
      rectangles.set(ring,box);
    }
    return x>=box[0] && x<=box[2] && z>=box[1] && z<=box[3] && pip(x,z,ring);
  };
}

// The game builds an entire beach in one coordinate system. Keep ownership
// with its centre so the adaptive rock grid never restarts at a tile edge.
function beachParts(site,ox,oz,heightAt,roads) {
  const [name,[cx,cz]]=site;
  const source=makeBeach({THREE,pip:boundedPip()}),scene=new THREE.Group();
  // The worker already flattened the road lists. Supply them just once to
  // the original 25 m kerb index when it visits the centre chunk.
  const streamer={hasTerrainAt:()=>true,roadsOfChunk:(i,j)=>
    i===Math.floor(cx/500) && j===Math.floor(cz/500)?roads:[]};
  // lit lets the browser delegate the dry sand to its local ground
  // renderer. The PC uses the original beach mesh fallback for the same
  // rings and kerbs. Keep the basalt profile and the source row intact.
  const meshSite=site[8]?.lit?site.slice():site;
  if (meshSite!==site) meshSite[8]={...site[8],lit:false};
  const beach=source.create({scene,heightAt,streamer},meshSite);
  try {
    do {beach.update(2,{x:cx,z:cz});} while(beach.busy);
    if (!beach.ground.visible) return [];
    const {material,geometry}=beach.ground;
    const {position,normal,aAt}=geometry.attributes;
    // Read the source's selected sand tone. No shader source leaves the bake.
    const shader={uniforms:{},vertexShader:'',fragmentShader:''};
    material.onBeforeCompile(shader);
    const sand=shader.uniforms.uSand.value.toArray();
    const counts=[0,0],parts=[];
    for (let j=0;j<position.count;j++) counts[aAt.getZ(j)]++;
    for (let kind=0;kind<2;kind++) {
      const n=counts[kind];
      if (!n) continue;
      const part=siteStreams(n,n/3);
      let at=0;
      for (let j=0;j<position.count;j++) {
        if (aAt.getZ(j)!==kind) continue;
        part.pos[at*3]=cx-ox+position.getX(j);
        part.pos[at*3+1]=position.getY(j);
        part.pos[at*3+2]=cz-oz+position.getZ(j);
        part.norm.set(normal.array.subarray(j*3,j*3+3),at*3);
        // For basalt use the source shader's dry mid-tone. The coast and
        // inland distances remain available to the native wetness pass.
        part.col.set(kind?[.0735,.068,.063]:sand,at*3);
        part.uv[at*2]=aAt.getX(j);
        part.uv[at*2+1]=aAt.getY(j);
        part.finish[at*2]=7+kind;
        part.idx[at]=at;
        at++;
      }
      parts.push({key:(kind?'basalt-':'sand-')+name,part});
    }
    return parts;
  } finally {beach.dispose();}
}

// Sea walls inspect four vertices per 10 m cell. Share those exact samples
// within this call and skip whole half-kilometres of sea or dry ground.
function shoreGrid(ox,oz,heightAt,coverAt) {
  const kinds=new Int16Array(101*101).fill(-1),heights=new Float64Array(101*101).fill(NaN);
  const index=(x,z)=>x>=ox && x<=ox+1000 && z>=oz && z<=oz+1000 && !(x%10) && !(z%10)
    ? (z-oz)/10*101+(x-ox)/10 : -1;
  function cover(x,z) {
    const i=index(x,z);
    if (i<0) return coverAt(x,z);
    if (kinds[i]<0) kinds[i]=coverAt(x,z);
    return kinds[i];
  }
  function H(x,z) {
    const i=index(x,z);
    if (i<0) return heightAt(x,z);
    if (Number.isNaN(heights[i])) heights[i]=heightAt(x,z);
    return heights[i];
  }
  function mixed(x,z) {
    let wet=false,dry=false;
    for (let j=0;j<=500;j+=10) for (let i=0;i<=500;i+=10) {
      const c=cover(x+i,z+j);
      if (c===3) wet=true;
      else dry=true;
      if (wet && dry) return true;
    }
    return false;
  }
  return {H,cover,mixed};
}

export function maritime({tx,tz,heightAt,coverAt,coll,roads=[]}) {
  if (!hasMaritime(tx,tz)) return [];
  const k=id(tx,tz),flags=addresses.get(k)||0,ox=tx*1000,oz=tz*1000;
  // A request for a missing neighbouring DEM interrupts this entire bake.
  // Keep all mutable placement, occupancy and output state local to a retry.
  const port=makePort(deps),harbour=makeHarbour(deps),walls=makeWalls(deps);
  const shore=makeShore(deps),walk=makePromenades(deps);
  const sea=shoreGrid(ox,oz,heightAt,coverAt),groups=new Map(),result=[];
  // Each of these corners will be visited by either the mixed-cover scan
  // or the wall builder. Resolve the neighbouring surfaces before placing
  // the first post. A long beach can also cross to the north or west.
  for (let j=0;j<2;j++) for (let i=0;i<2;i++) {
    if (!manifest.chunks[(2*tx+i)+','+(2*tz+j)]) sea.cover(ox+(i+1)*500,oz+(j+1)*500);
  }
  for (const {probes} of beaches.get(k)||[]) for (const [x,z] of probes) heightAt(x,z);
  function add(key,items) {
    if (!items.length) return;
    if (!groups.has(key)) groups.set(key,[]);
    const group=groups.get(key);
    for (const row of items) group.push(row);
  }
  const rd=siteRoads(roads);
  for (let j=0;j<2;j++) for (let i=0;i<2;i++) {
    const x=2*tx+i,z=2*tz+j,chunk=x+','+z;
    if (manifest.chunks[chunk]) continue;
    const quay=(flags&QUAY) && portSamples.get(chunk)?.length;
    const hall=(flags&HARBOUR) && harbour.near({tx:x,tz:z});
    const path=(flags&PATH) && pathSamples.get(chunk)?.length;
    const seawall=sea.mixed(x*500,z*500);
    if (!(quay || hall || path || seawall || (flags&TOWN))) continue;
    const ctx={tx:x,tz:z,bAt:sitePlacement(x,z,coll),rd,roads,H:sea.H,cover:sea.cover};
    if (quay) add('ports',port.place({...ctx,samples:portSamples}));
    if (hall) {
      const {boxes,round}=harbour.harbour(ctx);
      add('jeju-harbour',boxes);
      add('jeju-harbour-round',round);
    }
    if (flags&TOWN) add('jeju-walls',walls.place({...ctx,zones:towns}));
    if (path) add('promenades',walk.place({...ctx,samples:pathSamples}));
    if (seawall) add('sea-walls',shore.place({...ctx,quays:blockedQuays,avoid:shoreExclusions(x,z)}));
  }
  for (const {route,centre} of bridges.get(k)||[]) {
    const model=makeBridge(deps).build(route,manifest.origin,Math.max(0,heightAt(...centre)));
    add('sea-bridges',model.parts);
    // The source uses one blue material for both the vertical LEDs and
    // cable strips, independently of the steel instance colours.
    add('bridge-leds',model.cable.map(row=>({...row,col:[.42,.58,1]})));
    add('bridge-leds',model.deck);
  }
  for (const [key,items] of groups)
    result.push(solidSite(key,items,key==='jeju-harbour-round'?round:box,ox,oz,finish));
  for (const {site} of beaches.get(k)||[]) result.push(...beachParts(site,ox,oz,heightAt,roads));
  return result;
}
