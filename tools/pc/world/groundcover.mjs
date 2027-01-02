// Estimates for decoration only. Keep the game's terrain, roads, walking
// surfaces and exclusions authoritative. The worker emits transforms, never
// a separate collider, simulation object or camera-sized bed of triangles.
import { TERRAIN_TILE_SIZE as size } from '../../../src/chunk-format.js';
import { SEOUL_ORIGIN } from '../../../src/districts.js';
import { circleIndex } from '../../../src/props/sidewalk-props-placement.js';
import * as street from '../../../src/street-props.js';
import { PORTS } from '../../../public/harbours/ports.js';
import { make,C0,STEP } from '../../../public/props/hill-cover.js';
import { readFileSync } from './build-inputs.mjs';
import { turfMask } from './turf.mjs';

export const groundcoverLimit=4096;
const hill='nature/hill-grass',lawn='nature/lawn';
const {lat,lon,kx,kz}=SEOUL_ORIGIN;
const clear=JSON.parse(readFileSync(new URL('../../../public/data/landmark-tree-clear.json',import.meta.url)))
  .circles.map(([a,b,r])=>[(b-lon)*kx,(lat-a)*kz,r]);
export {clear as treeClear};
const quays=Object.values(PORTS).map(p=>[...p.at,p.ship?110:34]);
const rim=[[1,0],[-1,0],[0,1],[0,-1],[.707,.707],[-.707,.707],[.707,-.707],[-.707,-.707]];

// Stable spatial sample, without a bias towards the first chunk or the
// north edge of a full tile. No use of the gameplay random stream.
function shuffle(list,tx,tz) {
  let seed=Math.imul(tx,73856093)^Math.imul(tz,19349663);
  for(let i=list.length-1;i>0;i--) {
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    const j=Math.floor(seed/4294967296*(i+1)),v=list[i];
    list[i]=list[j];list[j]=v;
  }
}

export function groundcover(options) {
  return tileGround(options,false).cover;
}

export function tileGround(options,extended=true) {
  const {tx,tz,manifest,coll,roads,heightAt:H,coverAt,blocked,avoid=[]}=options;
  const ox=tx*size,oz=tz*size;
  const near=quays.filter(([x,z,r])=>x>=ox-r && x<ox+size+r && z>=oz-r && z<oz+size+r);
  const cover=near.length?(x,z)=>near.some(([a,b,r])=>(a-x)**2+(b-z)**2<r*r)?3:coverAt(x,z):coverAt;
  const campuses=(manifest.zones||[]).map(z=>z.poly).filter(p=>p?.length>=6);
  const occupied=circleIndex(avoid);
  const buildings=[];
  for(const list of coll.byChunk.values()) for(const b of list)
    if(!b.bx && !b.tank && !b.ledge) buildings.push(...coll.quads(b));
  const bAt=street.gridIndex(buildings,b=>[b.x0-.4,b.z0-.4,b.x1+.4,b.z1+.4]);
  // Include pedestrian ways as well as the carriageway. The widest tuft
  // reaches 1.06 m from its pivot. Also test the actual packed triangles
  // for kerbs, widened sidewalks and overhanging sections at junctions.
  const rd=street.run(street.roadIndex(roads,9,undefined,extended?2:1.2));
  function free(x,z,r) {
    if(x<ox+r || x>=ox+size-r || z<oz+r || z>=oz+size-r || occupied.hits(x,z,r) ||
       rd(x,z,r,9) || coll.kindAt(x,z) || coll.onTrack(x,z,r) || blocked(x,z,r)) return false;
    for(const [u,v] of rim) {
      const a=x+u*r,b=z+v*r;
      if(cover(a,b)===3 || coll.kindAt(a,b)) return false;
    }
    return true;
  }
  const source=make(street),tufts=[],out=[];
  for(let i=ox/C0;i<(ox+size)/C0;i++) for(let j=oz/C0;j<(oz+size)/C0;j++) {
    const seoul=!!manifest.chunks?.[i+','+j];
    for(const p of source.place({tx:i,tz:j,H,cover,seoul,campuses,clear,bAt,rd}))
      if(p.t===2) tufts.push(p);
  }
  const turf=extended?turfMask({...options,coverAt:cover},{tufts,rd,occupied}):undefined;
  shuffle(tufts,tx,tz);
  const at=(x,y,z)=>[(oz-z)*100,(x-ox)*100,y*100];
  // A single rigid instance cannot follow a DEM crease blade by blade.
  // Cover the root envelope with its downhill corners, including the
  // opposite side of a ridge missed by the forward slope estimate.
  const foot=(x,z,r)=>Math.min(H(x-r,z-r),H(x-r,z+r),H(x+r,z-r),H(x+r,z+r));
  function hills(limit) {
    while(tufts.length && out.length<limit) {
      const {x,y,z,s,yaw}=tufts.pop();
      if(!free(x,z,s[0]) || foot(x,z,.34*s[0])<y-.16*s[1]) continue;
      out.push({asset:hill,location:at(x,y,z),scale:[s[2],s[0],s[1]],yaw:-yaw*180/Math.PI});
    }
  }
  hills(groundcoverLimit*3/4);

  // The live meadow has 576 half-metre cells around the camera. In a
  // static HISM take one seeded cell per hill-cover step, with its original
  // quarter-metre centre, land codes and slope test. No four-million-cell
  // walk over every square kilometre. Share unused capacity in either direction.
  const cells=[],width=size/STEP;
  for(let i=0;i<width*width;i++) {
    const a=ox+i%width*STEP,b=oz+Math.floor(i/width)*STEP;
    const x=a+Math.floor(street.hash(a+1,b)*STEP*2)*.5+.25;
    const z=b+Math.floor(street.hash(b+2,a)*STEP*2)*.5+.25;
    const land=cover(x,z);
    if(land===2 || land===5) cells.push([x,z]);
  }
  shuffle(cells,tz,tx);
  for(const [x,z] of cells) {
    if(out.length>=groundcoverLimit) break;
    const y=H(x,z),dx=H(x+.5,z)-y,dz=H(x,z+.5)-y;
    if(Math.abs(dx)+Math.abs(dz)>.29 || !free(x,z,.4)) continue;
    // The browser fits each blade to the slope individually. These static
    // tufts only rotate in yaw. Seat all roots below the downhill side.
    const drop=Math.max(0,y-foot(x,z,.265)-.014);
    if(drop>.034) continue;
    out.push({asset:lawn,location:at(x,y-drop,z),scale:[1,1,1],yaw:90*Math.floor(street.hash(x,z)*4)});
  }
  hills(groundcoverLimit);
  return {cover:out,turf};
}

// These two prototypes are made only by the PC builder. Capture the original
// geometries without a renderer, DOM, timers or a streaming game session.
function hillMesh(THREE) {
  const source=make({...street,THREE,createStreetProps:({geometry,material,onDispose})=>{
    const mesh=new THREE.InstancedMesh(geometry,material,1);
    return {mesh,dispose(){onDispose();mesh.dispose();geometry.dispose();material.dispose();}};
  }});
  const art=source.create({scene:new THREE.Scene(),streamer:{}});
  try {
    const geo=art.meshes.find(m=>m.name==='hill-tufts').geometry.clone();
    // A shared model carries the game's four tuft colours across its
    // individual blades instead of allocating four materials per tile.
    const palette=[];
    for(const p of source.place({tx:0,tz:0,H:()=>0,cover:()=>2}))
      if(p.t===2 && !palette.includes(p.col)) palette.push(p.col);
    const color=geo.attributes.color;
    for(let i=0;i<color.count;i++) {
      const tint=palette[Math.floor(i/5)%palette.length];
      color.setXYZ(i,color.getX(i)*tint[0],color.getY(i)*tint[1],color.getZ(i)*tint[2]);
    }
    return geo;
  } finally { art.dispose(); }
}

function lawnMesh(THREE,createMeadow) {
  const scene=new THREE.Scene(),camera={position:{x:0,y:1,z:0}};
  const art=createMeadow(THREE,camera,{scene,coverAt:(x,z)=>x===.25&&z===.25?2:0,
    heightAt:()=>0,coll:{kindAt:()=>0}});
  try {
    art.update(true);
    const src=scene.getObjectByName('lawn-blades').geometry,n=src.drawRange.count;
    const geo=new THREE.BufferGeometry();
    for(const [key,attr] of Object.entries(src.attributes))
      geo.setAttribute(key,new THREE.BufferAttribute(attr.array.slice(0,n*attr.itemSize),attr.itemSize));
    geo.setIndex(Array.from({length:n},(_,i)=>i));
    return geo.translate(-.25,0,-.25);
  } finally { art.dispose(); }
}

// Read the same blade faces the PC renderer receives. Reuse them across
// tile jobs, with no material, mesh or scene held by the worker.
let triangles;
export async function grassTriangles() {
  if(triangles) return triangles;
  const THREE=await import('three');
  const {createMeadow}=await import('../../../public/app-ext/meadow.js');
  const result=new Map();
  for(const id of [hill,lawn]) {
    const geo=id===hill?hillMesh(THREE):lawnMesh(THREE,createMeadow);
    result.set(id,{pos:geo.attributes.position.array,idx:geo.index.array});
    geo.dispose();
  }
  return triangles=result;
}

export async function groundcoverGroups(parts) {
  const THREE=await import('three');
  const {createMeadow}=await import('../../../public/app-ext/meadow.js');
  const {Document,NodeIO}=await import('@gltf-transform/core');
  const {createHash}=await import('node:crypto');
  const groups=[];
  for(const id of [hill,lawn]) {
    const geo=id===hill?hillMesh(THREE):lawnMesh(THREE,createMeadow);
    const {position,normal,color}=geo.attributes,uv=[],tags=[];
    for(let i=0;i<position.count;i++) {
      const tip=id===lawn?+(color.getY(i)>=.15):Math.max(0,position.getY(i));
      uv.push(tip,1);
      tags.push(1,tip*tip);
    }
    const doc=new Document(),buffer=doc.createBuffer(),scene=doc.createScene(id);
    doc.getRoot().setDefaultScene(scene);
    const attr=(kind,array)=>doc.createAccessor().setBuffer(buffer).setType(kind).setArray(array);
    const prim=doc.createPrimitive().setAttribute('POSITION',attr('VEC3',position.array))
      .setAttribute('NORMAL',attr('VEC3',normal.array)).setAttribute('COLOR_0',attr('VEC3',color.array))
      .setAttribute('TEXCOORD_0',attr('VEC2',Float32Array.from(uv)))
      .setAttribute('TEXCOORD_1',attr('VEC2',Float32Array.from(tags)))
      .setIndices(attr('SCALAR',geo.index.array))
      .setMaterial(doc.createMaterial('det').setDoubleSided(true).setMetallicFactor(0).setRoughnessFactor(.94));
    scene.addChild(doc.createNode(id).setMesh(doc.createMesh(id).addPrimitive(prim)));
    const bytes=Buffer.from(await new NodeIO().writeBinary(doc));
    geo.dispose();
    const entry={sha256:createHash('sha256').update(bytes).digest('hex'),license:'AGPL-3.0-or-later',
      credit:'KO-OP (yj-yu/koreaworld-rpg), hill-cover and meadow'};
    const variant=await parts(id,'base',entry,'map',bytes);
    groups.push({id,category:'prop',variants:[variant]});
  }
  return groups;
}
