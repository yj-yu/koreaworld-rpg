// Renderer-neutral inspection of the current skinned pose. No name,
// location, save or wardrobe metadata is written into the exported GLB.
import { Document,NodeIO } from '@gltf-transform/core';
import { Vector3,Color,Matrix3,BufferGeometry,Float32BufferAttribute } from 'three';
import { pathToFileURL } from 'node:url';
import { readFileSync,writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { collection } from '../../../public/avatar/collection.js';
import { atelier } from './atelier.mjs';
import { fitPortrait,checkSculpt } from './portrait.mjs';
import { neckline,finishCollar } from './collar.mjs';
import { fitHood } from './hood.mjs';
import { fabric } from './fabric.mjs';
import { channels,expression } from './expression.mjs';

// Use the same attachment and base normal for the preview, expression
// deltas and head-local packets. Reconstruct only the moving garment.
export function headBound(mesh,head) {
  if (!head || mesh.isSkinnedMesh) return false;
  for(let o=mesh;o;o=o.parent) if(o===head) return true;
  return false;
}

export function sections(root,level='shared') {
  const layers=[],anchor=root.getObjectByName('portrait');
  root.updateMatrixWorld(true);
  root.traverseVisible(mesh=>{
    if (!mesh.isMesh) return;
    const geo=mesh.geometry;
    const materials=[mesh.material].flat();
    const groups=geo.groups.length && Array.isArray(mesh.material) ? geo.groups :
      [{start:0,count:geo.index?.count??geo.attributes.position.count,materialIndex:0}];
    for (const {start,count,materialIndex} of groups) {
      const material=materials[materialIndex];
      if (!material?.visible || material.opacity<=0) continue;
      const index=[],vertices=[],colours=[],remap=new Map();
      for(let j=start;j<start+count;j++) {
        const i=geo.index?geo.index.getX(j):j;
        if (!remap.has(i)) {
          const c=material.color?.clone()||new Color();
          if (material.vertexColors && geo.attributes.color)
            c.multiply(new Color().fromBufferAttribute(geo.attributes.color,i));
          remap.set(i,vertices.length);
          vertices.push(i);
          colours.push(c.r,c.g,c.b);
        }
        index.push(remap.get(i));
      }
      if (!vertices.length) continue;
      const name=material.name || mesh.name || 'cloth';
      const rough=material.roughness??(/hair/i.test(name)?.47:/skin/i.test(name)?.56:.79);
      const layer=fabric({name,mesh,index,vertices,colours,rough,metal:material.metalness??0},level);
      if (anchor && mesh.userData.koopGarment?.slot==='top' && /^skin/i.test(name)) layer.collar=anchor;
      if (headBound(mesh,anchor?.parent)) layer.rigid=true;
      layers.push(layer);
    }
  });
  finishCollar(layers,anchor,level);
  for (const layer of layers) fitHood(layer,anchor,level);
  return layers;
}

export function normals(layer,g) {
  const {mesh,vertices}=layer;
  const source=mesh.geometry.attributes.normal;
  if (layer.rigid && source) {
    const normal=new Matrix3().getNormalMatrix(mesh.matrixWorld);
    const result=new Float32Array(vertices.length*3),v=new Vector3();
    for (let i=0;i<vertices.length;i++)
      v.fromBufferAttribute(source,vertices[i]).applyNormalMatrix(normal).toArray(result,3*i);
    g.setAttribute('normal',new Float32BufferAttribute(result,3));
    return;
  }
  g.computeVertexNormals();
  if (layer.collar) neckline(g,layer.collar);
}

export function sample(layer) {
  const {mesh,vertices}=layer, v=new Vector3(),p=new Float32Array(vertices.length*3);
  for (let i=0;i<vertices.length;i++) {
    mesh.getVertexPosition(vertices[i],v).applyMatrix4(mesh.matrixWorld);
    if (!Number.isFinite(v.x+v.y+v.z)) throw Error('Invalid fitted point');
    v.toArray(p,i*3);
  }
  return layer.smooth?layer.smooth(p):p;
}

// Morph deltas are vectors, never points. The same remap is used when
// baking world-space GLB targets and head-local Unreal attachments.
export function* morphLayers({mesh,vertices},matrix) {
  const g=mesh.geometry;
  if (!g.morphTargetsRelative || mesh.isSkinnedMesh || !mesh.morphTargetDictionary) return;
  const vector=new Matrix3().setFromMatrix4(matrix),normal=new Matrix3().getNormalMatrix(matrix);
  const v=new Vector3(),base=new Vector3();
  for (const [name,id] of Object.entries(mesh.morphTargetDictionary)) {
    const channel=channels.indexOf(name);
    if (channel<0) continue;
    const p=new Float32Array(3*vertices.length),n=new Float32Array(p.length);
    const dp=g.morphAttributes.position[id],dn=g.morphAttributes.normal[id];
    for(let i=0;i<vertices.length;i++) {
      const j=vertices[i];
      v.fromBufferAttribute(dp,j).applyMatrix3(vector).toArray(p,3*i);
      base.fromBufferAttribute(g.attributes.normal,j);
      v.fromBufferAttribute(dn,j).add(base).applyNormalMatrix(normal);
      v.sub(base.applyNormalMatrix(normal)).toArray(n,3*i);
    }
    yield {channel,name,p,n};
  }
}

export async function display(root,level='shared',animate=false) {
  const doc=new Document(),block=doc.createBuffer();
  const scene=doc.createScene('Studio');
  const attr=(t,a)=>doc.createAccessor().setBuffer(block).setType(t).setArray(a);
  let animation,time;
  const frames=animate ? Array.from({length:18*60+1},(_,i)=>expression(i/60)) : [];
  for (const layer of sections(root,level)) {
    const xyz=sample(layer),g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(xyz,3));
    g.setIndex(layer.index);
    normals(layer,g);
    const mat=doc.createMaterial(layer.name).setDoubleSided(true)
      .setRoughnessFactor(layer.rough).setMetallicFactor(layer.metal);
    const prim=doc.createPrimitive().setMaterial(mat)
      .setAttribute('POSITION',attr('VEC3',xyz))
      .setAttribute('NORMAL',attr('VEC3',g.attributes.normal.array))
      .setAttribute('COLOR_0',attr('VEC3',new Float32Array(layer.colours)))
      .setIndices(attr('SCALAR',g.index.array));
    const model=doc.createMesh(layer.name).addPrimitive(prim);
    const node=doc.createNode(layer.name).setMesh(model);
    scene.addChild(node);
    if (animate) {
      const names=[],indices=[];
      for(const {name,channel,p,n} of morphLayers(layer,layer.mesh.matrixWorld)) {
        prim.addTarget(doc.createPrimitiveTarget(name)
          .setAttribute('POSITION',attr('VEC3',p)).setAttribute('NORMAL',attr('VEC3',n)));
        names.push(name);
        indices.push(channel);
      }
      if (names.length) {
        animation??=doc.createAnimation('Portrait');
        time??=attr('SCALAR',Float32Array.from(frames,(_,i)=>i/60));
        model.setWeights(names.map(()=>0)).setExtras({targetNames:names});
        const data=new Float32Array(frames.flatMap(frame=>indices.map(i=>frame[i])));
        const sampler=doc.createAnimationSampler().setInput(time)
          .setOutput(attr('SCALAR',data)).setInterpolation('LINEAR');
        animation.addSampler(sampler).addChannel(doc.createAnimationChannel()
          .setSampler(sampler).setTargetNode(node).setTargetPath('weights'));
      }
    }
    g.dispose();
  }
  return new NodeIO().writeBinary(doc);
}

async function run() {
  const {values:{look,input,output,level,animate}}=parseArgs({options:{
    look:{type:'string',default:'1'},level:{type:'string',default:'ultra'},
    input:{type:'string'},output:{type:'string'},animate:{type:'boolean'}
  }});
  if (!output?.endsWith('.glb') || !['shared','mini','full','ultra'].includes(level))
    throw Error('Select --output filename.glb and --level shared, mini, full or ultra');
  const {label,...preset}=collection[Number(look)]||{};
  if (!label && !input) throw Error('Unknown collection look');
  const {base,sculpt={}}=input?JSON.parse(readFileSync(input,'utf8')):{base:preset};
  checkSculpt(sculpt);
  const studio=await atelier();
  try {
    const model=await studio.dress(base);
    const face=['mini','full','ultra'].includes(level) && fitPortrait(model,sculpt,level,animate);
    if (animate && !face) throw Error('The selected source head has no portrait rig');
    const bytes=await display(model.obj,level,animate);
    writeFileSync(output,bytes,{flag:'wx',mode:0o600});
    console.log('외형 / Appearance',face?level:'shared',bytes.byteLength,'bytes');
    model.dispose();
  } finally {studio.dispose();}
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) await run();
