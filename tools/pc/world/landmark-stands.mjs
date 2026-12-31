// The browser generates the terraces only after entering the stadium.
// Ask its existing camera updater for the near seats at cook time. This
// keeps row placement, wear and numbering owned by the same generator.
import { Document } from '@gltf-transform/core';
import { Vector3 } from 'three';
import { stadiumSeats } from '../../../src/landmarks/jamsil-seats.js';

export const stadium='models/heroes/jamsil-stadium';

// Walk the occupied cells of the source mesh. Never infer rows from its
// silhouette or require the browser to keep the whole stand in memory.
function sample(detail) {
  const {bowl,seats}=detail;
  const views=new Map(), v=new Vector3(), ids=new Set(), blocks=new Map();
  const p=bowl.geometry.getAttribute('position');
  bowl.updateMatrix();
  for (let i=0;i<p.count;++i) {
    v.fromBufferAttribute(p,i).applyMatrix4(bowl.matrix).divideScalar(15).round();
    const key=v.x+','+v.y+','+v.z;
    if (!views.has(key)) views.set(key,v.clone().multiplyScalar(15));
  }
  const m=seats.instanceMatrix.array, label=seats.geometry.getAttribute('numberId');
  for (const eye of views.values()) {
    detail.update(eye);
    if (seats.count>seats.instanceMatrix.count) throw Error('Seat buffer overflow');
    for (let i=0;i<seats.count;++i) {
      const j=i*16, xyz=[-m[j+14],m[j+12],m[j+13]].map(x=>Math.round(x*4096));
      const id=xyz.join(',');
      if (ids.has(id)) continue;
      ids.add(id);
      const front=m[j+8], side=m[j+10], plate=label.getX(i);
      const rgb=seats.instanceColor.array.subarray(3*i,3*i+3);
      if (!xyz.every(x=>Number.isFinite(x) && Math.abs(x)<256*4096) ||
          !(Math.abs(front*front+side*side-1)<1e-5) || m[j]!==side || m[j+2]!==-front ||
          m[j+5]!==1 || m[j+1] || m[j+4] || m[j+6] || m[j+9] ||
          !rgb.every(x=>x>=0 && x<2) || !Number.isInteger(plate) || plate<0 || plate>=64)
        throw Error('Unsupported seat pose, paint or plate');
      // The shared chair faces local +Z (Unreal -X). Preserve that
      // basis, including the negative sign of a yaw in the source.
      const turn=Math.round(Math.atan2(-front,side)*65536/(2*Math.PI));
      const origin=xyz.map(x=>Math.floor(x/65536)), key=origin.join(',');
      if (!blocks.has(key)) blocks.set(key,{origin,rows:[]});
      blocks.get(key).rows.push([...xyz.map(x=>x&65535),turn&65535,
        ...Array.from(rgb,x=>Math.min(65535,Math.round(x*32768))),plate]);
    }
  }
  if (!ids.size || ids.size!==detail.count || ids.size>131072 || blocks.size>4096)
    throw Error('Incomplete stadium seating');
  return Array.from(blocks.values());
}

// KST1. The cell table and records are in Unreal axes, in metres. Each
// 16 m cell has a signed origin, a count and fixed 16 byte records.
// RGB stays linear, including values above one. Label IDs start at zero.
function plan(detail) {
  const blocks=sample(detail);
  const bytes=Buffer.alloc(16+8*blocks.length+16*detail.count);
  bytes.write('KST1');
  bytes.writeUInt32LE(detail.count,4);
  bytes.writeUInt32LE(blocks.length,8);
  bytes.writeUInt32LE(16,12);
  let table=16, cursor=16+8*blocks.length;
  for (const {origin,rows} of blocks) {
    if (rows.length>4096) throw Error('Oversized seat group');
    for (const coord of origin) table=bytes.writeInt16LE(coord,table);
    table=bytes.writeUInt16LE(rows.length,table);
    for (const row of rows) for (const word of row) cursor=bytes.writeUInt16LE(word,cursor);
  }
  return bytes;
}

// Feed the same normalized attributes and transforms to encodeMesh as
// the GLB path. The game makes some triangles as collapsed quads.
function append(doc,scene,mesh) {
  const {geometry:g,material:m}=mesh, p=g.getAttribute('position');
  const prim=doc.createPrimitive();
  const attr=(a,type)=>doc.createAccessor().setType(type).setArray(a.array).setNormalized(a.normalized);
  for (const [key,slot] of [['position','POSITION'],['color','COLOR_0'],['normal','NORMAL'],['uv','TEXCOORD_0']]) {
    const a=g.getAttribute(key);
    if (a) prim.setAttribute(slot,attr(a,key==='uv'?'VEC2':'VEC3'));
  }
  const a=new Vector3(), b=new Vector3(), c=new Vector3(), src=g.index.array, indices=new Uint32Array(src.length);
  let n=0;
  for (let i=0;i<src.length;i+=3) {
    a.fromBufferAttribute(p,src[i]);
    b.fromBufferAttribute(p,src[i+1]).sub(a);
    c.fromBufferAttribute(p,src[i+2]).sub(a);
    if (!b.cross(c).lengthSq()) continue;
    indices[n++]=src[i]; indices[n++]=src[i+1]; indices[n++]=src[i+2];
  }
  prim.setIndices(doc.createAccessor().setType('SCALAR').setArray(indices.subarray(0,n)));
  prim.setMaterial(doc.createMaterial().setDoubleSided(true).setRoughnessFactor(m.roughness)
    .setMetallicFactor(m.metalness));
  // Preserve the highlights above one across UE's normalized vertex
  // colours. The chair shader restores the factor before the paint.
  if (mesh.isInstancedMesh) prim.getMaterial().setBaseColorFactor([.5,.5,.5,1]);
  mesh.updateMatrix();
  scene.addChild(doc.createNode(mesh.name).setMatrix(mesh.matrix.toArray()).setMesh(doc.createMesh().addPrimitive(prim)));
}

export function stadiumDetail() {
  const it=stadiumSeats();
  let step=it.next();
  while (!step.done) step=it.next();
  const detail=step.value;
  try {
    const doc=new Document(), scene=doc.createScene();
    append(doc,scene,detail.bowl);
    append(doc,scene,detail.seats);
    return {doc,bytes:plan(detail)};
  } finally { detail.dispose(); }
}
