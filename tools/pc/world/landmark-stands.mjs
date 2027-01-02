// The browser generates the terraces only after entering the stadium.
// Ask its existing camera updater for the near seats at cook time. This
// keeps row placement, wear and numbering owned by the same generator.
import { Document } from '@gltf-transform/core';
import { Vector3 } from 'three';
import { stadiumSeats } from '../../../src/landmarks/jamsil-seats.js';
import { worldcup } from './landmark-sangam.mjs';
import { encodeMesh } from '../ue-mesh.mjs';
import { standFans } from './stand-fans.mjs';

export const stadium='models/heroes/jamsil-stadium';
export const sangam='models/heroes/worldcup';

// Every seat pose is a rotation about +Y, plus a possible scale along
// the row. Convert from source (+Z faces the pitch) to UE (-X faces it).
function sample(detail) {
  const {bowl,seats}=detail;
  const ids=new Set(), blocks=new Map();
  function add(i,m,paint,plate) {
    const j=i*16, xyz=[-m[j+14],m[j+12],m[j+13]].map(x=>Math.round(x*4096));
    const id=xyz.join(',');
    if (ids.has(id)) return;
    ids.add(id);
    const front=m[j+8], side=m[j+10], scale=detail.levels ? Math.hypot(m[j],m[j+2]) : 1;
    const rgb=paint.subarray(3*i,3*i+3);
    if (!xyz.every(x=>Number.isFinite(x) && Math.abs(x)<256*4096) ||
        !(Math.abs(front*front+side*side-1)<1e-5) || !(scale>=.5 && scale<=1.5) ||
        Math.abs(m[j]-scale*side)>1e-5 || Math.abs(m[j+2]+scale*front)>1e-5 ||
        m[j+5]!==1 || m[j+1] || m[j+4] || m[j+6] || m[j+9] ||
        !rgb.every(x=>x>=0 && x<2) || !Number.isInteger(plate) || plate<0 || plate>=64)
      throw Error('Unsupported seat pose, paint or plate');
    const turn=Math.round(Math.atan2(-front,side)*65536/(2*Math.PI));
    const origin=xyz.map(x=>Math.floor(x/65536)), key=origin.join(',');
    if (!blocks.has(key)) blocks.set(key,{origin,rows:[]});
    const row=[...xyz.map(x=>x&65535),turn&65535,
      ...Array.from(rgb,x=>Math.min(65535,Math.round(x*32768))),plate];
    if (detail.levels) row.push(Math.round(scale*32768));
    blocks.get(key).rows.push(row);
  }
  if (detail.levels) {
    for (let i=0;i<detail.count;++i) add(i,detail.poses,detail.paint,detail.numbers[i]);
  } else {
    // Walk the occupied cells of the source mesh. Never infer rows from
    // its silhouette or keep the whole stand in the browser's close pool.
    const views=new Map(), v=new Vector3(), p=bowl.geometry.getAttribute('position');
    bowl.updateMatrix();
    for (let i=0;i<p.count;++i) {
      v.fromBufferAttribute(p,i).applyMatrix4(bowl.matrix).divideScalar(15).round();
      const key=v.x+','+v.y+','+v.z;
      if (!views.has(key)) views.set(key,v.clone().multiplyScalar(15));
    }
    const label=seats.geometry.getAttribute('numberId');
    for (const eye of views.values()) {
      detail.update(eye);
      if (seats.count>seats.instanceMatrix.count) throw Error('Seat buffer overflow');
      for (let i=0;i<seats.count;++i) add(i,seats.instanceMatrix.array,seats.instanceColor.array,label.getX(i));
    }
  }
  if (!ids.size || ids.size!==detail.count || ids.size>131072 || blocks.size>4096)
    throw Error('Incomplete stadium seating');
  return Array.from(blocks.values());
}

// The cell table and records use UE axes and metres. KST1 has the
// compact near-only pool. KST2 stores width, then two length-prefixed
// KWM1 moulds to install as real screen-size LODs on the same mesh.
export function plan(detail) {
  const blocks=sample(detail), stride=detail.levels ? 18 : 16;
  const bytes=Buffer.alloc(16+8*blocks.length+stride*detail.count);
  bytes.write(detail.levels ? 'KST2':'KST1');
  bytes.writeUInt32LE(detail.count,4);
  bytes.writeUInt32LE(blocks.length,8);
  bytes.writeUInt32LE(stride,12);
  let table=16, cursor=16+8*blocks.length;
  for (const {origin,rows} of blocks) {
    if (rows.length>4096) throw Error('Oversized seat group');
    for (const coord of origin) table=bytes.writeInt16LE(coord,table);
    table=bytes.writeUInt16LE(rows.length,table);
    for (const row of rows) for (const word of row) cursor=bytes.writeUInt16LE(word,cursor);
  }
  if (!detail.levels) return bytes;
  const output=[bytes];
  for (const mesh of detail.levels) {
    const doc=new Document(), node=append(doc,doc.createScene(),mesh);
    const data=encodeMesh(node,node.getMesh().listPrimitives()[0]);
    const size=Buffer.alloc(4);
    size.writeUInt32LE(data.length);
    output.push(size,data);
  }
  return Buffer.concat(output);
}

// Feed the same normalized attributes and transforms to encodeMesh as
// the GLB path. The game makes some triangles as collapsed quads.
export function append(doc,scene,mesh) {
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
    .setMetallicFactor(m.metalness)
    .setEmissiveFactor(m.emissive.clone().multiplyScalar(m.emissiveIntensity).toArray()));
  // Preserve the highlights above one across UE's normalized vertex
  // colours. The chair shader restores the factor before the paint.
  if (mesh.isInstancedMesh) prim.getMaterial().setBaseColorFactor([.5,.5,.5,1]);
  mesh.updateMatrix();
  const node=doc.createNode(mesh.name).setMatrix(mesh.matrix.toArray()).setMesh(doc.createMesh().addPrimitive(prim));
  scene.addChild(node);
  return node;
}

function jamsil() {
  const it=stadiumSeats();
  let step=it.next();
  while (!step.done) step=it.next();
  return step.value;
}

export function stadiumDetail(id=stadium,withFans=true) {
  if (id!==stadium && id!==sangam) throw Error('Unknown stand');
  const detail=id===sangam ? worldcup() : jamsil();
  try {
    const doc=new Document(), scene=doc.createScene();
    append(doc,scene,detail.bowl);
    append(doc,scene,detail.seats);
    let fans;
    if (id===stadium && withFans) {
      try {
        fans=standFans(detail,(mesh,image,cut)=>{
          const material=append(doc,scene,mesh).getMesh().listPrimitives()[0].getMaterial();
          const sheet=doc.createTexture().setImage(image).setMimeType('image/webp');
          material.setBaseColorTexture(sheet).setAlphaMode('MASK').setAlphaCutoff(cut);
        });
      }
      catch (error) { console.warn('Keeping only the seats',id,error.message); }
    }
    return {doc,bytes:plan(detail),fans};
  } finally { detail.dispose(); }
}
