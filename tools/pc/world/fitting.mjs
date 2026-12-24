// Exports one fitted person for inspection: the pose of the first frame and,
// with --animate, eighteen seconds of the face. No name, location, save or
// wardrobe metadata is written into the GLB.
import { Document,NodeIO } from '@gltf-transform/core';
import { Matrix3,Vector3 } from 'three';
import { pathToFileURL } from 'node:url';
import { readFileSync,writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { collection } from '../../../public/avatar/collection.js';
import { lookFrom } from '../../../public/people/wardrobe.js';
import { fitPerson } from './person.mjs';
import { applySculpt,checkSculpt } from './portrait.mjs';
import { expression } from './expression.mjs';
import { morphLayers } from './expressive-outfit.mjs';

export async function display(person,animate=false) {
  const doc=new Document(),block=doc.createBuffer(),scene=doc.createScene('Studio');
  const attr=(t,a)=>doc.createAccessor().setBuffer(block).setType(t).setArray(a);
  const head=person.pose('idle',0).clone(),turn=new Matrix3().getNormalMatrix(head),v=new Vector3();
  const frames=animate ? Array.from({length:18*60+1},(_,i)=>expression(i/60)) : [];
  let animation,time;
  for (const layer of [...person.rigid,...person.body]) {
    const n=layer.colours.length/3,xyz=new Float32Array(3*n),normal=new Float32Array(3*n);
    if (layer.rigid) {
      const {position,normal:from}=layer.mesh.geometry.attributes;
      for (let i=0;i<n;i++) {
        v.fromBufferAttribute(position,layer.vertices[i]).applyMatrix4(head).toArray(xyz,3*i);
        v.fromBufferAttribute(from,layer.vertices[i]).applyNormalMatrix(turn).toArray(normal,3*i);
      }
    } else person.place(layer,xyz,normal);
    const mat=doc.createMaterial(layer.name).setDoubleSided(true)
      .setRoughnessFactor(layer.rough).setMetallicFactor(layer.metal);
    const prim=doc.createPrimitive().setMaterial(mat).setAttribute('POSITION',attr('VEC3',xyz))
      .setAttribute('NORMAL',attr('VEC3',normal)).setAttribute('COLOR_0',attr('VEC3',Float32Array.from(layer.colours)))
      .setIndices(attr('SCALAR',Uint32Array.from(layer.index)));
    const model=doc.createMesh(layer.name).addPrimitive(prim),node=doc.createNode(layer.name).setMesh(model);
    scene.addChild(node);
    if (!animate || !layer.rigid) continue;
    const names=[],channels=[];
    for (const {name,channel,p,n:dn} of morphLayers(layer,head)) {
      prim.addTarget(doc.createPrimitiveTarget(name).setAttribute('POSITION',attr('VEC3',p)).setAttribute('NORMAL',attr('VEC3',dn)));
      names.push(name);channels.push(channel);
    }
    if (!names.length) continue;
    animation??=doc.createAnimation('Portrait');
    time??=attr('SCALAR',Float32Array.from(frames,(_,i)=>i/60));
    model.setWeights(names.map(()=>0)).setExtras({targetNames:names});
    const sampler=doc.createAnimationSampler().setInput(time).setInterpolation('LINEAR')
      .setOutput(attr('SCALAR',Float32Array.from(frames.flatMap(frame=>channels.map(i=>frame[i])))));
    animation.addSampler(sampler).addChannel(doc.createAnimationChannel()
      .setSampler(sampler).setTargetNode(node).setTargetPath('weights'));
  }
  return new NodeIO().writeBinary(doc);
}

async function run() {
  const {values:{look,input,output,level,animate}}=parseArgs({options:{
    look:{type:'string',default:'1'},level:{type:'string',default:'ultra'},
    input:{type:'string'},output:{type:'string'},animate:{type:'boolean'}
  }});
  if (!output?.endsWith('.glb') || !['mini','full','ultra'].includes(level))
    throw Error('Select --output filename.glb and --level mini, full or ultra');
  const {label,...preset}=collection[Number(look)]||{};
  if (!label && !input) throw Error('Unknown collection look');
  const {base,sculpt={}}=input?JSON.parse(readFileSync(input,'utf8')):{base:preset};
  checkSculpt(sculpt);
  const person=await fitPerson(applySculpt(lookFrom(base,{}),sculpt),level);
  try {
    const bytes=await display(person,animate);
    writeFileSync(output,bytes,{flag:'wx',mode:0o600});
    console.log('외형 / Appearance',level,bytes.byteLength,'bytes');
  } finally {person.dispose();}
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) await run();
