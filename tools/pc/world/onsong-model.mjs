// Use the same lamp, pivot at the bulb and coordinates as the street
// light map. The road survey stays in the running game.
import { Document,NodeIO } from '@gltf-transform/core';
import * as T from 'three';
import sharp from 'sharp';
import { lantern } from '../../../public/app-ext/north-onsong-post.js';
import { paint } from '../../../public/app-ext/north-onsong-paint.js';
import { cable } from '../../../public/app-ext/north-onsong-cable.js';

export function dropProfile() {
  const line=cable(T),g=line.geometry;
  try {
    const points=Array.from(g.attributes.position.array);
    const triangles=Array.from(g.index.array);
    if (g.attributes.position.itemSize!==3 || points.length!==156 || triangles.length!==288 ||
        points.some(v=>!Number.isFinite(v) || Math.abs(v)>2) || triangles.some(i=>i>=52))
      throw Error('Review the overhead wire profile');
    return {points,triangles,linear:line.material.color.toArray()};
  } finally {
    line.dispose();
    line.material.dispose();
    g.dispose();
  }
}

// Join coincident geometry across UV seams without welding the artwork.
// Average only shallow turns. Keep the porcelain skirts, clamps, junction
// box and the rim against the lens separate at sharp changes of slope.
function refine(vertices,faces,box) {
  const nodes=new Map(),edgeId=(a,b)=>a<b?a+':'+b:b+':'+a;
  for (const v of vertices) {
    const key=v.p.toArray().map(x=>Math.round(x*100000)).join();
    if (!nodes.has(key)) nodes.set(key,{id:nodes.size,normals:new Map()});
    const node=nodes.get(key);
    v.node=node;
    node.normals.set(v.n.toArray().join(),v.n);
  }
  for (const v of vertices) {
    const smooth=new T.Vector3();
    for (const n of v.node.normals.values()) if (v.n.dot(n)>.58) smooth.add(n);
    v.n=smooth.normalize();
  }

  // Project each midpoint onto the two endpoint tangent planes. The
  // half blend follows a circular section without moving any surveyed
  // vertex. A shared edge has one position even at a chart boundary.
  const targets=new Map();
  for (const face of faces) for (let k=0;k<3;k++) {
    const a=vertices[face[k]],b=vertices[face[(k+1)%3]],c=vertices[face[(k+2)%3]];
    const key=edgeId(a.node.id,b.node.id);
    const d=b.p.clone().sub(a.p),length=d.length();
    const altitude=d.clone().cross(c.p.clone().sub(a.p)).length()/length;
    if (!(altitude>0)) throw Error('Check street lamp triangle');
    const drift=b.n.clone().multiplyScalar(b.n.dot(d)).addScaledVector(a.n,-a.n.dot(d)).multiplyScalar(.125);
    if (!targets.has(key)) targets.set(key,{drift,limit:.012});
    const shared=targets.get(key);
    if (drift.distanceTo(shared.drift)>.0001) shared.drift.setScalar(0);
    shared.limit=Math.min(shared.limit,altitude*.1,length*.12);
  }
  const mids=new Map(),out=[];
  function half(i,j) {
    const key=edgeId(i,j);
    if (mids.has(key)) return mids.get(key);
    const a=vertices[i],b=vertices[j],step=targets.get(edgeId(a.node.id,b.node.id));
    const p=a.p.clone().lerp(b.p,.5).add(step.drift.clampLength(0,step.limit)).clamp(box.min,box.max);
    const n=a.n.clone().add(b.n).normalize(),uv=a.uv.clone().lerp(b.uv,.5),rgb=a.rgb.clone().lerp(b.rgb,.5);
    const id=vertices.push({p,n,uv,rgb})-1;
    mids.set(key,id);
    return id;
  }
  for (const [i,j,k] of faces) {
    const a=half(i,j),b=half(j,k),c=half(k,i);
    out.push([i,a,c],[a,j,b],[c,b,k],[a,b,c]);
  }
  return out;
}

export async function postModel(detail) {
  const lamp=lantern(T),finish=paint(T);
  try {
    const {data,width,height}=finish.map.image;
    const strip=finish.emissiveMap.image;
    if (finish.map.flipY || width!==192 || height!==192 || strip.height!==1 ||
        strip.width!==16 || strip.data.slice(0,-4).some(x=>x))
      throw Error('Review street lamp optics');
    const image=await sharp(data,{raw:{width,height,channels:4}}).png().toBuffer();
    const doc=new Document(),buffer=doc.createBuffer(),scene=doc.createScene();
    doc.getRoot().setDefaultScene(scene);
    const map=doc.createTexture('Onsong').setImage(image).setMimeType('image/png');
    const {position,normal,color,uv}=lamp.attributes;
    const vec=(attr,i)=>new T.Vector3().fromBufferAttribute(attr,i);
    const vertices=Array.from({length:position.count},(_,i)=>({
      p:vec(position,i),n:vec(normal,i).normalize(),rgb:vec(color,i),uv:new T.Vector2().fromBufferAttribute(uv,i)
    }));
    const source=[];
    for (let i=0;i<lamp.index.count;i+=3) source.push(Array.from(lamp.index.array.subarray(i,i+3)));
    const faces=detail ? refine(vertices,source,lamp.boundingBox) : source;
    const body=[],lens=[];
    for (const face of faces) {
      const lit=face.map(i=>Math.floor(vertices[i].uv.x*strip.width)===strip.width-1);
      if (lit.some(Boolean)!==lit.every(Boolean)) throw Error('Review lens edge');
      (lit[0]?lens:body).push(...face);
    }
    for (const [name,list] of [['tower',body],['opal',lens]]) {
      if (!list.length) throw Error('Incomplete lamp');
      const ids=[...new Set(list)],compact=new Map(ids.map((v,i)=>[v,i]));
      const mat=doc.createMaterial(name).setBaseColorTexture(map).setDoubleSided(true);
      mat.setMetallicFactor(list===lens?0:.26).setRoughnessFactor(list===lens ? .25 : .57);
      // The same linear mask as the source. The game varies its
      // intensity by time of day. There is no second emissive texture.
      if (list===lens) mat.setEmissiveFactor(finish.emissive.toArray().map((c,i)=>c*strip.data[60+i]/255));
      const attr=(type,array)=>doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
      const part=doc.createPrimitive().setMaterial(mat)
        .setIndices(attr('SCALAR',Uint16Array.from(list,i=>compact.get(i))));
      for (const [key,field] of [['POSITION','p'],['NORMAL','n'],['COLOR_0','rgb'],['TEXCOORD_0','uv']]) {
        const values=Float32Array.from(ids.flatMap(i=>vertices[i][field].toArray()));
        part.setAttribute(key,attr(field==='uv'?'VEC2':'VEC3',values));
      }
      scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(part)));
    }
    return Buffer.from(await new NodeIO().writeBinary(doc));
  } finally {
    lamp.dispose();
    finish.map.dispose();
    finish.emissiveMap.dispose();
    finish.dispose();
  }
}
