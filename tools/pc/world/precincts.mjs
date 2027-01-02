// Render-only view of the original regional scenery. Its builders own the
// footprints, lighting masks, dates and exclusions. No solids are installed.
import * as THREE from 'three';
import { SEOUL_ORIGIN } from '../../../src/districts.js';
import { CS, gridIndex, hash, isBldg, mergeParts, pip, roadIndex, run } from '../../../src/street-props.js';
import { TERRAIN_TILE_SIZE as size } from '../../../src/chunk-format.js';
import { SITES } from '../../../public/props/gyeongju-sites.js';
import { TUMULI, PAVILIONS } from '../../../public/props/heritage-data.js';
import { make as heritage } from '../../../public/props/heritage-sites.js';
import { moundGeometry } from '../../../public/props/tumuli-look.js';
import { ROYAL_TOMBS } from '../../../public/props/royal-tombs-data.js';
import { make as royal } from '../../../public/props/royal-tombs.js';
import { PALACE_LANTERNS, PALACE_WALLS } from '../../../public/props/palace-lanterns-data.js';
import { make as palace } from '../../../public/props/palace-night.js';
import { make as fortress, PIECE } from '../../../public/props/jinju-fortress.js';
import { MOUNTAIN_SITES } from '../../../public/props/mountain-sites-data.js';
import { make as mountain, anchors } from '../../../public/props/mountain-sites.js';

// Only static source anchors live beyond a request. Keep each artist's
// original 500 m ownership rule, including a crossing's centre or first
// point when the far end belongs to a different terrain tile.
const tiles=new Map(),lib={THREE,hash,pip,isBldg,mergeParts};
function register(key,points,job) {
  const owners=new Map();
  for (const [x,z] of points) {
    const tile=Math.floor(x/size)+','+Math.floor(z/size);
    const i=Math.floor(x/CS),j=Math.floor(z/CS);
    if (!owners.has(tile)) owners.set(tile,new Map());
    owners.get(tile).set(i+','+j,[i,j]);
  }
  for (const [tile,cells] of owners) {
    if (!tiles.has(tile)) tiles.set(tile,[]);
    tiles.get(tile).push({key,cells:[...cells.values()],...job});
  }
}
const middle=([a,b,c,d])=>[(a+c)/2,(b+d)/2];
for (const site of SITES) register('gyeongju-'+site.id,[site.o],{site});
register('tumuli',TUMULI,{collisions:true,draw:o=>[['mound',heritage(lib).tumuli(o)]]});
for (const row of PAVILIONS) {
  const centre=[0,0],ring=row[1];
  ring.forEach((v,i)=>{centre[i%2]+=v;});
  register(row[0],[centre.map(v=>v/(ring.length/2))],{draw:o=>[['box',heritage(lib).pavilion({...o,P:[row]})]]});
}
for (const row of PALACE_LANTERNS) register(row[0]+'-lanterns',row[1],{
  collisions:true,draw:o=>[['box',heritage(lib).lanterns({...o,P:[row]})]],
});
for (const row of PALACE_WALLS) register(row[0]+'-screens',row[1].map(middle),{
  draw:o=>[['box',palace(lib).place({...o,W:[row]})]],
});
for (const row of ROYAL_TOMBS) {
  const [id,mound,,walls,gate,grove]=row,points=[mound,gate];
  for (const w of walls) for (let i=0;i+3<w.length;i+=2) points.push(middle(w.slice(i,i+4)));
  for (let i=0;i<grove.length;i+=3) points.push([grove[i],grove[i+1]]);
  register(id,points,{collisions:true,draw(o) {
    const {boxes,domes}=royal(lib).tomb({...o,T:[row]});
    return [['box',boxes],['dome',domes]];
  }});
}
for (const fort of fortress(lib).fortsOf(SEOUL_ORIGIN)) {
  const points=[...fort.gates,...fort.pavs].map(p=>[p.x,p.z]);
  for (const e of fort.edges) {
    const n=Math.ceil(e.l/PIECE);
    for (let i=0;i<n;i++) {
      const d=(i+.5)*(e.l/n);
      points.push([e.ax+e.ux*d,e.az+e.uz*d]);
    }
  }
  register(fort.id,points,{collisions:true,draw:o=>[['box',fortress(lib).place({...o,forts:[fort]})]]});
}
for (const row of MOUNTAIN_SITES) register(row[0],anchors(row),{collisions:true,draw(o) {
  const {boxes,rocks,roofs}=mountain(lib).mountain({...o,X:[row]});
  return [['box',boxes],['rock',rocks],['roof',roofs]];
}});

export const hasPrecincts=(tx,tz)=>tiles.has(tx+','+tz);

function part(vertices,indices) {
  return {pos:new Float32Array(vertices*3),norm:new Float32Array(vertices*3),col:new Float32Array(vertices*3),
    uv:new Float32Array(vertices*2),idx:new Uint32Array(indices),finish:new Float32Array(vertices*2)};
}

function authored(site,H,date,ox,oz) {
  const {list}=site.build(H,date);
  const vertices=list.reduce((sum,b)=>sum+b.count,0),out=part(vertices,vertices);
  // Resolve the site origin in double precision. Adding and then rounding
  // a 200 km world offset first would erase centimetres of thin trim.
  const dx=site.o[0]-ox,dz=site.o[1]-oz;
  let k=0;
  for (const b of list) {
    const a=b.arrays(),p=a.position[0];
    out.norm.set(a.normal[0],k*3);
    out.col.set(a.color[0],k*3);
    out.uv.set(a.uv[0],k*2);
    for (let i=0;i<b.count;i++,k++) {
      out.pos[k*3]=p[i*3]+dx;
      out.pos[k*3+1]=p[i*3+1];
      out.pos[k*3+2]=p[i*3+2]+dz;
      out.idx[k]=k;
      out.finish[k*2]=a.kd[0][i];
      out.finish[k*2+1]=a.nl[0][i];
    }
  }
  return out;
}

// The royal tomb has its own dome profile. Capture the original geometry
// before instancing without creating a renderer or an active prop layer.
function template(kind) {
  switch (kind) {
    case 'mound': return moundGeometry(THREE);
    case 'dome': {
      const capture=({geometry})=>({mesh:{geometry}});
      const model=royal({...lib,createStreetProps:capture}).create({});
      model.boxes.mesh.geometry.dispose();
      return model.domes.mesh.geometry;
    }
    case 'box': return new THREE.BoxGeometry(1,1,1);
    case 'rock': return new THREE.SphereGeometry(1,7,5);
    case 'roof': return new THREE.CylinderGeometry(0,1,1,4);
    default: throw Error('Unknown regional template '+kind);
  }
}

function indexed(kind) {
  const g=template(kind);
  // A hemisphere has an unused pole vertex whose computed normal is
  // zero. Retain exactly the vertices referenced by the source faces.
  const ids=[...new Set(g.index.array)];
  const order=new Uint32Array(g.attributes.position.count);
  ids.forEach((src,i)=>{order[src]=i;});
  return {g,ids,indices:Uint32Array.from(g.index.array,i=>order[i])};
}

function flatten(batches,shapes,ox,oz) {
  let vertices=0,indices=0;
  for (const [kind,items] of batches) if (items.length) {
    const shape=shapes[kind]??=indexed(kind);
    vertices+=items.length*shape.ids.length;
    indices+=items.length*shape.indices.length;
  }
  if (!vertices) return;
  const out=part(vertices,indices);
  const up=new THREE.Vector3(0,1,0),axis=new THREE.Vector3(0,0,1);
  const m=new THREE.Matrix4(),normal=new THREE.Matrix3(),q=new THREE.Quaternion(),tilt=new THREE.Quaternion();
  const v=new THREE.Vector3(),s=new THREE.Vector3();
  let k=0,j=0;
  for (const [kind,items] of batches) for (const item of items) {
    const {x,y,z,yaw,col}=item,{g:{attributes:a},ids,indices}=shapes[kind];
    q.setFromAxisAngle(up,yaw);
    const roll=item.p || item.roll;
    if (roll) q.multiply(tilt.setFromAxisAngle(axis,roll));
    m.compose(v.set(x-ox,y,z-oz),q,s.fromArray(item.s));
    normal.getNormalMatrix(m);
    for (const i of indices) out.idx[j++]=i+k;
    const turf=kind==='mound';
    // A night-only lamp head in the game shares the same physical socket
    // here. Its emission is driven by the renderer's original street glow.
    const glow=item.lh || item.t===1 ? 1 : 0;
    for (const i of ids) {
      v.fromBufferAttribute(a.position,i).applyMatrix4(m).toArray(out.pos,k*3);
      v.fromBufferAttribute(a.normal,i).applyNormalMatrix(normal).toArray(out.norm,k*3);
      out.col.set(col,k*3);
      out.finish[2*k]=turf?3:0;
      out.finish[2*k+1]=glow;
      if (turf) {
        // tumuli-look.js anchors the grass noise independently of yaw.
        out.uv[k*2]=a.position.getX(i)*s.x+x-Math.floor(x/97)*97;
        out.uv[k*2+1]=a.position.getZ(i)*s.z+z-Math.floor(z/89)*89;
      } else if (a.uv) {
        out.uv[k*2]=a.uv.getX(i);
        out.uv[k*2+1]=a.uv.getY(i);
      }
      k++;
    }
  }
  return out;
}

// Same source indices as near() in src/street-props.js, restricted to the
// supplied colliders. No exclusion or height queries on an unrelated tile.
function context(coll,roads) {
  const buildings=[];
  for (const list of coll.byChunk.values()) for (const b of list)
    if (!b.bx && !b.tank && !b.ledge) buildings.push(b);
  return {bAt:gridIndex(buildings,b=>[b.x0-.4,b.z0-.4,b.x1+.4,b.z1+.4]),
    rd:run(roadIndex(roads,9,undefined,.3))};
}

export function precincts({tx,tz,heightAt,utc,coll,roads}) {
  const jobs=tiles.get(tx+','+tz);
  if (!jobs) return [];
  const ox=tx*size,oz=tz*size,shapes={},result=[];
  const date=new Date(Number.isSafeInteger(utc)?utc:Date.now());
  let checks;
  try {
    for (const {site,key,cells,collisions,draw} of jobs) {
      if (site) {
        result.push({key,part:authored(site,heightAt,date,ox,oz)});
        continue;
      }
      if (collisions) {
        if (!coll || !roads) continue;
        checks??=context(coll,roads);
      }
      const batches=[];
      for (const [i,j] of cells) batches.push(...draw({tx:i,tz:j,H:heightAt,...checks}));
      const part=flatten(batches,shapes,ox,oz);
      if (part) result.push({key,part});
    }
    return result;
  } finally {
    for (const {g} of Object.values(shapes)) g.dispose();
  }
}
