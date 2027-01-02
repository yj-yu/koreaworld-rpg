// The component that installs local fetch handlers and worker globals
// exits before the next PC conversion. No browser gameplay state is shared.
import { createHash } from 'node:crypto';
import { Document } from '@gltf-transform/core';
import { Worker } from 'node:worker_threads';
import { canPaint } from './transport-paint.mjs';

export function cookBoards(tiles) {
  if (!canPaint() || tiles?.size===0) return Promise.resolve({inputs:[],books:[],empty:[]});
  return new Promise((resolve,reject)=>{
    const job=new Worker(new URL('./compile-boards.mjs',import.meta.url),{
      workerData:{tiles,capture:true},execArgv:[],
    });
    let result;
    job.once('message',value=>{ result=value; });
    job.once('error',reject);
    job.once('exit',code=>code===0 && result ? resolve(result) : reject(Error('Incomplete street artwork')));
  });
}

// The board cells share a single mask per book and one indexed mesh each.
// No text or raw shop records leave the offline conversion process.

const partName='Seoul shop lettering';
const code=n=>n<0?'n'+(-n):'p'+n;
export function boardId(tx,tz) {
  return 'exhibits/seoul-'+code(tx)+'-'+code(tz)+'/0';
}
export function boardAnchor(tx,tz) {
  return [tx>>1,tz>>1,-25000-50000*(tz&1),25000+50000*(tx&1),0];
}

export function boardDocument(cell,mask) {
  const doc=new Document(),buffer=doc.createBuffer();
  const scene=doc.createScene('Seoul street');
  const image=doc.createTexture('Sign mask').setMimeType('image/png').setImage(mask);
  const material=doc.createMaterial(partName).setRoughnessFactor(.5).setMetallicFactor(.15)
    .setAlphaMode('MASK').setAlphaCutoff(.42).setBaseColorTexture(image);
  material.getBaseColorTextureInfo().setWrapS(33071).setWrapT(33071);
  const attr=(kind,array)=>doc.createAccessor().setBuffer(buffer).setType(kind).setArray(array);
  const prim=doc.createPrimitive().setMaterial(material)
    .setAttribute('POSITION',attr('VEC3',cell.xyz))
    .setAttribute('NORMAL',attr('VEC3',cell.normals))
    .setAttribute('COLOR_0',attr('VEC3',cell.colors))
    .setAttribute('TEXCOORD_0',attr('VEC2',cell.uv).setNormalized(true))
    .setAttribute('TEXCOORD_1',attr('VEC2',cell.finish))
    .setIndices(attr('SCALAR',cell.indices));
  scene.addChild(doc.createNode(partName).setMesh(doc.createMesh(partName).addPrimitive(prim)));
  return doc;
}

export function boardSurface(node,prim,coords) {
  const attr=prim.getAttribute('TEXCOORD_1');
  if (node.getName()!==partName || coords?.channels.length!==1 ||
      attr?.getCount()!==prim.getAttribute('POSITION').getCount()) throw Error('Missing sign channels');
  coords.channels.push(attr);
}

export const boardCredit={
  credit:'KO-OP, street-boards and the original shop lettering. See docs/ASSETS.md',
  license:'Review LICENSE-DATA.md. Font subsets under SIL OFL 1.1',
};

export function boardEntry(cell,sheet) {
  const sha=createHash('sha256').update(sheet).update(JSON.stringify([cell.tx,cell.tz]));
  for (const a of [cell.xyz,cell.normals,cell.colors,cell.uv,cell.finish,cell.indices]) sha.update(a);
  return {...boardCredit,sha256:sha.digest('hex')};
}
